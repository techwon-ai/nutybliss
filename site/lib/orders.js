const SUPA_URL = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SUPA_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY || '';
const enabled = Boolean(SUPA_URL && SUPA_KEY);
function headers(extra){return Object.assign({apikey:SUPA_KEY,Authorization:`Bearer ${SUPA_KEY}`,'Content-Type':'application/json'},extra||{});}
async function saveOrder(order){
  if(!enabled) return false;
  const c=order.customer||{};
  const row={order_id:order.orderId,status:order.status||'pending',method:order.method||'cod',name:c.name,email:c.email,phone:c.phone,address:c.address,city:c.city,state:c.state,pincode:c.pincode,items:order.items||[],subtotal:order.subtotal||0,shipping:order.shipping||0,total:order.total||0};
  try{const r=await fetch(`${SUPA_URL}/rest/v1/orders?on_conflict=order_id`,{method:'POST',headers:headers({Prefer:'resolution=merge-duplicates,return=minimal'}),body:JSON.stringify(row)});if(!r.ok)console.error('[supabase] saveOrder',r.status,await r.text().catch(()=>''));return r.ok;}catch(e){console.error('[supabase] saveOrder',e.message);return false;}
}
async function getOrder(orderId){
  if(!enabled) return null;
  try{const r=await fetch(`${SUPA_URL}/rest/v1/orders?order_id=eq.${encodeURIComponent(orderId)}&select=*`,{headers:headers()});if(!r.ok)return null;const rows=await r.json();return rows[0]||null;}catch{return null;}
}
async function listOrders(limit=200){
  if(!enabled) return [];
  try{const r=await fetch(`${SUPA_URL}/rest/v1/orders?select=*&order=created_at.desc&limit=${limit}`,{headers:headers()});if(!r.ok){console.error('[supabase] listOrders',r.status);return [];}return r.json();}catch(e){console.error('[supabase] listOrders',e.message);return [];}
}
module.exports={enabled,saveOrder,getOrder,listOrders};
