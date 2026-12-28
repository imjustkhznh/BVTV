/**
 * Component dựng hình minh họa bao bì/nhãn sản phẩm BVTV bằng SVG
 * Gồm 4 kiểu dáng chuẩn ngành: Chai tròn HDPE, Can tay cầm 1L, Túi nhôm hàn biên, Chai cổ nghiêng/Hộp đặc thù.
 */
window.MK = window.MK || {};

window.MK.PackagingSvg = {
  render(product, options = {}) {
    const size = options.size || 'card'; // 'card' | 'detail' | 'hero'
    const width = size === 'detail' ? 280 : size === 'hero' ? 240 : 180;
    const height = size === 'detail' ? 320 : size === 'hero' ? 275 : 210;
    const { escapeHtml } = window.MK.utils;
    const uid = `mk-${product.id}-${size}`;
    const c = product.packageColors;

    const shortName = escapeHtml(product.shortCode || product.name);
    const conc = escapeHtml(product.concentration || '');
    const cat = escapeHtml(product.categoryLabel);
    const vol = escapeHtml(product.volumeLabel);
    const activeShort = escapeHtml(product.activeIngredient.split('+')[0].split('(')[0].trim());
    const ariaText = escapeHtml(`Bao bì sản phẩm ${product.name} (${product.volumeLabel}) - ${product.categoryLabel}`);

    const defs = `
      <defs>
        <linearGradient id="${uid}-body" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#E8EEEC"/>
          <stop offset="22%" stop-color="#FFFFFF"/>
          <stop offset="72%" stop-color="#F1F5F3"/>
          <stop offset="100%" stop-color="#D4DFDB"/>
        </linearGradient>
        <linearGradient id="${uid}-foil" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${c.primary}"/>
          <stop offset="55%" stop-color="${c.secondary}"/>
          <stop offset="100%" stop-color="${c.primary}"/>
        </linearGradient>
        <linearGradient id="${uid}-cap" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${c.cap}"/>
          <stop offset="35%" stop-color="${c.cap}" stop-opacity="0.82"/>
          <stop offset="100%" stop-color="${c.cap}"/>
        </linearGradient>
        <filter id="${uid}-shadow" x="-15%" y="-10%" width="130%" height="130%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#0F3D2E" flood-opacity="0.12"/>
        </filter>
      </defs>
    `;

    let artwork = '';

    if (product.packageStyle === 'pouch-foil') {
      // Túi nhôm đứng hàn biên (WG / WP / Phân bón lá tinh thể)
      artwork = `
        <g filter="url(#${uid}-shadow)">
          <!-- Mép hàn trên & rãnh xé -->
          <rect x="44" y="22" width="132" height="202" rx="10" fill="url(#${uid}-foil)" stroke="#0F3D2E" stroke-opacity="0.18" stroke-width="1.5"/>
          <path d="M44 36 H176" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5" stroke-dasharray="4 3"/>
          <path d="M44 32 L50 36 L44 40 Z" fill="#FFFFFF" fill-opacity="0.8"/>
          <path d="M176 32 L170 36 L176 40 Z" fill="#FFFFFF" fill-opacity="0.8"/>
          <!-- Ánh kim loại chéo nhẹ -->
          <path d="M48 44 L118 44 L66 218 L48 218 Z" fill="#FFFFFF" fill-opacity="0.09"/>

          <!-- Khung nhãn trung tâm -->
          <rect x="54" y="50" width="112" height="156" rx="8" fill="${c.labelBg}"/>
          <!-- Dải màu thương hiệu trên nhãn -->
          <path d="M54 58 C54 53.5 57.5 50 62 50 H158 C162.5 50 166 53.5 166 58 V76 H54 Z" fill="${c.primary}"/>
          <circle cx="70" cy="63" r="7" fill="#E3A92F"/>
          <path d="M67 64 C69 60 72 60 73 63 C70 65 68 65 67 64 Z" fill="#0F3D2E"/>
          <text x="82" y="66" font-family="Be Vietnam Pro, sans-serif" font-size="9" font-weight="700" fill="#FFFFFF" letter-spacing="0.8">MKPC · MINH KHAI</text>

          <!-- Phân loại thuốc -->
          <rect x="64" y="84" width="92" height="16" rx="8" fill="${c.secondary}" fill-opacity="0.14"/>
          <text x="110" y="95" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8" font-weight="700" fill="${c.primary}">${cat.toUpperCase()}</text>

          <!-- Tên sản phẩm & nồng độ -->
          <text x="110" y="118" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="14" font-weight="800" fill="#0F3D2E">${shortName}</text>
          <rect x="78" y="124" width="64" height="18" rx="4" fill="#E3A92F"/>
          <text x="110" y="136.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#0F3D2E">${conc}</text>

          <!-- Hoạt chất -->
          <text x="110" y="156" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="7.5" font-weight="600" fill="#475A52">Hoạt chất chính:</text>
          <text x="110" y="167" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8" font-weight="700" fill="#10241C">${activeShort.slice(0, 22)}</text>

          <!-- Khối lượng tịnh -->
          <text x="110" y="185" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9.5" font-weight="700" fill="#0F3D2E">KLT: ${vol}</text>

          <!-- Vạch cảnh báo GHS chuẩn nhãn BVTV -->
          <path d="M54 196 H166 V198 C166 202.5 162.5 206 158 206 H62 C57.5 206 54 202.5 54 198 Z" fill="${c.safetyBand}"/>
        </g>
      `;
    } else if (product.packageStyle === 'bottle-handle') {
      // Can 1 Lít có quai cầm công nghiệp
      artwork = `
        <g filter="url(#${uid}-shadow)">
          <!-- Nắp can có gân -->
          <rect x="82" y="18" width="38" height="16" rx="4" fill="url(#${uid}-cap)" stroke="#0F3D2E" stroke-opacity="0.2"/>
          <line x1="88" y1="20" x2="88" y2="32" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="95" y1="20" x2="95" y2="32" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="102" y1="20" x2="102" y2="32" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="109" y1="20" x2="109" y2="32" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <!-- Cổ can -->
          <rect x="85" y="34" width="32" height="9" fill="#CBD5E1"/>

          <!-- Thân can + tay cầm -->
          <path d="M56 58 C56 46 66 42 78 42 H144 C158 42 168 50 168 64 V212 C168 220 162 226 154 226 H68 C60 226 56 220 56 212 Z" fill="url(#${uid}-body)" stroke="#94A3B8" stroke-opacity="0.45" stroke-width="1.5"/>
          <!-- Khe tay cầm rỗng -->
          <path d="M142 62 C150 62 155 67 155 75 V116 C155 124 150 129 142 129 C137 129 134 124 134 116 V75 C134 67 137 62 142 62 Z" fill="#F6F8F7" stroke="#CBD5E1" stroke-width="1.5"/>

          <!-- Nhãn mặt trước can -->
          <rect x="61" y="70" width="68" height="138" rx="6" fill="${c.labelBg}" stroke="#DCE4E0"/>
          <rect x="61" y="70" width="68" height="22" rx="6" fill="${c.primary}"/>
          <text x="95" y="84" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8" font-weight="700" fill="#FFFFFF">MKPC CORP</text>

          <text x="95" y="106" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="6.8" font-weight="700" fill="${c.secondary}">${cat.toUpperCase()}</text>
          <text x="95" y="123" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9.5" font-weight="800" fill="#0F3D2E">${shortName}</text>
          <rect x="70" y="130" width="50" height="15" rx="3" fill="#E3A92F"/>
          <text x="95" y="140.5" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" font-weight="700" fill="#0F3D2E">${conc}</text>

          <line x1="70" y1="154" x2="120" y2="154" stroke="#E2E8F0"/>
          <text x="95" y="167" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="7" fill="#475A52">${activeShort.slice(0, 15)}</text>
          <text x="95" y="185" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="10" font-weight="800" fill="#0F3D2E">${vol}</text>

          <!-- Vạch GHS -->
          <rect x="61" y="198" width="68" height="10" rx="2" fill="${c.safetyBand}"/>
        </g>
      `;
    } else if (product.packageStyle === 'box-sachet') {
      // Hộp giấy + chai dinh dưỡng cao cấp (Phân bón lá huyền phù sữa)
      artwork = `
        <g filter="url(#${uid}-shadow)">
          <!-- Hộp carton đứng phía sau -->
          <rect x="46" y="34" width="84" height="190" rx="6" fill="${c.primary}" stroke="#0F3D2E" stroke-opacity="0.25"/>
          <path d="M130 34 L144 44 V216 L130 224 Z" fill="${c.secondary}" fill-opacity="0.85"/>
          <rect x="54" y="48" width="68" height="156" rx="4" fill="#FFFFFF"/>
          <rect x="54" y="48" width="68" height="22" rx="4" fill="${c.primary}"/>
          <text x="88" y="62" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8" font-weight="700" fill="#E3A92F">MKPC PREMIUM</text>
          <text x="88" y="88" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="11" font-weight="800" fill="#0F3D2E">${shortName}</text>
          <text x="88" y="102" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8" font-weight="700" fill="${c.primary}">${conc}</text>
          <circle cx="88" cy="134" r="20" fill="${c.secondary}" fill-opacity="0.14"/>
          <path d="M88 120 C95 128 98 134 98 139 C98 145 93.5 149 88 149 C82.5 149 78 145 78 139 C78 134 81 128 88 120 Z" fill="${c.primary}"/>
          <text x="88" y="174" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8.5" font-weight="700" fill="#0F3D2E">${vol}</text>
          <rect x="54" y="194" width="68" height="10" rx="2" fill="${c.safetyBand}"/>

          <!-- Chai nhỏ đứng phía trước bên phải -->
          <rect x="134" y="74" width="24" height="13" rx="3" fill="url(#${uid}-cap)"/>
          <path d="M120 104 C120 93 128 89 135 89 H157 C164 89 172 93 172 104 V216 C172 221 168 224 163 224 H129 C124 224 120 221 120 216 Z" fill="url(#${uid}-body)" stroke="#CBD5E1" stroke-width="1.2"/>
          <rect x="124" y="114" width="44" height="92" rx="4" fill="#FFFFFF" stroke="#E2E8F0"/>
          <rect x="124" y="114" width="44" height="14" rx="4" fill="${c.primary}"/>
          <text x="146" y="144" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="8" font-weight="800" fill="#0F3D2E">${shortName}</text>
          <rect x="129" y="150" width="34" height="12" rx="3" fill="#E3A92F"/>
          <text x="146" y="159" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" font-weight="700" fill="#0F3D2E">${vol}</text>
          <rect x="124" y="198" width="44" height="8" rx="2" fill="${c.safetyBand}"/>
        </g>
      `;
    } else {
      // Chai tròn HDPE nắp đong tiêu chuẩn (EC / SC / SL)
      artwork = `
        <g filter="url(#${uid}-shadow)">
          <!-- Nắp đong có khía -->
          <rect x="84" y="18" width="52" height="22" rx="5" fill="url(#${uid}-cap)" stroke="#0F3D2E" stroke-opacity="0.22"/>
          <line x1="92" y1="21" x2="92" y2="37" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="100" y1="21" x2="100" y2="37" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="110" y1="21" x2="110" y2="37" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="120" y1="21" x2="120" y2="37" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <line x1="128" y1="21" x2="128" y2="37" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.5"/>
          <!-- Cổ chai -->
          <rect x="88" y="40" width="44" height="11" fill="#CBD5E1"/>

          <!-- Thân chai HDPE -->
          <path d="M58 76 C58 58 74 51 88 51 H132 C146 51 162 58 162 76 V212 C162 220 156 226 148 226 H72 C64 226 58 220 58 212 Z" fill="url(#${uid}-body)" stroke="#94A3B8" stroke-opacity="0.45" stroke-width="1.5"/>

          <!-- Nhãn bao quanh thân chai -->
          <rect x="62" y="82" width="96" height="126" rx="5" fill="${c.labelBg}" stroke="#DCE4E0"/>
          <!-- Đầu nhãn màu thương hiệu -->
          <rect x="62" y="82" width="96" height="24" rx="5" fill="${c.primary}"/>
          <circle cx="75" cy="94" r="6" fill="#E3A92F"/>
          <path d="M72.5 95 C74 91.5 76.5 91.5 77.5 94 C75.5 95.5 73.5 95.5 72.5 95 Z" fill="#0F3D2E"/>
          <text x="86" y="97" font-family="Be Vietnam Pro, sans-serif" font-size="8.5" font-weight="700" fill="#FFFFFF" letter-spacing="0.6">MKPC · BVTV</text>

          <!-- Nhóm thuốc -->
          <rect x="72" y="112" width="76" height="14" rx="7" fill="${c.secondary}" fill-opacity="0.14"/>
          <text x="110" y="121.5" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="7.5" font-weight="700" fill="${c.primary}">${cat.toUpperCase()}</text>

          <!-- Tên thương mại & hàm lượng -->
          <text x="110" y="141" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="14" font-weight="800" fill="#0F3D2E">${shortName}</text>
          <rect x="79" y="147" width="62" height="17" rx="4" fill="#E3A92F"/>
          <text x="110" y="159" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#0F3D2E">${conc}</text>

          <!-- Hoạt chất & thể tích -->
          <text x="110" y="177" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="7" font-weight="600" fill="#475A52">${activeShort.slice(0, 22)}</text>
          <text x="110" y="191" text-anchor="middle" font-family="Be Vietnam Pro, sans-serif" font-size="9" font-weight="800" fill="#0F3D2E">Thể tích thực: ${vol}</text>

          <!-- Vạch GHS chuẩn nhãn thuốc BVTV -->
          <rect x="62" y="198" width="96" height="10" rx="2" fill="${c.safetyBand}"/>
        </g>
      `;
    }

    const svgMarkup = `
      <svg
        width="${width}"
        height="${height}"
        viewBox="0 0 220 245"
        role="img"
        aria-label="${ariaText}"
        class="mx-auto select-none max-h-full w-auto"
      >
        ${defs}
        <!-- Đổ bóng nền tiếp đất -->
        <ellipse cx="110" cy="229" rx="58" ry="7" fill="#0F3D2E" fill-opacity="0.10"/>
        ${artwork}
      </svg>
    `;

    if (!product.image) {
      return svgMarkup;
    }

    const boxHeightClass = size === 'detail' ? 'h-[300px]' : size === 'hero' ? 'h-[265px]' : 'h-[205px]';

    return `
      <div class="relative w-full ${boxHeightClass} flex items-center justify-center">
        <img
          src="${escapeHtml(product.image)}"
          alt="${ariaText}"
          width="${width}"
          height="${height}"
          loading="${size === 'detail' ? 'eager' : 'lazy'}"
          decoding="async"
          class="absolute inset-0 m-auto max-h-full max-w-full object-contain rounded-xl opacity-0 transition-opacity duration-200"
          onload="this.classList.remove('opacity-0'); if (this.nextElementSibling) { this.nextElementSibling.classList.add('opacity-0', 'pointer-events-none'); }"
          onerror="this.remove();"
        />
        <div class="w-full h-full flex items-center justify-center transition-opacity duration-200">
          ${svgMarkup}
        </div>
      </div>
    `;
  },
};
