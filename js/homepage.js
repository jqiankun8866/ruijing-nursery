// 首页交互。文案与栏目顺序在 index.html，轮播、场景和问答在 site-content.js。
window.RuijingHome = (() => {
  'use strict';
  const content = window.RuijingSite;
  const find = id => document.getElementById(id);
  const cases = content.cases.filter(record => record.title && record.summary);
  let publishedPlants = [];

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function link(label, path, className) {
    const anchor = element('a', label, className);
    anchor.href = path;
    return anchor;
  }

  function button(label, onClick, className) {
    const control = element('button', label, className);
    control.type = 'button';
    control.addEventListener('click', onClick);
    return control;
  }

  function image(path, alt) {
    const photo = element('img');
    photo.loading = 'lazy';
    photo.alt = alt || '';
    if (typeof path === 'string' && path && !/[\\\u0000-\u001f]/.test(path) &&
        !path.startsWith('//') && (/^https?:\/\//i.test(path) || !/^[a-z][a-z\d+.-]*:/i.test(path))) {
      photo.src = path;
    }
    return photo;
  }

  function treePath(treeId) {
    return '#tree=' + encodeURIComponent(treeId);
  }

  function initCarousel() {
    const slides = content.heroSlides.filter(slide => slide.image && slide.caption);
    if (!slides.length) return;

    const photo = document.querySelector('#home > .hero-image');
    const controls = document.querySelector('#home > .hero-controls');
    const caption = controls.querySelector('.hero-caption');
    const previous = controls.querySelector('.hero-prev');
    const next = controls.querySelector('.hero-next');
    let current = 0;
    const picker = document.querySelector('#home .slide-picker');
    const hasPicker = ['04','05'].includes(document.documentElement.dataset.design);
    const picks = hasPicker ? slides.map((slide, index) => {
      const label = slide.type || slide.caption.split('·')[0].trim();
      const pick = button('', () => show(index));
      pick.setAttribute('aria-label', '切换至' + label);
      pick.append(image(slide.image, ''), element('span', label));
      picker.append(pick);
      return pick;
    }) : [];

    function show(index) {
      current = (index + slides.length) % slides.length;
      const slide = slides[current];
      photo.src = slide.image;
      photo.alt = slide.alt || slide.caption;
      caption.textContent = slide.caption + '　' + (current + 1) + ' / ' + slides.length;
      picks.forEach((pick, i) => pick.setAttribute('aria-pressed', String(i === current)));
    }
    previous.addEventListener('click', () => show(current - 1));
    next.addEventListener('click', () => show(current + 1));
    previous.hidden = next.hidden = slides.length === 1;
    show(0);
    photo.hidden = controls.hidden = false;
  }

  function drawFeatured(items) {
    publishedPlants = items;
    // 尽量展示不同树种。树种不足三个时，补上同树种的其他单株。
    const species = new Set();
    const selections = [];
    for (const plant of items) {
      if (species.has(plant.species)) continue;
      species.add(plant.species);
      selections.push(plant);
      if (selections.length === 3) break;
    }
    for (const plant of items) {
      if (selections.length === 3) break;
      if (!selections.includes(plant)) selections.push(plant);
    }
    const cards = selections.map(plant => {
      const card = link('', treePath(plant.id), 'featured-plant');
      card.append(
        image(plant.thumbnail || plant.image, plant.name + '图册照片'),
        element('strong', plant.name),
        element('span', window.RuijingPlantFields.number(plant))
      );
      return card;
    });
    find('featured-grid').replaceChildren(...cards);
    find('featured').hidden = cards.length === 0;
  }

  function initScenes() {
    const scenes = content.scenes.filter(scene => scene.type && scene.title);
    if (!scenes.length) {
      find('projects').hidden = true;
      document.querySelector('a[href="#projects"]').hidden = true;
      return;
    }
    const cards = find('scene-cards');
    let selected;
    function select(scene) {
      selected = scene;
      find('project-title').textContent = scene.title;
      find('project-description').textContent = scene.description || '';
      for (const card of cards.children) {
        card.setAttribute('aria-pressed', String(card.dataset.type === scene.type));
      }
    }
    for (const scene of scenes) {
      const card = button('', () => select(scene), 'scene-card');
      card.setAttribute('aria-label', scene.type);
      card.dataset.type = scene.type;
      card.append(image(scene.image, scene.alt), element('span', scene.type, 'scene-label'));
      cards.append(card);
    }
    select(scenes[0]);
    find('project-enquire').addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('ruijing:inquire', {
        detail: {projectType: selected.type}
      }));
    });
  }

  function initGuides() {
    for (const [index, guide] of content.guides.entries()) {
      const row = element('details');
      row.id = 'faq-' + (index + 1);
      row.append(element('summary', guide.question), element('p', guide.answer));
      find('guide-list').append(row);
    }
  }

  function casePath(record) {
    return '#case=' + encodeURIComponent(record.id || cases.indexOf(record) + 1);
  }

  function initCases() {
    if (!cases.length) return;
    find('cases').hidden = find('case-nav').hidden = false;
    const filter = find('case-type');
    const dialog = find('case-dialog');
    const categories = new Set(cases.map(record => record.category).filter(Boolean));
    filter.add(new Option('全部类型', ''));
    for (const category of categories) filter.add(new Option(category, category));

    function renderCards() {
      const list = find('case-list');
      list.replaceChildren();
      for (const record of cases) {
        if (filter.value && record.category !== filter.value) continue;
        const card = element('article');
        if (record.image) card.append(image(record.image, record.alt || record.title));
        card.append(
          element('h3', record.title),
          element('p', record.summary),
          link('查看项目', casePath(record), 'text-action')
        );
        list.append(card);
      }
    }

    function showFromUrl() {
      const record = cases.find(item => casePath(item) === location.hash);
      if (!record) {
        if (dialog.open) dialog.close();
        return;
      }
      const heading = element('h2', record.title);
      heading.id = 'case-dialog-title';
      const close = button('关闭', () => { location.hash = 'cases'; }, 'home-close');
      dialog.replaceChildren(close, heading, element('p', record.summary));
      const facts = [['地点', record.location], ['瑞景承担', record.role], ['供应树种', record.species]];
      for (const [label, value] of facts) {
        if (value) dialog.append(element('p', label + '　' + value));
      }
      const images = record.images?.length ? record.images : [record.image];
      for (const src of images.filter(Boolean)) dialog.append(image(src, record.alt || record.title));
      for (const id of record.plantIds || []) {
        dialog.append(link('查看苗木 ' + id, treePath(id), 'text-action'));
      }
      if (!dialog.open) dialog.showModal();
    }

    filter.addEventListener('change', renderCards);
    window.addEventListener('hashchange', showFromUrl);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      location.hash = 'cases';
    });
    renderCards();
    showFromUrl();
  }

  function initSearch() {
    const dialog = find('search-dialog');
    const heading = element('h2', '搜索全站');
    heading.id = 'search-title';
    const input = element('input', null, 'home-search-input');
    input.type = 'search';
    input.placeholder = '输入树种、树号或栏目名称';
    input.setAttribute('aria-label', '全站搜索关键词');
    const specSearch = link('按规格找苗（胸径、树高、冠幅）', './specs.html#spec-table', 'home-spec-search');
    const list = element('div', null, 'home-search-results');
    list.setAttribute('aria-live', 'polite');
    dialog.append(button('关闭', () => dialog.close(), 'home-close'), heading, input, specSearch, list);

    // 从导航读取栏目文字，使编辑导航名称时搜索入口一并更新。
    const pages = Array.from(document.querySelectorAll('#site-nav a:not([hidden])'))
      .filter(anchor => anchor.hash !== '#home')
      .map(anchor => [anchor.textContent.trim(), anchor.getAttribute('href')]);
    pages.push(['看懂苗木规格', './specs.html#spec-terms']);
    const searchAliases = {
      '规格与报价': '苗木规格与报价 按规格找苗 尺寸筛选 胸径 树高 冠幅 米径 高度 预算 供货状态',
      '工程用苗': '工程用苗场景 企业园区 住宅小区 市政道路',
      '苗木目录': '苗木图册 树号 单株档案'
    };
    const normalize = text => String(text).normalize('NFKC').toLowerCase().replace(/\s/g, '');
    function render() {
      list.replaceChildren();
      const query = normalize(input.value);
      const matches = (...texts) => normalize(texts.join(' ')).includes(query);
      const specUrl = new URL('./specs.html#spec-table', document.baseURI);
      if (query && publishedPlants.some(plant => matches(plant.name, plant.species, plant.id, plant.sourceNumber))) {
        specUrl.searchParams.set('q', input.value.trim());
      }
      specSearch.href = specUrl.href;
      function add(label, href, onOpen) {
        const result = link(label, href);
        result.addEventListener('click', () => {
          dialog.close();
          if (onOpen) onOpen();
        });
        list.append(result);
      }
      for (const [name, url] of pages) {
        if (matches(name, searchAliases[name] || '')) add(name, url);
      }
      if (query) {
        for (const [index, guide] of content.guides.entries()) {
          if (matches(guide.question, guide.answer)) {
            const id = 'faq-' + (index + 1);
            add(guide.question, '#' + id, () => { find(id).open = true; });
          }
        }
        for (const record of cases) {
          if (matches(record.title, record.summary)) add(record.title, casePath(record));
        }
        const trees = publishedPlants.filter(plant =>
          matches(plant.name, plant.species, plant.id, plant.sourceNumber)
        );
        for (const plant of trees.slice(0, 7)) {
          add(plant.name + '　' + window.RuijingPlantFields.number(plant), treePath(plant.id));
        }
        if (trees.length > 7) {
          add('在规格表中查看所有匹配苗木', './specs.html?q=' + encodeURIComponent(input.value.trim()) + '#spec-table');
        }
      }
      if (!list.childElementCount) list.append(element('p', '没有找到结果，可以换一个树种或树号。'));
    }
    input.addEventListener('input', render);
    for (const trigger of document.querySelectorAll('[data-site-search]')) {
      trigger.addEventListener('click', () => {
        render();
        dialog.showModal();
        input.focus();
      });
    }
  }

  function init() {
    initCarousel();
    initScenes();
    initGuides();
    initCases();
    initSearch();
    document.addEventListener('ruijing:catalog-ready', event => drawFeatured(event.detail.items));
  }
  return {init};
})();
