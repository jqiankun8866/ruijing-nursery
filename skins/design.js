// 五套外观共用一份首页和一份业务配置。修改默认方案可用于定稿发布。
(() => {
  const defaultDesign = '01';
  const requested = new URL(location.href).searchParams.get('style');
  const design = /^0[1-5]$/.test(requested || '') ? requested : defaultDesign;
  document.documentElement.dataset.design = design;
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = './skins/' + design + '.css';
  document.head.append(sheet);

  // 只给跨页的本地业务入口保留当前外观，同页锚点和远程业务链接照常工作。
  function carryDesign(link) {
    const raw = link?.getAttribute('href');
    if (!raw || raw.startsWith('#')) return;
    const target = new URL(raw, document.baseURI);
    const allowed = ['index.html', 'specs.html', 'credits.html'];
    if (!allowed.some(file => target.href.split(/[?#]/)[0] === new URL(file, document.baseURI).href)) return;
    if (target.searchParams.get('style') === design) return;
    target.searchParams.set('style', design);
    link.href = target.href;
  }
  document.addEventListener('DOMContentLoaded', () => {
    document.body.dataset.design = design;
    document.querySelectorAll('a[href]').forEach(carryDesign);
  });
  for (const eventName of ['click','pointerdown','focusin','contextmenu']) {
    document.addEventListener(eventName, event => carryDesign(event.target.closest?.('a[href]')), true);
  }
})();
