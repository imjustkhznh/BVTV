'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.home = async function renderHome(mainEl) {
  const MK = window.MKApp;
  const { escapeHtml, safeImage, formatDate } = MK;

  const [filters, productsRes, articlesRes] = await Promise.all([
    MK.api('/api/filters'),
    MK.api('/api/products?limit=100'),
    MK.api('/api/articles'),
  ]);

  const categories = filters.categories || [];
  const crops = filters.crops || [];
  const products = productsRes.items || [];
  const latestArticles = (articlesRes.items || []).slice(0, 3);
  const co = MK.company || {};
  const totalProducts = categories.reduce((sum, c) => sum + Number(c.product_count || 0), 0);

  mainEl.innerHTML = `
    <section class="section section-white home-hero">
      <div class="container">
        <div class="hero-grid">
          <div>
            <div class="hero-eyebrow">${escapeHtml(co.fullName || 'Bảo Vệ Thực Vật Minh Khai')} · Từ năm ${escapeHtml(co.establishedYear || 2008)}</div>
            <h1 class="hero-title">Giải pháp bảo vệ thực vật chuẩn đồng ruộng cho nhà nông và đại lý</h1>
            <p class="hero-lead">
              Cung ứng thuốc trừ sâu sinh học, trừ bệnh phổ rộng, trừ cỏ an toàn và phân bón lá chính hãng. Công khai giá bán VNĐ từng quy cách, bảng liều lượng chi tiết và thời gian cách ly rõ ràng.
            </p>

            <form id="mk-hero-search" class="hero-search" role="search">
              <input id="mk-hero-q" type="search" placeholder="Tìm thuốc, hoạt chất, sâu bệnh..." aria-label="Tìm kiếm thuốc bảo vệ thực vật" />
              <button type="submit" class="btn btn-accent">
                <i data-lucide="search" style="width:16px;height:16px;" aria-hidden="true"></i>
                <span>Tra cứu ngay</span>
              </button>
            </form>

            <div class="quick-tags">
              <span class="text-muted font-semibold">Tìm nhanh:</span>
              <a class="quick-tag" href="/san-pham?q=rầy%20nâu">Rầy nâu</a>
              <a class="quick-tag" href="/san-pham?q=đạo%20ôn">Đạo ôn</a>
              <a class="quick-tag" href="/san-pham?q=nhện%20đỏ">Nhện đỏ</a>
              <a class="quick-tag" href="/san-pham?q=lem%20lép%20hạt">Lem lép hạt</a>
              <a class="quick-tag" href="/san-pham?q=trichoderma">Trichoderma</a>
            </div>

            <div class="flex flex-wrap gap-3 mt-6">
              <a href="/san-pham" class="btn btn-primary btn-lg">Xem ${totalProducts} sản phẩm &amp; bộ lọc chi tiết</a>
              <a href="/bao-gia-si" class="btn btn-outline btn-lg">Yêu cầu báo giá sỉ đại lý</a>
            </div>
          </div>

          <div class="hero-visual-card">
            <img src="/assets/images/hero-rice.jpg" alt="Ruộng lúa xanh khỏe giai đoạn làm đòng tại Việt Nam" class="hero-photo" width="720" height="405" />
            <div class="hero-spotlight-body">
              <div class="hero-stat-item">
                <div class="hero-stat-num tabular">${totalProducts}+</div>
                <div class="hero-stat-label">Sản phẩm chính hãng</div>
              </div>
              <div class="hero-stat-item">
                <div class="hero-stat-num tabular">450+</div>
                <div class="hero-stat-label">Đại lý VTNN liên kết</div>
              </div>
              <div class="hero-stat-item">
                <div class="hero-stat-num tabular">3 kho</div>
                <div class="hero-stat-label">Hà Nội · Đắk Lắk · Cần Thơ</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Danh mục theo nhóm tác dụng</h2>
            <p class="section-sub">Chọn nhanh nhóm thuốc hoặc cây trồng chủ lực để mở danh mục lọc chính xác theo dữ liệu kỹ thuật.</p>
          </div>
          <a href="/san-pham" class="btn btn-outline btn-sm">Mở bộ lọc chi tiết</a>
        </div>

        <div class="category-strip">
          ${categories
            .map(
              (c) => `
              <a href="/san-pham?category=${encodeURIComponent(c.slug)}" class="category-cell">
                <div>
                  <div class="flex items-center justify-between gap-2 mb-3">
                    <span class="cat-icon-box"><i data-lucide="${escapeHtml(c.icon)}" style="width:19px;height:19px;" aria-hidden="true"></i></span>
                    <span class="mono text-xs font-semibold text-primary tabular">${c.product_count} mẫu</span>
                  </div>
                  <h3 style="font-size:16px;">${escapeHtml(c.name)}</h3>
                  <p class="text-xs text-muted mt-1" style="line-height:1.5;">${escapeHtml(c.description)}</p>
                </div>
                <span class="text-xs font-bold text-accent">Xem nhóm sản phẩm →</span>
              </a>
            `
            )
            .join('')}
        </div>

        <div class="flex flex-wrap items-center gap-2 mt-6">
          <span class="text-sm font-bold text-primary">Tra cứu theo cây trồng:</span>
          ${crops
            .map(
              (cr) =>
                `<a href="/san-pham?crop=${encodeURIComponent(cr.slug)}" class="btn btn-outline btn-sm">${escapeHtml(cr.name)} <span class="text-muted tabular">(${cr.product_count})</span></a>`
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="section section-white">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Sản phẩm chủ lực vụ mùa</h2>
            <p class="section-sub">Hiển thị đầy đủ hoạt chất, quy cách, giá bán VNĐ cụ thể, tồn kho thực tế và liều lượng bình 16 lít.</p>
          </div>
          <a href="/san-pham" class="btn btn-accent btn-sm">Xem toàn bộ danh mục</a>
        </div>
        <div class="grid grid-4 grid-gap-lg" id="mk-home-featured">
          ${products.map((p) => MK.renderProductCard(p)).join('')}
        </div>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Chính sách chiết khấu theo giá trị đơn hàng</h2>
            <p class="section-sub">Hệ thống tự động áp dụng mức chiết khấu trực tiếp khi đặt hàng trực tuyến. Đơn đại lý số lượng thùng vui lòng gửi form báo giá sỉ.</p>
          </div>
        </div>
        <div class="grid grid-4">
          <div class="panel">
            <div class="badge badge-neutral mb-2">Miễn phí vận chuyển</div>
            <div class="hero-stat-num tabular">Từ 1.500.000đ</div>
            <p class="text-xs text-muted mt-1">Đơn dưới mức miễn phí áp dụng phí giao hàng đồng giá 35.000đ toàn quốc.</p>
          </div>
          <div class="panel">
            <div class="badge badge-accent mb-2">Chiết khấu bậc 1</div>
            <div class="hero-stat-num tabular">Giảm 3%</div>
            <p class="text-xs text-muted mt-1">Áp dụng tự động cho đơn hàng tạm tính từ 2.000.000đ.</p>
          </div>
          <div class="panel">
            <div class="badge badge-accent mb-2">Chiết khấu bậc 2</div>
            <div class="hero-stat-num tabular">Giảm 6%</div>
            <p class="text-xs text-muted mt-1">Áp dụng tự động cho đơn hàng tạm tính từ 5.000.000đ.</p>
          </div>
          <div class="panel" style="border-left:4px solid var(--primary);">
            <div class="badge badge-primary mb-2">Chiết khấu bậc 3</div>
            <div class="hero-stat-num tabular">Giảm 10%</div>
            <p class="text-xs text-muted mt-1">Áp dụng cho đơn từ 10.000.000đ hoặc ký hợp đồng đại lý vùng.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section section-white">
      <div class="container">
        <div class="section-head">
          <div>
            <h2 class="section-title">Cẩm nang canh tác &amp; khuyến cáo an toàn</h2>
            <p class="section-sub">Tài liệu kỹ thuật thực tế từ đội ngũ kỹ sư Minh Khai về quản lý dịch hại, xoay vòng hoạt chất và an toàn GHS.</p>
          </div>
          <a href="/cam-nang" class="btn btn-outline btn-sm">Xem tất cả bài viết</a>
        </div>
        <div class="grid grid-3 grid-gap-lg">
          ${latestArticles
            .map(
              (a) => `
              <article class="article-card">
                <a href="/cam-nang/${escapeHtml(a.slug)}">
                  <img src="${escapeHtml(safeImage(a.cover_image))}" alt="${escapeHtml(a.title)}" class="article-cover" width="480" height="270" loading="lazy" />
                </a>
                <div class="article-body">
                  <div class="flex items-center justify-between gap-2 text-xs text-muted">
                    <span class="badge badge-primary">${escapeHtml(a.category)}</span>
                    <span class="tabular">${escapeHtml(formatDate(a.published_at))}</span>
                  </div>
                  <h3 style="font-size:16px;line-height:1.35;">
                    <a href="/cam-nang/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a>
                  </h3>
                  <p class="text-sm text-muted" style="line-height:1.55;">${escapeHtml(a.excerpt)}</p>
                  <a href="/cam-nang/${escapeHtml(a.slug)}" class="text-xs font-bold text-primary mt-2">Đọc hướng dẫn →</a>
                </div>
              </article>
            `
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="section section-soft section-no-border">
      <div class="container">
        <div class="panel" style="border-left:5px solid var(--primary);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;">
          <div style="max-width:650px;">
            <h2 class="section-title">Đăng ký mở đại lý &amp; nhận bảng giá sỉ theo thùng</h2>
            <p class="text-muted mt-1">Chính sách chiết khấu đại lý minh bạch, giao hàng kịp thời vụ từ 3 kho Hà Nội, Đắk Lắk và Cần Thơ.</p>
          </div>
          <div class="flex flex-wrap gap-3">
            <a href="/bao-gia-si" class="btn btn-accent btn-lg">Gửi yêu cầu báo giá sỉ</a>
            <a href="/gioi-thieu-dai-ly" class="btn btn-outline btn-lg">Hệ thống kho vận</a>
          </div>
        </div>
      </div>
    </section>
  `;

  const searchForm = document.getElementById('mk-hero-search');
  if (searchForm) {
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = (document.getElementById('mk-hero-q')?.value || '').trim();
      MK.navigate(q ? `/san-pham?q=${encodeURIComponent(q)}` : '/san-pham');
    });
  }

  MK.bindProductCardActions(mainEl);
  MK.refreshIcons();
};
