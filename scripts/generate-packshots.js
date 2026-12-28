'use strict';

const fs = require('fs');
const path = require('path');
const { PRODUCTS } = require('../server/db/seed-data');
const { escapeXml } = require('../server/utils/text');

const ROOT = path.resolve(__dirname, '..');
const IMG_DIR = path.join(ROOT, 'assets', 'images');
const ART_DIR = path.join(IMG_DIR, 'articles');

function renderPackshotSvg(p) {
  const defaultVariant = p.variants.find((v) => v.is_default) || p.variants[0];
  const shortName = escapeXml(p.short_code || p.name);
  const conc = escapeXml(p.concentration || '');
  const vol = escapeXml(defaultVariant ? defaultVariant.volume_label : '');
  const activeShort = escapeXml(p.active_ingredient.split('+')[0].split('(')[0].trim().slice(0, 26));
  const reg = escapeXml(p.reg_number || '');
  const catName =
    p.category_slug === 'insecticide'
      ? 'THUỐC TRỪ SÂU'
      : p.category_slug === 'fungicide'
      ? 'THUỐC TRỪ BỆNH'
      : p.category_slug === 'herbicide'
      ? 'THUỐC TRỪ CỎ'
      : 'PHÂN BÓN LÁ & SINH HỌC';

  const primary = p.primary_color || '#14452F';
  const secondary = p.secondary_color || '#2F6F4E';
  const cap = p.cap_color || '#D97706';
  const band = p.safety_band || '#16A34A';

  let artwork = '';
  if (p.package_style === 'pouch-foil') {
    artwork = `
      <rect x="112" y="54" width="256" height="390" rx="14" fill="url(#foil)" stroke="#0E3323" stroke-opacity="0.2" stroke-width="2"/>
      <line x1="112" y1="80" x2="368" y2="80" stroke="#FFFFFF" stroke-opacity="0.32" stroke-width="2" stroke-dasharray="8 6"/>
      <path d="M112 72 L124 80 L112 88 Z M368 72 L356 80 L368 88 Z" fill="#FFFFFF" fill-opacity="0.75"/>
      <path d="M118 96 L250 96 L154 432 L118 432 Z" fill="#FFFFFF" fill-opacity="0.08"/>
      <rect x="132" y="106" width="216" height="310" rx="10" fill="#FFFFFF"/>
      <path d="M132 116 C132 110 136 106 142 106 H338 C344 106 348 110 348 116 V154 H132 Z" fill="${primary}"/>
      <circle cx="164" cy="130" r="13" fill="#D97706"/>
      <path d="M158 133 C161 124 168 124 170 131 C165 135 161 135 158 133 Z" fill="#14452F"/>
      <text x="188" y="135" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF" letter-spacing="1.2">MKPC · MINH KHAI</text>
      <rect x="154" y="170" width="172" height="28" rx="4" fill="#F8F9F7" stroke="#DCE3DE"/>
      <text x="240" y="189" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="12" font-weight="700" fill="${primary}">${catName}</text>
      <text x="240" y="242" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="29" font-weight="800" fill="#14452F">${shortName}</text>
      <rect x="174" y="256" width="132" height="32" rx="4" fill="#D97706"/>
      <text x="240" y="278" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="17" font-weight="700" fill="#FFFFFF">${conc}</text>
      <text x="240" y="315" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="12" fill="#475569">Hoạt chất chính</text>
      <text x="240" y="335" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#1E293B">${activeShort}</text>
      <line x1="164" y1="354" x2="316" y2="354" stroke="#DCE3DE"/>
      <text x="240" y="378" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="16" font-weight="700" fill="#14452F">KLT: ${vol}</text>
      <text x="240" y="395" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#475569">${reg}</text>
      <path d="M132 404 H348 V408 C348 413 344 416 338 416 H142 C136 416 132 413 132 408 Z" fill="${band}"/>
    `;
  } else if (p.package_style === 'bottle-handle') {
    artwork = `
      <rect x="172" y="42" width="76" height="34" rx="6" fill="url(#capGrad)" stroke="#0E3323" stroke-opacity="0.22" stroke-width="1.5"/>
      <line x1="186" y1="47" x2="186" y2="71" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3"/>
      <line x1="202" y1="47" x2="202" y2="71" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3"/>
      <line x1="218" y1="47" x2="218" y2="71" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3"/>
      <line x1="234" y1="47" x2="234" y2="71" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3"/>
      <rect x="180" y="76" width="60" height="18" fill="#CBD5E1"/>
      <path d="M122 126 C122 102 142 94 166 94 H304 C332 94 354 110 354 138 V418 C354 436 340 448 322 448 H152 C134 448 122 436 122 418 Z" fill="url(#bodyGrad)" stroke="#94A3B8" stroke-opacity="0.55" stroke-width="2"/>
      <path d="M300 132 C318 132 328 142 328 160 V242 C328 260 318 270 300 270 C288 270 282 260 282 242 V160 C282 142 288 132 300 132 Z" fill="#F8F9F7" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="134" y="148" width="136" height="270" rx="8" fill="#FFFFFF" stroke="#DCE3DE" stroke-width="1.5"/>
      <rect x="134" y="148" width="136" height="44" rx="8" fill="${primary}"/>
      <text x="202" y="176" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF" letter-spacing="1">MKPC CORP</text>
      <text x="202" y="216" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="10.5" font-weight="700" fill="${secondary}">${catName}</text>
      <text x="202" y="254" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="19" font-weight="800" fill="#14452F">${shortName}</text>
      <rect x="150" y="268" width="104" height="28" rx="4" fill="#D97706"/>
      <text x="202" y="287" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="14" font-weight="700" fill="#FFFFFF">${conc}</text>
      <line x1="150" y1="316" x2="254" y2="316" stroke="#DCE3DE"/>
      <text x="202" y="340" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="11" font-weight="600" fill="#475569">${activeShort.slice(0, 18)}</text>
      <text x="202" y="372" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="19" font-weight="800" fill="#14452F">${vol}</text>
      <text x="202" y="390" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#475569">${reg}</text>
      <rect x="134" y="402" width="136" height="16" rx="2" fill="${band}"/>
    `;
  } else if (p.package_style === 'box-sachet') {
    artwork = `
      <rect x="108" y="76" width="166" height="368" rx="8" fill="${primary}" stroke="#0E3323" stroke-opacity="0.25" stroke-width="2"/>
      <path d="M274 76 L300 94 V430 L274 444 Z" fill="${secondary}"/>
      <rect x="122" y="102" width="138" height="314" rx="6" fill="#FFFFFF"/>
      <rect x="122" y="102" width="138" height="44" rx="6" fill="${primary}"/>
      <text x="191" y="129" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="13" font-weight="700" fill="#FDE68A" letter-spacing="0.8">MKPC PREMIUM</text>
      <text x="191" y="182" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="22" font-weight="800" fill="#14452F">${shortName}</text>
      <text x="191" y="208" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="13" font-weight="700" fill="${primary}">${conc}</text>
      <circle cx="191" cy="272" r="42" fill="#EBF2EE"/>
      <path d="M191 242 C205 258 212 271 212 281 C212 293 202.5 302 191 302 C179.5 302 170 293 170 281 C170 271 177 258 191 242 Z" fill="${primary}"/>
      <text x="191" y="346" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="15" font-weight="700" fill="#14452F">${vol}</text>
      <text x="191" y="366" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#475569">${reg}</text>
      <rect x="122" y="398" width="138" height="18" rx="2" fill="${band}"/>
      <rect x="282" y="160" width="46" height="24" rx="4" fill="url(#capGrad)"/>
      <path d="M254 218 C254 196 270 188 286 188 H326 C342 188 358 196 358 218 V430 C358 440 350 446 340 446 H272 C262 446 254 440 254 430 Z" fill="url(#bodyGrad)" stroke="#CBD5E1" stroke-width="2"/>
      <rect x="262" y="236" width="88" height="182" rx="6" fill="#FFFFFF" stroke="#DCE3DE"/>
      <rect x="262" y="236" width="88" height="26" rx="6" fill="${primary}"/>
      <text x="306" y="294" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="14" font-weight="800" fill="#14452F">${shortName}</text>
      <rect x="272" y="308" width="68" height="24" rx="4" fill="#D97706"/>
      <text x="306" y="325" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="12" font-weight="700" fill="#FFFFFF">${vol}</text>
      <rect x="262" y="402" width="88" height="16" rx="2" fill="${band}"/>
    `;
  } else {
    artwork = `
      <rect x="186" y="40" width="108" height="44" rx="8" fill="url(#capGrad)" stroke="#0E3323" stroke-opacity="0.22" stroke-width="1.5"/>
      <line x1="204" y1="46" x2="204" y2="78" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="3"/>
      <line x1="222" y1="46" x2="222" y2="78" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="3"/>
      <line x1="240" y1="46" x2="240" y2="78" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="3"/>
      <line x1="258" y1="46" x2="258" y2="78" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="3"/>
      <line x1="276" y1="46" x2="276" y2="78" stroke="#FFFFFF" stroke-opacity="0.38" stroke-width="3"/>
      <rect x="194" y="84" width="92" height="22" fill="#CBD5E1"/>
      <path d="M136 154 C136 120 166 106 194 106 H286 C314 106 344 120 344 154 V420 C344 436 332 448 316 448 H164 C148 448 136 436 136 420 Z" fill="url(#bodyGrad)" stroke="#94A3B8" stroke-opacity="0.55" stroke-width="2"/>
      <rect x="146" y="166" width="188" height="252" rx="8" fill="#FFFFFF" stroke="#DCE3DE" stroke-width="1.5"/>
      <rect x="146" y="166" width="188" height="48" rx="8" fill="${primary}"/>
      <circle cx="174" cy="190" r="11" fill="#D97706"/>
      <path d="M169 192 C172 184 178 184 180 191 C176 194 172 194 169 192 Z" fill="#14452F"/>
      <text x="194" y="195" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF" letter-spacing="0.8">MKPC · BVTV</text>
      <rect x="166" y="226" width="148" height="26" rx="4" fill="#F8F9F7" stroke="#DCE3DE"/>
      <text x="240" y="244" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="11.5" font-weight="700" fill="${primary}">${catName}</text>
      <text x="240" y="286" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="27" font-weight="800" fill="#14452F">${shortName}</text>
      <rect x="176" y="300" width="128" height="32" rx="4" fill="#D97706"/>
      <text x="240" y="322" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" fill="#FFFFFF">${conc}</text>
      <text x="240" y="356" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="12.5" font-weight="600" fill="#475569">${activeShort}</text>
      <text x="240" y="380" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="15" font-weight="800" fill="#14452F">Thể tích: ${vol}</text>
      <text x="240" y="396" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" fill="#475569">${reg}</text>
      <rect x="146" y="402" width="188" height="16" rx="2" fill="${band}"/>
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 480" width="480" height="480" role="img" aria-label="${escapeXml(p.name)}">
  <defs>
    <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#E5ECE8"/>
      <stop offset="22%" stop-color="#FFFFFF"/>
      <stop offset="74%" stop-color="#F2F6F4"/>
      <stop offset="100%" stop-color="#CFDCD6"/>
    </linearGradient>
    <linearGradient id="foil" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${primary}"/>
      <stop offset="55%" stop-color="${secondary}"/>
      <stop offset="100%" stop-color="${primary}"/>
    </linearGradient>
    <linearGradient id="capGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${cap}"/>
      <stop offset="40%" stop-color="${cap}" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="${cap}"/>
    </linearGradient>
  </defs>
  <rect width="480" height="480" fill="#F8F9F7"/>
  <rect x="16" y="16" width="448" height="448" fill="none" stroke="#DCE3DE" stroke-width="1"/>
  <ellipse cx="240" cy="450" rx="122" ry="12" fill="#14452F" fill-opacity="0.1"/>
  ${artwork}
</svg>
`;
}

function renderArticleCoverSvg({ bg, accent, title, subtitle, motif }) {
  let motifSvg = '';
  if (motif === 'orchard') {
    motifSvg = `
      <circle cx="620" cy="210" r="105" fill="#FFFFFF" fill-opacity="0.08"/>
      <circle cx="620" cy="210" r="68" fill="#D97706" fill-opacity="0.22"/>
      <path d="M560 310 C560 220 620 180 680 180 C680 265 620 310 560 310 Z" fill="#FFFFFF" fill-opacity="0.9"/>
      <path d="M570 302 C600 250 632 220 668 194" stroke="${bg}" stroke-width="5" stroke-linecap="round" fill="none"/>
      <circle cx="672" cy="292" r="24" fill="#D97706"/>
      <circle cx="716" cy="262" r="16" fill="#F59E0B"/>
    `;
  } else if (motif === 'safety') {
    motifSvg = `
      <rect x="525" y="110" width="190" height="220" rx="14" fill="#FFFFFF" fill-opacity="0.12" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="2"/>
      <path d="M620 140 L678 164 V216 C678 258 652 288 620 302 C588 288 562 258 562 216 V164 Z" fill="#FFFFFF" fill-opacity="0.92"/>
      <path d="M598 220 L614 236 L646 198" stroke="${bg}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <rect x="546" y="346" width="44" height="12" rx="2" fill="#16A34A"/>
      <rect x="598" y="346" width="44" height="12" rx="2" fill="#2563EB"/>
      <rect x="650" y="346" width="44" height="12" rx="2" fill="#EAB308"/>
    `;
  } else if (motif === 'herbicide') {
    motifSvg = `
      <path d="M520 330 Q570 210 610 115" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" fill="none" stroke-opacity="0.85"/>
      <path d="M575 330 Q625 220 675 140" stroke="#FDE68A" stroke-width="8" stroke-linecap="round" fill="none"/>
      <path d="M620 330 Q680 250 725 185" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round" fill="none" stroke-opacity="0.65"/>
      <rect x="500" y="330" width="240" height="16" rx="4" fill="#D97706"/>
    `;
  } else if (motif === 'foliar') {
    motifSvg = `
      <path d="M620 120 C670 185 692 225 692 262 C692 302 660 332 620 332 C580 332 548 302 548 262 C548 225 570 185 620 120 Z" fill="#FFFFFF" fill-opacity="0.9"/>
      <path d="M620 198 C646 232 656 254 656 270 C656 290 640 306 620 306 C600 306 584 290 584 270 C584 254 594 232 620 198 Z" fill="#D97706"/>
    `;
  } else {
    motifSvg = `
      <circle cx="620" cy="225" r="95" fill="none" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="10"/>
      <path d="M620 130 A95 95 0 0 1 710 255" fill="none" stroke="#D97706" stroke-width="12" stroke-linecap="round"/>
      <path d="M555 290 A95 95 0 0 1 565 148" fill="none" stroke="#86EFAC" stroke-width="12" stroke-linecap="round"/>
      <text x="620" y="232" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="24" font-weight="700" fill="#FFFFFF">IRAC/FRAC</text>
    `;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450" role="img" aria-label="${escapeXml(title)}">
  <rect width="800" height="450" fill="${bg}"/>
  <rect x="0" y="0" width="800" height="8" fill="${accent}"/>
  <g opacity="0.08" stroke="#FFFFFF" stroke-width="1">
    <line x1="0" y1="90" x2="800" y2="90"/>
    <line x1="0" y1="180" x2="800" y2="180"/>
    <line x1="0" y1="270" x2="800" y2="270"/>
    <line x1="0" y1="360" x2="800" y2="360"/>
    <line x1="160" y1="0" x2="160" y2="450"/>
    <line x1="320" y1="0" x2="320" y2="450"/>
    <line x1="480" y1="0" x2="480" y2="450"/>
  </g>
  ${motifSvg}
  <rect x="52" y="108" width="128" height="28" rx="3" fill="${accent}"/>
  <text x="116" y="127" text-anchor="middle" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF">MINH KHAI BVTV</text>
  <text x="52" y="188" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="30" font-weight="700" fill="#FFFFFF">${escapeXml(title)}</text>
  <text x="52" y="232" font-family="Be Vietnam Pro, Arial, sans-serif" font-size="19" font-weight="500" fill="#E2E8F0">${escapeXml(subtitle)}</text>
  <line x1="52" y1="316" x2="412" y2="316" stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="1.5"/>
  <text x="52" y="352" font-family="JetBrains Mono, monospace" font-size="13" fill="#CBD5E1">baovethucvatminhkhai.com · Cẩm nang kỹ thuật</text>
</svg>
`;
}

function generateAllAssets() {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  fs.mkdirSync(ART_DIR, { recursive: true });

  for (const p of PRODUCTS) {
    const outPath = path.join(IMG_DIR, `${p.slug}.svg`);
    fs.writeFileSync(outPath, renderPackshotSvg(p), 'utf8');
  }

  const covers = [
    { file: 'article-fruit-orchard.svg', bg: '#14452F', accent: '#D97706', title: 'Cây ăn trái & Tây Nguyên', subtitle: 'Quản lý nhện đỏ, bọ trĩ, rệp sáp mùa nắng', motif: 'orchard' },
    { file: 'article-safe-spraying.svg', bg: '#0E3323', accent: '#D97706', title: 'An toàn BVTV & 4 Đúng', subtitle: 'Đọc vạch màu GHS & trang bị PPE chuẩn', motif: 'safety' },
    { file: 'article-herbicide.svg', bg: '#1E3A2F', accent: '#D97706', title: 'Trừ cỏ tiền nảy mầm lúa', subtitle: 'Giữ độ ẩm mặt bùn & bảo vệ mầm lúa sạ', motif: 'herbicide' },
    { file: 'article-foliar.svg', bg: '#14452F', accent: '#15803D', title: 'Phục hồi rễ Trichoderma', subtitle: 'Kết hợp Humic cải tạo đất sau thu hoạch', motif: 'foliar' },
    { file: 'article-resistance.svg', bg: '#1E293B', accent: '#D97706', title: 'Xoay vòng IRAC / FRAC', subtitle: 'Phòng chống kháng thuốc trên rau VietGAP', motif: 'resistance' },
  ];

  for (const c of covers) {
    fs.writeFileSync(path.join(ART_DIR, c.file), renderArticleCoverSvg(c), 'utf8');
  }

  // Fallback placeholder image used if a real photo is missing
  const fallbackSvg = renderPackshotSvg({
    name: 'Sản phẩm Minh Khai',
    short_code: 'MINH KHAI',
    concentration: 'BVTV',
    category_slug: 'fungicide',
    active_ingredient: 'Chính hãng MKPC',
    reg_number: 'baovethucvatminhkhai.com',
    safety_band: '#14452F',
    package_style: 'bottle-cyl',
    primary_color: '#14452F',
    secondary_color: '#2F6F4E',
    cap_color: '#D97706',
    variants: [{ volume_label: 'MKPC', is_default: 1 }],
  });
  fs.writeFileSync(path.join(IMG_DIR, 'fallback-product.svg'), fallbackSvg, 'utf8');

  console.log(`Generated ${PRODUCTS.length} product packshots + ${covers.length} article covers + fallback-product.svg`);
}

if (require.main === module) {
  generateAllAssets();
}

module.exports = { generateAllAssets };
