(() => {
  'use strict';
  const nav = document.getElementById('site-nav');
  const menu = document.querySelector('.menu-toggle');

  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  }
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', () => setMenu(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!event.target.closest('.site-header')) setMenu(false);
  });

  window.RuijingHome.init();
  if (typeof IntersectionObserver === 'function') {
    const links = [...nav.querySelectorAll('a[href^="#"]:not([hidden])')];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        for (const link of links) {
          if (link.hash === '#' + entry.target.id) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        }
      }
    }, {rootMargin: '-12% 0px -55% 0px'});
    for (const link of links) observer.observe(document.getElementById(link.hash.slice(1)));
  }
  window.RuijingInquiry.init();
  window.RuijingCatalogUI.init();
})();
