'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.product = async function renderProductDetail(mainEl, route) {
  const MK = window.MKApp;
  const { escapeHtml, formatVnd, safeImage } = MK;

  let res;
  try {
    res = await MK.api(`/api/products/${encodeURIComponent(route.slug)}`);
  } catch (err) {
    mainEl.innerHTML = `
      <section class="section section-white section-no-border">
        <div class="container">
          <div class="panel-soft" style="text-align:center;padding:48px 20px;">
            <h1>Không tìm thấy sản phẩm</h1>
            <p class="text-muted mt-2">${escapeHtml(err.message)}</p>
            <a href="/san-pham" class="btn btn-primary mt-4">Quay lại danh mục</a>
          </div>
        </div>
      </section>
    `;
    return;
  }

  const p = res.product;
  document.title = p.meta_title || `${p.name} — Minh Khai BVTV`;
  const variants = p.variants || [];
  let activeVariant = p.default_variant || variants[0] || null;

  mainEl.innerHTML = `
    <section class="section section-soft" style="padding:18px 0;">
      <div class="container">
        <nav class="breadcrumb" style="margin-bottom:0;" aria-label="Đường dẫn sản phẩm">
          <a href="/">Trang chủ</a><span>/</span>
          <a href="/san-pham">Sản phẩm</a><span>/</span>
          <a href="/san-pham?category=${encodeURIComponent(p.category_slug)}">${escapeHtml(p.category_name)}</a><span>/</span>
          <span class="current">${escapeHtml(p.name)}</span>
        </nav>
      </div>
    </section>

    <section class="section section-white">
      <div class="container">
        <div class="detail-grid">
          <div>
            <div class="detail-gallery">
              <div class="flex items-center justify-between gap-2 mb-3">
                <span class="badge badge-primary">${escapeHtml(p.category_name)}</span>
                <span class="mono text-xs text-muted">${escapeHtml(p.reg_number)}</span>
              </div>
              <div class="detail-img-box">
                <img src="${escapeHtml(safeImage(p.image_url))}" alt="${escapeHtml(p.name)}" width="360" height="360" />
              </div>
              <div class="panel mt-4" style="padding:12px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                <span class="text-xs font-semibold flex items-center gap-2">
                  <span class="dot" style="background:${escapeHtml(p.safety_band)};width:12px;height:12px;"></span>
                  ${escapeHtml(p.safety_label)}
                </span>
                <span class="badge badge-accent tabular">PHI: ${escapeHtml(p.phi_label)}</span>
              </div>
            </div>
          </div>

          <div>
            <div class="flex flex-wrap gap-2 mb-2">
              ${p.is_new ? '<span class="badge badge-accent">Sản phẩm mới</span>' : ''}
              <span class="badge badge-neutral">Số ĐK: ${escapeHtml(p.reg_number)}</span>
              ${p.action_group ? `<span class="badge badge-neutral">${escapeHtml(p.action_group)}</span>` : ''}
            </div>
            <h1 style="font-size:clamp(26px,3.2vw,34px);">${escapeHtml(p.name)}</h1>
            <p class="text-muted mt-3">${escapeHtml(p.summary)}</p>

            <div class="spec-grid mt-4">
              <div class="spec-cell">
                <div class="spec-label">Hoạt chất chính</div>
                <div class="spec-value">${escapeHtml(p.active_ingredient)}</div>
              </div>
              <div class="spec-cell">
                <div class="spec-label">Dạng thuốc / Công thức</div>
                <div class="spec-value">${escapeHtml(p.formulation)}</div>
              </div>
              <div class="spec-cell">
                <div class="spec-label">Cơ chế tác động</div>
                <div class="spec-value" style="font-weight:600;color:var(--ink);">${escapeHtml(p.mode_of_action)}</div>
              </div>
              <div class="spec-cell">
                <div class="spec-label">Thời gian cách ly (PHI)</div>
                <div class="spec-value text-accent">${escapeHtml(p.phi_label)}</div>
              </div>
            </div>

            <div class="panel-soft mt-6">
              <div class="text-xs font-bold text-primary mb-2">Chọn quy cách đóng gói:</div>
              <div class="variant-list" id="mk-variant-list">
                ${variants
                  .map(
                    (v, i) => `
                    <button type="button" class="variant-btn ${activeVariant && activeVariant.id === v.id ? 'active' : ''}" data-variant-idx="${i}">
                      <span class="v-label">${escapeHtml(v.label)}</span>
                      <span class="v-price tabular">${escapeHtml(formatVnd(v.price))}</span>
                    </button>
                  `
                  )
                  .join('')}
              </div>

              <div class="mt-4 pt-4" style="border-top:1px solid var(--border);">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div class="flex items-baseline gap-3 flex-wrap">
                      <span id="mk-pd-price" class="tabular" style="font-size:28px;font-weight:800;color:var(--primary);"></span>
                      <span id="mk-pd-orig" class="price-old tabular"></span>
                    </div>
                    <div class="text-xs text-muted mt-1">
                      SKU: <strong id="mk-pd-sku" class="mono text-primary"></strong> · Đóng gói: <strong id="mk-pd-pack"></strong>
                    </div>
                  </div>
                  <div id="mk-pd-stock"></div>
                </div>

                <div class="flex flex-wrap items-center gap-3 mt-4">
                  <div class="qty-control">
                    <button type="button" id="mk-qty-dec" aria-label="Giảm số lượng">−</button>
                    <input id="mk-qty-input" type="number" min="1" max="500" value="1" class="tabular" aria-label="Số lượng" />
                    <button type="button" id="mk-qty-inc" aria-label="Tăng số lượng">+</button>
                  </div>
                  <button type="button" id="mk-pd-add-cart" class="btn btn-primary btn-lg">
                    <i data-lucide="shopping-cart" style="width:17px;height:17px;" aria-hidden="true"></i>
                    <span>Thêm vào giỏ hàng</span>
                  </button>
                  <button type="button" id="mk-pd-quick-order" class="btn btn-accent btn-lg">Mua nhanh</button>
                  <a id="mk-pd-quote-link" href="/bao-gia-si?product=${encodeURIComponent(p.id)}" class="btn btn-accent btn-lg">
                    Gửi yêu cầu báo giá sỉ
                  </a>
                </div>
                <p class="callout callout-warning mt-3 text-sm">
                  Giá VND và liều dùng: <strong>Tạm tính / Tham khảo (chưa xác minh nhãn chính thức)</strong>.
                  Đối chiếu nhãn đã đăng ký; đây không phải hướng dẫn sử dụng chính thức.
                </p>
                <p class="text-xs text-muted mt-3">
                  Đơn từ 2.000.000đ tự động giảm 3% · Từ 5.000.000đ giảm 6% · Từ 10.000.000đ giảm 10%.
                </p>
              </div>
            </div>

            <div class="callout callout-warning mt-4">
              <strong style="display:flex;align-items:center;gap:6px;">
                <i data-lucide="alert-triangle" style="width:17px;height:17px;" aria-hidden="true"></i>
                Cảnh báo an toàn &amp; thời gian cách ly (${escapeHtml(p.phi_label)})
              </strong>
              <p class="mt-1">${escapeHtml(p.warning_text || 'Đọc kỹ nhãn thuốc trước khi sử dụng. Trang bị đầy đủ găng tay, khẩu trang, kính bảo hộ khi pha và phun.')}</p>
            </div>

            ${
              (p.highlights || []).length
                ? `<div class="mt-6">
                    <h2 style="font-size:17px;" class="mb-2">Đặc tính nổi bật trên đồng ruộng</h2>
                    <ul style="padding-left:20px;line-height:1.7;">
                      ${p.highlights.map((h) => `<li>${escapeHtml(h)}</li>`).join('')}
                    </ul>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Bảng liều lượng tham khảo theo cây trồng &amp; dịch hại</h2>
            <p class="section-sub">Định mức quy đổi chuẩn bình đeo vai 16 lít: <strong class="mono text-primary">${escapeHtml(p.dosage_per_16l)} ${escapeHtml(p.dosage_unit)}</strong>.</p>
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table" style="min-width:760px;">
            <thead>
              <tr>
                <th>Cây trồng</th>
                <th>Đối tượng dịch hại</th>
                <th>Liều / ha</th>
                <th>Liều bình 16L</th>
                <th>Lượng nước</th>
                <th>Thời điểm phun</th>
                <th>Cách ly (PHI)</th>
              </tr>
            </thead>
            <tbody>
              ${(p.dosage_guides || [])
                .map(
                  (g) => `
                  <tr>
                    <td><strong>${escapeHtml(g.crop_label)}</strong></td>
                    <td>${escapeHtml(g.pest_label)}</td>
                    <td class="mono">${escapeHtml(g.dosage_per_ha)}</td>
                    <td class="mono font-bold text-primary">${escapeHtml(g.dosage_per_16l || `${p.dosage_per_16l} ${p.dosage_unit}`)}</td>
                    <td class="tabular">${escapeHtml(g.water_volume)}</td>
                    <td>${escapeHtml(g.timing)}${g.safety_note ? `<div class="text-xs text-accent mt-1">${escapeHtml(g.safety_note)}</div>` : ''}</td>
                    <td><strong class="text-primary">${escapeHtml(g.phi_label || p.phi_label)}</strong></td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="panel mt-6">
          <div class="grid grid-3" style="align-items:center;">
            <div>
              <div class="text-xs font-bold text-accent">CÔNG CỤ TÍNH NHANH</div>
              <h3 style="font-size:18px;margin-top:4px;">Quy đổi lượng thuốc theo bình phun</h3>
              <p class="text-xs text-muted mt-1">Áp dụng theo định mức chuẩn ${escapeHtml(p.dosage_per_16l)} ${escapeHtml(p.dosage_unit)} / bình 16L.</p>
            </div>
            <div class="grid grid-2">
              <div class="field">
                <label for="mk-tank-size">Dung tích bình</label>
                <select id="mk-tank-size" class="select">
                  <option value="16">Bình 16 lít</option>
                  <option value="20">Bình 20 lít</option>
                  <option value="25">Bình 25 lít</option>
                  <option value="200">Phuy 200 lít</option>
                </select>
              </div>
              <div class="field">
                <label for="mk-tank-count">Số bình phun</label>
                <input id="mk-tank-count" type="number" min="1" max="500" value="5" class="input tabular" />
              </div>
            </div>
            <div style="background:var(--primary);color:#fff;padding:16px;border-radius:var(--radius);">
              <div class="text-xs" style="color:#CBD5E1;">Tổng lượng thuốc cần dùng</div>
              <div id="mk-calc-total" class="mono" style="font-size:24px;font-weight:700;color:#FDE68A;margin-top:2px;">--</div>
              <div id="mk-calc-per" class="text-xs mono" style="color:#E2E8F0;margin-top:2px;">--</div>
            </div>
          </div>
        </div>

        <div class="grid grid-4 mt-6">
          <div class="panel"><h3 style="font-size:15px;" class="mb-2">Khả năng hỗn hợp</h3><p class="text-sm text-muted">${escapeHtml(p.mixing_note)}</p></div>
          <div class="panel"><h3 style="font-size:15px;" class="mb-2">Thời tiết &amp; Phun</h3><p class="text-sm text-muted">${escapeHtml(p.weather_note)}</p></div>
          <div class="panel"><h3 style="font-size:15px;" class="mb-2">Bảo hộ (PPE)</h3><p class="text-sm text-muted">${escapeHtml(p.ppe_note)}</p></div>
          <div class="panel"><h3 style="font-size:15px;" class="mb-2">Bảo quản kho</h3><p class="text-sm text-muted">${escapeHtml(p.storage_note)}</p></div>
        </div>
      </div>
    </section>

    <section class="section section-white section-no-border">
      <div class="container">
        <div class="section-head">
          <h2 class="section-title">Sản phẩm liên quan / cùng nhóm</h2>
          <a href="/san-pham" class="btn btn-outline btn-sm">Xem toàn bộ danh mục</a>
        </div>
        <div class="grid grid-3 grid-gap-lg">
          ${(p.related || []).map((r) => MK.renderProductCard(r)).join('')}
        </div>
      </div>
    </section>
  `;

  function paintVariant() {
    if (!activeVariant) return;
    document.getElementById('mk-pd-price').textContent = formatVnd(activeVariant.price);
    const origEl = document.getElementById('mk-pd-orig');
    if (activeVariant.original_price && activeVariant.original_price > activeVariant.price) {
      origEl.textContent = formatVnd(activeVariant.original_price);
      origEl.classList.remove('hidden');
    } else {
      origEl.classList.add('hidden');
    }
    document.getElementById('mk-pd-sku').textContent = activeVariant.sku;
    document.getElementById('mk-pd-pack').textContent = activeVariant.pack_size || activeVariant.label;
    const stockEl = document.getElementById('mk-pd-stock');
    const addBtn = document.getElementById('mk-pd-add-cart');
    const quickOrderBtn = document.getElementById('mk-pd-quick-order');
    if (activeVariant.stock_qty > 0) {
      stockEl.innerHTML = `<span class="badge badge-success tabular">Còn ${activeVariant.stock_qty} trong kho</span>`;
      addBtn.disabled = false;
      quickOrderBtn.disabled = false;
    } else {
      stockEl.innerHTML = `<span class="badge badge-danger">Tạm hết hàng</span>`;
      addBtn.disabled = true;
      quickOrderBtn.disabled = true;
    }
    const qLink = document.getElementById('mk-pd-quote-link');
    if (qLink) {
      qLink.href = `/bao-gia-si?product=${encodeURIComponent(p.id)}&variant=${encodeURIComponent(activeVariant.label)}`;
    }
  }

  document.querySelectorAll('[data-variant-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.variantIdx);
      activeVariant = variants[idx];
      document.querySelectorAll('[data-variant-idx]').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      paintVariant();
    });
  });

  const qtyInput = document.getElementById('mk-qty-input');
  document.getElementById('mk-qty-dec').addEventListener('click', () => {
    qtyInput.value = String(Math.max(1, (Number(qtyInput.value) || 1) - 1));
  });
  document.getElementById('mk-qty-inc').addEventListener('click', () => {
    const max = activeVariant ? Math.max(1, activeVariant.stock_qty) : 500;
    qtyInput.value = String(Math.min(max, (Number(qtyInput.value) || 1) + 1));
  });

  const addSelectedToCart = () => {
    if (!activeVariant || activeVariant.stock_qty <= 0) return;
    const qty = Math.max(1, Math.min(activeVariant.stock_qty || 1, Number(qtyInput.value) || 1));
    MK.cart.add(
      {
        variant_id: activeVariant.id,
        product_id: p.id,
        product_slug: p.slug,
        product_name: p.name,
        variant_label: activeVariant.label,
        sku: activeVariant.sku,
        price: activeVariant.price,
        image_url: safeImage(p.image_url),
      },
      qty
    );
  };
  document.getElementById('mk-pd-add-cart').addEventListener('click', addSelectedToCart);
  document.getElementById('mk-pd-quick-order').addEventListener('click', () => {
    addSelectedToCart();
    MK.navigate('/gio-hang');
  });

  const recalc = () => {
    const tank = Number(document.getElementById('mk-tank-size').value) || 16;
    const count = Math.max(1, Math.min(500, Number(document.getElementById('mk-tank-count').value) || 1));
    const per = Math.round(((Number(p.dosage_per_16l) * tank) / 16) * 10) / 10;
    const tot = Math.round(per * count * 10) / 10;
    document.getElementById('mk-calc-total').textContent = `${tot} ${p.dosage_unit}`;
    document.getElementById('mk-calc-per').textContent = `Mỗi bình ${tank}L: ${per} ${p.dosage_unit}`;
  };
  document.getElementById('mk-tank-size').addEventListener('change', recalc);
  document.getElementById('mk-tank-count').addEventListener('input', recalc);

  paintVariant();
  recalc();
  MK.bindProductCardActions(mainEl);
  MK.refreshIcons();
};
