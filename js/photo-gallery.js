// 图片、地点、规格链接由首页维护。各版只设置打开时看到的第一幅。
(() => {
  const gallery = document.querySelector('#photo-gallery');
  if (!gallery) return;

  const choices = gallery.querySelector('.reference-tabs');
  const buttons = Array.from(choices.querySelectorAll('button[data-photo]'));
  const figures = Array.from(gallery.querySelectorAll('figure[data-photo]'));
  const firstPhoto = { '01':'park', '02':'garden', '03':'urban', '04':'enterprise', '05':'park' };

  function select(key) {
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.photo === key)));
    figures.forEach(figure => {
      figure.hidden = figure.dataset.photo !== key;
      if (!figure.hidden) figure.querySelector('img').loading = 'eager';
    });
  }

  choices.addEventListener('click', event => {
    const button = event.target.closest('button[data-photo]');
    if (button) select(button.dataset.photo);
  });
  choices.addEventListener('keydown', event => {
    const current = buttons.indexOf(event.target);
    if (current === -1) return;
    let next;
    switch (event.key) {
      case 'ArrowLeft': next = (current - 1 + buttons.length) % buttons.length; break;
      case 'ArrowRight': next = (current + 1) % buttons.length; break;
      case 'Home': next = 0; break;
      case 'End': next = buttons.length - 1; break;
      default: return;
    }
    event.preventDefault();
    select(buttons[next].dataset.photo);
    buttons[next].focus();
  });
  select(firstPhoto[document.documentElement.dataset.design] || 'park');
  choices.hidden = false;
})();
