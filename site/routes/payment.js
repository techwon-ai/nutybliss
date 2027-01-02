const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const pricing = require('../lib/pricing');
const orderStore = require('../lib/orders');
const push = require('../lib/push');
const API_KEY=process.env.SAFEPAY_API_KEY||'', SECRET=process.env.SAFEPAY_SECRET||'', WEBHOOK_SECRET=process.env.SAFEPAY_WEBHOOK_SECRET||'';
const ENV=(process.env.SAFEPAY_ENV||'production').toLowerCase();
const API_HOST=ENV==='sandbox'?'https://sandbox.api.getsafepay.com':'https://api.getsafepay.com';
const CHECKOUT_HOST=ENV==='sandbox'?'https://sandbox.api.getsafepay.com':'https://getsafepay.com';
const PAISA_PER_RUPEE=100;
// Cards are offered only with live Safepay keys. In sandbox no money moves, so a test card
// would look like a paid order. Setting SAFEPAY_ENV=production turns cards back on everywhere.
function cardsLive(){return Boolean(API_KEY&&SECRET)&&ENV!=='sandbox';}
function siteUrl(req){return (process.env.SITE_URL||`${req.protocol}://${req.get('host')}`).replace(/\/$/,'');}
function getCart(req){if(!req.session.cart)req.session.cart=[];return req.session.cart;}
const KV_URL=process.env.KV_REST_API_URL||'',KV_TOKEN=process.env.KV_REST_API_TOKEN||'';
const kvEnabled=Boolean(KV_URL&&KV_TOKEN); const memStore=new Map();
async function saveOrder(order){
  const stored=await orderStore.saveOrder(order);
  if(kvEnabled){await fetch(`${KV_URL}/set/order:${order.orderId}`,{method:'POST',headers:{Authorization:`Bearer ${KV_TOKEN}`,'Content-Type':'application/json'},body:JSON.stringify(order)});}
  else{memStore.set(order.orderId,order);}
  return stored;
}
async function loadOrder(orderId){
  const row=await orderStore.getOrder(orderId); if(row)return row;
  if(kvEnabled){const r=await fetch(`${KV_URL}/get/order:${orderId}`,{headers:{Authorization:`Bearer ${KV_TOKEN}`}});const j=await r.json().catch(()=>({}));if(!j||j.result==null)return null;try{return typeof j.result==='string'?JSON.parse(j.result):j.result;}catch{return null;}}
  return memStore.get(orderId)||null;
}
router.get('/status',(_req,res)=>{res.json({enabled:cardsLive(),env:ENV,storage:orderStore.enabled?'postgres':(kvEnabled?'kv':'memory')});});
router.post('/safepay/create',async(req,res)=>{
  if(!cardsLive())return res.status(503).json({success:false,message:'Card payment is not available right now. Please choose Cash on Delivery.'});
  const cart=getCart(req); if(!cart.length)return res.status(400).json({success:false,message:'Your cart is empty.'});
  const {name,email,phone,address,city,state,pincode}=req.body;
  if(!name||!email||!phone||!address||!city||!state||!pincode)return res.status(400).json({success:false,message:'Please fill in all delivery details.'});
  let sum; try{sum=await pricing.total(cart,req.body.coupon);}catch(e){return res.status(e.shopper?409:500).json({success:false,message:e.shopper?e.message:'Could not work out your total. Please try again.'});}
  const {total}=sum; const orderId='NB'+Date.now()+Math.floor(100+Math.random()*900);
  try{
    const sr=await fetch(`${API_HOST}/order/payments/v3/`,{method:'POST',headers:{'Content-Type':'application/json','X-SFPY-MERCHANT-SECRET':SECRET},body:JSON.stringify({merchant_api_key:API_KEY,intent:'CYBERSOURCE',mode:'payment',entry_mode:'raw',currency:'PKR',amount:Math.round(total*PAISA_PER_RUPEE),metadata:{order_id:orderId,source:'nutybliss-web'}})});
    const sd=await sr.json().catch(()=>({})); const tracker=sd?.data?.tracker?.token||sd?.data?.token||(typeof sd?.data?.tracker==='string'?sd.data.tracker:null);
    if(!sr.ok||!tracker){console.error('[safepay] session failed',sr.status,JSON.stringify(sd));return res.status(502).json({success:false,message:'Could not start payment. Please try again.'});}
    let tbt=''; try{const pr=await fetch(`${API_HOST}/client/passport/v1/token`,{method:'POST',headers:{'Content-Type':'application/json','X-SFPY-MERCHANT-SECRET':SECRET}});const pd=await pr.json().catch(()=>({}));tbt=(typeof pd?.data==='string'?pd.data:pd?.data?.token)||'';}catch(e){}
    const pendingOrder={orderId,tracker,...sum,customer:{name,email,phone,address,city,state,pincode},status:'pending',method:'safepay',createdAt:new Date().toISOString()};
    // never take a payment for an order that could not be stored
    if(!(await saveOrder(pendingOrder)))return res.status(503).json({success:false,message:"We couldn't save your order just now, so you have not been charged. Please try again in a few minutes."});
    req.session.pendingOrder={orderId,tracker,total};
    const base=siteUrl(req); const params=new URLSearchParams({environment:ENV,tracker,beacon:tracker,source:'custom',order_id:orderId,redirect_url:`${base}/api/payment/safepay/callback?order_id=${orderId}`,cancel_url:`${base}/cart.html?payment=cancelled`});
    if(tbt)params.set('tbt',tbt);
    res.json({success:true,orderId,checkoutUrl:`${CHECKOUT_HOST}/embedded?${params.toString()}`});
  }catch(e){console.error('[safepay] create error',e);res.status(500).json({success:false,message:'Payment error. Please try again.'});}
});
async function verifyPaid(tracker){try{const r=await fetch(`${API_HOST}/order/payments/v3/${tracker}`,{headers:{'X-SFPY-MERCHANT-SECRET':SECRET}});const d=await r.json().catch(()=>({}));const st=String(d?.data?.state||d?.data?.payment?.state||d?.data?.tracker?.state||'').toUpperCase();return ['PAID','COMPLETED','TRACKER_ENDED','SUCCEEDED','CAPTURED'].includes(st);}catch(e){console.error('[safepay] verify',e.message);return false;}}
router.get('/safepay/callback',async(req,res)=>{
  const orderId=req.query.order_id; let order=orderId?await loadOrder(orderId):null;
  if(!order&&req.session.pendingOrder&&req.session.pendingOrder.orderId===orderId)order=req.session.pendingOrder;
  if(!order)return res.redirect('/cart.html?payment=error');
  const paid=await verifyPaid(order.tracker);
  if(paid){const first=order.status!=='confirmed';order.status='confirmed';await saveOrder(order);if(first)push.newOrder(order);req.session.cart=[];req.session.pendingOrder=null;return res.redirect(`/cart.html?payment=success&order_id=${orderId}`);}
  return res.redirect(`/cart.html?payment=failed&order_id=${orderId}`);
});
router.post('/safepay/webhook',async(req,res)=>{
  if(WEBHOOK_SECRET){const sig=req.get('X-SFPY-Signature')||req.get('x-sfpy-signature')||'';const exp=crypto.createHmac('sha256',WEBHOOK_SECRET).update(req.rawBody||Buffer.from(JSON.stringify(req.body))).digest('hex');const ok=sig&&crypto.timingSafeEqual(Buffer.from(sig.padEnd(exp.length).slice(0,exp.length)),Buffer.from(exp));if(!ok){return res.status(401).json({received:false});}}
  try{const data=req.body?.data||req.body||{};const orderId=data?.metadata?.order_id||data?.order_id;if(orderId){const order=await loadOrder(orderId);if(order){const paid=await verifyPaid(order.tracker||data.tracker);const first=paid&&order.status!=='confirmed';order.status=paid?'confirmed':(order.status||'pending');await saveOrder(order);if(first)push.newOrder(order);}}}catch(e){console.error('[safepay] webhook',e);}
  res.json({received:true});
});
router.get('/order/:orderId',async(req,res)=>{const order=await loadOrder(req.params.orderId);if(!order)return res.status(404).json({success:false,message:'Order not found'});res.json({success:true,data:{orderId:order.orderId,status:order.status,total:order.total}});}); // no customer details: anyone can call this
module.exports=router;
