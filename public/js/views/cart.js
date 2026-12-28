'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.cart = async function renderCart(mainEl) {
  const MK = window.MKApp;
  const { escapeHtml, formatVnd, safeImage } = MK;

  const PROVINCES = [
    'Hà Nội', 'TP. Hồ Chí Minh', 'Cần Thơ', 'Đà Nẵng', 'Hải Phòng',
    'An Giang', 'Bắc Ninh', 'Đắk Lắk', 'Đắk Nông', 'Đồng Nai', 'Đồng Tháp',
    'Gia Lai', 'Hải Dương', 'Hưng Yên', 'Kiên Giang', 'Lâm Đồng', 'Long An',
    'Nam Định', 'Nghệ An', 'Phú Thọ', 'Sóc Trăng', 'Tây Ninh', 'Thái Bình',
    'Thanh Hóa', 'Tiền Giang', 'Vĩnh Long', 'Tỉnh / Thành phố khác',
  ];

  async function renderState() {
    const rawItems = MK.cart.read();
    if (!rawItems.length) {
      mainEl.innerHTML = `
        <section class="section section-white section-no-border">
          <div class="container">
            <nav class="breadcrumb"><a href="/">Trang chủ</a><span>/</span><span class="current">Giỏ hàng</span></nav>
            <div class="panel-soft" style="text-align:center;padding:52px 20px;">
              <h1>Giỏ hàng của bạn đang trống</h1>
              <p class="text-muted mt-2">Hãy chọn sản phẩm từ danh mục để thêm vào đơn hàng và nhận chiết khấu tự động theo giá trị đơn.</p>
              <a href="/san-pham" class="btn btn-primary btn-lg mt-4">Xem danh mục sản phẩm</a>
            </div>
          </div>
        </section>
      `;
      MK.refreshIcons();
      return;
    }

    const preview = await MK.api('/api/orders/preview', {
      method: 'POST',
      body: { items: rawItems.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })) },
    });

    const items = preview.items || [];
    if (!items.length) {
      MK.cart.clear();
      renderState();
      return;
    }

    mainEl.innerHTML = `
      <section class="section section-soft" style="padding:20px 0;">
        <div class="container">
          <nav class="breadcrumb" style="margin-bottom:4px;"><a href="/">Trang chủ</a><span>/</span><span class="current">Giỏ hàng &amp; Đặt hàng</span></nav>
          <h1 style="font-size:clamp(24px,3vw,30px);">Giỏ hàng &amp; xác nhận đơn hàng</h1>
          <div class="callout callout-warning mt-3">
            <strong>Giá VND là tạm tính.</strong> Giá và liều dùng BVTV chỉ mang tính tham khảo, chưa xác minh nhãn chính thức; nhân viên sẽ xác nhận giá trước khi chốt đơn.
          </div>
        </div>
      </section>

      <section class="section section-white section-no-border">
        <div class="container">
          <div class="checkout-grid">
            <div class="panel">
              <div class="flex items-center justify-between gap-2 mb-3">
                <h2 style="font-size:18px;">Sản phẩm đã chọn (${items.reduce((s, i) => s + i.quantity, 0)})</h2>
                <button type="button" id="mk-cart-clear" class="btn btn-ghost btn-sm text-danger">Xóa giỏ hàng</button>
              </div>
              <div>
                ${items
                  .map(
                    (it) => `
                    <div class="cart-item-row">
                      <img src="${escapeHtml(safeImage(it.image_url))}" alt="${escapeHtml(it.product_name)}" class="cart-thumb" width="68" height="68" />
                      <div style="flex:1;min-width:0;">
                        <a href="/san-pham/${escapeHtml(it.product_slug)}" class="font-bold text-primary">${escapeHtml(it.product_name)}</a>
                        <div class="text-xs text-muted mt-1">
                          Quy cách: <strong>${escapeHtml(it.variant_label)}</strong> · SKU: <span class="mono">${escapeHtml(it.sku)}</span>
                        </div>
                        <div class="text-xs text-muted tabular">Đơn giá: ${escapeHtml(formatVnd(it.unit_price))} · Tồn kho: ${it.stock_qty}</div>
                        ${it.out_of_stock ? `<div class="text-xs text-danger font-semibold mt-1">Số lượng yêu cầu (${it.requested_quantity}) vượt tồn kho, đã tự điều chỉnh về ${it.stock_qty}.</div>` : ''}
                        <div class="flex flex-wrap items-center justify-between gap-3 mt-2">
                          <div class="qty-control" style="height:36px;">
                            <button type="button" data-cart-dec="${it.variant_id}">−</button>
                            <input type="number" min="1" max="${Math.max(1, it.stock_qty)}" value="${it.quantity}" data-cart-input="${it.variant_id}" class="tabular" aria-label="Số lượng ${escapeHtml(it.product_name)}" />
                            <button type="button" data-cart-inc="${it.variant_id}" data-cart-max="${it.stock_qty}">+</button>
                          </div>
                          <div class="flex items-center gap-3">
                            <strong class="text-primary tabular">${escapeHtml(formatVnd(it.line_total))}</strong>
                            <button type="button" class="btn btn-ghost btn-sm text-danger" data-cart-remove="${it.variant_id}">Xóa</button>
                          </div>
                        </div>
                      </div>
                    </div>
                  `
                  )
                  .join('')}
              </div>

              <div class="callout mt-4 text-sm">
                <strong>Tóm tắt thanh toán (tính lại tại máy chủ):</strong>
                <div class="flex justify-between mt-2 tabular"><span>Tạm tính:</span><strong>${escapeHtml(formatVnd(preview.subtotal))}</strong></div>
                <div class="flex justify-between mt-1 tabular">
                  <span>Chiết khấu ${preview.discountRate > 0 ? `(${preview.discountRate}% — ${escapeHtml(preview.discountLabel)})` : ''}:</span>
                  <strong class="${preview.discountAmount > 0 ? 'text-success' : ''}">${preview.discountAmount > 0 ? `-${escapeHtml(formatVnd(preview.discountAmount))}` : '0đ'}</strong>
                </div>
                <p class="text-xs text-muted mt-3">Mọi giá niêm yết trên website là tạm tính; vui lòng chờ nhân viên xác nhận trước khi thanh toán.</p>
                <div class="flex justify-between mt-1 tabular">
                  <span>Phí vận chuyển:</span>
                  <strong>${preview.shippingFee === 0 ? 'Miễn phí' : escapeHtml(formatVnd(preview.shippingFee))}</strong>
                </div>
                <div class="flex justify-between mt-2 pt-2 tabular" style="border-top:1px solid var(--border);font-size:17px;">
                  <strong>Tổng thanh toán:</strong>
                  <strong class="text-primary">${escapeHtml(formatVnd(preview.totalAmount))}</strong>
                </div>
              </div>
            </div>

            <div class="panel-soft">
              <h2 style="font-size:18px;" class="mb-3">Thông tin nhận hàng</h2>
              <form id="mk-checkout-form" novalidate class="flex flex-col gap-3">
                <div class="field">
                  <label for="co-name">Họ và tên người nhận <span class="req">*</span></label>
                  <input id="co-name" name="customer_name" class="input" required placeholder="Nguyễn Văn A" autocomplete="name" />
                  <span class="field-error hidden" id="err-customer_name"></span>
                </div>
                <div class="field">
                  <label for="co-phone">Số điện thoại nhận hàng <span class="req">*</span></label>
                  <input id="co-phone" name="phone" type="tel" class="input tabular" required placeholder="0988376325" autocomplete="tel" />
                  <span class="field-error hidden" id="err-phone"></span>
                </div>
                <div class="field">
                  <label for="co-email">Email nhận thông báo (tùy chọn)</label>
                  <input id="co-email" name="email" type="email" class="input" placeholder="nhavuon@example.vn" autocomplete="email" />
                  <span class="field-error hidden" id="err-email"></span>
                </div>
                <div class="field">
                  <label for="co-province">Tỉnh / Thành phố <span class="req">*</span></label>
                  <select id="co-province" name="province" class="select" required>
                    <option value="">Chọn tỉnh / thành phố</option>
                    ${PROVINCES.map((pv) => `<option value="${escapeHtml(pv)}">${escapeHtml(pv)}</option>`).join('')}
                  </select>
                  <span class="field-error hidden" id="err-province"></span>
                </div>
                <div class="field">
                  <label for="co-address">Địa chỉ giao hàng chi tiết <span class="req">*</span></label>
                  <textarea id="co-address" name="address" class="textarea" rows="2" required placeholder="Số nhà, thôn/xóm, xã/phường, quận/huyện..."></textarea>
                  <span class="field-error hidden" id="err-address"></span>
                </div>
                <div class="field">
                  <label for="co-payment">Phương thức thanh toán</label>
                  <select id="co-payment" name="payment_method" class="select">
                    <option value="cod">Thanh toán khi nhận hàng (COD)</option>
                    <option value="bank_transfer">Chuyển khoản ngân hàng (xác nhận qua Zalo/Hotline)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="co-note">Ghi chú đơn hàng</label>
                  <textarea id="co-note" name="note" class="textarea" rows="2" placeholder="Ví dụ: giao giờ hành chính, xuất hóa đơn VAT..."></textarea>
                </div>
                <button type="submit" id="mk-checkout-submit" class="btn btn-accent btn-lg btn-full mt-2">
                  Xác nhận đặt hàng (${escapeHtml(formatVnd(preview.totalAmount))})
                </button>
                <p class="text-xs text-muted">Cần mua theo số lượng thùng/đại lý? <a href="/bao-gia-si" class="text-primary font-semibold" style="text-decoration:underline;">Gửi yêu cầu báo giá sỉ tại đây</a>.</p>
              </form>
            </div>
          </div>
        </div>
      </section>
    `;

    // Bind cart quantity controls
    mainEl.querySelectorAll('[data-cart-dec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vid = Number(btn.dataset.cartDec);
        const cur = MK.cart.read().find((i) => Number(i.variant_id) === vid);
        if (cur) {
          MK.cart.setQty(vid, Math.max(1, cur.quantity - 1));
          renderState();
        }
      });
    });
    mainEl.querySelectorAll('[data-cart-inc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const vid = Number(btn.dataset.cartInc);
        const max = Number(btn.dataset.cartMax) || 500;
        const cur = MK.cart.read().find((i) => Number(i.variant_id) === vid);
        if (cur) {
          MK.cart.setQty(vid, Math.min(max, cur.quantity + 1));
          renderState();
        }
      });
    });
    mainEl.querySelectorAll('[data-cart-input]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const vid = Number(inp.dataset.cartInput);
        MK.cart.setQty(vid, Number(inp.value) || 1);
        renderState();
      });
    });
    mainEl.querySelectorAll('[data-cart-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        MK.cart.remove(Number(btn.dataset.cartRemove));
        renderState();
      });
    });
    document.getElementById('mk-cart-clear').addEventListener('click', () => {
      MK.cart.clear();
      renderState();
    });

    // Submit order
    const form = document.getElementById('mk-checkout-form');
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      form.querySelectorAll('.field-error').forEach((el) => {
        el.textContent = '';
        el.classList.add('hidden');
      });
      form.querySelectorAll('.invalid').forEach((el) => el.classList.remove('invalid'));

      const submitBtn = document.getElementById('mk-checkout-submit');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang xử lý đơn hàng...';

      const payload = {
        customer_name: form.customer_name.value.trim(),
        phone: form.phone.value.trim(),
        email: form.email.value.trim(),
        province: form.province.value.trim(),
        address: form.address.value.trim(),
        payment_method: form.payment_method.value,
        note: form.note.value.trim(),
        items: items.map((i) => ({ variant_id: i.variant_id, quantity: i.quantity })),
      };

      try {
        const res = await MK.api('/api/orders', { method: 'POST', body: payload });
        const order = res.order;
        MK.cart.clear();
        mainEl.innerHTML = `
          <section class="section section-white section-no-border">
            <div class="container" style="max-width:760px;">
              <div class="callout callout-success">
                <h1 style="font-size:24px;color:#14532D;">Đặt hàng thành công!</h1>
                <p class="mt-2">Mã đơn hàng của bạn: <strong class="mono" style="font-size:18px;">${escapeHtml(order.order_code)}</strong></p>
                <p class="text-sm mt-1">Vui lòng lưu lại mã đơn và số điện thoại <strong class="tabular">${escapeHtml(order.phone)}</strong> để tra cứu tiến độ giao hàng.</p>
              </div>
              <div class="panel mt-4">
                <h2 style="font-size:17px;" class="mb-3">Chi tiết đơn ${escapeHtml(order.order_code)}</h2>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Sản phẩm</th><th>SKU</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr></thead>
                    <tbody>
                      ${order.items
                        .map(
                          (it) => `<tr><td>${escapeHtml(it.product_name)} (${escapeHtml(it.variant_label)})</td><td class="mono">${escapeHtml(it.sku)}</td><td class="tabular">${it.quantity}</td><td class="tabular">${escapeHtml(formatVnd(it.unit_price))}</td><td class="tabular font-bold">${escapeHtml(formatVnd(it.line_total))}</td></tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>
                <div class="mt-4 text-sm tabular" style="text-align:right;line-height:1.8;">
                  <div>Tạm tính: <strong>${escapeHtml(formatVnd(order.subtotal))}</strong></div>
                  <div>Chiết khấu (${order.discountRate}%): <strong>-${escapeHtml(formatVnd(order.discountAmount))}</strong></div>
                  <div>Phí giao hàng: <strong>${order.shippingFee === 0 ? 'Miễn phí' : escapeHtml(formatVnd(order.shippingFee))}</strong></div>
                  <div style="font-size:18px;color:var(--primary);">Tổng cộng: <strong>${escapeHtml(formatVnd(order.totalAmount))}</strong></div>
                </div>
                <div class="flex flex-wrap gap-3 mt-6">
                  <a href="/tra-cuu-don-hang?code=${encodeURIComponent(order.order_code)}&phone=${encodeURIComponent(order.phone)}" class="btn btn-primary">Tra cứu trạng thái đơn</a>
                  <a href="/san-pham" class="btn btn-outline">Tiếp tục mua sắm</a>
                </div>
              </div>
            </div>
          </section>
        `;
        MK.toast(`Đã tạo đơn hàng ${order.order_code}!`);
      } catch (err) {
        if (err.fields) {
          Object.entries(err.fields).forEach(([k, msg]) => {
            const errEl = document.getElementById(`err-${k}`);
            if (errEl) {
              errEl.textContent = msg;
              errEl.classList.remove('hidden');
            }
            const fieldInput = form.querySelector(`[name="${CSS.escape(k)}"]`);
            if (fieldInput) fieldInput.classList.add('invalid');
          });
        }
        MK.toast(err.message, 'error');
        submitBtn.disabled = false;
        submitBtn.textContent = `Xác nhận đặt hàng (${formatVnd(preview.totalAmount)})`;
      }
    });

    MK.refreshIcons();
  }

  await renderState();
};
