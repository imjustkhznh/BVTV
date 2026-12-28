/**
 * Bộ điều phối SPA (Router & View Lifecycle) cho website Minh Khai BVTV
 */
window.MK = window.MK || {};

window.MK.App = {
  init() {
    window.addEventListener('hashchange', () => this.transitionRoute());
    this.renderRoute(false);
  },

  transitionRoute() {
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(() => this.renderRoute(true));
      return;
    }

    this.renderRoute(true);
  },

  renderRoute(shouldScrollTop = false) {
    const { utils, Header, Footer, HomeView, CatalogView, ProductDetailView, AboutContactView, PRODUCTS } = window.MK;
    const route = utils.parseRoute();

    const headerMount = document.getElementById('mk-header-root');
    const mainMount = document.getElementById('main-content');
    const footerMount = document.getElementById('mk-footer-root');

    if (!headerMount || !mainMount || !footerMount) return;

    headerMount.innerHTML = Header.render(route.view);
    Header.bindEvents();

    let pageTitle = 'Minh Khai BVTV — Giải pháp Bảo vệ Thực vật & Vật tư Nông nghiệp';
    let viewHtml = '';

    if (route.view === 'catalog') {
      pageTitle = 'Danh mục sản phẩm — Minh Khai BVTV';
      viewHtml = CatalogView.render(route.params);
    } else if (route.view === 'detail') {
      const matched = PRODUCTS.find((p) => p.slug === route.slug) || PRODUCTS[0];
      pageTitle = `${matched.name} (${matched.categoryLabel}) — Minh Khai BVTV`;
      viewHtml = ProductDetailView.render(route.slug);
    } else if (route.view === 'contact') {
      pageTitle = 'Giới thiệu & Liên hệ đại lý — Minh Khai BVTV';
      viewHtml = AboutContactView.render();
    } else {
      viewHtml = HomeView.render();
    }

    document.title = pageTitle;

    mainMount.innerHTML = `<div class="view-enter">${viewHtml}</div>`;

    if (route.view === 'catalog') {
      CatalogView.bindEvents();
    } else if (route.view === 'detail') {
      ProductDetailView.bindEvents();
    } else if (route.view === 'contact') {
      AboutContactView.bindEvents();
    } else {
      HomeView.bindEvents();
    }

    footerMount.innerHTML = Footer.render();
    utils.refreshIcons();

    if (shouldScrollTop) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  },
};

document.addEventListener('DOMContentLoaded', () => {
  window.MK.App.init();
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
});

window.addEventListener('load', () => {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
});
