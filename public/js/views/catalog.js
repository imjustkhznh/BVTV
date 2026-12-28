'use strict';

window.MKApp = window.MKApp || {};
window.MKApp.views = window.MKApp.views || {};

window.MKApp.views.catalog = async function renderCatalog(mainEl, route) {
  const MK = window.MKApp;
  const { escapeHtml } = MK;
  const params = route.params || new URLSearchParams();

  const state = {
    crop: params.get('crop') || '',
    pest: params.get('pest') || '',
    category: params.get('category') || '',
    ingredient: params.get('ingredient') || '',
    q: params.get('q') || '',
    sort: params.get('sort') || 'default',
    page: Math.max(1, Number(params.get('page')) || 1),
    limit: 100,
  };

  mainEl.innerHTML = `
    <section class="section section-soft">
      <div class="container">
        <nav class="breadcrumb" aria-label="Đường dẫn">
          <a href="/">Trang chủ</a>
          <span>/</span>
          <span class="current">Danh mục sản phẩm</span>
        </nav>
        <div class="section-head" style="margin-bottom:18px;">
          <div>
            <h1 class="section-title" style="font-size:clamp(24px,3vw,32px);">Danh mục thuốc BVTV &amp; phân bón lá</h1>
            <p class="section-sub">Lọc liên hoàn 3 bước: chọn cây trồng → chọn sâu bệnh/dịch hại phù hợp → chọn nhóm sản phẩm.</p>
          </div>
          <div class="panel" style="padding:10px 14px;font-size:13.5px;font-weight:700;white-space:nowrap;">
            Kết quả: <span id="mk-cat-total" class="text-primary tabular">0</span> sản phẩm
          </div>
        </div>

        <div class="filter-box">
          <div class="filter-steps">
            <div class="field">
              <label for="mk-step-crop" class="step-label"><span class="step-num">1</span> Chọn cây trồng</label>
              <select id="mk-step-crop" class="select"></select>
            </div>
            <div class="field">
              <label for="mk-step-pest" class="step-label"><span class="step-num">2</span> Chọn sâu bệnh / dịch hại</label>
              <select id="mk-step-pest" class="select"></select>
            </div>
            <div class="field">
              <label for="mk-step-category" class="step-label"><span class="step-num">3</span> Chọn nhóm sản phẩm</label>
              <select id="mk-step-category" class="select"></select>
            </div>
            <div class="field">
              <label for="mk-step-ingredient" class="step-label"><span class="step-num">3</span> Chọn hoạt chất</label>
              <select id="mk-step-ingredient" class="select"></select>
            </div>
          </div>

          <div class="filter-toolbar">
            <div class="field">
              <label for="mk-cat-search">Tìm theo tên thuốc, hoạt chất, SKU hoặc dịch hại</label>
              <input id="mk-cat-search" type="search" class="input" placeholder="VD: Abamectin, Azoxystrobin, MK-INS-001, rầy nâu..." value="${escapeHtml(state.q)}" />
            </div>
            <div class="field">
              <label for="mk-cat-sort">Sắp xếp theo</label>
              <select id="mk-cat-sort" class="select">
                <option value="default" ${state.sort === 'default' ? 'selected' : ''}>Nổi bật mặc định</option>
                <option value="price_asc" ${state.sort === 'price_asc' ? 'selected' : ''}>Giá tăng dần</option>
                <option value="price_desc" ${state.sort === 'price_desc' ? 'selected' : ''}>Giá giảm dần</option>
                <option value="name_asc" ${state.sort === 'name_asc' ? 'selected' : ''}>Tên A – Z</option>
                <option value="newest" ${state.sort === 'newest' ? 'selected' : ''}>Sản phẩm mới</option>
                <option value="dosage_asc" ${state.sort === 'dosage_asc' ? 'selected' : ''}>Liều pha thấp trước</option>
              </select>
            </div>
            <div>
              <button type="button" id="mk-cat-reset" class="btn btn-outline btn-full">Đặt lại bộ lọc</button>
            </div>
          </div>

          <div id="mk-cat-chips" class="flex flex-wrap gap-2 mt-3"></div>
        </div>
      </div>
    </section>

    <section class="section section-white section-no-border">
      <div class="container">
        <div id="mk-cat-grid" class="grid grid-4 grid-gap-lg">
          <p class="text-muted">Đang tải danh sách sản phẩm...</p>
        </div>
        <div id="mk-cat-pagination" class="pagination"></div>
      </div>
    </section>
  `;

  const syncUrl = () => {
    const qs = new URLSearchParams();
    if (state.crop) qs.set('crop', state.crop);
    if (state.pest) qs.set('pest', state.pest);
    if (state.category) qs.set('category', state.category);
    if (state.ingredient) qs.set('ingredient', state.ingredient);
    if (state.q.trim()) qs.set('q', state.q.trim());
    if (state.sort && state.sort !== 'default') qs.set('sort', state.sort);
    if (state.page > 1) qs.set('page', String(state.page));
    const url = qs.toString() ? `/san-pham?${qs.toString()}` : '/san-pham';
    window.history.replaceState(null, '', url);
  };

  async function refreshFiltersAndProducts() {
    const cropSel = document.getElementById('mk-step-crop');
    const pestSel = document.getElementById('mk-step-pest');
    const catSel = document.getElementById('mk-step-category');
    const ingredientSel = document.getElementById('mk-step-ingredient');
    const gridEl = document.getElementById('mk-cat-grid');
    const totalEl = document.getElementById('mk-cat-total');
    const pageEl = document.getElementById('mk-cat-pagination');
    const chipsEl = document.getElementById('mk-cat-chips');
    if (!cropSel || !pestSel || !catSel || !ingredientSel || !gridEl) return;

    const filterQs = new URLSearchParams();
    if (state.crop) filterQs.set('crop', state.crop);
    if (state.pest) filterQs.set('pest', state.pest);
    if (state.category) filterQs.set('category', state.category);

    const prodQs = new URLSearchParams(filterQs);
    if (state.ingredient) prodQs.set('ingredient', state.ingredient);
    if (state.q.trim()) prodQs.set('q', state.q.trim());
    prodQs.set('sort', state.sort);
    prodQs.set('page', String(state.page));
    prodQs.set('limit', String(state.limit));

    const [filterData, prodData] = await Promise.all([
      MK.api(`/api/filters?${filterQs.toString()}`),
      MK.api(`/api/products?${prodQs.toString()}`),
    ]);

    // Step 1: Crops
    cropSel.innerHTML = `<option value="">Tất cả cây trồng</option>${(filterData.crops || [])
      .map(
        (c) =>
          `<option value="${escapeHtml(c.slug)}" ${state.crop === c.slug ? 'selected' : ''}>${escapeHtml(c.name)} (${c.product_count})</option>`
      )
      .join('')}`;
    const ingredients = filterData.active_ingredients || [];
    if (state.ingredient && !ingredients.includes(state.ingredient)) state.ingredient = '';
    ingredientSel.innerHTML = `<option value="">Tất cả hoạt chất</option>${ingredients
      .map((ingredient) => `<option value="${escapeHtml(ingredient)}" ${state.ingredient === ingredient ? 'selected' : ''}>${escapeHtml(ingredient)}</option>`)
      .join('')}`;

    // Step 2: Pests (dynamically scoped to selected crop!)
    const pests = filterData.pests || [];
    if (state.pest && !pests.some((p) => p.slug === state.pest)) {
      state.pest = '';
    }
    pestSel.innerHTML = `<option value="">${state.crop ? 'Tất cả dịch hại trên cây đã chọn' : 'Tất cả sâu bệnh / dịch hại'}</option>${pests
      .map(
        (p) =>
          `<option value="${escapeHtml(p.slug)}" ${state.pest === p.slug ? 'selected' : ''}>${escapeHtml(p.name)} (${p.product_count})</option>`
      )
      .join('')}`;

    // Step 3: Categories with filtered counts
    catSel.innerHTML = `<option value="">Tất cả nhóm sản phẩm</option>${(filterData.categories || [])
      .map(
        (c) =>
          `<option value="${escapeHtml(c.slug)}" ${state.category === c.slug ? 'selected' : ''}>${escapeHtml(c.name)} (${c.filtered_count})</option>`
      )
      .join('')}`;

    const items = prodData.items || [];
    const pg = prodData.pagination || { page: 1, total: 0, totalPages: 1 };
    totalEl.textContent = String(pg.total);

    if (!items.length) {
      gridEl.className = '';
      gridEl.innerHTML = `
        <div class="panel-soft" style="text-align:center;padding:40px 20px;">
          <h2>Không tìm thấy sản phẩm phù hợp</h2>
          <p class="text-sm text-muted mt-2">Hãy thử bỏ chọn bước dịch hại hoặc xóa từ khóa tìm kiếm để xem thêm sản phẩm.</p>
          <button type="button" id="mk-empty-reset" class="btn btn-accent mt-4">Hiển thị toàn bộ sản phẩm</button>
        </div>
      `;
      const btn = document.getElementById('mk-empty-reset');
      if (btn) btn.addEventListener('click', resetAll);
    } else {
      gridEl.className = 'grid grid-4 grid-gap-lg';
      gridEl.innerHTML = items.map((p) => MK.renderProductCard(p)).join('');
      MK.bindProductCardActions(gridEl);
    }

    // Active chips
    const chips = [];
    if (state.crop) {
      const c = (filterData.crops || []).find((x) => x.slug === state.crop);
      chips.push(`<span class="badge badge-primary">Cây: ${escapeHtml(c ? c.name : state.crop)}</span>`);
    }
    if (state.pest) {
      const p = pests.find((x) => x.slug === state.pest);
      chips.push(`<span class="badge badge-accent">Dịch hại: ${escapeHtml(p ? p.name : state.pest)}</span>`);
    }
    if (state.category) {
      const c = (filterData.categories || []).find((x) => x.slug === state.category);
      chips.push(`<span class="badge badge-neutral">Nhóm: ${escapeHtml(c ? c.name : state.category)}</span>`);
    }
    if (state.ingredient) {
      chips.push(`<span class="badge badge-neutral">Hoạt chất: ${escapeHtml(state.ingredient)}</span>`);
    }
    if (state.q.trim()) {
      chips.push(`<span class="badge badge-neutral">Từ khóa: "${escapeHtml(state.q.trim())}"</span>`);
    }
    chipsEl.innerHTML = chips.join('');

    // Pagination
    if (pg.totalPages > 1) {
      let html = `<button type="button" class="page-btn" data-page="${pg.page - 1}" ${pg.page <= 1 ? 'disabled' : ''}>← Trước</button>`;
      for (let i = 1; i <= pg.totalPages; i += 1) {
        html += `<button type="button" class="page-btn tabular ${i === pg.page ? 'active' : ''}" data-page="${i}">${i}</button>`;
      }
      html += `<button type="button" class="page-btn" data-page="${pg.page + 1}" ${pg.page >= pg.totalPages ? 'disabled' : ''}>Sau →</button>`;
      pageEl.innerHTML = html;
      pageEl.querySelectorAll('[data-page]').forEach((b) => {
        b.addEventListener('click', () => {
          state.page = Number(b.dataset.page) || 1;
          refreshFiltersAndProducts();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        document.getElementById('mk-step-ingredient').addEventListener('change', (e) => {
          state.ingredient = e.target.value;
          state.page = 1;
          refreshFiltersAndProducts();
        });
      });
    } else {
      pageEl.innerHTML = '';
    }

    syncUrl();
    MK.refreshIcons();
  }

  function resetAll() {
    state.crop = '';
    state.pest = '';
    state.category = '';
    state.ingredient = '';
    state.q = '';
    state.sort = 'default';
    state.page = 1;
    const searchEl = document.getElementById('mk-cat-search');
    const sortEl = document.getElementById('mk-cat-sort');
    if (searchEl) searchEl.value = '';
    if (sortEl) sortEl.value = 'default';
    refreshFiltersAndProducts();
  }

  document.getElementById('mk-step-crop').addEventListener('change', (e) => {
    state.crop = e.target.value;
    state.pest = '';
    state.page = 1;
    refreshFiltersAndProducts();
  });
  document.getElementById('mk-step-pest').addEventListener('change', (e) => {
    state.pest = e.target.value;
    state.page = 1;
    refreshFiltersAndProducts();
  });
  document.getElementById('mk-step-category').addEventListener('change', (e) => {
    state.category = e.target.value;
    state.page = 1;
    refreshFiltersAndProducts();
  });
  document.getElementById('mk-cat-sort').addEventListener('change', (e) => {
    state.sort = e.target.value;
    state.page = 1;
    refreshFiltersAndProducts();
  });
  document.getElementById('mk-cat-reset').addEventListener('click', resetAll);

  let timer = null;
  document.getElementById('mk-cat-search').addEventListener('input', (e) => {
    state.q = e.target.value;
    state.page = 1;
    window.clearTimeout(timer);
    timer = window.setTimeout(refreshFiltersAndProducts, 180);
  });

  await refreshFiltersAndProducts();
};
