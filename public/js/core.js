'use strict';

window.MKApp = window.MKApp || {};

(function initCore(MK) {
  const CART_KEY = 'mk_cart_v1';
  const COMPARE_KEY = 'mk_compare_v1';
  const FALLBACK_IMG = '/assets/images/fallback-product.svg';

  MK.company = null;
  MK.policies = {
    freeShippingThreshold: 1500000,
    defaultShippingFee: 35000,
    discountTiers: [
      { minSubtotal: 10000000, rate: 10, label: 'Đơn từ 10.000.000đ' },
      { minSubtotal: 5000000, rate: 6, label: 'Đơn từ 5.000.000đ' },
      { minSubtotal: 2000000, rate: 3, label: 'Đơn từ 2.000.000đ' },
    ],
  };

  MK.escapeHtml = function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  MK.formatVnd = function formatVnd(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n)) return '0đ';
    return `${new Intl.NumberFormat('vi-VN').format(Math.round(n))}đ`;
  };

  MK.formatDate = function formatDate(sqlDate) {
    if (!sqlDate) return '';
    const d = new Date(String(sqlDate).replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return String(sqlDate);
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  MK.formatDateTime = function formatDateTime(sqlDate) {
    if (!sqlDate) return '';
    const d = new Date(String(sqlDate).replace(' ', 'T'));
    if (Number.isNaN(d.getTime())) return String(sqlDate);
    return d.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  MK.safeImage = function safeImage(url) {
    if (!url) return FALLBACK_IMG;
    return url;
  };

  // Global capture-phase image error fallback (CSP-safe: zero inline onerror!)
  document.addEventListener(
    'error',
    (e) => {
      const el = e.target;
      if (el && el.tagName === 'IMG' && !el.dataset.mkFallbackApplied) {
        el.dataset.mkFallbackApplied = '1';
        el.src = FALLBACK_IMG;
      }
    },
    true
  );

  MK.refreshIcons = function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  };

  MK.announce = function announce(msg) {
    const region = document.getElementById('mk-live-region');
    if (region) {
      region.textContent = '';
      window.requestAnimationFrame(() => {
        region.textContent = msg;
      });
    }
  };

  MK.toast = function toast(msg, type = 'success') {
    const root = document.getElementById('mk-toast-container');
    if (!root) return;
    const div = document.createElement('div');
    div.className = `toast ${type === 'error' ? 'toast-error' : ''}`;
    div.setAttribute('role', 'status');
    div.innerHTML = `<span>${MK.escapeHtml(msg)}</span>`;
    root.appendChild(div);
    MK.announce(msg);
    window.setTimeout(() => {
      div.style.opacity = '0';
      window.setTimeout(() => div.remove(), 220);
    }, 3600);
  };

  MK.openModal = function openModal(title, bodyHtml) {
    const root = document.getElementById('mk-modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="modal-backdrop" id="mk-active-modal">
        <div class="modal-dialog" role="dialog" aria-modal="true" aria-label="${MK.escapeHtml(title)}">
          <div class="modal-head">
            <h2 style="font-size:19px;">${MK.escapeHtml(title)}</h2>
            <button type="button" class="btn btn-outline btn-sm" id="mk-modal-close-btn" aria-label="Đóng hộp thoại">Đóng</button>
          </div>
          <div id="mk-modal-body">${bodyHtml}</div>
        </div>
      </div>
    `;
    const closeBtn = document.getElementById('mk-modal-close-btn');
    const backdrop = document.getElementById('mk-active-modal');
    if (closeBtn) closeBtn.addEventListener('click', MK.closeModal);
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) MK.closeModal();
      });
    }
    MK.refreshIcons();
  };

  MK.closeModal = function closeModal() {
    const root = document.getElementById('mk-modal-root');
    if (root) root.innerHTML = '';
  };

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') MK.closeModal();
  });

  MK.api = async function api(url, options = {}) {
    const isFormData = options.body instanceof FormData;
    const headers = isFormData ? { ...(options.headers || {}) } : { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const resp = await fetch(url, {
      credentials: 'same-origin',
      ...options,
      headers,
      body: isFormData ? options.body : options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const contentType = resp.headers.get('content-type') || '';
    const data = contentType.includes('application/json') ? await resp.json() : await resp.text();
    if (!resp.ok) {
      const err = new Error((data && data.error) || `Lỗi HTTP ${resp.status}`);
      err.status = resp.status;
      err.fields = data && data.fields ? data.fields : null;
      throw err;
    }
    return data;
  };

  MK.statusLabels = {
    pending: 'Chờ xác nhận',
    confirmed: 'Đã xác nhận',
    shipping: 'Đang giao hàng',
    completed: 'Hoàn tất',
    cancelled: 'Đã hủy',
    new: 'Mới tiếp nhận',
    quoted: 'Đã báo giá',
  };

  // Cart store
  MK.cart = {
    read() {
      try {
        const raw = window.localStorage.getItem(CART_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    },
    write(items) {
      try {
        window.localStorage.setItem(CART_KEY, JSON.stringify(items));
      } catch {
        // ignore storage quota errors
      }
      MK.updateHeaderBadges();
    },
    add(item, qty = 1) {
      const items = this.read();
      const idx = items.findIndex((i) => Number(i.variant_id) === Number(item.variant_id));
      const addQty = Math.max(1, Number(qty) || 1);
      if (idx >= 0) {
        items[idx].quantity = Math.min(500, items[idx].quantity + addQty);
      } else {
        items.push({
          variant_id: Number(item.variant_id),
          product_id: Number(item.product_id),
          product_slug: item.product_slug,
          product_name: item.product_name,
          variant_label: item.variant_label,
          sku: item.sku,
          price: Number(item.price),
          image_url: item.image_url,
          quantity: addQty,
        });
      }
      this.write(items);
      MK.toast(`Đã thêm "${item.product_name} (${item.variant_label})" vào giỏ hàng.`);
    },
    setQty(variantId, qty) {
      const items = this.read();
      const idx = items.findIndex((i) => Number(i.variant_id) === Number(variantId));
      if (idx < 0) return;
      const n = Math.max(0, Math.min(500, Number(qty) || 0));
      if (n === 0) items.splice(idx, 1);
      else items[idx].quantity = n;
      this.write(items);
    },
    remove(variantId) {
      const items = this.read().filter((i) => Number(i.variant_id) !== Number(variantId));
      this.write(items);
    },
    clear() {
      this.write([]);
    },
    totalQty() {
      return this.read().reduce((s, i) => s + Number(i.quantity || 0), 0);
    },
  };

  // Compare store (up to 3 products)
  MK.compare = {
    read() {
      try {
        const raw = window.localStorage.getItem(COMPARE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.slice(0, 3) : [];
      } catch {
        return [];
      }
    },
    write(items) {
      try {
        window.localStorage.setItem(COMPARE_KEY, JSON.stringify(items.slice(0, 3)));
      } catch {
        // ignore
      }
      if (typeof MK.renderCompareBar === 'function') MK.renderCompareBar();
    },
    toggle(slug, name) {
      const items = this.read();
      const idx = items.findIndex((i) => i.slug === slug);
      if (idx >= 0) {
        items.splice(idx, 1);
        this.write(items);
        return false;
      }
      if (items.length >= 3) {
        MK.toast('Chỉ có thể so sánh tối đa 3 sản phẩm cùng lúc.', 'error');
        return false;
      }
      items.push({ slug, name });
      this.write(items);
      return true;
    },
    has(slug) {
      return this.read().some((i) => i.slug === slug);
    },
    clear() {
      this.write([]);
    },
  };

  MK.updateHeaderBadges = function updateHeaderBadges() {
    const el = document.getElementById('mk-header-cart-count');
    if (el) el.textContent = String(MK.cart.totalQty());
  };

  MK.navigate = function navigate(url, { replace = false } = {}) {
    if (replace) {
      window.history.replaceState(null, '', url);
    } else {
      window.history.pushState(null, '', url);
    }
    window.dispatchEvent(new CustomEvent('mk:navigate'));
  };

  MK.parseCleanRoute = function parseCleanRoute() {
    const path = window.location.pathname.replace(/\/+$/, '') || '/';
    const params = new URLSearchParams(window.location.search);

    if (path === '/san-pham') return { view: 'catalog', params };
    if (path.startsWith('/san-pham/')) return { view: 'product', slug: decodeURIComponent(path.slice('/san-pham/'.length)), params };
    if (path === '/gio-hang') return { view: 'cart', params };
    if (path === '/tra-cuu-don-hang') return { view: 'order-lookup', params };
    if (path === '/bao-gia-si') return { view: 'quote', params };
    if (path === '/cam-nang') return { view: 'articles', params };
    if (path.startsWith('/cam-nang/')) return { view: 'article-detail', slug: decodeURIComponent(path.slice('/cam-nang/'.length)), params };
    if (path === '/gioi-thieu-dai-ly') return { view: 'about', params };
    if (path.startsWith('/admin')) return { view: 'admin', params };
    return { view: 'home', params };
  };

  // Intercept same-origin internal anchor clicks for smooth client navigation
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a) return;
    if (a.target === '_blank' || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href') || '';
    if (!href.startsWith('/') || href.startsWith('/api/') || href.startsWith('/assets/') || href.startsWith('/public/')) return;
    e.preventDefault();
    MK.navigate(href);
  });
})(window.MKApp);
