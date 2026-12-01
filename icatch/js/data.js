// iCatch range stocked by Surveillance Systems, Karachi.
// Models and photos come from sscctv.net. No prices are listed on purpose: pricing goes through WhatsApp.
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
    description: 'H.265 recorders for AHD (DVR) and IP (NVR) systems, from small home setups to high-channel industrial systems. Tell us how many cameras you have and we will recommend the right channel count and hard-drive size.',
    specs: { Compression: 'H.265', Types: 'DVR (AHD) and NVR (IP)', Channels: 'Matched to your camera count: ask us', 'Remote view': 'Phone app set up at installation' } }
];

const FAQS = [
  { q: 'Are these genuine iCatch products?', a: 'Yes. Surveillance Systems has supplied genuine, warrantied CCTV equipment from its Karachi office since 2000, never grey-market stock. Ask us for warranty terms on any model.' },
  { q: 'Why are there no prices on the site?', a: 'CCTV pricing moves with the dollar rate and stock. Rather than show numbers that go stale, we send you current pricing on WhatsApp, usually the same day. Dealers and bulk buyers get bulk rates.' },
  { q: 'IP or AHD: which should I choose?', a: 'IP (network) cameras give the sharpest picture (up to 8MP) and run on a single network cable with power over the same cable (PoE). AHD cameras run on coaxial cable with a DVR. They cost less and are the easy choice if your building already has coaxial wiring. Not sure? We\'ll tell you during the free site survey.' },
  { q: 'How many cameras do I need?', a: 'Count the ways in (gates, doors, shutters), then the places money or stock sits (counters, stores, yards). A typical house needs 4–6, a shop 4–8, and a factory or warehouse 16 or more. A free site survey gives you an exact number.' },
  { q: 'Can I watch my cameras on my phone?', a: 'Yes. We set up remote viewing on your phone, tablet or PC at installation, so you can watch live and recorded footage from anywhere.' },
  { q: 'Do you install, or only supply?', a: 'Both. We supply retail and bulk across Pakistan, and our in-house technicians install, configure and hand over the system in and around Karachi. We also offer maintenance (AMC) plans.' },
  { q: 'Do you supply dealers?', a: 'Yes. We supply iCatch in bulk to dealers and installers across Pakistan. Message us on WhatsApp with your quantities.' }
];
