'use strict';

window.MKApp = window.MKApp || {};

(function initComponents(MK) {
  const { escapeHtml, formatVnd, safeImage } = MK;

  MK.renderHeader = function renderHeader(activeView) {
    const co = MK.company || {
      fullName: 'Công ty Cổ phần Thương mại Bảo Vệ Thực Vật Minh Khai',
      taxCode: '0102850285',
      hotline: '0988 376 325',
      hotlineRaw: '0988376325',
      workingHours: 'Thứ 2 – Thứ 7: 07:30 – 17:30',
      zaloUrl: 'https://zalo.me/0988376325',
    };

    const navItems = [
      { id: 'home', label: 'Trang chủ', href: '/' },
      { id: 'catalog', label: 'Sản phẩm', href: '/san-pham', match: ['catalog', 'product'] },
      { id: 'articles', label: 'Cẩm nang', href: '/cam-nang', match: ['articles', 'article-detail'] },
      { id: 'quote', label: 'Báo giá sỉ', href: '/bao-gia-si' },
      { id: 'order-lookup', label: 'Tra cứu đơn', href: '/tra-cuu-don-hang' },
      { id: 'about', label: 'Giới thiệu', href: '/gioi-thieu-dai-ly' },
    ];

    const isItemActive = (item) =>
      item.match ? item.match.includes(activeView) : activeView === item.id;

    return `
      <div class="topbar">
        <div class="container topbar-inner">
          <div class="flex items-center gap-2">
            <i data-lucide="shield-check" style="width:14px;height:14px;color:#FDE68A;" aria-hidden="true"></i>
            <span>${escapeHtml(co.fullName)} · MST: <strong class="tabular">${escapeHtml(co.taxCode)}</strong></span>
          </div>
          <div class="flex items-center gap-3 tabular">
            <a href="tel:${escapeHtml(co.hotlineRaw)}" class="font-semibold">Hotline: ${escapeHtml(co.hotline)}</a>
            <span class="hide-mobile" style="opacity:0.4;">|</span>
            <a href="/admin" style="color:#E2E8F0;">Quản trị</a>
          </div>
        </div>
      </div>

      <header class="site-header">
        <div class="container header-inner">
          <a href="/" class="brand-link" aria-label="Trang chủ Minh Khai BVTV">
            <svg class="brand-mark" viewBox="0 0 40 40" aria-hidden="true">
              <rect width="40" height="40" rx="5" fill="#14452F"/>
              <path d="M11 28C11 18 19 10 30 10C30 21 22 28 11 28Z" fill="#2F6F4E"/>
              <path d="M12 28C16 23 21 18 28 13" stroke="#D97706" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="27" cy="27" r="3" fill="#D97706"/>
            </svg>
            <div>
              <div class="brand-title">Minh Khai BVTV</div>
              <div class="brand-sub">baovethucvatminhkhai.com</div>
            </div>
          </a>

          <nav class="nav-desktop" aria-label="Điều hướng chính">
            ${navItems
              .map(
                (it) =>
                  `<a href="${it.href}" class="nav-link ${isItemActive(it) ? 'active' : ''}" ${
                    isItemActive(it) ? 'aria-current="page"' : ''
                  }>${escapeHtml(it.label)}</a>`
              )
              .join('')}
          </nav>

          <div class="header-actions">
            <a href="/bao-gia-si" class="btn btn-accent btn-sm header-quote-cta">
              <i data-lucide="file-text" style="width:15px;height:15px;" aria-hidden="true"></i>
              <span>Báo giá sỉ</span>
            </a>
            <a href="/gio-hang" class="cart-btn" aria-label="Mở giỏ hàng">
              <i data-lucide="shopping-cart" style="width:17px;height:17px;" aria-hidden="true"></i>
              <span class="hide-mobile">Giỏ hàng</span>
              <span id="mk-header-cart-count" class="cart-count tabular">${MK.cart.totalQty()}</span>
            </a>
            <button type="button" id="mk-mobile-menu-btn" class="mobile-menu-btn" aria-expanded="false" aria-controls="mk-mobile-drawer" aria-label="Mở menu điều hướng">
              <i data-lucide="menu" style="width:20px;height:20px;" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <div id="mk-mobile-drawer" class="mobile-drawer hidden">
          <nav class="mobile-drawer-links" aria-label="Điều hướng di động">
            ${navItems
              .map(
                (it) =>
                  `<a href="${it.href}" class="${isItemActive(it) ? 'active' : ''}" data-close-drawer="1">${escapeHtml(it.label)}<i data-lucide="chevron-right" style="width:16px;height:16px;" aria-hidden="true"></i></a>`
              )
              .join('')}
            <a href="/admin" data-close-drawer="1">Quản trị hệ thống<i data-lucide="chevron-right" style="width:16px;height:16px;" aria-hidden="true"></i></a>
          </nav>
          <div class="grid grid-2 mt-3">
            <a href="${escapeHtml(co.zaloUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">Zalo kỹ thuật</a>
            <a href="tel:${escapeHtml(co.hotlineRaw)}" class="btn btn-accent btn-sm tabular">${escapeHtml(co.hotline)}</a>
          </div>
        </div>
      </header>
    `;
  };

  MK.bindHeaderEvents = function bindHeaderEvents() {
    const btn = document.getElementById('mk-mobile-menu-btn');
    const drawer = document.getElementById('mk-mobile-drawer');
    if (!btn || !drawer) return;
    btn.addEventListener('click', () => {
      const open = drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden', !open);
      btn.setAttribute('aria-expanded', String(open));
    });
    drawer.querySelectorAll('[data-close-drawer="1"]').forEach((a) => {
      a.addEventListener('click', () => {
        drawer.classList.add('hidden');
        btn.setAttribute('aria-expanded', 'false');
      });
    });
  };

  MK.renderFooter = function renderFooter() {
    const co = MK.company || {
      fullName: 'Công ty Cổ phần Thương mại Bảo Vệ Thực Vật Minh Khai',
      shortName: 'Minh Khai BVTV',
      taxCode: '0102850285',
      domain: 'baovethucvatminhkhai.com',
      headquarters: 'Số 11, ngõ 25, đường Phú Minh, P. Minh Khai, Q. Bắc Từ Liêm, TP. Hà Nội',
      hotline: '0988 376 325',
      hotlineRaw: '0988376325',
      landline: '024.3763.6325',
      email: 'kinhdoanh@baovethucvatminhkhai.com',
      zaloUrl: 'https://zalo.me/0988376325',
    };
    const year = new Date().getFullYear();

    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <div class="font-bold" style="font-size:18px;color:#fff;">${escapeHtml(co.shortName)}</div>
              <p class="text-sm mt-2" style="color:#CBD5E1;line-height:1.6;">
                ${escapeHtml(co.fullName)}. Phân phối thuốc bảo vệ thực vật, thuốc trừ sâu, trừ bệnh, trừ cỏ và phân bón lá chính hãng toàn quốc.
              </p>
              <p class="text-xs mt-3 tabular" style="color:#E2E8F0;"><strong>MST:</strong> ${escapeHtml(co.taxCode)}</p>
              <p class="text-xs mt-1" style="color:#CBD5E1;"><strong>Trụ sở:</strong> ${escapeHtml(co.headquarters)}</p>
            </div>
            <div>
              <h2>Nhóm sản phẩm</h2>
              <ul class="text-sm">
                <li><a href="/san-pham?category=insecticide">Thuốc trừ sâu</a></li>
                <li><a href="/san-pham?category=fungicide">Thuốc trừ bệnh</a></li>
                <li><a href="/san-pham?category=herbicide">Thuốc trừ cỏ</a></li>
                <li><a href="/san-pham?category=foliar">Phân bón lá &amp; Sinh học</a></li>
              </ul>
            </div>
            <div>
              <h2>Hỗ trợ &amp; Nghiệp vụ</h2>
              <ul class="text-sm">
                <li><a href="/tra-cuu-don-hang">Tra cứu đơn hàng</a></li>
                <li><a href="/bao-gia-si">Đăng ký đại lý &amp; Báo giá sỉ</a></li>
                <li><a href="/cam-nang">Cẩm nang canh tác &amp; An toàn</a></li>
                <li><a href="/gioi-thieu-dai-ly">Hệ thống kho vận</a></li>
                <li><a href="/sitemap.xml" target="_blank">Sơ đồ trang (Sitemap)</a></li>
              </ul>
            </div>
            <div>
              <h2>Liên hệ kinh doanh</h2>
              <div class="text-sm tabular" style="line-height:1.8;">
                <div>Hotline / Zalo: <a href="tel:${escapeHtml(co.hotlineRaw)}" style="color:#FDE68A;font-weight:700;">${escapeHtml(co.hotline)}</a></div>
                <div>ĐT văn phòng: ${escapeHtml(co.landline)}</div>
                <div>Email: <a href="mailto:${escapeHtml(co.email)}">${escapeHtml(co.email)}</a></div>
              </div>
              <div class="mt-3 flex gap-2 flex-wrap">
                <a href="${escapeHtml(co.zaloUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-accent btn-sm">Chat Zalo đại lý</a>
                <a href="/admin" class="btn btn-outline btn-sm" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.4);">Cổng Admin</a>
              </div>
            </div>
          </div>
          <div class="footer-bottom">
            <span>© ${year} ${escapeHtml(co.fullName)} (${escapeHtml(co.domain)}).</span>
            <span>Tuân thủ nguyên tắc 4 Đúng · Đọc kỹ nhãn thuốc trước khi sử dụng.</span>
          </div>
        </div>
      </footer>
    `;
  };

  MK.renderProductCard = function renderProductCard(p) {
    const v = p.default_variant || (p.variants && p.variants[0]) || null;
    const price = v ? v.price : p.min_price;
    const originalPrice = v && v.original_price && v.original_price > price ? v.original_price : null;
    const inStock = v ? v.stock_qty > 0 : false;
    const compared = MK.compare.has(p.slug);
    const cropsText = (p.crops || []).slice(0, 3).map((c) => c.name).join(' · ');

    return `
      <article class="product-card" data-product-slug="${escapeHtml(p.slug)}">
        <a href="/san-pham/${escapeHtml(p.slug)}" class="product-card-media" aria-label="Xem chi tiết ${escapeHtml(p.name)}">
          <div class="product-card-top">
            <span class="badge badge-neutral">
              <span class="dot" style="background:${escapeHtml(p.safety_band)}"></span>
              ${escapeHtml(p.category_name)}
            </span>
            ${p.is_new ? '<span class="badge badge-accent">Mới</span>' : `<span class="text-xs mono text-muted">${escapeHtml(v ? v.label : '')}</span>`}
          </div>
          <div class="product-card-img-wrap">
            <img src="${escapeHtml(safeImage(p.image_url))}" alt="${escapeHtml(p.name)}" width="240" height="240" loading="lazy" />
          </div>
        </a>
        <div class="product-card-body">
          <div class="product-meta-row">
            <span class="mono text-xs font-semibold text-primary">${escapeHtml(v ? v.sku : p.slug)}</span>
            <span class="badge ${inStock ? 'badge-success' : 'badge-danger'}">${inStock ? `Còn ${v.stock_qty}` : 'Hết hàng'}</span>
          </div>
          <h3 class="product-card-name">
            <a href="/san-pham/${escapeHtml(p.slug)}">${escapeHtml(p.name)}</a>
          </h3>
          <p class="product-active-line"><strong>Hoạt chất:</strong> ${escapeHtml(p.active_ingredient)}</p>
          ${cropsText ? `<div class="text-xs text-muted">${escapeHtml(cropsText)}</div>` : ''}

          <div class="product-price-block">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="price-main tabular">${escapeHtml(formatVnd(price))}</span>
              ${v ? `<span class="text-xs text-muted">/ ${escapeHtml(v.label)}</span>` : ''}
            </div>
            ${originalPrice ? `<div class="price-old tabular">${escapeHtml(formatVnd(originalPrice))}</div>` : ''}
            <div class="text-xs text-muted mt-1 tabular">
              Pha 16L: <strong class="mono text-primary">${escapeHtml(p.dosage_per_16l)} ${escapeHtml(p.dosage_unit)}</strong> · PHI: <strong>${escapeHtml(p.phi_label)}</strong>
            </div>
            <div class="product-card-actions">
              <button
                type="button"
                class="btn btn-primary btn-sm"
                data-add-cart="1"
                data-variant-id="${v ? v.id : ''}"
                data-product-id="${p.id}"
                data-product-slug="${escapeHtml(p.slug)}"
                data-product-name="${escapeHtml(p.name)}"
                data-variant-label="${escapeHtml(v ? v.label : '')}"
                data-sku="${escapeHtml(v ? v.sku : '')}"
                data-price="${price}"
                data-image="${escapeHtml(safeImage(p.image_url))}"
                ${!inStock ? 'disabled' : ''}
              >
                Thêm giỏ
              </button>
              <a href="/san-pham/${escapeHtml(p.slug)}" class="btn btn-outline btn-sm">Chi tiết</a>
            </div>
            <label class="compare-toggle">
              <input type="checkbox" data-compare-slug="${escapeHtml(p.slug)}" data-compare-name="${escapeHtml(p.name)}" ${compared ? 'checked' : ''} />
              <span>So sánh nhanh</span>
            </label>
          </div>
        </div>
      </article>
    `;
  };

  MK.bindProductCardActions = function bindProductCardActions(container = document) {
    container.querySelectorAll('[data-add-cart="1"]').forEach((btn) => {
      if (btn.dataset.boundCart) return;
      btn.dataset.boundCart = '1';
      btn.addEventListener('click', () => {
        const variantId = Number(btn.dataset.variantId);
        if (!variantId) return;
        MK.cart.add(
          {
            variant_id: variantId,
            product_id: Number(btn.dataset.productId),
            product_slug: btn.dataset.productSlug,
            product_name: btn.dataset.productName,
            variant_label: btn.dataset.variantLabel,
            sku: btn.dataset.sku,
            price: Number(btn.dataset.price),
            image_url: btn.dataset.image,
          },
          1
        );
      });
    });

    container.querySelectorAll('[data-compare-slug]').forEach((cb) => {
      if (cb.dataset.boundCompare) return;
      cb.dataset.boundCompare = '1';
      cb.addEventListener('change', () => {
        const added = MK.compare.toggle(cb.dataset.compareSlug, cb.dataset.compareName);
        cb.checked = MK.compare.has(cb.dataset.compareSlug);
        if (added) {
          MK.toast(`Đã thêm "${cb.dataset.compareName}" vào danh sách so sánh.`);
        }
      });
    });
  };

  MK.renderCompareBar = function renderCompareBar() {
    const root = document.getElementById('mk-compare-bar-root');
    if (!root) return;
    const list = MK.compare.read();
    if (!list.length) {
      root.innerHTML = '';
      return;
    }
    root.innerHTML = `
      <div class="compare-bar">
        <div class="container compare-bar-inner">
          <div class="flex items-center flex-wrap gap-2">
            <span class="text-sm font-bold">So sánh nhanh (${list.length}/3):</span>
            ${list
              .map(
                (item) =>
                  `<span class="compare-chip">${escapeHtml(item.name)} <button type="button" data-remove-compare="${escapeHtml(item.slug)}" aria-label="Bỏ ${escapeHtml(item.name)}">×</button></span>`
              )
              .join('')}
          </div>
          <div class="flex items-center gap-2">
            <button type="button" id="mk-open-compare-btn" class="btn btn-accent btn-sm">Mở bảng so sánh</button>
            <button type="button" id="mk-clear-compare-btn" class="btn btn-outline btn-sm" style="background:transparent;color:#fff;border-color:rgba(255,255,255,0.4);">Xóa hết</button>
          </div>
        </div>
      </div>
    `;
    root.querySelectorAll('[data-remove-compare]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.dataset.removeCompare;
        MK.compare.toggle(slug, '');
        document.querySelectorAll(`[data-compare-slug="${CSS.escape(slug)}"]`).forEach((cb) => {
          cb.checked = false;
        });
      });
    });
    const clearBtn = document.getElementById('mk-clear-compare-btn');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        MK.compare.clear();
        document.querySelectorAll('[data-compare-slug]').forEach((cb) => {
          cb.checked = false;
        });
      });
    }
    const openBtn = document.getElementById('mk-open-compare-btn');
    if (openBtn) {
      openBtn.addEventListener('click', async () => {
        try {
          const slugs = list.map((i) => i.slug).join(',');
          const data = await MK.api(`/api/products/compare?slugs=${encodeURIComponent(slugs)}`);
          const prods = data.items || [];
          const rows = [
            ['Nhóm sản phẩm', (p) => escapeHtml(p.category_name)],
            ['Hoạt chất', (p) => escapeHtml(p.active_ingredient)],
            ['Nhóm tác dụng', (p) => escapeHtml(p.action_group || '—')],
            ['Dạng thuốc', (p) => escapeHtml(p.formulation)],
            ['Quy cách mặc định', (p) => escapeHtml(p.default_variant ? `${p.default_variant.label} (${p.default_variant.sku})` : '—')],
            ['Giá bán (VNĐ)', (p) => `<strong class="text-primary tabular">${escapeHtml(formatVnd(p.default_variant ? p.default_variant.price : p.min_price))}</strong>`],
            ['Tồn kho', (p) => `<span class="tabular">${p.default_variant ? p.default_variant.stock_qty : 0}</span>`],
            ['Liều pha bình 16L', (p) => `<span class="mono">${escapeHtml(p.dosage_per_16l)} ${escapeHtml(p.dosage_unit)}</span>`],
            ['Thời gian cách ly (PHI)', (p) => escapeHtml(p.phi_label)],
            ['Nhóm độc GHS', (p) => `<span class="badge badge-neutral"><span class="dot" style="background:${escapeHtml(p.safety_band)}"></span>${escapeHtml(p.safety_label)}</span>`],
            ['Số đăng ký', (p) => `<span class="mono">${escapeHtml(p.reg_number)}</span>`],
          ];
          const tableHtml = `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th style="width:180px;">Tiêu chí kỹ thuật</th>
                    ${prods.map((p) => `<th><a href="/san-pham/${escapeHtml(p.slug)}" style="color:#FDE68A;text-decoration:underline;">${escapeHtml(p.name)}</a></th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${rows
                    .map(
                      ([label, fn]) => `<tr><td><strong>${label}</strong></td>${prods.map((p) => `<td>${fn(p)}</td>`).join('')}</tr>`
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          `;
          MK.openModal('So sánh nhanh sản phẩm BVTV', tableHtml);
        } catch (err) {
          MK.toast(err.message, 'error');
        }
      });
    }
  };
})(window.MKApp);
