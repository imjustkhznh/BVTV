/**
 * Card sản phẩm B2B vật tư nông nghiệp: gọn, sắc nét, hiển thị giá chuẩn VND + quy cách + hoạt chất
 */
window.MK = window.MK || {};

window.MK.ProductCard = {
  render(product) {
    const { escapeHtml, formatVnd } = window.MK.utils;
    const { PackagingSvg } = window.MK;

    const cropTags = product.cropLabels
      .slice(0, 3)
      .map(
        (crop) =>
          `<span class="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F6F8F7] border border-[#DCE4E0] text-[11px] font-medium text-[#10241C]">${escapeHtml(crop)}</span>`
      )
      .join('');

    const badgeNew = product.isNew
      ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full bg-[#E3A92F] text-[#0F3D2E] text-[11px] font-bold">Mới</span>`
      : '';

    const ghsShort = product.packageColors.safetyLabel.includes('GHS')
      ? product.packageColors.safetyLabel.match(/GHS\s*\d/)?.[0] || 'An toàn'
      : 'Sinh học';

    const priceStr = formatVnd(product.price);
    const originalPriceHtml = product.originalPrice
      ? `<span class="text-xs text-[#475A52] line-through tabular-nums">${escapeHtml(formatVnd(product.originalPrice))}</span>`
      : '';

    return `
      <article class="group bg-white rounded-2xl border border-[#DCE4E0] hover:border-[#0E8F7E] card-elevation card-elevation-hover hover:-translate-y-0.5 transition-[border-color,box-shadow,transform] duration-200 flex flex-col overflow-hidden">
        <!-- Khung ảnh thực tế (./assets/images/...) kèm fallback SVG mượt -->
        <a
          href="#san-pham/${escapeHtml(product.slug)}"
          class="relative block bg-packaging-studio px-4 pt-3.5 pb-2.5 border-b border-[#DCE4E0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0E8F7E]"
          aria-label="Xem chi tiết kỹ thuật ${escapeHtml(product.name)}"
        >
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-[#DCE4E0] text-[11px] font-semibold text-[#0F3D2E]">
              <span class="size-2 rounded-full shrink-0" style="background-color: ${escapeHtml(product.packageColors.safetyBand)}" aria-hidden="true"></span>
              <span>${escapeHtml(product.categoryLabel)}</span>
            </span>
            <div class="flex items-center gap-1.5">
              ${badgeNew}
              <span class="px-2 py-0.5 rounded-md bg-white border border-[#DCE4E0] text-[11px] font-bold text-[#0F3D2E]">${escapeHtml(product.unit)}</span>
            </div>
          </div>

          <div class="py-1 flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.02]">
            ${PackagingSvg.render(product, { size: 'card' })}
          </div>
        </a>

        <!-- Thông tin kỹ thuật & Giá bán tham khảo -->
        <div class="p-4 sm:p-5 flex-1 flex flex-col">
          <div class="mb-1.5 flex items-center justify-between gap-2">
            <span class="font-mono-tech text-[11px] text-[#0A6E61] font-bold tracking-wide">${escapeHtml(product.sku)}</span>
            <span class="inline-flex items-center gap-1 text-[11px] font-medium text-[#475A52]">
              <span class="size-1.5 rounded-full" style="background-color: ${escapeHtml(product.packageColors.safetyBand)}" aria-hidden="true"></span>
              <span>${escapeHtml(ghsShort)}</span>
            </span>
          </div>

          <h3 class="text-base sm:text-lg font-bold text-[#0F3D2E] group-hover:text-[#0A6E61] transition-colors leading-snug mb-1">
            <a href="#san-pham/${escapeHtml(product.slug)}" class="focus-visible:outline-none focus-visible:underline">
              ${escapeHtml(product.name)}
            </a>
          </h3>

          <p class="text-xs font-medium text-[#475A52] mb-2.5 line-clamp-1" title="${escapeHtml(product.activeIngredient)}">
            <span class="font-semibold text-[#10241C]">Hoạt chất:</span> ${escapeHtml(product.activeIngredient)}
          </p>

          <div class="flex flex-wrap gap-1.5 mb-3.5">
            ${cropTags}
          </div>

          <!-- Khối giá bán lẻ tham khảo + quy cách -->
          <div class="mt-auto pt-3 border-t border-[#DCE4E0] space-y-3">
            <div class="flex items-baseline justify-between gap-2 flex-wrap">
              <div class="flex items-baseline gap-1.5 flex-wrap">
                <span class="text-lg font-extrabold text-[#0F3D2E] tabular-nums tracking-tight">${escapeHtml(priceStr)}</span>
                <span class="text-xs font-semibold text-[#475A52]">/ ${escapeHtml(product.unit)}</span>
              </div>
              ${originalPriceHtml}
            </div>

            <div class="flex items-center justify-between gap-2">
              <div class="text-[11px] leading-tight text-[#475A52]">
                <span>Pha 16&nbsp;lít: <strong class="font-mono-tech text-[#0F3D2E]">${product.dosagePer16L}&nbsp;${escapeHtml(product.dosageUnit)}</strong></span>
                <span class="mx-1 text-[#DCE4E0]" aria-hidden="true">|</span>
                <span>PHI <strong class="text-[#0A6E61]">${escapeHtml(product.phiDays)}</strong></span>
              </div>
              <a
                href="#san-pham/${escapeHtml(product.slug)}"
                class="inline-flex items-center gap-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0F3D2E] hover:bg-[#0A6E61] text-white text-xs font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2 shrink-0"
              >
                <span>Liều lượng</span>
                <i data-lucide="chevron-right" class="size-3.5" aria-hidden="true"></i>
              </a>
            </div>
          </div>
        </div>
      </article>
    `;
  },
};
