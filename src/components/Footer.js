/**
 * Footer thương hiệu nền #0F3D2E chuẩn Light Mode Business
 */
window.MK = window.MK || {};

window.MK.Footer = {
  render() {
    const { COMPANY, CATEGORIES } = window.MK;
    const { escapeHtml } = window.MK.utils;
    const year = new Date().getFullYear();

    const categoryLinks = CATEGORIES.filter((c) => c.id !== 'all')
      .map(
        (cat) => `
        <li>
          <a href="#san-pham?loai=${encodeURIComponent(cat.id)}" class="inline-flex items-center min-h-[44px] text-sm text-white/85 hover:text-[#E3A92F] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded px-1 -mx-1">
            ${escapeHtml(cat.label)}
          </a>
        </li>
      `
      )
      .join('');

    return `
      <footer class="bg-[#0F3D2E] text-white mt-auto border-t border-[#0E8F7E]/30">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
            <!-- Cột 1: Thông tin pháp lý -->
            <div class="lg:col-span-4 space-y-4">
              <div class="flex items-center gap-3">
                <svg width="36" height="36" viewBox="0 0 40 40" class="size-9 shrink-0" aria-hidden="true">
                  <rect width="40" height="40" rx="10" fill="#16523F"/>
                  <path d="M12 27C12 18 19 11 29 11C29 21 22 27 12 27Z" fill="#0E8F7E"/>
                  <path d="M13 27C16.5 22.5 21 18.5 27.5 14" stroke="#E3A92F" stroke-width="2.2" stroke-linecap="round"/>
                </svg>
                <div>
                  <div class="font-bold text-base tracking-tight">${escapeHtml(COMPANY.shortName)}</div>
                  <div class="text-xs text-white/75">${escapeHtml(COMPANY.abbrev)} · Thành lập ${COMPANY.establishedYear}</div>
                </div>
              </div>
              <p class="text-sm text-white/80 leading-relaxed">
                ${escapeHtml(COMPANY.fullName)} — Cung ứng giải pháp thuốc bảo vệ thực vật, phân bón lá vi lượng và đồng hành kỹ thuật cùng hệ thống đại lý toàn quốc.
              </p>
              <div class="text-xs text-white/75 space-y-1.5 pt-1">
                <p><strong class="text-white">Mã số thuế:</strong> <span class="tabular-nums">${escapeHtml(COMPANY.taxCode)}</span></p>
                <p><strong class="text-white">Trụ sở:</strong> ${escapeHtml(COMPANY.headquarters.address)}</p>
              </div>
            </div>

            <!-- Cột 2: Nhóm sản phẩm -->
            <div class="lg:col-span-3">
              <h2 class="text-base font-bold text-[#E3A92F] mb-3">Danh mục sản phẩm</h2>
              <ul class="space-y-0.5">
                ${categoryLinks}
              </ul>
            </div>

            <!-- Cột 3: Điều hướng nhanh -->
            <div class="lg:col-span-2">
              <h2 class="text-base font-bold text-[#E3A92F] mb-3">Liên kết</h2>
              <ul class="space-y-0.5 text-sm">
                <li><a href="#home" class="inline-flex items-center min-h-[44px] text-white/85 hover:text-[#E3A92F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded px-1 -mx-1">Trang chủ</a></li>
                <li><a href="#san-pham" class="inline-flex items-center min-h-[44px] text-white/85 hover:text-[#E3A92F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded px-1 -mx-1">Tra cứu thuốc BVTV</a></li>
                <li><a href="#san-pham/miktin-36ec" class="inline-flex items-center min-h-[44px] text-white/85 hover:text-[#E3A92F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded px-1 -mx-1">Bảng liều lượng mẫu</a></li>
                <li><a href="#gioi-thieu-dai-ly" class="inline-flex items-center min-h-[44px] text-white/85 hover:text-[#E3A92F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded px-1 -mx-1">Đăng ký làm đại lý</a></li>
              </ul>
            </div>

            <!-- Cột 4: Hotline & Zalo -->
            <div class="lg:col-span-3 space-y-4">
              <h2 class="text-base font-bold text-[#E3A92F]">Hỗ trợ đại lý & Kỹ thuật</h2>
              <div class="bg-white/10 border border-white/15 rounded-2xl p-4 space-y-3">
                <div>
                  <div class="text-xs text-white/80">Hotline đặt hàng sỉ / Tư vấn</div>
                  <a href="tel:${escapeHtml(COMPANY.hotlineRaw)}" class="text-lg font-bold text-[#E3A92F] hover:underline tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded">${escapeHtml(COMPANY.hotline)}</a>
                </div>
                <div class="text-xs text-white/85 space-y-1 tabular-nums">
                  <div>ĐT văn phòng: ${escapeHtml(COMPANY.landline)}</div>
                  <div>Zalo kỹ thuật: ${escapeHtml(COMPANY.zaloPhone)}</div>
                  <div>Email: ${escapeHtml(COMPANY.email)}</div>
                </div>
                <a
                  href="${escapeHtml(COMPANY.zaloUrl)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center justify-center gap-2 w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <i data-lucide="message-circle" class="size-4" aria-hidden="true"></i>
                  <span>Kết nối Zalo Đại lý</span>
                </a>
              </div>
            </div>
          </div>

          <div class="mt-10 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/70">
            <p>© ${year} ${escapeHtml(COMPANY.fullName)} (${escapeHtml(COMPANY.domain)}).</p>
            <p>Tuân thủ nguyên tắc 4 Đúng · Đọc kỹ nhãn thuốc trước khi sử dụng.</p>
          </div>
        </div>
      </footer>
    `;
  },
};
