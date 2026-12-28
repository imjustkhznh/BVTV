/**
 * Tiện ích dùng chung: thoát HTML, phân tích hash URL, thông báo aria-live, toast & icon
 */
window.MK = window.MK || {};

window.MK.utils = {
  formatVnd(amount) {
    if (typeof amount !== 'number' || Number.isNaN(amount)) return '';
    return `${new Intl.NumberFormat('vi-VN').format(amount)}đ`;
  },

  escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  normalizeText(str) {
    if (!str) return '';
    return String(str)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  },

  parseRoute() {
    const rawHash = window.location.hash.replace(/^#/, '') || 'home';
    const [pathPart, queryPart] = rawHash.split('?');
    const segments = pathPart.split('/').filter(Boolean);
    const params = new URLSearchParams(queryPart || '');

    const base = segments[0] || 'home';
    if (base === 'san-pham' && segments[1]) {
      return { view: 'detail', slug: segments[1], params };
    }
    if (base === 'san-pham') {
      return { view: 'catalog', slug: null, params };
    }
    if (base === 'gioi-thieu-dai-ly') {
      return { view: 'contact', slug: null, params };
    }
    return { view: 'home', slug: null, params };
  },

  navigate(hashPath) {
    const target = hashPath.startsWith('#') ? hashPath : `#${hashPath}`;
    if (window.location.hash === target) {
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      return;
    }
    window.location.hash = target;
  },

  refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  },

  announce(message) {
    const region = document.getElementById('mk-live-region');
    if (region) {
      region.textContent = '';
      window.requestAnimationFrame(() => {
        region.textContent = message;
      });
    }
  },

  showToast(message, type = 'success') {
    const container = document.getElementById('mk-toast-container');
    if (!container) return;

    const bgClass =
      type === 'error'
        ? 'bg-red-700 text-white border-red-800'
        : 'bg-[#0F3D2E] text-white border-[#0E8F7E]';

    const iconName = type === 'error' ? 'alert-circle' : 'check-circle-2';

    const toast = document.createElement('div');
    toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium transition-opacity duration-200 ${bgClass}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <i data-lucide="${iconName}" class="size-5 shrink-0 text-[#E3A92F]" aria-hidden="true"></i>
      <span>${this.escapeHtml(message)}</span>
    `;

    container.appendChild(toast);
    this.refreshIcons();
    this.announce(message);

    window.setTimeout(() => {
      toast.classList.add('opacity-0');
      window.setTimeout(() => toast.remove(), 220);
    }, 3500);
  },
};
