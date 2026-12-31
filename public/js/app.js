'use strict';

(function bootstrap(MK) {
  async function loadCompany() {
    try {
      const data = await MK.api('/api/company');
      MK.company = data.company;
      if (data.policies) MK.policies = data.policies;
    } catch {
      // leave defaults if temporary error
    }
  }

  function handleLegacyHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#')) return false;
    if (hash.startsWith('#san-pham/')) {
      window.history.replaceState(null, '', `/${hash.slice(1)}`);
      return true;
    }
    if (hash.startsWith('#san-pham')) {
      const qs = hash.includes('?') ? `?${hash.split('?')[1]}` : '';
      window.history.replaceState(null, '', `/san-pham${qs}`);
      return true;
    }
    if (hash.startsWith('#gioi-thieu-dai-ly')) {
      window.history.replaceState(null, '', '/gioi-thieu-dai-ly');
      return true;
    }
    return false;
  }

  async function renderCurrentRoute(scrollTop = false) {
    const route = MK.parseCleanRoute();
    const headerRoot = document.getElementById('mk-header-root');
    const mainEl = document.getElementById('main-content');
    const footerRoot = document.getElementById('mk-footer-root');
    if (!headerRoot || !mainEl || !footerRoot) return;

    if (route.view === 'admin') {
      footerRoot.hidden = true;
    } else {
      headerRoot.hidden = false;
      footerRoot.hidden = false;
      headerRoot.innerHTML = MK.renderHeader(route.view);
      MK.bindHeaderEvents();
      footerRoot.innerHTML = MK.renderFooter();
    }
    MK.renderCompareBar();

    const handler = (MK.views && MK.views[route.view]) || MK.views.home;
    try {
      await handler(mainEl, route);
    } catch (err) {
      mainEl.innerHTML = `
        <section class="section section-white section-no-border">
          <div class="container">
            <div class="callout callout-danger">
              <strong>Không thể tải nội dung trang:</strong> ${MK.escapeHtml(err.message)}
            </div>
            <button type="button" id="mk-retry-route" class="btn btn-primary mt-4">Thử tải lại</button>
          </div>
        </section>
      `;
      const btn = document.getElementById('mk-retry-route');
      if (btn) btn.addEventListener('click', () => renderCurrentRoute(false));
    }

    MK.updateHeaderBadges();
    MK.refreshIcons();
    if (scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    handleLegacyHash();
    await loadCompany();
    await renderCurrentRoute(false);

    window.addEventListener('popstate', () => renderCurrentRoute(true));
    window.addEventListener('mk:navigate', () => renderCurrentRoute(true));
  });
})(window.MKApp);
