'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.admin = async function renderAdmin(mainEl) {
  const MK = window.MKApp;
  const { escapeHtml, formatVnd, formatDateTime, statusLabels, safeImage } = MK;

  let currentUser = null;
  let activeTab = 'dashboard';
  let metaCache = { categories: [], crops: [], pests: [] };

  async function checkSession() {
    try {
      const res = await MK.api('/api/auth/me');
      currentUser = res && res.authenticated ? res.user : null;
    } catch {
      currentUser = null;
    }
  }

  function renderLogin() {
    mainEl.innerHTML = `
      <section class="admin-login-page">
        <div class="container admin-login-layout">
          <div class="admin-login-story">
            <a class="admin-login-brand" href="/" aria-label="Minh Khai BVTV, về cửa hàng">
              <span class="admin-brand-mark">MK</span>
              <span>Minh Khai <small>Bảo vệ thực vật</small></span>
            </a>
            <p class="admin-login-kicker">Không gian vận hành</p>
            <h1>Đơn hàng, sản phẩm<br />và mùa vụ trong tầm tay.</h1>
            <p class="admin-login-copy">Đăng nhập dành cho quản trị viên và nhân viên xử lý đơn hàng, tồn kho, báo giá và cẩm nang kỹ thuật.</p>
            <a class="admin-return-link" href="/">← Trở về cửa hàng</a>
          </div>
          <div class="admin-login-card">
            <p class="admin-login-kicker">Tài khoản nội bộ</p>
            <h2>Đăng nhập</h2>
            <p class="text-sm text-muted mt-1">Nhập thông tin tài khoản được cấp.</p>
            <div id="mk-login-err" class="callout callout-danger hidden mt-4 text-sm" role="alert"></div>
            <form id="mk-login-form" class="flex flex-col gap-3 mt-4">
              <div class="field">
                <label for="adm-user">Tên đăng nhập hoặc email</label>
                <input id="adm-user" class="input" required autocomplete="username" placeholder="admin" />
              </div>
              <div class="field">
                <label for="adm-pass">Mật khẩu</label>
                <input id="adm-pass" type="password" class="input" required autocomplete="current-password" placeholder="••••••••" />
              </div>
              <button type="submit" id="mk-login-btn" class="btn btn-primary btn-lg btn-full mt-2">Vào khu vực làm việc</button>
            </form>
          </div>
        </div>
      </section>
    `;

    document.getElementById('mk-login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errBox = document.getElementById('mk-login-err');
      errBox.classList.add('hidden');
      const btn = document.getElementById('mk-login-btn');
      btn.disabled = true;
      try {
        const res = await MK.api('/api/auth/login', {
          method: 'POST',
          body: {
            username: document.getElementById('adm-user').value.trim(),
            password: document.getElementById('adm-pass').value,
          },
        });
        currentUser = res.user;
        MK.toast('Đăng nhập quản trị thành công.');
        await renderConsole();
      } catch (err) {
        errBox.textContent = err.message;
        errBox.classList.remove('hidden');
        btn.disabled = false;
      }
    });
  }

  async function renderConsole() {
    metaCache = await MK.api('/api/admin/meta');

    mainEl.innerHTML = `
      <div class="admin-portal">
        <header class="admin-masthead">
          <div class="container admin-masthead-inner">
            <a class="admin-masthead-brand" href="/" aria-label="Minh Khai BVTV, về cửa hàng">
              <span class="admin-brand-mark">MK</span>
              <span>Minh Khai <small>Điều hành</small></span>
            </a>
            <div class="admin-masthead-user">
              <div class="admin-user-copy">
                <strong>${escapeHtml(currentUser.full_name)}</strong>
                <span>${escapeHtml(currentUser.username)} · ${escapeHtml(currentUser.role)}</span>
              </div>
              <button type="button" id="adm-change-pw-btn" class="btn btn-outline btn-sm">Đổi mật khẩu</button>
              <button type="button" id="adm-logout-btn" class="btn btn-danger btn-sm">Đăng xuất</button>
            </div>
          </div>
          ${
            currentUser.must_change_password
              ? `<div class="container"><div class="callout callout-warning admin-password-warning text-sm">
                  <strong>Cần đổi mật khẩu khởi tạo.</strong> Hãy cập nhật mật khẩu để bảo vệ tài khoản.
                </div></div>`
              : ''
          }
        </header>

        <section class="admin-console">
          <div class="container admin-layout">
            <aside class="admin-sidebar" aria-label="Khu vực làm việc">
              <p class="admin-sidebar-heading">Vận hành</p>
              <nav class="admin-tabs" role="tablist" aria-label="Điều hướng quản trị">
                <button type="button" class="admin-tab ${activeTab === 'dashboard' ? 'active' : ''}" data-tab="dashboard" role="tab" aria-selected="${activeTab === 'dashboard'}" aria-controls="mk-admin-panel"><i data-lucide="layout-dashboard" aria-hidden="true"></i><span>Tổng quan</span></button>
                <button type="button" class="admin-tab ${activeTab === 'products' ? 'active' : ''}" data-tab="products" role="tab" aria-selected="${activeTab === 'products'}" aria-controls="mk-admin-panel"><i data-lucide="sprout" aria-hidden="true"></i><span>Sản phẩm &amp; Tồn kho</span></button>
                <button type="button" class="admin-tab ${activeTab === 'orders' ? 'active' : ''}" data-tab="orders" role="tab" aria-selected="${activeTab === 'orders'}" aria-controls="mk-admin-panel"><i data-lucide="clipboard-list" aria-hidden="true"></i><span>Đơn hàng</span></button>
                <button type="button" class="admin-tab ${activeTab === 'quotes' ? 'active' : ''}" data-tab="quotes" role="tab" aria-selected="${activeTab === 'quotes'}" aria-controls="mk-admin-panel"><i data-lucide="messages-square" aria-hidden="true"></i><span>Báo giá sỉ</span></button>
                <button type="button" class="admin-tab ${activeTab === 'articles' ? 'active' : ''}" data-tab="articles" role="tab" aria-selected="${activeTab === 'articles'}" aria-controls="mk-admin-panel"><i data-lucide="book-open-text" aria-hidden="true"></i><span>Cẩm nang</span></button>
                <button type="button" class="admin-tab ${activeTab === 'audit' ? 'active' : ''}" data-tab="audit" role="tab" aria-selected="${activeTab === 'audit'}" aria-controls="mk-admin-panel"><i data-lucide="history" aria-hidden="true"></i><span>Nhật ký hệ thống</span></button>
              </nav>
              <div class="admin-sidebar-note">
                <span class="admin-online-mark" aria-hidden="true"></span>
                <span>Hệ thống vận hành</span>
              </div>
            </aside>
            <div class="admin-workspace">
              <div id="mk-admin-panel" class="admin-panel" role="tabpanel">Đang tải dữ liệu...</div>
            </div>
          </div>
        </section>
      </div>
    `;

    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTab = btn.dataset.tab;
        document.querySelectorAll('[data-tab]').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', String(b === btn));
        });
        loadTab(activeTab);
      });
    });

    document.getElementById('adm-logout-btn').addEventListener('click', async () => {
      await MK.api('/api/auth/logout', { method: 'POST' });
      currentUser = null;
      MK.toast('Đã đăng xuất.');
      renderLogin();
    });

    document.getElementById('adm-change-pw-btn').addEventListener('click', () => {
      MK.openModal(
        'Đổi mật khẩu quản trị',
        `
          <form id="mk-pw-form" class="flex flex-col gap-3">
            <div class="field"><label>Mật khẩu hiện tại</label><input name="current_password" type="password" class="input" required /></div>
            <div class="field"><label>Mật khẩu mới (tối thiểu 8 ký tự, gồm chữ và số)</label><input name="new_password" type="password" class="input" required minlength="8" /></div>
            <button type="submit" class="btn btn-primary">Lưu mật khẩu mới</button>
          </form>
        `
      );
      document.getElementById('mk-pw-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await MK.api('/api/auth/change-password', {
            method: 'POST',
            body: {
              current_password: e.target.current_password.value,
              new_password: e.target.new_password.value,
            },
          });
          currentUser.must_change_password = false;
          MK.closeModal();
          MK.toast('Đã đổi mật khẩu thành công!');
          renderConsole();
        } catch (err) {
          MK.toast(err.message, 'error');
        }
      });
    });

    await loadTab(activeTab);
    MK.refreshIcons();
  }

  async function loadTab(tab) {
    const panel = document.getElementById('mk-admin-panel');
    if (!panel) return;
    panel.innerHTML = '<p class="text-muted">Đang tải...</p>';

    if (tab === 'dashboard') {
      const data = await MK.api('/api/admin/dashboard');
      const k = data.kpis;
      panel.innerHTML = `
        <div class="grid grid-4 mb-6">
          <div class="kpi-card"><div class="text-xs text-muted">Tổng sản phẩm hoạt động</div><div class="kpi-value tabular">${k.productsActive} / ${k.productsTotal}</div></div>
          <div class="kpi-card amber"><div class="text-xs text-muted">Đơn hàng chờ xác nhận</div><div class="kpi-value tabular">${k.ordersPending} <span class="text-sm text-muted">/ ${k.ordersTotal}</span></div></div>
          <div class="kpi-card"><div class="text-xs text-muted">Doanh thu (không gồm hủy)</div><div class="kpi-value tabular">${escapeHtml(formatVnd(k.revenueTotal))}</div></div>
          <div class="kpi-card amber"><div class="text-xs text-muted">Báo giá sỉ mới</div><div class="kpi-value tabular">${k.quotesNew} <span class="text-sm text-muted">/ ${k.quotesTotal}</span></div></div>
        </div>

        <div class="flex flex-wrap gap-2 mb-6">
          <a href="/api/admin/export/products" class="btn btn-outline btn-sm" download>Xuất CSV Tồn kho</a>
          <a href="/api/admin/export/orders" class="btn btn-outline btn-sm" download>Xuất CSV Đơn hàng</a>
          <a href="/api/admin/export/quotes" class="btn btn-outline btn-sm" download>Xuất CSV Báo giá sỉ</a>
        </div>

        <div class="grid grid-2">
          <div class="panel">
            <h2 style="font-size:17px;" class="mb-3">Cảnh báo quy cách sắp hết hàng (≤ 30)</h2>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Quy cách</th><th>Tồn</th></tr></thead>
                <tbody>
                  ${(data.lowStock || []).length
                    ? data.lowStock.map((s) => `<tr><td class="mono">${escapeHtml(s.sku)}</td><td>${escapeHtml(s.product_name)}</td><td>${escapeHtml(s.label)}</td><td class="tabular font-bold text-danger">${s.stock_qty}</td></tr>`).join('')
                    : '<tr><td colspan="4" class="text-muted">Tất cả quy cách đều còn đủ tồn kho.</td></tr>'}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <h2 style="font-size:17px;" class="mb-3">Hoạt động gần đây</h2>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Thời gian</th><th>Người dùng</th><th>Thao tác</th><th>Đối tượng</th></tr></thead>
                <tbody>
                  ${(data.recentAudit || [])
                    .map((a) => `<tr><td class="text-xs tabular">${escapeHtml(formatDateTime(a.created_at))}</td><td>${escapeHtml(a.username)}</td><td class="mono text-xs">${escapeHtml(a.action)}</td><td class="text-xs">${escapeHtml(a.entity_type)} #${escapeHtml(a.entity_id)}</td></tr>`)
                    .join('')}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `;
    } else if (tab === 'products') {
      const data = await MK.api('/api/admin/products?limit=100');
      const items = data.items || [];
      panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 style="font-size:18px;">Quản lý sản phẩm &amp; quy cách (${items.length})</h2>
          <div class="flex flex-wrap gap-2">
            <a href="/api/admin/export/products" class="btn btn-outline btn-sm" download>Xuất CSV Sản phẩm</a>
            <button type="button" id="adm-new-prod-btn" class="btn btn-primary btn-sm">+ Thêm sản phẩm mới</button>
          </div>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:860px;">
            <thead><tr><th>Ảnh</th><th>Sản phẩm</th><th>Nhóm</th><th>Quy cách &amp; Giá / Tồn kho</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (p) => `
                  <tr>
                    <td><img src="${escapeHtml(safeImage(p.image_url))}" alt="" style="width:44px;height:44px;object-fit:contain;background:var(--surface);border:1px solid var(--border);border-radius:3px;" /></td>
                    <td>
                      <a href="/san-pham/${escapeHtml(p.slug)}" target="_blank" class="font-bold text-primary">${escapeHtml(p.name)}</a>
                      <div class="text-xs text-muted">${escapeHtml(p.active_ingredient)}</div>
                    </td>
                    <td class="text-xs">${escapeHtml(p.category_name)}</td>
                    <td class="text-xs">
                      ${(p.variants || [])
                        .map(
                          (v) => `<div class="tabular"><strong>${escapeHtml(v.label)}</strong> (<span class="mono">${escapeHtml(v.sku)}</span>): ${escapeHtml(formatVnd(v.price))} · Kho: <strong>${v.stock_qty}</strong></div>`
                        )
                        .join('') || '<span class="text-danger">Chưa có quy cách</span>'}
                    </td>
                    <td><span class="badge ${p.is_active ? 'badge-success' : 'badge-danger'}">${p.is_active ? 'Đang bán' : 'Đang ẩn'}</span></td>
                    <td>
                      <div class="flex flex-wrap gap-2">
                        <button type="button" class="btn btn-outline btn-sm" data-edit-prod="${escapeHtml(p.slug)}">Sửa</button>
                        <button type="button" class="btn btn-outline btn-sm" data-manage-var="${escapeHtml(p.slug)}">Quy cách</button>
                        ${currentUser.role === 'admin' ? `<button type="button" class="btn btn-outline btn-sm" data-hide-prod="${p.id}" data-hide-name="${escapeHtml(p.name)}">Ẩn</button>` : ''}
                      </div>
                    </td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;

      const bySlug = new Map(items.map((p) => [p.slug, p]));
      document.getElementById('adm-new-prod-btn').addEventListener('click', () => openProductModal(null));
      panel.querySelectorAll('[data-edit-prod]').forEach((b) => {
        b.addEventListener('click', () => openProductModal(bySlug.get(b.dataset.editProd)));
      });
      panel.querySelectorAll('[data-manage-var]').forEach((b) => {
        b.addEventListener('click', () => openVariantsModal(bySlug.get(b.dataset.manageVar)));
      });
      panel.querySelectorAll('[data-hide-prod]').forEach((b) => {
        b.addEventListener('click', async () => {
          if (!window.confirm(`Ẩn sản phẩm "${b.dataset.hideName}"? Dữ liệu và lịch sử đơn hàng sẽ được giữ lại.`)) return;
          try {
            await MK.api(`/api/admin/products/${b.dataset.hideProd}`, { method: 'DELETE' });
            MK.toast('Đã ẩn sản phẩm; dữ liệu vẫn được giữ lại.');
            loadTab('products');
          } catch (err) {
            MK.toast(err.message, 'error');
          }
        });
      });
    } else if (tab === 'orders') {
      const data = await MK.api('/api/admin/orders');
      const items = data.items || [];
      panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 style="font-size:18px;">Quản lý đơn hàng (${items.length})</h2>
          <a href="/api/admin/export/orders" class="btn btn-outline btn-sm" download>Xuất CSV Đơn hàng</a>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:920px;">
            <thead><tr><th>Mã đơn / Ngày</th><th>Khách hàng</th><th>Sản phẩm</th><th>Tổng tiền</th><th>Trạng thái &amp; Cập nhật</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (o) => `
                  <tr>
                    <td><div class="mono font-bold text-primary">${escapeHtml(o.order_code)}</div><div class="text-xs text-muted tabular">${escapeHtml(formatDateTime(o.created_at))}</div></td>
                    <td class="text-xs"><strong>${escapeHtml(o.customer_name)}</strong><div class="tabular">${escapeHtml(o.phone)}</div><div>${escapeHtml(o.address)}, ${escapeHtml(o.province)}</div></td>
                    <td class="text-xs">${(o.items || []).map((it) => `<div>${escapeHtml(it.product_name)} (${escapeHtml(it.variant_label)}) × ${it.quantity}</div>`).join('')}</td>
                    <td class="tabular"><strong class="text-primary">${escapeHtml(formatVnd(o.total_amount))}</strong><div class="text-xs text-muted">CK: ${o.discount_rate}% · Ship: ${formatVnd(o.shipping_fee)}</div></td>
                    <td>
                      <div class="flex flex-col gap-2" style="min-width:200px;">
                        <select class="select" data-order-status="${o.id}" style="min-height:36px;">
                          ${['pending', 'confirmed', 'shipping', 'completed', 'cancelled']
                            .map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${statusLabels[st]}</option>`)
                            .join('')}
                        </select>
                        <input class="input" data-order-note="${o.id}" placeholder="Ghi chú nội bộ..." value="${escapeHtml(o.admin_note || '')}" style="min-height:34px;font-size:12.5px;" />
                        <button type="button" class="btn btn-primary btn-sm" data-save-order="${o.id}">Lưu trạng thái</button>
                      </div>
                    </td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
      panel.querySelectorAll('[data-save-order]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.saveOrder;
          const status = panel.querySelector(`[data-order-status="${id}"]`).value;
          const admin_note = panel.querySelector(`[data-order-note="${id}"]`).value.trim();
          try {
            await MK.api(`/api/admin/orders/${id}`, { method: 'PATCH', body: { status, admin_note } });
            MK.toast('Đã cập nhật trạng thái đơn hàng.');
            loadTab('orders');
          } catch (err) {
            MK.toast(err.message, 'error');
          }
        });
      });
    } else if (tab === 'quotes') {
      const data = await MK.api('/api/admin/quotes');
      const items = data.items || [];
      panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 style="font-size:18px;">Yêu cầu báo giá sỉ đại lý (${items.length})</h2>
          <a href="/api/admin/export/quotes" class="btn btn-outline btn-sm" download>Xuất CSV Báo giá sỉ</a>
        </div>
        <div class="table-wrap">
          <table class="data-table" style="min-width:920px;">
            <thead><tr><th>Mã BG / Ngày</th><th>Đại lý / Liên hệ</th><th>Sản phẩm &amp; SL</th><th>Ghi chú khách</th><th>Xử lý &amp; Báo giá</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (q) => `
                  <tr>
                    <td><div class="mono font-bold text-primary">${escapeHtml(q.quote_code)}</div><div class="text-xs text-muted tabular">${escapeHtml(formatDateTime(q.created_at))}</div></td>
                    <td class="text-xs"><strong>${escapeHtml(q.contact_name)}</strong> (${escapeHtml(q.store_name || 'Chưa rõ')})<div class="tabular">${escapeHtml(q.phone)}</div><div>${escapeHtml(q.region)}</div></td>
                    <td class="text-xs"><strong>${escapeHtml(q.product_name || 'Tổng hợp')}</strong><div>${escapeHtml(q.variant_label)} ${escapeHtml(q.estimated_qty)}</div></td>
                    <td class="text-xs">${escapeHtml(q.notes || '—')}</td>
                    <td>
                      <div class="flex flex-col gap-2" style="min-width:210px;">
                        <select class="select" data-quote-status="${q.id}" style="min-height:36px;">
                          <option value="new" ${q.status === 'new' ? 'selected' : ''}>Mới tiếp nhận</option>
                          <option value="quoted" ${q.status === 'quoted' ? 'selected' : ''}>Đã báo giá</option>
                          <option value="completed" ${q.status === 'completed' ? 'selected' : ''}>Hoàn tất</option>
                          <option value="cancelled" ${q.status === 'cancelled' ? 'selected' : ''}>Đã hủy</option>
                        </select>
                        <input class="input tabular" type="number" data-quote-amt="${q.id}" placeholder="Số tiền báo (VNĐ)" value="${q.quoted_amount !== null && q.quoted_amount !== undefined ? q.quoted_amount : ''}" style="min-height:34px;font-size:12.5px;" />
                        <input class="input" data-quote-note="${q.id}" placeholder="Ghi chú nội bộ..." value="${escapeHtml(q.admin_note || '')}" style="min-height:34px;font-size:12.5px;" />
                        <button type="button" class="btn btn-primary btn-sm" data-save-quote="${q.id}">Cập nhật</button>
                      </div>
                    </td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
      panel.querySelectorAll('[data-save-quote]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.saveQuote;
          const status = panel.querySelector(`[data-quote-status="${id}"]`).value;
          const rawAmt = panel.querySelector(`[data-quote-amt="${id}"]`).value.trim();
          const admin_note = panel.querySelector(`[data-quote-note="${id}"]`).value.trim();
          try {
            await MK.api(`/api/admin/quotes/${id}`, {
              method: 'PATCH',
              body: { status, quoted_amount: rawAmt === '' ? null : Number(rawAmt), admin_note },
            });
            MK.toast('Đã cập nhật yêu cầu báo giá.');
            loadTab('quotes');
          } catch (err) {
            MK.toast(err.message, 'error');
          }
        });
      });
    } else if (tab === 'articles') {
      const data = await MK.api('/api/admin/articles');
      const items = data.items || [];
      panel.innerHTML = `
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 style="font-size:18px;">Quản lý bài viết Cẩm nang (${items.length})</h2>
          <button type="button" id="adm-new-art-btn" class="btn btn-primary btn-sm">+ Thêm bài viết</button>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Tiêu đề</th><th>Chuyên mục</th><th>Tác giả</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${items
                .map(
                  (a) => `<tr><td><a href="/cam-nang/${escapeHtml(a.slug)}" target="_blank" class="font-bold text-primary">${escapeHtml(a.title)}</a></td><td class="text-xs">${escapeHtml(a.category)}</td><td class="text-xs">${escapeHtml(a.author_name)}</td><td><span class="badge ${a.is_published ? 'badge-success' : 'badge-neutral'}">${a.is_published ? 'Xuất bản' : 'Nháp'}</span></td><td><button type="button" class="btn btn-outline btn-sm" data-edit-art="${a.id}">Sửa</button></td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
      const byId = new Map(items.map((a) => [String(a.id), a]));
      document.getElementById('adm-new-art-btn').addEventListener('click', () => openArticleModal(null));
      panel.querySelectorAll('[data-edit-art]').forEach((b) => {
        b.addEventListener('click', () => openArticleModal(byId.get(b.dataset.editArt)));
      });
    } else if (tab === 'audit') {
      const data = await MK.api('/api/admin/audit-logs');
      panel.innerHTML = `
        <h2 style="font-size:18px;" class="mb-4">Nhật ký hệ thống (100 sự kiện gần nhất)</h2>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Hành động</th><th>Đối tượng</th><th>Chi tiết</th><th>IP</th></tr></thead>
            <tbody>
              ${(data.items || [])
                .map(
                  (l) => `<tr><td class="text-xs tabular">${escapeHtml(formatDateTime(l.created_at))}</td><td class="text-xs font-semibold">${escapeHtml(l.username)}</td><td class="mono text-xs">${escapeHtml(l.action)}</td><td class="text-xs">${escapeHtml(l.entity_type)} #${escapeHtml(l.entity_id)}</td><td class="text-xs mono">${escapeHtml(l.details_json || '')}</td><td class="text-xs mono">${escapeHtml(l.ip_address)}</td></tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    }
  }

  function openProductModal(prod) {
    const isEdit = Boolean(prod);
    const cropIds = new Set((prod?.crops || []).map((c) => Number(c.id)));
    MK.openModal(
      isEdit ? `Chỉnh sửa: ${prod.name}` : 'Thêm sản phẩm BVTV mới',
      `
        <form id="mk-prod-form" class="flex flex-col gap-3">
          <div class="grid grid-2">
            <div class="field"><label>Tên sản phẩm <span class="req">*</span></label><input name="name" class="input" required value="${escapeHtml(prod?.name || '')}" /></div>
            <div class="field"><label>Nhóm sản phẩm <span class="req">*</span></label>
              <select name="category_id" class="select" required>
                ${(metaCache.categories || []).map((c) => `<option value="${c.id}" ${prod?.category_id === c.id ? 'selected' : ''}>${escapeHtml(c.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div class="grid grid-2">
            <div class="field"><label>Hoạt chất <span class="req">*</span></label><input name="active_ingredient" class="input" required value="${escapeHtml(prod?.active_ingredient || '')}" /></div>
            <div class="field"><label>Nhóm tác dụng (IRAC/FRAC)</label><input name="action_group" class="input" value="${escapeHtml(prod?.action_group || '')}" /></div>
          </div>
          <div class="grid grid-3">
            <div class="field"><label>Số đăng ký</label><input name="reg_number" class="input mono" value="${escapeHtml(prod?.reg_number || '')}" /></div>
            <div class="field"><label>Liều bình 16L</label><input name="dosage_per_16l" type="number" step="0.1" class="input tabular" value="${prod?.dosage_per_16l ?? 15}" /></div>
            <div class="field"><label>Đơn vị liều</label><input name="dosage_unit" class="input" value="${escapeHtml(prod?.dosage_unit || 'ml')}" /></div>
          </div>
          <div class="grid grid-2">
            <div class="field"><label>Thời gian cách ly (PHI)</label><input name="phi_label" class="input" value="${escapeHtml(prod?.phi_label || '7 ngày')}" /></div>
            <div class="field"><label>Dạng thuốc</label><input name="formulation" class="input" value="${escapeHtml(prod?.formulation || '')}" /></div>
          </div>
          <div class="field">
            <label>Đường dẫn ảnh sản phẩm (hoặc tải ảnh thật JPG/PNG/WebP ≤ 3MB)</label>
            <div class="flex gap-2">
              <input id="pf-img-url" name="image_url" class="input" value="${escapeHtml(prod?.image_url || '')}" placeholder="/assets/images/ten-sp.svg" />
              <input id="pf-file" type="file" accept="image/jpeg,image/png,image/webp" class="input" style="max-width:220px;" />
            </div>
          </div>
          <div class="field"><label>Tóm tắt công dụng <span class="req">*</span></label><textarea name="summary" class="textarea" required>${escapeHtml(prod?.summary || '')}</textarea></div>
          <div class="field"><label>Cảnh báo an toàn</label><textarea name="warning_text" class="textarea" rows="2">${escapeHtml(prod?.warning_text || '')}</textarea></div>
          <div class="field">
            <label>Cây trồng áp dụng</label>
            <div class="flex flex-wrap gap-3">
              ${(metaCache.crops || []).map((c) => `<label class="text-sm flex items-center gap-2"><input type="checkbox" name="crop_ids" value="${c.id}" ${cropIds.has(Number(c.id)) ? 'checked' : ''} />${escapeHtml(c.name)}</label>`).join('')}
            </div>
          </div>
          <div class="flex gap-4">
            <label class="text-sm flex items-center gap-2"><input type="checkbox" name="is_featured" ${prod?.is_featured ? 'checked' : ''} />Nổi bật</label>
            <label class="text-sm flex items-center gap-2"><input type="checkbox" name="is_new" ${prod?.is_new ? 'checked' : ''} />Sản phẩm mới</label>
            <label class="text-sm flex items-center gap-2"><input type="checkbox" name="is_active" ${!isEdit || prod?.is_active ? 'checked' : ''} />Hiển thị bán</label>
          </div>
          <button type="submit" class="btn btn-primary mt-2">${isEdit ? 'Lưu thay đổi sản phẩm' : 'Tạo sản phẩm'}</button>
        </form>
      `
    );

    const fileInput = document.getElementById('pf-file');
    fileInput.addEventListener('change', async () => {
      if (!fileInput.files || !fileInput.files[0]) return;
      const fd = new FormData();
      fd.append('image', fileInput.files[0]);
      try {
        const up = await MK.api('/api/admin/upload', { method: 'POST', body: fd });
        document.getElementById('pf-img-url').value = up.url;
        MK.toast('Đã tải ảnh lên thành công!');
      } catch (err) {
        MK.toast(err.message, 'error');
      }
    });

    document.getElementById('mk-prod-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const selectedCrops = [...f.querySelectorAll('input[name="crop_ids"]:checked')].map((el) => Number(el.value));
      const body = {
        name: f.name.value.trim(),
        category_id: Number(f.category_id.value),
        active_ingredient: f.active_ingredient.value.trim(),
        action_group: f.action_group.value.trim(),
        reg_number: f.reg_number.value.trim(),
        dosage_per_16l: Number(f.dosage_per_16l.value) || 0,
        dosage_unit: f.dosage_unit.value.trim() || 'ml',
        phi_label: f.phi_label.value.trim(),
        formulation: f.formulation.value.trim(),
        image_url: f.image_url.value.trim(),
        summary: f.summary.value.trim(),
        warning_text: f.warning_text.value.trim(),
        crop_ids: selectedCrops,
        is_featured: f.is_featured.checked,
        is_new: f.is_new.checked,
        is_active: f.is_active.checked,
      };
      try {
        if (isEdit) await MK.api(`/api/admin/products/${prod.id}`, { method: 'PUT', body });
        else await MK.api('/api/admin/products', { method: 'POST', body });
        MK.closeModal();
        MK.toast(isEdit ? 'Đã cập nhật sản phẩm.' : 'Đã thêm sản phẩm mới.');
        loadTab('products');
      } catch (err) {
        MK.toast(err.message, 'error');
      }
    });
  }

  function openVariantsModal(prod) {
    if (!prod) return;
    MK.openModal(
      `Quy cách & giá: ${prod.name}`,
      `
        <div class="table-wrap mb-4">
          <table class="data-table">
            <thead><tr><th>SKU</th><th>Quy cách</th><th>Giá (VNĐ)</th><th>Tồn kho</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${(prod.variants || [])
                .map(
                  (v) => `
                  <tr>
                    <td class="mono">${escapeHtml(v.sku)}</td>
                    <td>${escapeHtml(v.label)}</td>
                    <td><input type="number" class="input tabular" data-v-price="${v.id}" value="${v.price}" style="min-height:34px;width:130px;" /></td>
                    <td><input type="number" class="input tabular" data-v-stock="${v.id}" value="${v.stock_qty}" style="min-height:34px;width:90px;" /></td>
                    <td class="flex gap-2">
                      <button type="button" class="btn btn-primary btn-sm" data-save-var="${v.id}" ${v.is_active ? '' : 'disabled'}>Lưu</button>
                      ${v.is_active
                        ? `<button type="button" class="btn btn-outline btn-sm" data-hide-var="${v.id}" data-hide-sku="${escapeHtml(v.sku)}">Ẩn</button>`
                        : `<button type="button" class="btn btn-outline btn-sm" data-enable-var="${v.id}">Hiện lại</button>`}
                    </td>
                  </tr>
                `
                )
                .join('')}
            </tbody>
          </table>
        </div>
        <h3 style="font-size:15px;" class="mb-2">+ Thêm quy cách mới</h3>
        <form id="mk-new-var-form" class="grid grid-4" style="align-items:end;">
          <div class="field"><label>SKU</label><input name="sku" class="input mono" required placeholder="MK-NEW-001" /></div>
          <div class="field"><label>Quy cách</label><input name="label" class="input" required placeholder="Chai 500ml" /></div>
          <div class="field"><label>Giá (VNĐ)</label><input name="price" type="number" class="input tabular" required placeholder="120000" /></div>
          <div class="field"><label>Tồn kho</label><input name="stock_qty" type="number" class="input tabular" required value="50" /></div>
          <button type="submit" class="btn btn-accent">Thêm quy cách</button>
        </form>
      `
    );
    const body = document.getElementById('mk-modal-body');
    const byId = new Map((prod.variants || []).map((v) => [String(v.id), v]));
    body.querySelectorAll('[data-save-var]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.saveVar;
        const v = byId.get(id);
        const price = Number(body.querySelector(`[data-v-price="${id}"]`).value);
        const stock_qty = Number(body.querySelector(`[data-v-stock="${id}"]`).value);
        try {
          await MK.api(`/api/admin/variants/${id}`, {
            method: 'PUT',
            body: { ...v, price, stock_qty },
          });
          MK.toast(`Đã cập nhật ${v.sku}.`);
          loadTab('products');
        } catch (err) {
          MK.toast(err.message, 'error');
        }
      });
    });
    body.querySelectorAll('[data-hide-var]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm(`Ẩn quy cách ${btn.dataset.hideSku}? Tồn kho và lịch sử đơn hàng sẽ được giữ lại.`)) return;
        try {
          await MK.api(`/api/admin/variants/${btn.dataset.hideVar}`, { method: 'DELETE' });
          MK.toast('Đã ẩn quy cách; dữ liệu vẫn được giữ lại.');
          loadTab('products');
        } catch (err) {
          MK.toast(err.message, 'error');
        }
      });
    });
    body.querySelectorAll('[data-enable-var]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const variant = byId.get(btn.dataset.enableVar);
        if (!variant) return;
        try {
          await MK.api(`/api/admin/variants/${variant.id}`, {
            method: 'PUT',
            body: { ...variant, is_active: true },
          });
          MK.toast(`Đã mở bán lại ${variant.sku}.`);
          loadTab('products');
        } catch (err) {
          MK.toast(err.message, 'error');
        }
      });
    });
    document.getElementById('mk-new-var-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      try {
        await MK.api(`/api/admin/products/${prod.id}/variants`, {
          method: 'POST',
          body: { sku: f.sku.value.trim(), label: f.label.value.trim(), price: Number(f.price.value), stock_qty: Number(f.stock_qty.value) },
        });
        MK.closeModal();
        MK.toast('Đã thêm quy cách mới.');
        loadTab('products');
      } catch (err) {
        MK.toast(err.message, 'error');
      }
    });
  }

  function openArticleModal(art) {
    const isEdit = Boolean(art);
    MK.openModal(
      isEdit ? `Chỉnh sửa bài viết` : 'Thêm bài viết Cẩm nang mới',
      `
        <form id="mk-art-form" class="flex flex-col gap-3">
          <div class="field"><label>Tiêu đề <span class="req">*</span></label><input name="title" class="input" required value="${escapeHtml(art?.title || '')}" /></div>
          <div class="grid grid-2">
            <div class="field"><label>Chuyên mục</label><input name="category" class="input" value="${escapeHtml(art?.category || 'Kỹ thuật canh tác')}" /></div>
            <div class="field"><label>Tác giả</label><input name="author_name" class="input" value="${escapeHtml(art?.author_name || 'Phòng Kỹ thuật Minh Khai')}" /></div>
          </div>
          <div class="field"><label>Mô tả ngắn <span class="req">*</span></label><textarea name="excerpt" class="textarea" rows="2" required>${escapeHtml(art?.excerpt || '')}</textarea></div>
          <div class="field"><label>Nội dung HTML <span class="req">*</span></label><textarea name="content_html" class="textarea" rows="8" required>${escapeHtml(art?.content_html || '')}</textarea></div>
          <label class="text-sm flex items-center gap-2"><input type="checkbox" name="is_published" ${!isEdit || art?.is_published ? 'checked' : ''} />Xuất bản công khai</label>
          <button type="submit" class="btn btn-primary">${isEdit ? 'Lưu bài viết' : 'Đăng bài viết'}</button>
        </form>
      `
    );
    document.getElementById('mk-art-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const body = {
        title: f.title.value.trim(),
        category: f.category.value.trim(),
        author_name: f.author_name.value.trim(),
        excerpt: f.excerpt.value.trim(),
        content_html: f.content_html.value.trim(),
        is_published: f.is_published.checked,
      };
      try {
        if (isEdit) await MK.api(`/api/admin/articles/${art.id}`, { method: 'PUT', body });
        else await MK.api('/api/admin/articles', { method: 'POST', body });
        MK.closeModal();
        MK.toast('Đã lưu bài viết.');
        loadTab('articles');
      } catch (err) {
        MK.toast(err.message, 'error');
      }
    });
  }

  await checkSession();
  if (currentUser) await renderConsole();
  else renderLogin();
};
