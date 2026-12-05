import { StickerDefinition } from '../types/photobooth';

export function stickerToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getStickerImageUrl(def: StickerDefinition): string {
  if (def.imageDataUrl) return def.imageDataUrl;
  return stickerToDataUrl(def.svg || '');
}

export const STICKERS: StickerDefinition[] = [
  // === MAKAN & KOPI ===
  {
    id: 'kopi-peng',
    name: 'Kopi Peng Dabao',
    category: 'makan',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="kopiGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#8b4513"/>
          <stop offset="65%" stop-color="#4a2508"/>
          <stop offset="100%" stop-color="#e6ccb2"/>
        </linearGradient>
      </defs>
      <!-- Red raffia string loop -->
      <path d="M60 6 C38 6, 36 34, 54 38 M60 6 C82 6, 84 34, 66 38" fill="none" stroke="#ef233c" stroke-width="5" stroke-linecap="round"/>
      <!-- Green straw -->
      <line x1="72" y1="10" x2="58" y2="62" stroke="#10b981" stroke-width="6" stroke-linecap="round"/>
      <!-- Clear plastic bag -->
      <path d="M36 36 L84 36 L94 98 Q95 110 82 110 L38 110 Q25 110 26 98 Z" fill="rgba(255,255,255,0.82)" stroke="#1e293b" stroke-width="4" stroke-linejoin="round"/>
      <!-- Kopi & condensed milk -->
      <path d="M33 56 L87 56 L91 97 Q91 106 80 106 L40 106 Q29 106 29 97 Z" fill="url(#kopiGrad)"/>
      <!-- Ice cubes -->
      <rect x="40" y="60" width="13" height="11" rx="3" fill="rgba(255,255,255,0.75)" transform="rotate(-10 46 65)"/>
      <rect x="62" y="63" width="13" height="11" rx="3" fill="rgba(255,255,255,0.75)" transform="rotate(14 68 68)"/>
      <!-- Red string tie -->
      <rect x="46" y="34" width="28" height="7" rx="3.5" fill="#ef233c" stroke="#1e293b" stroke-width="2.5"/>
      <!-- Label -->
      <rect x="26" y="84" width="68" height="18" rx="9" fill="#fef08a" stroke="#1e293b" stroke-width="2.5"/>
      <text x="60" y="96.5" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="9.5" font-weight="900" fill="#1e293b">KOPI PENG</text>
    </svg>`,
  },
  {
    id: 'milo-dino',
    name: 'Milo Dinosaur',
    category: 'makan',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <line x1="78" y1="12" x2="66" y2="52" stroke="#f97316" stroke-width="6" stroke-linecap="round"/>
      <!-- Cup -->
      <path d="M32 44 L88 44 L80 108 L40 108 Z" fill="#15803d" stroke="#14532d" stroke-width="4" stroke-linejoin="round"/>
      <!-- Milo powder mountain -->
      <path d="M28 46 Q45 16 60 22 Q76 16 92 46 Z" fill="#5c2d0c" stroke="#291507" stroke-width="3.5"/>
      <circle cx="52" cy="33" r="2.5" fill="#8d5524"/>
      <circle cx="67" cy="30" r="2" fill="#8d5524"/>
      <circle cx="60" cy="38" r="2.5" fill="#8d5524"/>
      <!-- Gold badge -->
      <ellipse cx="60" cy="76" rx="22" ry="15" fill="#fde047" stroke="#14532d" stroke-width="3"/>
      <text x="60" y="74" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="9" font-weight="900" fill="#14532d">MILO</text>
      <text x="60" y="84" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="8" font-weight="900" fill="#b45309">DINO!</text>
    </svg>`,
  },
  {
    id: 'curry-puff',
    name: 'Curry Puff OCK',
    category: 'makan',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Crimped crust -->
      <path d="M16 78 C14 38, 46 22, 62 22 C82 22, 106 42, 104 78 Z" fill="#f59e0b" stroke="#78350f" stroke-width="4"/>
      <path d="M12 78 Q20 66 28 78 Q36 66 44 78 Q52 66 60 78 Q68 66 76 78 Q84 66 92 78 Q100 66 108 78 Q104 90 60 90 Q16 90 12 78 Z" fill="#fbbf24" stroke="#78350f" stroke-width="4" stroke-linejoin="round"/>
      <!-- Cute face -->
      <circle cx="46" cy="57" r="4.5" fill="#451a03"/>
      <circle cx="74" cy="57" r="4.5" fill="#451a03"/>
      <ellipse cx="38" cy="63" rx="5" ry="3" fill="#fb7185" opacity="0.8"/>
      <ellipse cx="82" cy="63" rx="5" ry="3" fill="#fb7185" opacity="0.8"/>
      <path d="M54 60 Q60 67 66 60" fill="none" stroke="#451a03" stroke-width="3.5" stroke-linecap="round"/>
      <rect x="28" y="93" width="64" height="17" rx="8.5" fill="#fef3c7" stroke="#78350f" stroke-width="2.5"/>
      <text x="60" y="105" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="8.5" font-weight="900" fill="#78350f">SHIOK PUFF</text>
    </svg>`,
  },
  {
    id: 'iced-gem',
    name: 'Iced Gem Biscuit',
    category: 'makan',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Biscuit base -->
      <ellipse cx="60" cy="84" rx="38" ry="18" fill="#eab308" stroke="#713f12" stroke-width="4"/>
      <ellipse cx="60" cy="80" rx="34" ry="14" fill="#facc15"/>
      <!-- Pink icing swirl -->
      <path d="M30 76 C28 48, 48 42, 60 16 C72 42, 92 48, 90 76 Q60 88 30 76 Z" fill="#ff4d94" stroke="#831843" stroke-width="4" stroke-linejoin="round"/>
      <path d="M60 20 C52 44, 44 56, 44 74" fill="none" stroke="#fbcfe8" stroke-width="3.5" stroke-linecap="round"/>
      <path d="M60 20 C68 44, 76 56, 76 74" fill="none" stroke="#be185d" stroke-width="3" stroke-linecap="round"/>
      <!-- Sparkles -->
      <path d="M22 32 L25 40 L33 43 L25 46 L22 54 L19 46 L11 43 L19 40 Z" fill="#fde047"/>
      <path d="M98 26 L100 32 L106 34 L100 36 L98 42 L96 36 L90 34 L96 32 Z" fill="#38bdf8"/>
    </svg>`,
  },
  {
    id: 'kaya-toast',
    name: 'Kaya Butter Toast',
    category: 'makan',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Bottom toast -->
      <rect x="20" y="54" width="80" height="44" rx="10" fill="#b45309" stroke="#451a03" stroke-width="4"/>
      <!-- Kaya green layer -->
      <rect x="24" y="48" width="72" height="14" rx="5" fill="#65a30d" stroke="#365314" stroke-width="3"/>
      <!-- Cold butter slab -->
      <rect x="38" y="42" width="44" height="11" rx="3" fill="#fef08a" stroke="#ca8a04" stroke-width="2.5"/>
      <!-- Top toast -->
      <path d="M20 28 Q60 18 100 28 L96 48 L24 48 Z" fill="#d97706" stroke="#451a03" stroke-width="4" stroke-linejoin="round"/>
      <!-- Grill marks -->
      <line x1="38" y1="28" x2="34" y2="42" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
      <line x1="58" y1="27" x2="54" y2="42" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
      <line x1="78" y1="28" x2="74" y2="42" stroke="#78350f" stroke-width="3" stroke-linecap="round"/>
      <text x="60" y="82" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="10" font-weight="900" fill="#fef3c7">KAYA SET A</text>
    </svg>`,
  },

  // === SG ICONS ===
  {
    id: 'tissue-chope',
    name: 'Tissue Chope!',
    category: 'icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <g transform="rotate(-7 60 60)">
        <!-- Tissue packet -->
        <rect x="16" y="28" width="88" height="64" rx="10" fill="#ffffff" stroke="#1e3a8a" stroke-width="4"/>
        <rect x="22" y="34" width="76" height="52" rx="6" fill="#eff6ff" stroke="#3b82f6" stroke-width="2"/>
        <!-- Opening slit -->
        <ellipse cx="60" cy="44" rx="24" ry="5" fill="#bfdbfe" stroke="#2563eb" stroke-width="2"/>
        <!-- Red CHOPE stamp -->
        <rect x="24" y="53" width="72" height="26" rx="5" fill="#ef4444" stroke="#991b1b" stroke-width="3"/>
        <text x="60" y="70.5" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="13" font-weight="900" fill="#ffffff">CHOPE!</text>
      </g>
    </svg>`,
  },
  {
    id: 'erp-sign',
    name: 'ERP $4.00 Gantry',
    category: 'icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Gantry arch -->
      <rect x="12" y="24" width="96" height="68" rx="10" fill="#1d4ed8" stroke="#ffffff" stroke-width="4"/>
      <rect x="20" y="32" width="80" height="30" rx="5" fill="#0f172a" stroke="#93c5fd" stroke-width="2"/>
      <text x="60" y="54" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="21" font-weight="900" fill="#facc15">ERP</text>
      <!-- LED price -->
      <rect x="24" y="67" width="72" height="18" rx="4" fill="#020617"/>
      <text x="60" y="80" text-anchor="middle" font-family="Courier New, monospace" font-size="12.5" font-weight="900" fill="#fb923c">$4.00 LAH</text>
    </svg>`,
  },
  {
    id: 'hdb-cat',
    name: 'Void Deck Oyen',
    category: 'icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Left ear & tipped right community cat ear -->
      <polygon points="26,52 32,18 54,38" fill="#fb923c" stroke="#7c2d12" stroke-width="4" stroke-linejoin="round"/>
      <polygon points="94,52 90,25 80,25 66,38" fill="#fb923c" stroke="#7c2d12" stroke-width="4" stroke-linejoin="round"/>
      <!-- Cat head -->
      <ellipse cx="60" cy="64" rx="38" ry="32" fill="#fb923c" stroke="#7c2d12" stroke-width="4"/>
      <!-- Tabby stripes -->
      <line x1="54" y1="34" x2="54" y2="45" stroke="#ea580c" stroke-width="4" stroke-linecap="round"/>
      <line x1="60" y1="33" x2="60" y2="47" stroke="#ea580c" stroke-width="4" stroke-linecap="round"/>
      <line x1="66" y1="34" x2="66" y2="45" stroke="#ea580c" stroke-width="4" stroke-linecap="round"/>
      <!-- Eyes -->
      <circle cx="45" cy="60" r="5" fill="#1e293b"/>
      <circle cx="75" cy="60" r="5" fill="#1e293b"/>
      <circle cx="43.5" cy="58.5" r="1.8" fill="#ffffff"/>
      <circle cx="73.5" cy="58.5" r="1.8" fill="#ffffff"/>
      <!-- Nose & mouth -->
      <polygon points="56,68 64,68 60,73" fill="#f43f5e"/>
      <path d="M52 76 Q56 80 60 75 Q64 80 68 76" fill="none" stroke="#7c2d12" stroke-width="3" stroke-linecap="round"/>
      <!-- Whiskers -->
      <line x1="16" y1="64" x2="32" y2="66" stroke="#7c2d12" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="16" y1="72" x2="32" y2="71" stroke="#7c2d12" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="104" y1="64" x2="88" y2="66" stroke="#7c2d12" stroke-width="2.5" stroke-linecap="round"/>
      <line x1="104" y1="72" x2="88" y2="71" stroke="#7c2d12" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Tag -->
      <rect x="28" y="92" width="64" height="18" rx="9" fill="#38bdf8" stroke="#0f172a" stroke-width="2.5"/>
      <text x="60" y="104.5" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="9" font-weight="900" fill="#0f172a">BLK CAT</text>
    </svg>`,
  },
  {
    id: 'sg-otter',
    name: 'Marina Otter',
    category: 'icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Ears -->
      <circle cx="28" cy="44" r="8" fill="#78350f" stroke="#291507" stroke-width="3.5"/>
      <circle cx="92" cy="44" r="8" fill="#78350f" stroke="#291507" stroke-width="3.5"/>
      <!-- Body/Head -->
      <path d="M26 98 C24 44, 38 24, 60 24 C82 24, 96 44, 94 98 Z" fill="#92400e" stroke="#291507" stroke-width="4" stroke-linejoin="round"/>
      <!-- Cream muzzle & belly -->
      <ellipse cx="60" cy="68" rx="24" ry="26" fill="#fef3c7"/>
      <!-- Eyes & Nose -->
      <circle cx="46" cy="46" r="4.5" fill="#1c1917"/>
      <circle cx="74" cy="46" r="4.5" fill="#1c1917"/>
      <ellipse cx="60" cy="54" rx="7" ry="4.5" fill="#1c1917"/>
      <!-- Cute fish held in paws -->
      <ellipse cx="60" cy="82" rx="18" ry="9" fill="#38bdf8" stroke="#0369a1" stroke-width="3"/>
      <polygon points="76,82 88,74 88,90" fill="#38bdf8" stroke="#0369a1" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="50" cy="80" r="2" fill="#0f172a"/>
    </svg>`,
  },
  {
    id: 'good-morning',
    name: 'Good Morning Towel',
    category: 'icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <g transform="rotate(4 60 60)">
        <rect x="14" y="24" width="92" height="72" rx="6" fill="#fffbeb" stroke="#991b1b" stroke-width="3.5"/>
        <line x1="18" y1="34" x2="102" y2="34" stroke="#dc2626" stroke-width="3"/>
        <line x1="18" y1="86" x2="102" y2="86" stroke="#dc2626" stroke-width="3"/>
        <text x="60" y="55" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="11.5" font-weight="900" fill="#dc2626">GOOD</text>
        <text x="60" y="70" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="11.5" font-weight="900" fill="#dc2626">MORNING</text>
        <text x="60" y="82" text-anchor="middle" font-family="Courier New, monospace" font-size="8.5" font-weight="700" fill="#991b1b">SINGAPORE 96</text>
      </g>
    </svg>`,
  },
  {
    id: 'ezlink-beep',
    name: 'EZ-Link Low Value',
    category: 'icons',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <g transform="rotate(-5 60 60)">
        <rect x="10" y="30" width="100" height="62" rx="10" fill="#06b6d4" stroke="#0f172a" stroke-width="4"/>
        <path d="M10 66 Q58 44 110 72 L110 82 Q110 92 100 92 L20 92 Q10 92 10 82 Z" fill="#ec4899"/>
        <rect x="20" y="42" width="18" height="14" rx="3" fill="#fde047" stroke="#0f172a" stroke-width="2"/>
        <text x="64" y="53" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="10" font-weight="900" fill="#ffffff">BEEP! BEEP!</text>
        <text x="60" y="81" text-anchor="middle" font-family="Courier New, monospace" font-size="10.5" font-weight="900" fill="#fef08a">BAL: $0.12</text>
      </g>
    </svg>`,
  },

  // === SINGLISH & Y2K ===
  {
    id: 'shiok-ah',
    name: 'SHIOK AH!',
    category: 'singlish',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <polygon points="60,6 73,28 99,16 92,43 116,54 95,72 108,97 80,94 69,116 52,96 24,106 32,78 8,66 30,48 18,22 46,29" fill="#fde047" stroke="#0f172a" stroke-width="4" stroke-linejoin="round"/>
      <text x="60" y="58" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="15" font-weight="900" fill="#e11d48">SHIOK</text>
      <text x="60" y="76" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="15" font-weight="900" fill="#0f172a">AH!!</text>
    </svg>`,
  },
  {
    id: 'alamak',
    name: 'ALAMAK!',
    category: 'singlish',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <path d="M14 54 C14 26, 36 18, 62 18 C88 18, 108 28, 108 54 C108 78, 88 88, 64 88 L40 106 L44 86 C24 82, 14 70, 14 54 Z" fill="#ff3b7f" stroke="#ffffff" stroke-width="4" stroke-linejoin="round"/>
      <text x="61" y="60" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="14.5" font-weight="900" fill="#ffffff">ALAMAK!</text>
    </svg>`,
  },
  {
    id: 'swee-lah',
    name: 'SWEE LAH ★',
    category: 'singlish',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="y2kChrome" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f472b6"/>
          <stop offset="50%" stop-color="#c084fc"/>
          <stop offset="100%" stop-color="#38bdf8"/>
        </linearGradient>
      </defs>
      <rect x="8" y="36" width="104" height="48" rx="24" fill="url(#y2kChrome)" stroke="#ffffff" stroke-width="4"/>
      <rect x="13" y="41" width="94" height="38" rx="19" fill="none" stroke="#0f172a" stroke-width="2.5"/>
      <text x="60" y="65" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="13" font-weight="900" fill="#0f172a">★ SWEE LAH ★</text>
    </svg>`,
  },
  {
    id: 'steady',
    name: 'STEADY POM PI PI',
    category: 'singlish',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <g transform="rotate(-6 60 60)">
        <rect x="8" y="32" width="104" height="56" rx="12" fill="#10b981" stroke="#064e3b" stroke-width="4"/>
        <rect x="14" y="38" width="92" height="44" rx="8" fill="#d1fae5"/>
        <text x="60" y="57" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="13" font-weight="900" fill="#065f46">STEADY</text>
        <text x="60" y="73" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="10.5" font-weight="900" fill="#ea580c">POM PI PI</text>
      </g>
    </svg>`,
  },
  {
    id: 'walao-eh',
    name: 'WALAO.EXE',
    category: 'singlish',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <!-- Retro Win98 / Y2K alert -->
      <rect x="10" y="24" width="100" height="72" rx="4" fill="#e2e8f0" stroke="#0f172a" stroke-width="3.5"/>
      <rect x="14" y="28" width="92" height="16" fill="#7c3aed"/>
      <text x="20" y="39.5" font-family="Courier New, monospace" font-size="9.5" font-weight="900" fill="#ffffff">walao_eh.exe</text>
      <rect x="92" y="30" width="11" height="11" fill="#f43f5e"/>
      <text x="97.5" y="39" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" font-weight="900" fill="#ffffff">×</text>
      <text x="60" y="64" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="13" font-weight="900" fill="#0f172a">WALAO EH!</text>
      <rect x="40" y="73" width="40" height="15" rx="2" fill="#cbd5e1" stroke="#0f172a" stroke-width="2"/>
      <text x="60" y="83.5" text-anchor="middle" font-family="Courier New, monospace" font-size="9.5" font-weight="900" fill="#0f172a">CAN!</text>
    </svg>`,
  },
];
