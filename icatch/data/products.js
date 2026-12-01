// Prices in PKR. Placeholder catalogue — replace with real SKUs, specs and prices.
const categories = [
  { slug: 'cameras', name: 'IP Cameras' },
  { slug: 'recorders', name: 'Recorders (NVR)' },
  { slug: 'kits', name: 'Complete Kits' },
  { slug: 'accessories', name: 'Accessories' }
];

const products = [
  {
    id: 'ic-b4', category: 'cameras', type: 'bullet', name: 'Sentinel B4', tagline: '4MP bullet · 40m IR',
    description: 'Weatherproof 4MP bullet camera for perimeters, gates and car parks. Clear plates at the gate, faces at the door, 40 metres of infrared at night.',
    price: 14500, badge: 'BESTSELLER',
    specs: { Resolution: '4MP (2560×1440)', Lens: '2.8mm fixed, 103° view', 'Night vision': '40m IR', Rating: 'IP67 outdoor', Power: 'PoE (802.3af)', Audio: 'Built-in mic', Storage: 'MicroSD up to 256GB' }
  },
  {
    id: 'ic-d4', category: 'cameras', type: 'dome', name: 'Halo D4', tagline: '4MP dome · vandal-proof',
    description: 'Low-profile, IK10 vandal-resistant dome for shops, offices and corridors. Hard to tamper with, easy to ignore — which is the point.',
    price: 13500,
    specs: { Resolution: '4MP', Lens: '2.8mm fixed', 'Night vision': '30m IR', Rating: 'IP67 / IK10', Power: 'PoE', Audio: '—', Storage: 'MicroSD up to 256GB' }
  },
  {
    id: 'ic-t8', category: 'cameras', type: 'turret', name: 'Vista T8', tagline: '8MP 4K turret · colour at night',
    description: '4K turret with a large sensor and warm white light, so you get colour footage after dark instead of grey shadows. Built for entrances that matter.',
    price: 26500, badge: '4K',
    specs: { Resolution: '8MP 4K (3840×2160)', Lens: '2.8mm fixed', 'Night vision': '30m colour (warm light)', Rating: 'IP67', Power: 'PoE', Audio: 'Built-in mic', Storage: 'MicroSD up to 512GB' }
  },
  {
    id: 'ic-p25', category: 'cameras', type: 'ptz', name: 'Hawk P25', tagline: '4MP PTZ · 25× zoom',
    description: 'Pan-tilt-zoom camera with 25× optical zoom and auto-tracking. One Hawk covers a factory yard or a whole construction site.',
    price: 98000, badge: 'PRO',
    specs: { Resolution: '4MP', Lens: '4.8–120mm, 25× optical', 'Night vision': '150m IR', Rating: 'IP66', Power: 'PoE+ / 24V AC', Tracking: 'Human & vehicle auto-track', Storage: 'MicroSD up to 256GB' }
  },
  {
    id: 'ic-w2', category: 'cameras', type: 'wifi', name: 'Pocket W2', tagline: '2MP Wi‑Fi indoor · two-way talk',
    description: 'Plug-in Wi‑Fi camera for homes and small shops. Pan and tilt from your phone, talk through it, get alerts when it sees a person.',
    price: 6500,
    specs: { Resolution: '2MP 1080p', Lens: 'Pan 355° / tilt 90°', 'Night vision': '10m IR', Rating: 'Indoor', Power: '5V USB', Audio: 'Two-way talk', Storage: 'MicroSD up to 128GB' }
  },
  {
    id: 'ic-n8', category: 'recorders', type: 'nvr', name: 'Vault N8', tagline: '8-channel NVR · 8 PoE ports',
    description: 'Eight-channel network video recorder with built-in PoE — one cable per camera, nothing else to power. Takes one hard drive up to 10TB.',
    price: 32000,
    specs: { Channels: '8', 'PoE ports': '8', 'Max resolution': '8MP per channel', 'HDD bays': '1 × SATA, up to 10TB', Output: 'HDMI 4K + VGA', 'Remote access': 'iCatch app (Android / iOS)' }
  },
  {
    id: 'ic-n16', category: 'recorders', type: 'nvr', name: 'Vault N16', tagline: '16-channel NVR · 16 PoE · AI search',
    description: 'Sixteen channels, two drive bays and smart search: find "person" or "vehicle" events in a day of footage in seconds instead of scrubbing hours.',
    price: 64000, badge: 'AI',
    specs: { Channels: '16', 'PoE ports': '16', 'Max resolution': '8MP per channel', 'HDD bays': '2 × SATA, up to 20TB', Output: 'HDMI 4K + VGA', 'Smart search': 'Person / vehicle' }
  },
  {
    id: 'ic-kit-home', category: 'kits', type: 'kit', name: 'Home Watch Kit', tagline: '4 × Sentinel B4 + Vault N8 + 2TB',
    description: 'Everything a house needs: four 4MP outdoor cameras, an 8-channel recorder with a 2TB drive (roughly 2–3 weeks of continuous recording), and cables.',
    price: 84000, original: 94000, badge: 'SAVE 10K',
    specs: { Cameras: '4 × Sentinel B4', Recorder: 'Vault N8', Storage: '2TB surveillance HDD', Cabling: '4 × 20m Cat6', Expandable: 'Up to 8 cameras', Installation: 'Optional (quoted separately)' }
  },
  {
    id: 'ic-kit-biz', category: 'kits', type: 'kit', name: 'Business Kit', tagline: '6 × cameras + Vault N16 + 4TB',
    description: 'For shops, offices and warehouses: four outdoor bullets, two vandal-proof domes, a 16-channel AI recorder and 4TB of storage — room to grow to 16 cameras.',
    price: 165000, original: 182000, badge: 'POPULAR',
    specs: { Cameras: '4 × Sentinel B4, 2 × Halo D4', Recorder: 'Vault N16', Storage: '4TB surveillance HDD', Cabling: '6 × 30m Cat6', Expandable: 'Up to 16 cameras', Installation: 'Optional (quoted separately)' }
  },
  {
    id: 'ic-hdd-4', category: 'accessories', type: 'storage', name: 'Surveillance HDD 4TB', tagline: '24/7-rated drive',
    description: 'A drive built to record around the clock. Desktop drives fail early under constant writes; this one is designed for it.',
    price: 21000,
    specs: { Capacity: '4TB', Interface: 'SATA 6Gb/s', Workload: '180TB/year', Warranty: '3 years' }
  },
  {
    id: 'ic-ups', category: 'accessories', type: 'power', name: 'Mini UPS 1kVA', tagline: 'Keeps recording through load-shedding',
    description: 'Keeps your recorder and cameras running through power cuts, so the system does not go dark exactly when someone is counting on it to.',
    price: 18500,
    specs: { Capacity: '1kVA / 600W', Backup: 'About 2–3 hours for an 8-camera system', Outlets: '4', Protection: 'Surge & over-voltage' }
  },
  {
    id: 'ic-cat6', category: 'accessories', type: 'cable', name: 'Cat6 Outdoor Cable 305m', tagline: 'Pure copper · UV-resistant',
    description: 'Solid copper outdoor Cat6. Cheap copper-clad aluminium cable is why PoE cameras drop out — this is not that cable.',
    price: 24000,
    specs: { Length: '305m box', Conductor: '100% copper, 23AWG', Jacket: 'UV-resistant PE', 'PoE distance': 'Up to 100m per run' }
  }
];

module.exports = { products, categories };
