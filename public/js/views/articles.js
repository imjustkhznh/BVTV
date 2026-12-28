'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.articles = async function renderArticles(mainEl, route) {
  const MK = window.MKApp;
  const { escapeHtml, safeImage, formatDate } = MK;
  const selectedCat = (route.params && route.params.get('category')) || 'all';

  const data = await MK.api(`/api/articles${selectedCat !== 'all' ? `?category=${encodeURIComponent(selectedCat)}` : ''}`);
  const items = data.items || [];
  const categories = data.categories || [];

  mainEl.innerHTML = `
    <section class="section section-soft" style="padding:24px 0;">
      <div class="container">
        <nav class="breadcrumb" style="margin-bottom:4px;"><a href="/">Trang chủ</a><span>/</span><span class="current">Cẩm nang canh tác</span></nav>
        <h1 style="font-size:clamp(24px,3vw,32px);">Cẩm nang canh tác &amp; khuyến cáo an toàn BVTV</h1>
        <p class="section-sub">Tài liệu kỹ thuật đồng ruộng, lịch phòng trừ sâu bệnh theo vụ mùa và hướng dẫn đọc nhãn an toàn GHS.</p>
        <div class="flex flex-wrap gap-2 mt-4">
          <a href="/cam-nang" class="btn btn-sm ${selectedCat === 'all' ? 'btn-primary' : 'btn-outline'}">Tất cả</a>
          ${categories
            .map(
              (c) =>
                `<a href="/cam-nang?category=${encodeURIComponent(c)}" class="btn btn-sm ${selectedCat === c ? 'btn-primary' : 'btn-outline'}">${escapeHtml(c)}</a>`
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="section section-white section-no-border">
      <div class="container">
        <div class="grid grid-3 grid-gap-lg">
          ${items
            .map(
              (a) => `
              <article class="article-card">
                <a href="/cam-nang/${escapeHtml(a.slug)}">
                  <img src="${escapeHtml(safeImage(a.cover_image))}" alt="${escapeHtml(a.title)}" class="article-cover" width="480" height="270" loading="lazy" />
                </a>
                <div class="article-body">
                  <div class="flex items-center justify-between gap-2 text-xs text-muted">
                    <span class="badge badge-primary">${escapeHtml(a.category)}</span>
                    <span class="tabular">${a.read_time_min} phút đọc</span>
                  </div>
                  <h2 style="font-size:17px;line-height:1.35;">
                    <a href="/cam-nang/${escapeHtml(a.slug)}">${escapeHtml(a.title)}</a>
                  </h2>
                  <p class="text-sm text-muted">${escapeHtml(a.excerpt)}</p>
                  <div class="text-xs text-muted mt-2 flex items-center justify-between">
                    <span>${escapeHtml(a.author_name)}</span>
                    <span class="tabular">${escapeHtml(formatDate(a.published_at))}</span>
                  </div>
                </div>
              </article>
            `
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
  MK.refreshIcons();
};

window.MKApp.views['article-detail'] = async function renderArticleDetail(mainEl, route) {
  const MK = window.MKApp;
  const { escapeHtml, safeImage, formatDate } = MK;

  let res;
  try {
    res = await MK.api(`/api/articles/${encodeURIComponent(route.slug)}`);
  } catch (err) {
    mainEl.innerHTML = `<section class="section section-white section-no-border"><div class="container"><div class="callout callout-danger">${escapeHtml(err.message)}</div><a href="/cam-nang" class="btn btn-primary mt-4">Về trang Cẩm nang</a></div></section>`;
    return;
  }

  const a = res.article;
  const relatedProducts = res.relatedProducts || [];
  const moreArticles = res.moreArticles || [];
  document.title = a.meta_title || `${a.title} | Minh Khai BVTV`;

  mainEl.innerHTML = `
    <section class="section section-soft" style="padding:20px 0;">
      <div class="container">
        <nav class="breadcrumb" style="margin-bottom:0;">
          <a href="/">Trang chủ</a><span>/</span>
          <a href="/cam-nang">Cẩm nang</a><span>/</span>
          <span class="current">${escapeHtml(a.category)}</span>
        </nav>
      </div>
    </section>

    <section class="section section-white">
      <div class="container" style="max-width:920px;">
        <span class="badge badge-primary">${escapeHtml(a.category)}</span>
        <h1 style="font-size:clamp(26px,3.4vw,36px);margin-top:10px;">${escapeHtml(a.title)}</h1>
        <div class="flex flex-wrap gap-3 text-sm text-muted mt-3 mb-6">
          <span><strong>Tác giả:</strong> ${escapeHtml(a.author_name)}</span>
          <span>·</span>
          <span class="tabular">${escapeHtml(formatDate(a.published_at))}</span>
          <span>·</span>
          <span class="tabular">${a.read_time_min} phút đọc</span>
        </div>

        <img src="${escapeHtml(safeImage(a.cover_image))}" alt="${escapeHtml(a.title)}" style="width:100%;max-height:460px;object-fit:cover;border:1px solid var(--border);border-radius:var(--radius);margin-bottom:24px;" />

        <div class="article-prose">
          ${a.content_html}
        </div>

        <div class="callout callout-warning mt-6">
          <strong>Khuyến cáo an toàn:</strong> Nội dung kỹ thuật mang tính hướng dẫn tham khảo theo điều kiện canh tác phổ biến. Vui lòng luôn đọc kỹ nhãn thuốc và tuân thủ nguyên tắc 4 Đúng trước khi sử dụng.
        </div>
      </div>
    </section>

    ${
      relatedProducts.length
        ? `<section class="section section-soft">
            <div class="container">
              <div class="section-head"><h2 class="section-title">Sản phẩm gợi ý liên quan</h2><a href="/san-pham" class="btn btn-outline btn-sm">Xem danh mục</a></div>
              <div class="grid grid-3 grid-gap-lg">${relatedProducts.map((p) => MK.renderProductCard(p)).join('')}</div>
            </div>
          </section>`
        : ''
    }

    ${
      moreArticles.length
        ? `<section class="section section-white section-no-border">
            <div class="container">
              <h2 class="section-title mb-4">Bài viết kỹ thuật khác</h2>
              <div class="grid grid-3">
                ${moreArticles
                  .map(
                    (m) => `<a href="/cam-nang/${escapeHtml(m.slug)}" class="panel"><div class="badge badge-neutral mb-2">${escapeHtml(m.category)}</div><h3 style="font-size:15.5px;">${escapeHtml(m.title)}</h3><p class="text-xs text-muted mt-1">${escapeHtml(m.excerpt)}</p></a>`
                  )
                  .join('')}
              </div>
            </div>
          </section>`
        : ''
    }
  `;
  MK.bindProductCardActions(mainEl);
  MK.refreshIcons();
};
