/**
 * Màn hình 2: Danh mục sản phẩm (Lọc thật bằng JS theo loại thuốc, cây trồng, từ khóa + đồng bộ URL)
 */
window.MK = window.MK || {};

window.MK.CatalogView = {
  state: {
    category: 'all',
    crop: 'all',
    query: '',
    sort: 'default',
  },

  initFromParams(params) {
    const { CATEGORIES, CROPS } = window.MK;
    const validCategories = new Set(CATEGORIES.map((c) => c.id));
    const validCrops = new Set(CROPS.map((c) => c.id));

    const loai = params.get('loai') || 'all';
    const cay = params.get('cay') || 'all';
    const q = params.get('q') || '';
    const sort = params.get('sort') || 'default';

    this.state = {
      category: validCategories.has(loai) ? loai : 'all',
      crop: validCrops.has(cay) ? cay : 'all',
      query: q,
      sort: ['default', 'az', 'price-asc', 'price-desc', 'dosage'].includes(sort) ? sort : 'default',
    };
  },

  getFilteredProducts() {
    const { PRODUCTS } = window.MK;
    const { normalizeText } = window.MK.utils;
    const { category, crop, query, sort } = this.state;
    const normQuery = normalizeText(query);

    const filtered = PRODUCTS.filter((p) => {
      if (category !== 'all' && p.categoryId !== category) return false;
      if (crop !== 'all' && !p.crops.includes(crop)) return false;

      if (normQuery) {
        const haystack = normalizeText(
          [
            p.name,
            p.sku,
            p.categoryLabel,
            p.activeIngredient,
            p.formulation,
            p.summary,
            ...p.cropLabels,
            ...p.pests,
          ].join(' ')
        );
        if (!haystack.includes(normQuery)) return false;
      }
      return true;
    });

    if (sort === 'az') {
      return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
    }
    if (sort === 'price-asc') {
      return [...filtered].sort((a, b) => a.price - b.price);
    }
    if (sort === 'price-desc') {
      return [...filtered].sort((a, b) => b.price - a.price);
    }
    if (sort === 'dosage') {
      return [...filtered].sort((a, b) => a.dosagePer16L - b.dosagePer16L);
    }
    return filtered;
  },

  syncUrl() {
    const params = new URLSearchParams();
    if (this.state.category !== 'all') params.set('loai', this.state.category);
    if (this.state.crop !== 'all') params.set('cay', this.state.crop);
    if (this.state.query.trim()) params.set('q', this.state.query.trim());
    if (this.state.sort !== 'default') params.set('sort', this.state.sort);

    const qs = params.toString();
    const nextHash = qs ? `#san-pham?${qs}` : '#san-pham';
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  },

  render(params) {
    this.initFromParams(params);
    const { CATEGORIES, CROPS } = window.MK;
    const { escapeHtml } = window.MK.utils;

    const categoryButtons = CATEGORIES.map((cat) => {
      const isSelected = this.state.category === cat.id;
      return `
        <button
          type="button"
          data-filter-category="${escapeHtml(cat.id)}"
          aria-pressed="${isSelected}"
          class="inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] ${
            isSelected
              ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
              : 'bg-white text-[#10241C] border-[#DCE4E0] hover:border-[#0E8F7E] hover:text-[#0A6E61]'
          }"
        >
          <i data-lucide="${escapeHtml(cat.icon)}" class="size-4" aria-hidden="true"></i>
          <span>${escapeHtml(cat.label)}</span>
        </button>
      `;
    }).join('');

    const cropOptions = CROPS.map(
      (crop) =>
        `<option value="${escapeHtml(crop.id)}" ${this.state.crop === crop.id ? 'selected' : ''}>${escapeHtml(crop.label)}</option>`
    ).join('');

    return `
      <!-- Đầu trang Danh mục -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0] py-8 sm:py-10">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <nav aria-label="Đường dẫn trang" class="text-xs font-medium text-[#475A52] flex items-center gap-2">
            <a href="#home" class="hover:text-[#0A6E61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded">Trang chủ</a>
            <i data-lucide="chevron-right" class="size-3.5" aria-hidden="true"></i>
            <span class="text-[#0F3D2E] font-semibold">Danh mục sản phẩm</span>
          </nav>

          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div class="space-y-1.5 max-w-2xl">
              <h1 class="font-display-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-[#0F3D2E] tracking-tight">
                Danh mục thuốc bảo vệ thực vật & phân bón lá
              </h1>
              <p class="text-sm sm:text-base text-[#475A52]">
                Lọc trực tiếp theo nhóm thuốc, đối tượng cây trồng hoặc tra cứu nhanh theo hoạt chất và tên dịch hại.
              </p>
            </div>
            <div class="text-sm font-semibold text-[#0F3D2E] bg-white px-4 py-2.5 rounded-xl border border-[#DCE4E0] shrink-0 tabular-nums">
              Hiển thị: <span id="mk-catalog-count" class="text-[#0A6E61] font-bold">0</span> / 12&nbsp;sản phẩm
            </div>
          </div>

          <!-- Bộ lọc theo Loại thuốc (Pill Tabs) -->
          <div class="space-y-2">
            <span class="block text-xs font-bold text-[#0F3D2E]">Nhóm sản phẩm</span>
            <div id="mk-category-filter-group" class="flex flex-wrap gap-2" role="group" aria-label="Lọc theo loại thuốc">
              ${categoryButtons}
            </div>
          </div>

          <!-- Thanh tìm kiếm từ khóa + Lọc cây trồng + Sắp xếp -->
          <div class="bg-white p-4 rounded-2xl border border-[#DCE4E0] shadow-sm grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
            <div class="md:col-span-5">
              <label for="mk-catalog-search" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                Tìm theo từ khóa (tên thuốc, hoạt chất, sâu bệnh)
              </label>
              <div class="relative">
                <i data-lucide="search" class="size-4 text-[#475A52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true"></i>
                <input
                  id="mk-catalog-search"
                  type="search"
                  value="${escapeHtml(this.state.query)}"
                  placeholder="Ví dụ: Abamectin, rầy nâu, đạo ôn, lúa…"
                  spellcheck="false"
                  class="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-[#DCE4E0] bg-[#F6F8F7] focus:bg-white text-sm text-[#10241C] placeholder:text-[#475A52]/75 focus:outline-none focus:ring-2 focus:ring-[#0E8F7E] focus:border-[#0E8F7E]"
                />
              </div>
            </div>

            <div class="md:col-span-3">
              <label for="mk-catalog-crop" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                Cây trồng áp dụng
              </label>
              <select
                id="mk-catalog-crop"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE4E0] bg-[#F6F8F7] focus:bg-white text-sm font-medium text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E] focus:border-[#0E8F7E] cursor-pointer"
              >
                ${cropOptions}
              </select>
            </div>

            <div class="md:col-span-2">
              <label for="mk-catalog-sort" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">
                Sắp xếp
              </label>
              <select
                id="mk-catalog-sort"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE4E0] bg-[#F6F8F7] focus:bg-white text-sm font-medium text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E] focus:border-[#0E8F7E] cursor-pointer"
              >
                <option value="default" ${this.state.sort === 'default' ? 'selected' : ''}>Mặc định</option>
                <option value="price-asc" ${this.state.sort === 'price-asc' ? 'selected' : ''}>Giá thấp đến cao</option>
                <option value="price-desc" ${this.state.sort === 'price-desc' ? 'selected' : ''}>Giá cao đến thấp</option>
                <option value="az" ${this.state.sort === 'az' ? 'selected' : ''}>Tên A – Z</option>
                <option value="dosage" ${this.state.sort === 'dosage' ? 'selected' : ''}>Liều pha thấp trước</option>
              </select>
            </div>

            <div class="md:col-span-2">
              <button
                type="button"
                id="mk-catalog-reset"
                class="w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DCE4E0] hover:border-[#0F3D2E] text-sm font-semibold text-[#0F3D2E] bg-white hover:bg-[#F6F8F7] cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
              >
                <i data-lucide="rotate-ccw" class="size-4" aria-hidden="true"></i>
                <span>Đặt lại</span>
              </button>
            </div>
          </div>

          <!-- Thẻ tóm tắt bộ lọc đang bật -->
          <div id="mk-active-filters" class="flex flex-wrap items-center gap-2 text-xs"></div>
        </div>
      </section>

      <!-- Lưới sản phẩm -->
      <section class="bg-white py-10 sm:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div id="mk-catalog-grid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"></div>
        </div>
      </section>
    `;
  },

  updateResults(announceChange = false) {
    const { CATEGORIES, CROPS, ProductCard } = window.MK;
    const { escapeHtml, refreshIcons, announce } = window.MK.utils;
    const items = this.getFilteredProducts();

    const countEl = document.getElementById('mk-catalog-count');
    const gridEl = document.getElementById('mk-catalog-grid');
    const activeWrap = document.getElementById('mk-active-filters');
    if (!gridEl || !countEl) return;

    countEl.textContent = String(items.length);

    if (items.length === 0) {
      gridEl.className = 'block';
      gridEl.innerHTML = `
        <div class="bg-[#F6F8F7] rounded-3xl border border-[#DCE4E0] p-8 sm:p-12 text-center max-w-xl mx-auto space-y-4">
          <div class="size-14 rounded-2xl bg-white border border-[#DCE4E0] text-[#0E8F7E] flex items-center justify-center mx-auto">
            <i data-lucide="search-x" class="size-7" aria-hidden="true"></i>
          </div>
          <h2 class="text-xl font-bold text-[#0F3D2E]">Không tìm thấy sản phẩm khớp với bộ lọc</h2>
          <p class="text-sm text-[#475A52]">
            Hãy thử xóa bớt điều kiện cây trồng hoặc tìm theo tên hoạt chất phổ biến như <strong class="text-[#0F3D2E]">Abamectin</strong>, <strong class="text-[#0F3D2E]">Azoxystrobin</strong>, <strong class="text-[#0F3D2E]">Imidacloprid</strong>.
          </p>
          <button
            type="button"
            id="mk-empty-reset-btn"
            class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold cursor-pointer transition-colors duration-200"
          >
            <i data-lucide="rotate-ccw" class="size-4" aria-hidden="true"></i>
            <span>Hiển thị lại toàn bộ 12 sản phẩm</span>
          </button>
        </div>
      `;
      const emptyBtn = document.getElementById('mk-empty-reset-btn');
      if (emptyBtn) {
        emptyBtn.addEventListener('click', () => this.resetFilters());
      }
    } else {
      gridEl.className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6';
      gridEl.innerHTML = items.map((p) => ProductCard.render(p)).join('');
    }

    // Cập nhật trạng thái nút loại thuốc
    document.querySelectorAll('[data-filter-category]').forEach((btn) => {
      const catId = btn.getAttribute('data-filter-category');
      const active = catId === this.state.category;
      btn.setAttribute('aria-pressed', String(active));
      btn.className = `inline-flex items-center gap-2 min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold border cursor-pointer transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] ${
        active
          ? 'bg-[#0F3D2E] text-white border-[#0F3D2E]'
          : 'bg-white text-[#10241C] border-[#DCE4E0] hover:border-[#0E8F7E] hover:text-[#0E8F7E]'
      }`;
    });

    // Hiển thị các thẻ bộ lọc đang áp dụng
    if (activeWrap) {
      const chips = [];
      if (this.state.category !== 'all') {
        const label = CATEGORIES.find((c) => c.id === this.state.category)?.label || this.state.category;
        chips.push(`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F3D2E]/10 text-[#0F3D2E] font-semibold">Loại: ${escapeHtml(label)}</span>`);
      }
      if (this.state.crop !== 'all') {
        const label = CROPS.find((c) => c.id === this.state.crop)?.label || this.state.crop;
        chips.push(`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0E8F7E]/15 text-[#0F3D2E] font-semibold">Cây trồng: ${escapeHtml(label)}</span>`);
      }
      if (this.state.query.trim()) {
        chips.push(`<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E3A92F]/25 text-[#0F3D2E] font-semibold">Từ khóa: "${escapeHtml(this.state.query.trim())}"</span>`);
      }
      activeWrap.innerHTML = chips.length
        ? `<span class="text-[#475A52] font-medium">Đang lọc:</span> ${chips.join('')}`
        : `<span class="text-[#475A52]">Đang hiển thị toàn bộ danh mục 12 sản phẩm mẫu.</span>`;
    }

    this.syncUrl();
    refreshIcons();

    if (announceChange) {
      announce(`Đã cập nhật danh sách: có ${items.length} sản phẩm phù hợp.`);
    }
  },

  resetFilters() {
    this.state = { category: 'all', crop: 'all', query: '', sort: 'default' };
    const searchEl = document.getElementById('mk-catalog-search');
    const cropEl = document.getElementById('mk-catalog-crop');
    const sortEl = document.getElementById('mk-catalog-sort');
    if (searchEl) searchEl.value = '';
    if (cropEl) cropEl.value = 'all';
    if (sortEl) sortEl.value = 'default';
    this.updateResults(true);
  },

  bindEvents() {
    this.updateResults(false);

    const catGroup = document.getElementById('mk-category-filter-group');
    const searchEl = document.getElementById('mk-catalog-search');
    const cropEl = document.getElementById('mk-catalog-crop');
    const sortEl = document.getElementById('mk-catalog-sort');
    const resetEl = document.getElementById('mk-catalog-reset');

    if (catGroup) {
      catGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-filter-category]');
        if (!btn) return;
        this.state.category = btn.getAttribute('data-filter-category') || 'all';
        this.updateResults(true);
      });
    }

    if (searchEl) {
      let timer = null;
      searchEl.addEventListener('input', (e) => {
        this.state.query = e.target.value;
        window.clearTimeout(timer);
        timer = window.setTimeout(() => this.updateResults(true), 120);
      });
    }

    if (cropEl) {
      cropEl.addEventListener('change', (e) => {
        this.state.crop = e.target.value;
        this.updateResults(true);
      });
    }

    if (sortEl) {
      sortEl.addEventListener('change', (e) => {
        this.state.sort = e.target.value;
        this.updateResults(true);
      });
    }

    if (resetEl) {
      resetEl.addEventListener('click', () => this.resetFilters());
    }
  },
};
