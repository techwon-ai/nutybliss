// iCatch product catalogue. Pricing is not listed: enquiries go through WhatsApp / authorised dealers.
// TODO: confirm every model, spec and photo against iCatch's official datasheets before launch.
const CATEGORIES = [
  { slug: 'ip', name: 'IP / Network cameras' },
  { slug: 'ahd', name: 'AHD cameras' },
  { slug: 'recorders', name: 'DVR / NVR recorders' }
];

const PRODUCTS = [
  { id: 'in-hc4201z-p', category: 'ip', name: '2MP Network Dome Camera', img: 'icatch-2mp-network-dome-camera-model-in-hc4201z-p-300x299.jpg', badge: 'POPULAR',
    description: 'Compact 2MP IP dome for indoor coverage: reception areas, corridors, shop floors and offices. Works with iCatch NVRs.',
    specs: { Model: 'IN-HC4201Z-P', Type: 'IP network dome', Resolution: '2MP (1080p)', 'Best for': 'Indoor: offices, shops, corridors' } },
  { id: 'in-hc4201z-p-e', category: 'ip', name: 'H.265 2MP AI Dome Camera', img: 'H.265-2MP-AI-CAM-300x266.jpg', badge: 'AI',
    description: '2MP AI dome with H.265 compression, which needs less storage for the same footage, so your hard drive holds more days of recording.',
    specs: { Model: 'IN-HC4201Z-P-E', Type: 'IP network dome, AI', Resolution: '2MP (1080p)', Compression: 'H.265', 'Best for': 'Indoor: shops, offices, homes' } },
  { id: 'in-vd501b-psd', category: 'ip', name: '5MP Network Dome Camera', img: 'icatch-5mp-network-dome-camera-model-in-vd501b-psd-300x304.jpg',
    description: 'Sharper 5MP dome for places where detail matters: cash counters, entrances and stockrooms.',
    specs: { Model: 'IN-VD501B-PSD', Type: 'IP network dome', Resolution: '5MP', 'Best for': 'Counters, entrances, stockrooms' } },
  { id: 'in-hb3201z-p', category: 'ip', name: '2MP Network Bullet Camera', img: 'icatch-2mp-network-bullet-camera-model-in-hb3201z-p-300x158.jpg',
    description: 'Outdoor 2MP IP bullet for gates, boundary walls and car parks. A dependable, budget-friendly choice for perimeters.',
    specs: { Model: 'IN-HB3201Z-P', Type: 'IP network bullet', Resolution: '2MP (1080p)', 'Best for': 'Outdoor: gates, walls, parking' } },
  { id: 'in-bla501b-psd', category: 'ip', name: '5MP Network Bullet Camera', img: 'icatch-5mp-network-bullet-camera-model-in-bla501b-psd-300x209.jpg', badge: 'BESTSELLER',
    description: '5MP outdoor bullet. The step up from 2MP when you need to read faces at the gate and number plates in the driveway.',
    specs: { Model: 'IN-BLA501B-PSD', Type: 'IP network bullet', Resolution: '5MP', 'Best for': 'Outdoor: gates, driveways, rooftops' } },
  { id: 'in-bla801b-psd', category: 'ip', name: '8MP Network Bullet Camera', img: 'icatch-8mp-network-bullet-camera-model-in-bla801b-psd-300x208.jpg', badge: '4K',
    description: '8MP (4K) outdoor bullet, the top of the range for wide areas: factory yards, warehouses and long boundary walls.',
    specs: { Model: 'IN-BLA801B-PSD', Type: 'IP network bullet', Resolution: '8MP (4K)', 'Best for': 'Industrial yards, warehouses, perimeters' } },
  { id: 'ia-mc6201-a', category: 'ahd', name: '2MP AHD Dome Camera', img: 'icatch-2mp-ahd-dome-camera-model-ia-mc6201-a-300x313.jpg',
    description: 'Analog HD dome that runs over coaxial cable with a DVR. Ideal for upgrading an older system without re-cabling.',
    specs: { Model: 'IA-MC6201-A', Type: 'AHD (analog HD) dome', Resolution: '2MP (1080p)', Recorder: 'DVR', 'Best for': 'Upgrading existing coaxial systems' } },
  { id: 'ia-blc201-a', category: 'ahd', name: '2MP AHD Bullet Camera', img: 'icatch-2mp-bullet-camera-model-ia-blc201-a-300x214.jpg', badge: 'VALUE',
    description: 'Outdoor AHD bullet, the most economical way to cover a home or shop with a DVR system.',
    specs: { Model: 'IA-BLC201-A', Type: 'AHD (analog HD) bullet', Resolution: '2MP (1080p)', Recorder: 'DVR', 'Best for': 'Budget outdoor coverage' } },
  { id: 'recorders', category: 'recorders', name: 'iCatch DVR & NVR Recorders', img: 'h.265ivr-300x189.jpg',
    description: 'H.265 recorders for AHD (DVR) and IP (NVR) systems, from small home setups to high-channel industrial systems. Choose the channel count to match your cameras; our dealers can help size the hard drive for how long you need to keep footage.',
    specs: { Compression: 'H.265', Types: 'DVR (AHD) and NVR (IP)', Channels: 'Multiple options: enquire for details', 'Remote view': 'Live and playback on phone, tablet or PC' } }
];

const FAQS = [
  { q: 'Where can I buy iCatch products?', a: 'iCatch cameras and recorders are sold through authorised dealers and installers. Send us an enquiry and we\'ll connect you with one near you.' },
  { q: 'Why are there no prices on the site?', a: 'Prices vary by dealer, quantity and market conditions. Send an enquiry on WhatsApp and you\'ll get current pricing for the models you need.' },
  { q: 'IP or AHD: which should I choose?', a: 'IP (network) cameras give the sharpest picture, up to 8MP in the iCatch range, and connect over network cable to an NVR. AHD cameras run on coaxial cable with a DVR. They cost less and are the easy choice if a building already has coaxial wiring.' },
  { q: 'How many cameras do I need?', a: 'Count the ways in (gates, doors, shutters), then the places money or stock sits (counters, stores, yards). A typical house needs 4–6, a shop 4–8, and a factory or warehouse 16 or more.' },
  { q: 'Can I watch my cameras on my phone?', a: 'Yes. iCatch recorders support remote viewing, so you can watch live and recorded footage on a phone, tablet or PC from anywhere with internet.' },
  { q: 'What does H.265 mean?', a: 'H.265 is a video compression standard. Compared with the older H.264 it needs considerably less storage and bandwidth for similar picture quality, so the same hard drive keeps more days of recording.' },
  { q: 'How do I become an iCatch dealer?', a: 'Use the dealer enquiry on the Where to Buy page or message us on WhatsApp with your company name, city and expected volumes.' }
];
