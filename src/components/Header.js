/**
 * Header & Điều hướng chính (Light Mode, sticky, mobile-first drawer)
 */
window.MK = window.MK || {};

window.MK.Header = {
  render(activeView) {
    const { COMPANY } = window.MK;
    const { escapeHtml } = window.MK.utils;

    const navItems = [
      { id: 'home', label: 'Trang chủ', href: '#home' },
      { id: 'catalog', label: 'Danh mục sản phẩm', href: '#san-pham' },
      { id: 'detail', label: 'Chi tiết kỹ thuật', href: '#san-pham/miktin-36ec' },
      { id: 'contact', label: 'Giới thiệu & Đại lý', href: '#gioi-thieu-dai-ly' },
    ];

    const desktopLinks = navItems
      .map((item) => {
        const isActive = activeView === item.id;
        return `
          <a
            href="${item.href}"
            ${isActive ? 'aria-current="page"' : ''}
            class="relative inline-flex items-center min-h-[44px] px-3.5 py-2 text-sm font-semibold rounded-lg transition-[color,background-color] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2 ${
              isActive
                ? 'text-[#0F3D2E] bg-[#F6F8F7] after:content-[""] after:absolute after:bottom-1 after:left-3.5 after:right-3.5 after:h-0.5 after:rounded-full after:bg-[#0E8F7E]'
                : 'text-[#10241C] hover:bg-[#F6F8F7] hover:text-[#0A6E61]'
            }"
          >
            ${escapeHtml(item.label)}
          </a>
        `;
      })
      .join('');

    const mobileLinks = navItems
      .map((item) => {
        const isActive = activeView === item.id;
        return `
          <a
            href="${item.href}"
            data-mobile-nav-link="true"
            ${isActive ? 'aria-current="page"' : ''}
            class="flex items-center justify-between min-h-[44px] px-4 py-2.5 text-base font-semibold rounded-xl transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] ${
              isActive
                ? 'bg-[#0F3D2E] text-white'
                : 'text-[#10241C] hover:bg-[#F6F8F7] hover:text-[#0A6E61]'
            }"
          >
            <span>${escapeHtml(item.label)}</span>
            <i data-lucide="chevron-right" class="size-4 opacity-75" aria-hidden="true"></i>
          </a>
        `;
      })
      .join('');

    return `
      <!-- Thanh thông tin pháp lý & Hotline -->
      <div class="bg-[#0F3D2E] text-white text-xs border-b border-white/10">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <span class="inline-flex items-center gap-1.5 text-white/95">
              <i data-lucide="shield-check" class="size-3.5 text-[#E3A92F] shrink-0" aria-hidden="true"></i>
              <span>${escapeHtml(COMPANY.fullName)} <span class="text-white/40 mx-1" aria-hidden="true">|</span> MST: <strong class="tabular-nums font-semibold">${escapeHtml(COMPANY.taxCode)}</strong></span>
            </span>
          </div>
          <div class="flex items-center gap-4 tabular-nums">
            <a href="tel:${escapeHtml(COMPANY.hotlineRaw)}" class="inline-flex items-center gap-1.5 hover:text-[#E3A92F] transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E3A92F] rounded">
              <i data-lucide="phone-call" class="size-3.5 text-[#E3A92F] shrink-0" aria-hidden="true"></i>
              <span>Hotline đại lý: <strong>${escapeHtml(COMPANY.hotline)}</strong></span>
            </a>
            <span class="hidden md:inline text-white/30" aria-hidden="true">|</span>
            <span class="hidden md:inline text-white/85">${escapeHtml(COMPANY.workingHours)}</span>
          </div>
        </div>
      </div>

      <!-- Thanh điều hướng chính sticky -->
      <header class="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#DCE4E0]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-4">
          <!-- Brand Logo -->
          <a href="#home" class="inline-flex items-center gap-3 min-h-[44px] rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2">
            <svg width="40" height="40" viewBox="0 0 40 40" class="size-10 shrink-0" aria-hidden="true">
              <rect width="40" height="40" rx="10" fill="#0F3D2E"/>
              <path d="M12 27C12 18 19 11 29 11C29 21 22 27 12 27Z" fill="#0E8F7E"/>
              <path d="M13 27C16.5 22.5 21 18.5 27.5 14" stroke="#E3A92F" stroke-width="2.2" stroke-linecap="round"/>
              <circle cx="27" cy="26" r="3" fill="#E3A92F"/>
            </svg>
            <div class="leading-tight">
              <div class="text-base sm:text-lg font-extrabold tracking-tight text-[#0F3D2E]">Minh Khai BVTV</div>
              <div class="text-[11px] font-medium text-[#475A52]">baovethucvatminhkhai.com</div>
            </div>
          </a>

          <!-- Desktop Nav -->
          <nav aria-label="Điều hướng chính" class="hidden lg:flex items-center gap-1">
            ${desktopLinks}
          </nav>

          <!-- Desktop Action CTA -->
          <div class="hidden lg:flex items-center gap-2.5">
            <a
              href="${escapeHtml(COMPANY.zaloUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-[#0E8F7E] text-[#0A6E61] hover:bg-[#0E8F7E] hover:text-white text-sm font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E] focus-visible:ring-offset-2"
            >
              <i data-lucide="message-circle" class="size-4" aria-hidden="true"></i>
              <span>Zalo kỹ thuật</span>
            </a>
            <a
              href="#gioi-thieu-dai-ly"
              class="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#E3A92F] hover:bg-[#CF9620] text-[#0F3D2E] text-sm font-bold shadow-sm transition-[background-color,transform] duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E] focus-visible:ring-offset-2"
            >
              <i data-lucide="handshake" class="size-4" aria-hidden="true"></i>
              <span>Đăng ký đại lý</span>
            </a>
          </div>

          <!-- Mobile Menu Button -->
          <button
            type="button"
            id="mk-mobile-menu-btn"
            aria-expanded="false"
            aria-controls="mk-mobile-drawer"
            aria-label="Mở menu điều hướng"
            class="lg:hidden inline-flex items-center justify-center min-h-[44px] min-w-[44px] rounded-xl border border-[#DCE4E0] text-[#0F3D2E] hover:bg-[#F6F8F7] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
          >
            <i data-lucide="menu" class="size-5" aria-hidden="true"></i>
          </button>
        </div>

        <!-- Mobile Drawer -->
        <div
          id="mk-mobile-drawer"
          class="hidden lg:hidden border-t border-[#DCE4E0] bg-white px-4 py-4 space-y-2 shadow-lg"
        >
          <nav aria-label="Điều hướng di động" class="space-y-1">
            ${mobileLinks}
          </nav>
          <div class="pt-3 mt-3 border-t border-[#DCE4E0] grid grid-cols-2 gap-2.5">
            <a
              href="${escapeHtml(COMPANY.zaloUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2.5 rounded-xl border border-[#0E8F7E] text-[#0A6E61] text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0E8F7E]"
            >
              <i data-lucide="message-circle" class="size-4" aria-hidden="true"></i>
              <span>Chat Zalo</span>
            </a>
            <a
              href="tel:${escapeHtml(COMPANY.hotlineRaw)}"
              class="inline-flex items-center justify-center gap-2 min-h-[44px] px-3 py-2.5 rounded-xl bg-[#E3A92F] text-[#0F3D2E] text-sm font-bold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F3D2E]"
            >
              <i data-lucide="phone" class="size-4" aria-hidden="true"></i>
              <span>${escapeHtml(COMPANY.hotline)}</span>
            </a>
          </div>
        </div>
      </header>
    `;
  },

  bindEvents() {
    const btn = document.getElementById('mk-mobile-menu-btn');
    const drawer = document.getElementById('mk-mobile-drawer');
    if (!btn || !drawer) return;

    const toggleDrawer = (forceClose = false) => {
      const isOpen = !drawer.classList.contains('hidden');
      const nextOpen = forceClose ? false : !isOpen;
      drawer.classList.toggle('hidden', !nextOpen);
      btn.setAttribute('aria-expanded', String(nextOpen));
      btn.setAttribute('aria-label', nextOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng');
    };

    btn.addEventListener('click', () => toggleDrawer());
    drawer.querySelectorAll('[data-mobile-nav-link="true"]').forEach((link) => {
      link.addEventListener('click', () => toggleDrawer(true));
    });
  },
};
