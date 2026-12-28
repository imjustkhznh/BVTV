'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views['order-lookup'] = async function renderOrderLookup(mainEl, route) {
  const MK = window.MKApp;
  const { escapeHtml, formatVnd, formatDateTime, statusLabels } = MK;
  const params = route.params || new URLSearchParams();
  const initCode = params.get('code') || '';
  const initPhone = params.get('phone') || '';

  mainEl.innerHTML = `
    <section class="section section-soft" style="padding:24px 0;">
      <div class="container">
        <nav class="breadcrumb" style="margin-bottom:4px;"><a href="/">Trang chủ</a><span>/</span><span class="current">Tra cứu đơn hàng</span></nav>
        <h1 style="font-size:clamp(24px,3vw,30px);">Tra cứu trạng thái đơn hàng</h1>
        <p class="section-sub">Nhập đúng mã đơn hàng và số điện thoại đặt hàng để kiểm tra chi tiết và tiến độ xử lý.</p>
      </div>
    </section>

    <section class="section section-white section-no-border">
      <div class="container" style="max-width:860px;">
        <form id="mk-lookup-form" class="panel" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;align-items:end;">
          <div class="field">
            <label for="lu-code">Mã đơn hàng <span class="req">*</span></label>
            <input id="lu-code" class="input mono" required placeholder="VD: MK-20261221-8821A" value="${escapeHtml(initCode)}" />
          </div>
          <div class="field">
            <label for="lu-phone">Số điện thoại đặt hàng <span class="req">*</span></label>
            <input id="lu-phone" type="tel" class="input tabular" required placeholder="VD: 0985112233" value="${escapeHtml(initPhone)}" />
          </div>
          <button type="submit" class="btn btn-primary" style="height:42px;">Tra cứu đơn</button>
        </form>

        <div id="mk-lookup-result" class="mt-6">
          <div class="callout text-sm">
            Đơn mẫu để thử nhanh: Mã đơn <strong class="mono">MK-20261221-8821A</strong> — SĐT <strong class="tabular">0985112233</strong>.
          </div>
        </div>
      </div>
    </section>
  `;

  async function doLookup(code, phone) {
    const out = document.getElementById('mk-lookup-result');
    out.innerHTML = `<p class="text-muted">Đang kiểm tra đơn hàng...</p>`;
    try {
      const data = await MK.api(`/api/orders/lookup?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`);
      const o = data.order;
      out.innerHTML = `
        <div class="panel">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4" style="border-bottom:1px solid var(--border);">
            <div>
              <div class="text-xs text-muted">Mã đơn hàng</div>
              <div class="mono font-bold text-primary" style="font-size:20px;">${escapeHtml(o.order_code)}</div>
            </div>
            <span class="badge status-${escapeHtml(o.status)}" style="font-size:13px;padding:6px 12px;">
              ${escapeHtml(statusLabels[o.status] || o.status)}
            </span>
          </div>

          <div class="grid grid-2 mb-4 text-sm">
            <div>
              <div><strong>Người nhận:</strong> ${escapeHtml(o.customer_name)}</div>
              <div class="tabular"><strong>Số điện thoại:</strong> ${escapeHtml(o.phone)}</div>
              <div><strong>Địa chỉ:</strong> ${escapeHtml(o.address)}, ${escapeHtml(o.province)}</div>
            </div>
            <div>
              <div><strong>Ngày đặt:</strong> ${escapeHtml(formatDateTime(o.created_at))}</div>
              <div><strong>Thanh toán:</strong> ${o.payment_method === 'bank_transfer' ? 'Chuyển khoản' : 'COD (nhận hàng trả tiền)'}</div>
              ${o.note ? `<div><strong>Ghi chú:</strong> ${escapeHtml(o.note)}</div>` : ''}
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Sản phẩm</th><th>SKU</th><th>Số lượng</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
              <tbody>
                ${(o.items || [])
                  .map(
                    (it) => `<tr><td>${escapeHtml(it.product_name)} <span class="text-muted">(${escapeHtml(it.variant_label)})</span></td><td class="mono">${escapeHtml(it.sku)}</td><td class="tabular">${it.quantity}</td><td class="tabular">${escapeHtml(formatVnd(it.unit_price))}</td><td class="tabular font-bold">${escapeHtml(formatVnd(it.line_total))}</td></tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>

          <div class="mt-4 text-sm tabular" style="text-align:right;line-height:1.8;">
            <div>Tạm tính: <strong>${escapeHtml(formatVnd(o.subtotal))}</strong></div>
            <div>Chiết khấu (${o.discount_rate}%): <strong>-${escapeHtml(formatVnd(o.discount_amount))}</strong></div>
            <div>Phí vận chuyển: <strong>${o.shipping_fee === 0 ? 'Miễn phí' : escapeHtml(formatVnd(o.shipping_fee))}</strong></div>
            <div style="font-size:18px;color:var(--primary);">Tổng thanh toán: <strong>${escapeHtml(formatVnd(o.total_amount))}</strong></div>
          </div>
        </div>
      `;
    } catch (err) {
      out.innerHTML = `<div class="callout callout-danger">${escapeHtml(err.message)}</div>`;
    }
  }

  document.getElementById('mk-lookup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('lu-code').value.trim();
    const phone = document.getElementById('lu-phone').value.trim();
    if (!code || !phone) return;
    window.history.replaceState(null, '', `/tra-cuu-don-hang?code=${encodeURIComponent(code)}&phone=${encodeURIComponent(phone)}`);
    doLookup(code, phone);
  });

  if (initCode && initPhone) {
    await doLookup(initCode, initPhone);
  }
  MK.refreshIcons();
};

window.MKApp.views.quote = async function renderQuote(mainEl, route) {
  const MK = window.MKApp;
  const { escapeHtml } = MK;
  const params = route.params || new URLSearchParams();
  const preProductId = params.get('product') || '';
  const preVariant = params.get('variant') || '';

  const prodRes = await MK.api('/api/products?limit=100');
  const products = prodRes.items || [];
  const co = MK.company || {};

  mainEl.innerHTML = `
    <section class="section section-soft" style="padding:24px 0;">
      <div class="container">
        <nav class="breadcrumb" style="margin-bottom:4px;"><a href="/">Trang chủ</a><span>/</span><span class="current">Báo giá sỉ đại lý</span></nav>
        <h1 style="font-size:clamp(24px,3vw,30px);">Đăng ký đại lý &amp; yêu cầu báo giá sỉ</h1>
        <p class="section-sub">Dành cho cửa hàng vật tư nông nghiệp, hợp tác xã và trang trại đặt số lượng lớn theo thùng/pallet.</p>
      </div>
    </section>

    <section class="section section-white section-no-border">
      <div class="container">
        <div class="checkout-grid">
          <div class="panel">
            <div id="mk-quote-success" class="callout callout-success hidden mb-4"></div>
            <form id="mk-quote-form" novalidate class="flex flex-col gap-3">
              <div class="grid grid-2">
                <div class="field">
                  <label for="q-name">Họ và tên người liên hệ <span class="req">*</span></label>
                  <input id="q-name" name="contact_name" class="input" required placeholder="Trần Văn Hùng" />
                  <span class="field-error hidden" id="qerr-contact_name"></span>
                </div>
                <div class="field">
                  <label for="q-phone">Số điện thoại / Zalo <span class="req">*</span></label>
                  <input id="q-phone" name="phone" type="tel" class="input tabular" required placeholder="0912345678" />
                  <span class="field-error hidden" id="qerr-phone"></span>
                </div>
              </div>
              <div class="grid grid-2">
                <div class="field">
                  <label for="q-store">Tên cửa hàng VTNN / Hợp tác xã</label>
                  <input id="q-store" name="store_name" class="input" placeholder="Đại lý VTNN Phú Cường" />
                </div>
                <div class="field">
                  <label for="q-email">Email nhận báo giá (tùy chọn)</label>
                  <input id="q-email" name="email" type="email" class="input" placeholder="daily@example.vn" />
                  <span class="field-error hidden" id="qerr-email"></span>
                </div>
              </div>
              <div class="grid grid-2">
                <div class="field">
                  <label for="q-region">Khu vực phân phối <span class="req">*</span></label>
                  <select id="q-region" name="region" class="select" required>
                    <option value="">Chọn khu vực</option>
                    <option value="Đồng bằng sông Hồng & Miền Bắc">Đồng bằng sông Hồng &amp; Miền Bắc</option>
                    <option value="Bắc Trung Bộ & Miền Trung">Bắc Trung Bộ &amp; Miền Trung</option>
                    <option value="Tây Nguyên (Đắk Lắk, Gia Lai, Lâm Đồng)">Tây Nguyên (Đắk Lắk, Gia Lai, Lâm Đồng)</option>
                    <option value="Đông Nam Bộ">Đông Nam Bộ</option>
                    <option value="Đồng bằng sông Cửu Long">Đồng bằng sông Cửu Long</option>
                  </select>
                  <span class="field-error hidden" id="qerr-region"></span>
                </div>
                <div class="field">
                  <label for="q-qty">Số lượng dự kiến (thùng / hộp / lít)</label>
                  <input id="q-qty" name="estimated_qty" class="input" placeholder="VD: 10 thùng hoặc 500 chai" />
                </div>
              </div>
              <div class="grid grid-2">
                <div class="field">
                  <label for="q-product">Sản phẩm quan tâm chính</label>
                  <select id="q-product" name="product_id" class="select">
                    <option value="">Báo giá tổng hợp nhiều mặt hàng</option>
                    ${products
                      .map(
                        (p) =>
                          `<option value="${p.id}" ${String(p.id) === String(preProductId) ? 'selected' : ''}>${escapeHtml(p.name)} — ${escapeHtml(p.category_name)}</option>`
                      )
                      .join('')}
                  </select>
                </div>
                <div class="field">
                  <label for="q-variant">Quy cách quan tâm</label>
                  <input id="q-variant" name="variant_label" class="input" placeholder="VD: Chai 450ml / Thùng 24 chai" value="${escapeHtml(preVariant)}" />
                </div>
              </div>
              <div class="field">
                <label for="q-notes">Ghi chú thêm về mặt hàng / tiến độ giao nhận</label>
                <textarea id="q-notes" name="notes" class="textarea" rows="3" placeholder="Nêu rõ danh sách sản phẩm cần báo giá, địa điểm nhận hàng hoặc yêu cầu xuất hóa đơn VAT..."></textarea>
              </div>
              <button type="submit" id="mk-quote-submit" class="btn btn-accent btn-lg mt-2">Gửi yêu cầu báo giá sỉ</button>
            </form>
          </div>

          <div class="flex flex-col gap-4">
            <div class="panel-soft">
              <h2 style="font-size:17px;" class="mb-2">Quy trình xử lý báo giá</h2>
              <ol style="padding-left:18px;font-size:14px;line-height:1.8;" class="text-muted">
                <li>Hệ thống tiếp nhận và sinh mã yêu cầu <span class="mono">BG-...</span> (trạng thái <strong>Mới tiếp nhận</strong>).</li>
                <li>Phòng kinh doanh vùng liên hệ xác nhận sản lượng &amp; gửi bảng giá chiết khấu (<strong>Đã báo giá</strong>).</li>
                <li>Ký đơn sỉ, điều phối xuất kho Hà Nội / Đắk Lắk / Cần Thơ (<strong>Hoàn tất</strong>).</li>
              </ol>
            </div>
            <div class="panel">
              <h2 style="font-size:17px;" class="mb-2">Liên hệ trực tiếp Hotline</h2>
              <div class="tabular font-bold text-primary" style="font-size:22px;">${escapeHtml(co.hotline || '0988 376 325')}</div>
              <p class="text-sm text-muted mt-1">Zalo kỹ thuật &amp; báo giá nhanh · ${escapeHtml(co.workingHours || 'Thứ 2 – Thứ 7: 07:30 – 17:30')}</p>
              <a href="${escapeHtml(co.zaloUrl || 'https://zalo.me/0988376325')}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-full mt-3">Mở Zalo Kinh doanh</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  `;

  const form = document.getElementById('mk-quote-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.querySelectorAll('.field-error').forEach((el) => {
      el.textContent = '';
      el.classList.add('hidden');
    });
    const btn = document.getElementById('mk-quote-submit');
    btn.disabled = true;
    btn.textContent = 'Đang gửi yêu cầu...';

    const payload = {
      contact_name: form.contact_name.value.trim(),
      phone: form.phone.value.trim(),
      email: form.email.value.trim(),
      store_name: form.store_name.value.trim(),
      region: form.region.value,
      product_id: form.product_id.value ? Number(form.product_id.value) : null,
      variant_label: form.variant_label.value.trim(),
      estimated_qty: form.estimated_qty.value.trim(),
      notes: form.notes.value.trim(),
    };

    try {
      const res = await MK.api('/api/wholesale-quotes', { method: 'POST', body: payload });
      const box = document.getElementById('mk-quote-success');
      box.innerHTML = `<strong>Đã tiếp nhận yêu cầu!</strong> Mã báo giá: <span class="mono font-bold">${escapeHtml(res.quote.quote_code)}</span>. ${escapeHtml(res.message)}`;
      box.classList.remove('hidden');
      form.reset();
      MK.toast(`Đã gửi báo giá ${res.quote.quote_code}!`);
    } catch (err) {
      if (err.fields) {
        Object.entries(err.fields).forEach(([k, msg]) => {
          const el = document.getElementById(`qerr-${k}`);
          if (el) {
            el.textContent = msg;
            el.classList.remove('hidden');
          }
        });
      }
      MK.toast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Gửi yêu cầu báo giá sỉ';
    }
  });

  MK.refreshIcons();
};
