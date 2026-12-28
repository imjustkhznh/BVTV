/**
 * Màn hình 1: Trang chủ — Công ty CP Thương mại Bảo Vệ Thực Vật Minh Khai
 * Thiết kế Light Mode hướng biên tập kỹ thuật nông dược, tương phản cao & không dùng mẫu thẻ SaaS rập khuôn.
 */
window.MK = window.MK || {};

window.MK.HomeView = {
  render() {
    const { COMPANY, CATEGORIES, CROPS, PRODUCTS, ProductCard, PackagingSvg } = window.MK;
    const { escapeHtml, formatVnd } = window.MK.utils;

    const featuredProducts = PRODUCTS.filter((p) => p.featured).slice(0, 4);
    const heroSpotlight = PRODUCTS[0]; // Miktin 3.6EC
    const heroSecondary = PRODUCTS[4]; // MK-Azoxy Top 325SC

    const categoryMeta = {
      insecticide: 'Đặc trị sâu cuốn lá, rầy nâu, nhện đỏ, bọ trĩ',
      fungicide: 'Phòng trừ đạo ôn, lem lép hạt, khô vằn, thán thư',
      herbicide: 'Diệt cỏ tiền nảy mầm lúa sạ & cỏ vườn cây ăn trái',
      foliar: 'Kích rễ đẻ nhánh, tăng đậu trái và chắc hạt lúa',
    };

    const categoryDirectory = CATEGORIES.filter((c) => c.id !== 'all')
      .map((cat) => {
        const count = PRODUCTS.filter((p) => p.categoryId === cat.id).length;
        return `
          <a
            href="#san-pham?loai=${encodeURIComponent(cat.id)}"
            class="group p-6 flex flex-col justify-between gap-4 hover:bg-[#F6F8F7] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E8F7E]"
          >
            <div class="space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="size-10 rounded-xl bg-[#F6F8F7] border border-[#DCE4E0] group-hover:bg-[#0F3D2E] group-hover:text-[#E3A92F] group-hover:border-[#0F3D2E] text-[#0F3D2E] flex items-center justify-center transition-colors duration-200">
                  <i data-lucide="${escapeHtml(cat.icon)}" class="size-5" aria-hidden="true"></i>
                </div>
                <span class="font-mono-tech text-xs font-bold text-[#0A6E61] tabular-nums">${count}&nbsp;mẫu</span>
              </div>
              <div>
                <h3 class="text-base font-bold text-[#0F3D2E] group-hover:text-[#0A6E61] transition-colors">${escapeHtml(cat.label)}</h3>
                <p class="text-xs text-[#475A52] leading-relaxed mt-1">${escapeHtml(categoryMeta[cat.id] || '')}</p>
              </div>
            </div>
            <span class="inline-flex items-center gap-1 text-xs font-bold text-[#0A6E61]">
              <span>Lọc nhóm này</span>
              <i data-lucide="chevron-right" class="size-3.5" aria-hidden="true"></i>
            </span>
          </a>
        `;
      })
      .join('');

    const cropChips = CROPS.filter((c) => c.id !== 'all')
      .map(
        (crop) => `
          <a
            href="#san-pham?cay=${encodeURIComponent(crop.id)}"
            class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#DCE4E0] hover:border-[#0E8F7E] hover:text-[#0A6E61] text-sm font-semibold text-[#0F3D2E] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
          >
            <i data-lucide="leaf" class="size-4 text-[#0E8F7E]" aria-hidden="true"></i>
            <span>${escapeHtml(crop.label)}</span>
          </a>
        `
      )
      .join('');

    const quickQueries = ['Rầy nâu', 'Đạo ôn', 'Lem lép hạt', 'Nhện đỏ']
      .map(
        (kw) => `
          <a
            href="#san-pham?q=${encodeURIComponent(kw)}"
            class="inline-flex items-center min-h-[36px] px-2.5 py-1 rounded-lg bg-[#F6F8F7] border border-[#DCE4E0] hover:border-[#0E8F7E] hover:text-[#0A6E61] text-xs font-semibold text-[#475A52] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
          >
            ${escapeHtml(kw)}
          </a>
        `
      )
      .join('');

    const fourRightCards = COMPANY.fourRights
      .map((item, idx) => {
        const borderAccent = idx % 2 === 0 ? 'border-l-[#0E8F7E]' : 'border-l-[#E3A92F]';
        return `
          <div class="bg-white rounded-2xl border border-[#DCE4E0] border-l-4 ${borderAccent} p-5 space-y-2.5 card-elevation">
            <div class="flex items-center gap-3">
              <div class="size-9 rounded-lg bg-[#0F3D2E] text-[#E3A92F] flex items-center justify-center shrink-0">
                <i data-lucide="${escapeHtml(item.icon)}" class="size-4" aria-hidden="true"></i>
              </div>
              <h3 class="text-base font-bold text-[#0F3D2E]">${escapeHtml(item.title)}</h3>
            </div>
            <p class="text-sm text-[#475A52] leading-relaxed">${escapeHtml(item.detail)}</p>
          </div>
        `;
      })
      .join('');

    const partnerStrip = COMPANY.partners
      .map(
        (p) => `
          <a
            href="#gioi-thieu-dai-ly"
            class="group bg-white rounded-xl border border-[#DCE4E0] hover:border-[#0E8F7E] px-4 py-3.5 flex items-center gap-3 transition-[border-color,box-shadow] duration-200 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
          >
            <div class="size-10 rounded-lg flex items-center justify-center text-white font-bold text-xs tracking-wider shrink-0" style="background-color: ${escapeHtml(p.accent)}">
              ${escapeHtml(p.code)}
            </div>
            <div class="min-w-0">
              <div class="text-sm font-bold text-[#0F3D2E] group-hover:text-[#0A6E61] truncate transition-colors">${escapeHtml(p.name)}</div>
              <div class="text-[11px] text-[#475A52] truncate">${escapeHtml(p.origin)} · ${escapeHtml(p.scope)}</div>
            </div>
          </a>
        `
      )
      .join('');

    return `
      <!-- 1. HERO NỀN SÁNG (Light Mode — Hồ sơ kỹ thuật đồng ruộng) -->
      <section class="bg-contour-light border-b border-[#DCE4E0]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-16">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <!-- Cột trái: Định vị thương hiệu & Tra cứu tức thì -->
            <div class="lg:col-span-7 space-y-6">
              <p class="border-l-2 border-[#0E8F7E] pl-3 text-xs sm:text-sm font-semibold text-[#0A6E61]">
                ${escapeHtml(COMPANY.fullName)} · Thành lập năm ${COMPANY.establishedYear}
              </p>

              <h1 class="font-display-serif text-3xl sm:text-4xl lg:text-[44px] font-bold text-[#0F3D2E] tracking-tight leading-[1.2] max-w-2xl">
                Giải pháp bảo vệ thực vật chuẩn đồng ruộng cho nhà nông và đại lý
              </h1>

              <p class="text-base sm:text-lg text-[#475A52] leading-relaxed max-w-prose">
                Phân phối thuốc trừ sâu sinh học, thuốc trừ bệnh thế hệ mới và phân bón lá chuyên dùng, minh bạch hoạt chất và bảng liều lượng chuẩn cho từng loại cây trồng.
              </p>

              <!-- Form tra cứu nhanh ngay tại Hero -->
              <div class="space-y-2.5 max-w-2xl">
                <form id="mk-hero-search-form" class="bg-white p-2 rounded-2xl border border-[#DCE4E0] focus-within:border-[#0E8F7E] card-elevation flex flex-col sm:flex-row gap-2" role="search" aria-label="Tìm nhanh thuốc bảo vệ thực vật">
                  <div class="flex-1 relative">
                    <label for="mk-hero-search-input" class="sr-only">Tìm tên thuốc, hoạt chất hoặc sâu bệnh</label>
                    <i data-lucide="search" class="size-4 text-[#475A52] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true"></i>
                    <input
                      id="mk-hero-search-input"
                      type="search"
                      name="q"
                      placeholder="Nhập tên thuốc, hoạt chất (Abamectin), hoặc dịch hại (rầy nâu, đạo ôn)…"
                      class="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl text-sm text-[#10241C] placeholder:text-[#475A52]/80 bg-transparent focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
                    />
                  </div>
                  <button
                    type="submit"
                    class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold cursor-pointer transition-[background-color,transform] duration-200 active:scale-[0.98] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E] focus-visible:ring-offset-2"
                  >
                    <i data-lucide="search" class="size-4" aria-hidden="true"></i>
                    <span>Tra cứu ngay</span>
                  </button>
                </form>

                <div class="flex flex-wrap items-center gap-2 pt-0.5">
                  <span class="text-xs font-medium text-[#475A52]">Tra cứu nhanh:</span>
                  ${quickQueries}
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#san-pham"
                  class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F3D2E] hover:bg-[#14523E] text-white text-sm font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
                >
                  <i data-lucide="package" class="size-4 text-[#E3A92F]" aria-hidden="true"></i>
                  <span>Xem 12&nbsp;sản phẩm mẫu</span>
                </a>
                <a
                  href="${escapeHtml(COMPANY.zaloUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#0E8F7E] bg-white text-[#0A6E61] hover:bg-[#0E8F7E] hover:text-white text-sm font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
                >
                  <i data-lucide="message-circle" class="size-4" aria-hidden="true"></i>
                  <span>Tư vấn đại lý qua Zalo</span>
                </a>
              </div>
            </div>

            <!-- Cột phải: Hồ sơ kỹ thuật bộ đôi chủ lực vụ mùa -->
            <div class="lg:col-span-5">
              <div class="bg-white rounded-3xl border border-[#DCE4E0] border-t-4 border-t-[#0F3D2E] card-elevation overflow-hidden">
                <div class="px-5 sm:px-6 py-4 bg-[#F6F8F7] border-b border-[#DCE4E0] flex items-center justify-between gap-2">
                  <div>
                    <h2 class="text-sm font-bold text-[#0F3D2E]">Bộ đôi chủ lực vụ mùa</h2>
                    <p class="text-xs text-[#475A52]">Chọn sản phẩm để mở bảng liều lượng & máy tính pha bình</p>
                  </div>
                  <span class="px-2.5 py-1 rounded-lg bg-white border border-[#DCE4E0] font-mono-tech text-[11px] font-bold text-[#0A6E61] shrink-0">
                    Chuẩn GHS
                  </span>
                </div>

                <div class="p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  ${[heroSpotlight, heroSecondary]
                    .map(
                      (item) => `
                    <a
                      href="#san-pham/${escapeHtml(item.slug)}"
                      class="group rounded-2xl border border-[#DCE4E0] hover:border-[#0E8F7E] bg-white hover:shadow-sm transition-[border-color,box-shadow] duration-200 flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
                    >
                      <div class="bg-packaging-studio px-3 pt-3 pb-2 border-b border-[#DCE4E0] flex flex-col items-center">
                        <div class="w-full flex items-center justify-between text-[10.5px] font-bold mb-1">
                          <span class="text-[#0A6E61] font-mono-tech">${escapeHtml(item.sku)}</span>
                          <span class="text-[#475A52] font-mono-tech">${escapeHtml(item.volumeLabel)}</span>
                        </div>
                        <div>
                          ${PackagingSvg.render(item, { size: 'card' })}
                        </div>
                      </div>
                      <div class="p-3.5 text-left space-y-1.5 flex-1 flex flex-col">
                        <div class="text-sm font-bold text-[#0F3D2E] group-hover:text-[#0A6E61] transition-colors">${escapeHtml(item.name)}</div>
                        <div class="text-[11px] font-medium text-[#475A52] line-clamp-1">${escapeHtml(item.activeIngredient)}</div>
                        <div class="pt-1 flex items-baseline gap-1.5 flex-wrap">
                          <span class="text-sm font-extrabold text-[#0F3D2E] tabular-nums">${escapeHtml(formatVnd(item.price))}</span>
                          <span class="text-[11px] font-medium text-[#475A52]">/ ${escapeHtml(item.unit)}</span>
                          ${item.originalPrice ? `<span class="text-[11px] text-[#475A52] line-through tabular-nums">${escapeHtml(formatVnd(item.originalPrice))}</span>` : ''}
                        </div>
                        <div class="mt-auto pt-2 border-t border-[#DCE4E0]/70 flex items-center justify-between text-[11px]">
                          <span class="font-mono-tech font-bold text-[#0F3D2E]">16L: ${item.dosagePer16L}&nbsp;${escapeHtml(item.dosageUnit)}</span>
                          <span class="font-semibold text-[#0A6E61]">PHI ${escapeHtml(item.phiDays)}</span>
                        </div>
                      </div>
                    </a>
                  `
                    )
                    .join('')}
                </div>

                <div class="px-5 py-3.5 bg-[#F6F8F7] border-t border-[#DCE4E0] flex items-center justify-between gap-3">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="size-9 rounded-xl bg-[#E3A92F]/25 text-[#0F3D2E] flex items-center justify-center shrink-0">
                      <i data-lucide="phone-call" class="size-4" aria-hidden="true"></i>
                    </div>
                    <div class="text-xs min-w-0">
                      <div class="text-[#475A52] truncate">Đặt đơn sỉ đại lý & Hỗ trợ kỹ thuật</div>
                      <div class="font-bold text-[#0F3D2E] tabular-nums truncate">${escapeHtml(COMPANY.hotline)} · Zalo ${escapeHtml(COMPANY.zaloPhone)}</div>
                    </div>
                  </div>
                  <a
                    href="#gioi-thieu-dai-ly"
                    class="inline-flex items-center min-h-[36px] px-3 rounded-lg bg-white border border-[#DCE4E0] hover:border-[#0E8F7E] text-xs font-bold text-[#0A6E61] shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
                  >
                    Liên hệ
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. DANH MỤC TÁC ĐỘNG & CÂY TRỒNG TRỌNG ĐIỂM (#F6F8F7) -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0] py-14 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div class="space-y-1.5">
              <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">Tra cứu theo nhóm tác động & cây trồng</h2>
              <p class="text-sm sm:text-base text-[#475A52] max-w-prose">Chọn nhanh nhóm thuốc hoặc cây trồng chủ lực để mở danh mục đã lọc sẵn.</p>
            </div>
            <a
              href="#san-pham"
              class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#DCE4E0] hover:border-[#0E8F7E] text-sm font-bold text-[#0A6E61] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] shrink-0"
            >
              <i data-lucide="sliders-horizontal" class="size-4" aria-hidden="true"></i>
              <span>Mở bộ lọc đầy đủ</span>
            </a>
          </div>

          <!-- Bảng chỉ mục 4 nhóm thuốc chia cột bằng đường mảnh (Architectural Directory) -->
          <div class="bg-white rounded-2xl border border-[#DCE4E0] card-elevation grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE4E0] overflow-hidden">
            ${categoryDirectory}
          </div>

          <div class="pt-1 flex flex-wrap items-center gap-2.5">
            <span class="text-sm font-bold text-[#0F3D2E] mr-1">Cây trồng trọng điểm:</span>
            ${cropChips}
          </div>
        </div>
      </section>

      <!-- 3. SẢN PHẨM CHỦ LỰC (#FFFFFF) -->
      <section class="bg-white border-b border-[#DCE4E0] py-14 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div class="space-y-1.5">
              <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">Sản phẩm tiêu biểu được đại lý tin dùng</h2>
              <p class="text-sm sm:text-base text-[#475A52] max-w-prose">Bao bì nhận diện rõ ràng theo quy chuẩn nhãn BVTV, ghi chú đầy đủ hoạt chất và thời gian cách ly (PHI).</p>
            </div>
            <a
              href="#san-pham"
              class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E] focus-visible:ring-offset-2"
            >
              <span>Xem tất cả 12&nbsp;sản phẩm</span>
              <i data-lucide="chevron-right" class="size-4" aria-hidden="true"></i>
            </a>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            ${featuredProducts.map((p) => ProductCard.render(p)).join('')}
          </div>
        </div>
      </section>

      <!-- 4. NGUYÊN TẮC 4 ĐÚNG & ĐỐI TÁC CHIẾN LƯỢC (#F6F8F7) -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0] py-14 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div class="lg:col-span-4 space-y-4">
              <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E] leading-snug">
                Cam kết kỹ thuật theo nguyên tắc 4&nbsp;Đúng
              </h2>
              <p class="text-sm sm:text-base text-[#475A52] leading-relaxed">
                Mỗi sản phẩm xuất kho Minh Khai đều đi kèm hướng dẫn nồng độ pha cụ thể, giúp tối ưu hiệu lực phòng trừ dịch hại, hạn chế tính kháng và đảm bảo nông sản đạt chuẩn an toàn thu hoạch.
              </p>
              <a
                href="#san-pham/miktin-36ec"
                class="inline-flex items-center gap-2 min-h-[44px] text-sm font-bold text-[#0A6E61] hover:text-[#0F3D2E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded"
              >
                <span>Xem ví dụ bảng liều lượng chi tiết</span>
                <i data-lucide="chevron-right" class="size-4" aria-hidden="true"></i>
              </a>
            </div>

            <div class="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              ${fourRightCards}
            </div>
          </div>

          <div class="pt-10 border-t border-[#DCE4E0] space-y-5">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 class="font-display-serif text-xl sm:text-2xl font-bold text-[#0F3D2E]">Nhãn hàng & Đối tác cung ứng chiến lược</h2>
                <p class="text-xs sm:text-sm text-[#475A52] mt-0.5">Nguồn hoạt chất chính hãng từ các tập đoàn nông dược hàng đầu thế giới và Việt Nam.</p>
              </div>
              <a
                href="#gioi-thieu-dai-ly"
                class="inline-flex items-center gap-1.5 min-h-[40px] text-sm font-bold text-[#0A6E61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded shrink-0"
              >
                <span>Xem hồ sơ đối tác</span>
                <i data-lucide="chevron-right" class="size-4" aria-hidden="true"></i>
              </a>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              ${partnerStrip}
            </div>
          </div>
        </div>
      </section>

      <!-- 5. CTA HỢP TÁC ĐẠI LÝ (#FFFFFF) -->
      <section class="bg-white py-14 lg:py-16">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div class="rounded-3xl bg-[#F6F8F7] border border-[#DCE4E0] border-l-8 border-l-[#0F3D2E] p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 card-elevation">
            <div class="space-y-2 max-w-2xl">
              <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">Mở rộng đại lý phân phối vật tư nông nghiệp cùng Minh Khai</h2>
              <p class="text-sm sm:text-base text-[#475A52] leading-relaxed">
                Chính sách chiết khấu theo sản lượng, hỗ trợ bảng hiệu nhận diện, tài liệu kỹ thuật đồng ruộng và điều phối giao hàng nhanh từ 3 kho vùng miền.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="#gioi-thieu-dai-ly"
                class="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E] focus-visible:ring-offset-2"
              >
                <i data-lucide="file-text" class="size-4" aria-hidden="true"></i>
                <span>Đăng ký mở đại lý phân phối</span>
              </a>
              <a
                href="tel:${escapeHtml(COMPANY.hotlineRaw)}"
                class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-xl border border-[#0F3D2E] bg-white text-[#0F3D2E] hover:bg-[#0F3D2E] hover:text-white text-sm font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
              >
                <i data-lucide="phone" class="size-4" aria-hidden="true"></i>
                <span>${escapeHtml(COMPANY.hotline)}</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    `;
  },

  bindEvents() {
    const form = document.getElementById('mk-hero-search-form');
    const input = document.getElementById('mk-hero-search-input');
    if (form && input) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = input.value.trim();
        const target = q ? `#san-pham?q=${encodeURIComponent(q)}` : '#san-pham';
        window.MK.utils.navigate(target);
      });
    }
  },
};
