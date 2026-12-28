/**
 * Màn hình 3: Chi tiết sản phẩm (Bảng liều lượng, máy tính pha bình & ghi chú kỹ thuật rõ ràng)
 */
window.MK = window.MK || {};

window.MK.ProductDetailView = {
  currentProduct: null,

  render(slug) {
    const { PRODUCTS, COMPANY, PackagingSvg, ProductCard } = window.MK;
    const { escapeHtml, formatVnd } = window.MK.utils;

    const product = PRODUCTS.find((p) => p.slug === slug) || PRODUCTS[0];
    this.currentProduct = product;

    const discountPct =
      product.originalPrice && product.originalPrice > product.price
        ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
        : 0;

    const related = PRODUCTS.filter((p) => p.categoryId === product.categoryId && p.id !== product.id).slice(0, 3);
    if (related.length < 3) {
      PRODUCTS.filter((p) => p.id !== product.id && !related.some((r) => r.id === p.id))
        .slice(0, 3 - related.length)
        .forEach((p) => related.push(p));
    }

    const dosageRows = product.dosageTable
      .map(
        (row) => `
          <tr class="border-b border-[#DCE4E0] last:border-b-0 odd:bg-white even:bg-[#F6F8F7]/65 hover:bg-[#0E8F7E]/5 transition-colors">
            <td class="px-4 py-4 text-sm font-bold text-[#0F3D2E] align-top">${escapeHtml(row.crop)}</td>
            <td class="px-4 py-4 text-sm text-[#10241C] align-top">${escapeHtml(row.pest)}</td>
            <td class="px-4 py-4 text-sm font-semibold text-[#0F3D2E] font-mono-tech align-top">${escapeHtml(row.dosagePerHa)}</td>
            <td class="px-4 py-4 text-sm text-[#475A52] font-mono-tech align-top">${escapeHtml(row.waterVolume)}</td>
            <td class="px-4 py-4 text-sm text-[#475A52] align-top leading-relaxed">${escapeHtml(row.timing)}</td>
            <td class="px-4 py-4 text-sm font-bold text-[#0A6E61] align-top whitespace-nowrap">${escapeHtml(row.phi)}</td>
          </tr>
        `
      )
      .join('');

    const techNotes = [
      { title: 'Khả năng hỗn hợp', body: product.technicalNotes.mixing, icon: 'beaker', accent: '#0E8F7E' },
      { title: 'Điều kiện thời tiết', body: product.technicalNotes.weather, icon: 'cloud-sun', accent: '#E3A92F' },
      { title: 'Trang bị bảo hộ (PPE)', body: product.technicalNotes.ppe, icon: 'hard-hat', accent: '#0F3D2E' },
      { title: 'Bảo quản & An toàn', body: product.technicalNotes.storage, icon: 'archive', accent: '#475A52' },
    ]
      .map(
        (note) => `
          <div class="bg-white rounded-2xl border border-[#DCE4E0] p-5 space-y-2.5">
            <div class="flex items-center gap-2.5">
              <div class="size-9 rounded-xl flex items-center justify-center text-white shrink-0" style="background-color: ${escapeHtml(note.accent)}">
                <i data-lucide="${escapeHtml(note.icon)}" class="size-4" aria-hidden="true"></i>
              </div>
              <h3 class="text-base font-bold text-[#0F3D2E]">${escapeHtml(note.title)}</h3>
            </div>
            <p class="text-sm text-[#475A52] leading-relaxed">${escapeHtml(note.body)}</p>
          </div>
        `
      )
      .join('');

    const pestTags = product.pests
      .map(
        (pest) =>
          `<span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F6F8F7] border border-[#DCE4E0] text-xs font-semibold text-[#0F3D2E]">
            <i data-lucide="check" class="size-3.5 text-[#0E8F7E]" aria-hidden="true"></i>
            ${escapeHtml(pest)}
          </span>`
      )
      .join('');

    const highlightsList = product.highlights
      .map(
        (h) => `
          <li class="flex items-start gap-2.5 text-sm text-[#10241C] leading-relaxed">
            <i data-lucide="check-circle-2" class="size-4 text-[#0E8F7E] shrink-0 mt-1" aria-hidden="true"></i>
            <span>${escapeHtml(h)}</span>
          </li>
        `
      )
      .join('');

    return `
      <!-- Breadcrumb -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-3">
          <nav aria-label="Đường dẫn sản phẩm" class="text-xs font-medium text-[#475A52] flex flex-wrap items-center gap-2">
            <a href="#home" class="hover:text-[#0A6E61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded">Trang chủ</a>
            <i data-lucide="chevron-right" class="size-3.5" aria-hidden="true"></i>
            <a href="#san-pham" class="hover:text-[#0A6E61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded">Danh mục sản phẩm</a>
            <i data-lucide="chevron-right" class="size-3.5" aria-hidden="true"></i>
            <span class="text-[#0F3D2E] font-semibold">${escapeHtml(product.name)}</span>
          </nav>

          <a href="#san-pham" class="inline-flex items-center gap-1.5 min-h-[44px] px-2 text-xs font-bold text-[#0A6E61] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] rounded">
            <i data-lucide="arrow-left" class="size-3.5" aria-hidden="true"></i>
            <span>Quay lại danh mục</span>
          </a>
        </div>
      </section>

      <!-- Phần 1: Tổng quan sản phẩm & Bao bì SVG -->
      <section class="bg-white border-b border-[#DCE4E0] py-10 lg:py-12">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <!-- Studio Bao bì SVG -->
          <div class="lg:col-span-5">
            <div class="bg-packaging-studio rounded-3xl border border-[#DCE4E0] card-elevation p-6 sm:p-8 space-y-5">
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center px-3 py-1 rounded-full bg-white border border-[#DCE4E0] text-xs font-bold text-[#0F3D2E]">
                  ${escapeHtml(product.categoryLabel)}
                </span>
                <span class="font-mono-tech text-xs font-semibold text-[#475A52]">${escapeHtml(product.sku)}</span>
              </div>

              <div class="py-2 flex items-center justify-center">
                ${PackagingSvg.render(product, { size: 'detail' })}
              </div>

              <!-- Dải chỉ báo chuẩn nhãn GHS -->
              <div class="bg-white rounded-2xl border border-[#DCE4E0] p-3.5 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2.5">
                  <span class="size-4 rounded-sm shrink-0" style="background-color: ${escapeHtml(product.packageColors.safetyBand)}" aria-hidden="true"></span>
                  <span class="text-xs font-semibold text-[#0F3D2E]">${escapeHtml(product.packageColors.safetyLabel)}</span>
                </div>
                <span class="text-xs font-mono-tech text-[#475A52]">${escapeHtml(product.volumeLabel)}</span>
              </div>
            </div>
          </div>

          <!-- Thông số kỹ thuật & CTA -->
          <div class="lg:col-span-7 space-y-6">
            <div class="space-y-2.5">
              <div class="flex flex-wrap items-center gap-2 text-xs">
                <span class="px-2.5 py-1 rounded-md bg-[#0E8F7E]/15 text-[#0F3D2E] font-semibold">Số ĐK: ${escapeHtml(product.regNumber)}</span>
                <span class="px-2.5 py-1 rounded-md bg-[#F6F8F7] border border-[#DCE4E0] text-[#475A52] font-medium">${escapeHtml(product.packSize)}</span>
              </div>
              <h1 class="font-display-serif text-3xl sm:text-4xl font-bold text-[#0F3D2E] tracking-tight">${escapeHtml(product.name)}</h1>
              <p class="text-base text-[#475A52] leading-relaxed">${escapeHtml(product.summary)}</p>
            </div>

            <!-- Bảng thông số tóm tắt 4 ô -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="bg-[#F6F8F7] rounded-xl border border-[#DCE4E0] p-3.5">
                <div class="text-xs font-semibold text-[#475A52]">Hoạt chất chính</div>
                <div class="text-sm font-bold text-[#0F3D2E] mt-1">${escapeHtml(product.activeIngredient)}</div>
              </div>
              <div class="bg-[#F6F8F7] rounded-xl border border-[#DCE4E0] p-3.5">
                <div class="text-xs font-semibold text-[#475A52]">Dạng thuốc</div>
                <div class="text-sm font-bold text-[#0F3D2E] mt-1">${escapeHtml(product.formulation)}</div>
              </div>
              <div class="bg-[#F6F8F7] rounded-xl border border-[#DCE4E0] p-3.5">
                <div class="text-xs font-semibold text-[#475A52]">Cơ chế tác động</div>
                <div class="text-sm font-semibold text-[#10241C] mt-1">${escapeHtml(product.modeOfAction)}</div>
              </div>
              <div class="bg-[#F6F8F7] rounded-xl border border-[#DCE4E0] p-3.5">
                <div class="text-xs font-semibold text-[#475A52]">Thời gian cách ly (PHI)</div>
                <div class="text-sm font-bold text-[#0A6E61] mt-1">${escapeHtml(product.phiDays)}</div>
              </div>
            </div>

            <!-- Đối tượng dịch hại -->
            <div class="space-y-2">
              <h2 class="text-sm font-bold text-[#0F3D2E]">Đối tượng phòng trừ chính</h2>
              <div class="flex flex-wrap gap-2">
                ${pestTags}
              </div>
            </div>

            <!-- Ưu điểm nổi bật -->
            <div class="space-y-2.5 pt-1">
              <h2 class="text-sm font-bold text-[#0F3D2E]">Đặc tính nổi bật trên đồng ruộng</h2>
              <ul class="space-y-2">
                ${highlightsList}
              </ul>
            </div>

            <!-- Khối giá bán lẻ tham khảo & Đặt tư vấn / báo giá đại lý số lượng lớn -->
            <div class="pt-2">
              <div class="bg-[#F6F8F7] rounded-2xl border border-[#DCE4E0] p-4 sm:p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div class="space-y-1">
                  <div class="text-xs font-semibold text-[#475A52]">Giá bán lẻ tham khảo (${escapeHtml(product.unit)})</div>
                  <div class="flex items-baseline gap-2.5 flex-wrap">
                    <span class="text-2xl sm:text-3xl font-extrabold text-[#0F3D2E] tabular-nums tracking-tight">${escapeHtml(formatVnd(product.price))}</span>
                    <span class="text-sm font-semibold text-[#475A52]">/ ${escapeHtml(product.unit)}</span>
                    ${product.originalPrice ? `<span class="text-sm text-[#475A52] line-through tabular-nums">${escapeHtml(formatVnd(product.originalPrice))}</span>` : ''}
                    ${discountPct > 0 ? `<span class="inline-flex items-center px-2 py-0.5 rounded-md bg-[#E3A92F] text-[#0F3D2E] text-xs font-bold">-${discountPct}%</span>` : ''}
                  </div>
                  <div class="text-xs text-[#475A52]">Quy cách đóng thùng: <strong class="text-[#0F3D2E]">${escapeHtml(product.packSize)}</strong></div>
                </div>

                <div class="flex flex-wrap items-center gap-2.5 shrink-0">
                  <a
                    href="${escapeHtml(COMPANY.zaloUrl)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E] focus-visible:ring-offset-2"
                  >
                    <i data-lucide="message-circle" class="size-4" aria-hidden="true"></i>
                    <span>Đặt hàng & Tư vấn Zalo</span>
                  </a>
                  <a
                    href="tel:${escapeHtml(COMPANY.hotlineRaw)}"
                    class="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-3 rounded-xl border border-[#0E8F7E] bg-white text-[#0A6E61] hover:bg-[#0E8F7E] hover:text-white text-sm font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
                  >
                    <i data-lucide="phone-call" class="size-4" aria-hidden="true"></i>
                    <span>Báo giá sỉ SL lớn: ${escapeHtml(COMPANY.hotline)}</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Phần 2: Bảng liều lượng & Công cụ tính nhanh lượng thuốc (#F6F8F7) -->
      <section class="bg-[#F6F8F7] border-b border-[#DCE4E0] py-12 lg:py-14">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div class="space-y-1.5">
              <h2 class="font-display-serif text-2xl sm:text-3xl font-bold text-[#0F3D2E]">Bảng liều lượng & Hướng dẫn sử dụng</h2>
              <p class="text-sm sm:text-base text-[#475A52]">Khuyến cáo chuẩn theo từng loại cây trồng. Cuộn ngang trên màn hình nhỏ để xem đủ 6 cột.</p>
            </div>
            <div class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#DCE4E0] text-xs font-semibold text-[#0F3D2E]">
              <i data-lucide="info" class="size-4 text-[#0E8F7E]" aria-hidden="true"></i>
              <span>Định mức chuẩn bình 16&nbsp;lít: <strong class="font-mono-tech">${product.dosagePer16L}&nbsp;${escapeHtml(product.dosageUnit)}</strong></span>
            </div>
          </div>

          <!-- Bảng liều lượng responsive -->
          <div class="bg-white rounded-2xl border border-[#DCE4E0] shadow-sm overflow-hidden">
            <div class="mk-table-scroll overflow-x-auto">
              <table class="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr class="bg-[#0F3D2E] text-white text-xs font-bold">
                    <th scope="col" class="px-4 py-3.5">Cây trồng</th>
                    <th scope="col" class="px-4 py-3.5">Đối tượng dịch hại</th>
                    <th scope="col" class="px-4 py-3.5">Liều lượng pha</th>
                    <th scope="col" class="px-4 py-3.5">Lượng nước phun</th>
                    <th scope="col" class="px-4 py-3.5">Thời điểm xử lý</th>
                    <th scope="col" class="px-4 py-3.5">Cách ly (PHI)</th>
                  </tr>
                </thead>
                <tbody>
                  ${dosageRows}
                </tbody>
              </table>
            </div>
          </div>

          <!-- Máy tính pha bình phun nhanh -->
          <div class="bg-white rounded-2xl border border-[#DCE4E0] p-5 sm:p-6">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div class="lg:col-span-4 space-y-1.5">
                <div class="inline-flex items-center gap-2 text-xs font-bold text-[#0A6E61]">
                  <i data-lucide="calculator" class="size-4" aria-hidden="true"></i>
                  <span>Tính nhanh lượng thuốc cần pha</span>
                </div>
                <h3 class="text-lg font-bold text-[#0F3D2E]">Ước tính theo dung tích bình phun</h3>
                <p class="text-xs text-[#475A52] leading-relaxed">
                  Tính quy đổi theo định mức trung bình <span class="font-mono-tech font-semibold text-[#0F3D2E]">${product.dosagePer16L}&nbsp;${escapeHtml(product.dosageUnit)} / bình 16&nbsp;lít</span>. Luôn điều chỉnh theo áp lực sâu bệnh thực tế.
                </p>
              </div>

              <div class="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label for="mk-calc-tank-size" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">Dung tích bình / phuy</label>
                  <select id="mk-calc-tank-size" class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE4E0] bg-[#F6F8F7] text-sm font-semibold text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E]">
                    <option value="16" selected>Bình đeo vai 16 lít</option>
                    <option value="20">Bình máy 20 lít</option>
                    <option value="25">Bình máy 25 lít</option>
                    <option value="200">Phuy tưới vườn 200 lít</option>
                  </select>
                </div>
                <div>
                  <label for="mk-calc-tank-count" class="block text-xs font-bold text-[#0F3D2E] mb-1.5">Số bình dự kiến phun</label>
                  <input
                    id="mk-calc-tank-count"
                    type="number"
                    min="1"
                    max="500"
                    value="5"
                    inputmode="numeric"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl border border-[#DCE4E0] bg-[#F6F8F7] text-sm font-bold font-mono-tech text-[#10241C] focus:outline-none focus:ring-2 focus:ring-[#0E8F7E]"
                  />
                </div>
              </div>

              <div class="lg:col-span-3 bg-[#0F3D2E] text-white rounded-2xl p-4 space-y-1">
                <div class="text-xs text-white/75">Tổng lượng thuốc cần dùng:</div>
                <div id="mk-calc-total" class="text-2xl font-extrabold text-[#E3A92F] font-mono-tech">--</div>
                <div id="mk-calc-per-tank" class="text-xs text-white/85 font-mono-tech">--</div>
              </div>
            </div>
          </div>

          <!-- 4 Ghi chú minh họa rõ ràng -->
          <div class="space-y-4">
            <h2 class="text-xl sm:text-2xl font-bold text-[#0F3D2E]">Ghi chú kỹ thuật & An toàn đồng ruộng</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              ${techNotes}
            </div>
          </div>
        </div>
      </section>

      <!-- Phần 3: Sản phẩm liên quan (#FFFFFF) -->
      <section class="bg-white py-12 lg:py-14">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div class="flex items-center justify-between gap-4">
            <h2 class="text-xl sm:text-2xl font-bold text-[#0F3D2E]">Sản phẩm gợi ý phối hợp hoặc cùng nhóm</h2>
            <a href="#san-pham" class="text-sm font-bold text-[#0E8F7E] hover:underline">Xem toàn bộ danh mục</a>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            ${related.map((p) => ProductCard.render(p)).join('')}
          </div>
        </div>
      </section>
    `;
  },

  bindEvents() {
    const product = this.currentProduct;
    if (!product) return;

    const sizeEl = document.getElementById('mk-calc-tank-size');
    const countEl = document.getElementById('mk-calc-tank-count');
    const totalEl = document.getElementById('mk-calc-total');
    const perTankEl = document.getElementById('mk-calc-per-tank');

    const recalculate = () => {
      if (!sizeEl || !countEl || !totalEl || !perTankEl) return;
      const tankLiters = Number(sizeEl.value) || 16;
      const count = Math.max(1, Math.min(500, Number(countEl.value) || 1));

      const perTank = Math.round(((product.dosagePer16L * tankLiters) / 16) * 10) / 10;
      const total = Math.round(perTank * count * 10) / 10;

      perTankEl.textContent = `Mỗi bình ${tankLiters} L: ${perTank} ${product.dosageUnit}`;
      totalEl.textContent = `${total} ${product.dosageUnit}`;
    };

    if (sizeEl && countEl) {
      sizeEl.addEventListener('change', recalculate);
      countEl.addEventListener('input', recalculate);
      recalculate();
    }
  },
};
