'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.about = async function renderAbout(mainEl) {
  const MK = window.MKApp;
  const { escapeHtml } = MK;
  const co = MK.company || {};

  mainEl.innerHTML = `
    <section class="section section-soft">
      <div class="container">
        <nav class="breadcrumb"><a href="/">Trang chủ</a><span>/</span><span class="current">Giới thiệu &amp; Kho vận</span></nav>
        <div class="hero-grid">
          <div>
            <span class="badge badge-primary mb-2">${escapeHtml(co.abbrev || 'MKPC.,CORP')} · MST: ${escapeHtml(co.taxCode || '0102850285')}</span>
            <h1 style="font-size:clamp(26px,3.2vw,36px);">${escapeHtml(co.fullName || 'Công ty CP Thương mại Bảo Vệ Thực Vật Minh Khai')}</h1>
            <p class="text-muted mt-3" style="max-width:62ch;">
              Thành lập từ năm ${escapeHtml(co.establishedYear || 2008)}, Minh Khai chuyên phân phối thuốc bảo vệ thực vật, phân bón lá vi lượng và chế phẩm sinh học chính hãng. Chúng tôi đồng hành cùng hơn 450 đại lý VTNN và hợp tác xã trên cả nước từ khâu chọn hoạt chất đến hướng dẫn kỹ thuật đồng ruộng.
            </p>
            <div class="mt-4 text-sm" style="line-height:1.8;">
              <div><strong>Tên quốc tế:</strong> ${escapeHtml(co.intlName || '')}</div>
              <div><strong>Trụ sở chính:</strong> ${escapeHtml(co.headquarters || '')}</div>
              <div class="tabular"><strong>Hotline / Zalo:</strong> ${escapeHtml(co.hotline || '')} · <strong>ĐT văn phòng:</strong> ${escapeHtml(co.landline || '')}</div>
              <div><strong>Email:</strong> ${escapeHtml(co.email || '')}</div>
            </div>
            <div class="flex flex-wrap gap-3 mt-6">
              <a href="/bao-gia-si" class="btn btn-accent">Đăng ký làm đại lý phân phối</a>
              <a href="/san-pham" class="btn btn-outline">Xem danh mục sản phẩm</a>
            </div>
          </div>

          <div class="grid grid-2">
            <div class="panel"><div class="hero-stat-num tabular">${escapeHtml(co.establishedYear || 2008)}</div><div class="hero-stat-label">Năm thành lập</div></div>
            <div class="panel"><div class="hero-stat-num tabular">450+</div><div class="hero-stat-label">Đại lý VTNN toàn quốc</div></div>
            <div class="panel"><div class="hero-stat-num tabular">14+</div><div class="hero-stat-label">Hoạt chất chủ lực chuẩn hóa</div></div>
            <div class="panel"><div class="hero-stat-num tabular">3 kho</div><div class="hero-stat-label">Trung tâm phân phối vùng miền</div></div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-white">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Hệ thống kho vận &amp; điểm giao nhận đại lý</h2>
            <p class="section-sub">Đảm bảo cung ứng nhanh, đúng tiến độ mùa vụ cho Miền Bắc, Tây Nguyên và Đồng bằng sông Cửu Long.</p>
          </div>
        </div>
        <div class="grid grid-3 grid-gap-lg">
          ${(co.warehouses || [])
            .map(
              (w) => `
              <div class="panel">
                <div class="flex items-center justify-between gap-2 mb-2">
                  <span class="badge badge-primary">${escapeHtml(w.city)}</span>
                  <span class="mono text-xs font-semibold">${escapeHtml(w.phone)}</span>
                </div>
                <h3 style="font-size:17px;">${escapeHtml(w.region)}</h3>
                <p class="text-sm text-muted mt-2">${escapeHtml(w.address)}</p>
                <p class="text-xs text-muted mt-3 pt-3" style="border-top:1px solid var(--border);"><strong>Phạm vi:</strong> ${escapeHtml(w.coverage)}</p>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="section section-soft section-no-border">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Nhãn hàng &amp; đối tác cung ứng chiến lược</h2>
            <p class="section-sub">Nguồn hoạt chất và công nghệ phối chế từ các tập đoàn nông dược hàng đầu trong và ngoài nước.</p>
          </div>
        </div>
        <div class="grid grid-4">
          ${(co.partners || [])
            .map(
              (pt) => `
              <div class="partner-card">
                <span class="partner-code" style="background:${escapeHtml(pt.accent)};">${escapeHtml(pt.code)}</span>
                <div style="min-width:0;">
                  <div class="font-bold text-primary text-sm">${escapeHtml(pt.name)}</div>
                  <div class="text-xs text-muted">${escapeHtml(pt.origin)} · ${escapeHtml(pt.scope)}</div>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
  MK.refreshIcons();
};
