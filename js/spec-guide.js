(() => {
  'use strict';
  const pageSize = 12;
  const form = document.getElementById('sp-filters');
  const fields = form.elements;
  const results = document.getElementById('sp-results');
  const count = document.getElementById('sp-count');
  const profile = document.getElementById('sp-feature');
  const deepLink = new URL(location.href);
  const dimensionKeys = ['diameter', 'height', 'crown'];
  const {numericValue: actual, diameterKind, matchesDimensions} = window.RuijingPlantFilter;
  const filterNames = ['species','query','diameterType','priceType','maxPrice','supply',
    ...dimensionKeys.flatMap(key => [key+'Min',key+'Max'])];
  let trees = [];
  let page = 1;
  let ready = false;
  let profileSpecies = '';

  const profiles = {
    '朴树': '从斜飘、低分枝等树形入手，结合冠幅和现场净空挑选主景苗。',
    '乌桕': '可对照单干、弯杆与多杆树形。项目清单已有胸径要求时，先核对测量口径。',
    '榔榆': '对照树冠轮廓、整树姿态和栽植空间选苗，逐株复核树高与冠幅。'
  };
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function action(label, handler, className = 'sp-button') {
    const button = el('button', className, label);
    button.type = 'button';
    button.addEventListener('click', handler);
    return button;
  }
  function opt(value, label = value) {
    return new Option(label, value);
  }
  function normalize(value) {
    return String(value ?? '').normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');
  }
  function status(item) {
    if (typeof item.supplyStatus === 'string' && item.supplyStatus.trim()) return item.supplyStatus.trim();
    const qty = actual(item.available);
    return qty === null ? '待确认' : (qty === 0 ? '暂无可售' : '可供');
  }
  function photoPath(raw) {
    if (typeof raw !== 'string' || !raw || /[\\\u0000-\u001f]/.test(raw) || raw.startsWith('//')) return '';
    try {
      const url = new URL(raw, document.baseURI);
      if (['http:', 'https:'].includes(url.protocol)) return url.href;
      return url.protocol === 'file:' && !/^(?:[\w+.-]+:|\/)/.test(raw) ? url.href : '';
    } catch { return ''; }
  }
  function treeUrl(item) {
    const base = new URL('./index.html', document.baseURI);
    base.hash = 'tree=' + encodeURIComponent(item.id);
    return base.href;
  }
  function treeNumber(item) {
    return window.RuijingPlantFields.number(item);
  }
  function focusTable() {
    document.getElementById('spec-table').scrollIntoView({block:'start'});
  }
  function updateAddress() {
    const url = new URL(location.href);
    for (const name of filterNames) {
      const param = name === 'query' ? 'q' : name;
      const value = fields[name].value.trim();
      if (value) url.searchParams.set(param,value);
      else url.searchParams.delete(param);
    }
    if (url.href !== location.href) {
      try { history.replaceState(history.state,'',url.href); }
      catch { /* Some browsers restrict history changes in file previews. */ }
    }
  }
  function selectProfile(species) {
    profileSpecies = species;
    const matches = trees.filter(item => item.species === species);
    const item = matches.find(t => photoPath(t.image)) || matches[0];
    if (!item) return;
    const name = document.getElementById('sp-species-name');
    const link = document.getElementById('sp-feature-tree');
    const img = document.getElementById('sp-feature-img');
    const imgUrl = photoPath(item.image);
    name.textContent = species;
    document.getElementById('sp-species-desc').textContent = Object.hasOwn(profiles, species) ? profiles[species] : '按原图册编号和现场实拍逐株对照规格。';
    document.getElementById('sp-go-species').textContent = '查看' + species + '规格（' + matches.length + '）';
    link.href = treeUrl(item);
    link.hidden = !imgUrl;
    if (imgUrl) {
      img.src = imgUrl;
      img.alt = item.name + '单株实拍';
      img.onerror = () => { link.hidden = true; };
      document.getElementById('sp-feature-caption').textContent = treeNumber(item);
    }
    for (const tab of document.querySelectorAll('#sp-profiles button')) tab.setAttribute('aria-pressed', String(tab.textContent === species));
  }
  function ranges() {
    return dimensionKeys.map(key => ({
      key, min: fields[key + 'Min'].valueAsNumber, max: fields[key + 'Max'].valueAsNumber
    }));
  }
  function filterRows(bounds) {
    const query = normalize(fields.query.value);
    const species = fields.species.value;
    const diameterType = fields.diameterType.value;
    const priceType = fields.priceType.value;
    const budget = fields.maxPrice.valueAsNumber;
    const supply = fields.supply.value;
    return trees.filter(item => {
      if (species && item.species !== species) return false;
      if (query && ![item.name,item.species,item.zone,item.id,item.sourceNumber].some(v => normalize(v).includes(query))) return false;
      if (diameterType && diameterType !== diameterKind(item)) return false;
      if (supply && status(item) !== supply) return false;
      const price = actual(item.publicPrice);
      if ((priceType === 'published' && price === null) || (priceType === 'ask' && price !== null)) return false;
      if (Number.isFinite(budget) && (price === null || price > budget)) return false;
      return matchesDimensions(item, bounds);
    });
  }
  function showRow(tbody, item) {
    const tr = el('tr');
    const label = el('th', 'sp-identity');
    label.scope = 'row';
    const link = el('a', 'sp-tree-link');
    link.href = treeUrl(item);
    const image = photoPath(item.thumbnail || item.image);
    if (image) {
      const thumb = el('img');
      thumb.src = image;
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.onerror = () => { thumb.hidden = true; };
      link.append(thumb);
    }
    const names = el('span');
    names.append(el('strong', '', item.name || item.species), el('small','',treeNumber(item)));
    link.append(names);
    label.append(link);
    tr.append(label);
    for (const [term,val] of window.RuijingPlantFields.dimensions(item)) {
      const cell = el('td', 'sp-value', val || '待核');
      cell.dataset.label = term;
      tr.append(cell);
    }
    const price = actual(item.publicPrice);
    const p = el('td', 'sp-value', price === null ? '询价' : price.toLocaleString('zh-CN',{maximumFractionDigits:2}) + ' 元/株');
    p.dataset.label = '公开价格';
    if (price !== null && item.priceBasis) p.append(el('small','',item.priceBasis));
    const state = el('td','sp-value',status(item));
    state.dataset.label = '供货状态';
    const qty = actual(item.available);
    if (qty !== null) state.append(el('small','',qty + ' 株'));
    const options = el('td','sp-row-actions');
    const view = el('a', 'sp-row-link', '详情');
    view.href = treeUrl(item);
    view.setAttribute('aria-label', '查看详情 ' + treeNumber(item));
    const add = action('加入清单', () => {
      document.dispatchEvent(new CustomEvent('ruijing:add',{detail:{plant:item}}));
    });
    add.setAttribute('aria-label','加入清单 ' + treeNumber(item));
    options.append(view, add);
    tr.append(p, state, options);
    tbody.append(tr);
  }
  function draw() {
    if (!ready) return;
    updateAddress();
    const bounds = ranges();
    results.replaceChildren();
    if (!form.checkValidity() || bounds.some(r => r.min > r.max)) {
      count.textContent = '';
      results.append(el('p','sp-message','请填写有效范围，最小值须小于或等于最大值。'));
      return;
    }
    const matching = filterRows(bounds);
    const total = matching.length;
    count.textContent = '共 ' + total + ' 份档案';
    if (!total) {
      results.append(el('p','sp-message','没有符合当前条件的苗木，可调整范围或重置筛选。'));
      return;
    }
    const table = el('table','sp-table');
    table.setAttribute('aria-label','苗木单株规格与报价');
    const head = table.createTHead().insertRow();
    for (const title of ['苗木 / 编号','胸径','树高','冠幅','公开价格','供货状态','操作']) {
      const th = el('th','',title);
      th.scope = 'col';
      head.append(th);
    }
    const tbody = table.createTBody();
    matching.slice((page-1)*pageSize, page*pageSize).forEach(item => showRow(tbody,item));
    results.append(table);
    const pages = Math.ceil(total / pageSize);
    if (pages > 1) {
      function turn(next) {
        page = next;
        draw();
        focusTable();
        results.querySelector('.sp-tree-link')?.focus({preventScroll:true});
      }
      const pager = el('nav','sp-pager');
      pager.setAttribute('aria-label','规格表翻页');
      const prev = action('上一页', () => turn(page-1));
      const next = action('下一页', () => turn(page+1));
      const select = el('select');
      select.setAttribute('aria-label','选择规格页码');
      for (let n=1; n<=pages; n++) select.append(opt(String(n),'第 '+n+' / '+pages+' 页'));
      select.value = String(page);
      select.onchange = () => turn(Number(select.value));
      prev.disabled = page === 1;
      next.disabled = page === pages;
      pager.append(prev, select, next);
      results.append(pager);
    }
  }
  async function load() {
    ready = false;
    results.replaceChildren();
    profile.hidden = true;
    count.textContent = '正在读取图册…';
    try {
      const all = await window.RuijingApi.listPlants();
      trees = all.filter(item => item && item.id != null);
      const species = [...new Set(trees.map(item => item.species).filter(Boolean))];
      fields.species.replaceChildren(opt('','全部树种'), ...species.map(s => opt(s)));
      fields.supply.replaceChildren(opt('','全部供货状态'), ...[...new Set(trees.map(status))].map(s => opt(s)));
      for (const name of filterNames) {
        const control = fields[name];
        const value = deepLink.searchParams.get(name === 'query' ? 'q' : name);
        if (value !== null && (!control.options || Array.from(control.options).some(o => o.value === value))) control.value = value;
      }
      const tabs = document.getElementById('sp-profiles');
      tabs.replaceChildren();
      for (const s of species) tabs.append(action(s,() => selectProfile(s),'sp-species-tab'));
      if (species.length) {
        selectProfile(fields.species.value || species[0]);
        profile.hidden = false;
      }
      ready = true;
      page = 1;
      draw();
    } catch {
      count.textContent = '暂时无法读取公开图册。';
      results.append(action('重新读取',load));
    }
  }
  form.addEventListener('input', event => {
    if (event.target === fields.species && fields.species.value) selectProfile(fields.species.value);
    page = 1;
    draw();
  });
  form.addEventListener('submit',event => { event.preventDefault(); });
  form.addEventListener('reset',() => setTimeout(() => { page=1; draw(); },0));
  document.getElementById('sp-go-species').onclick = () => {
    form.reset();
    fields.species.value = profileSpecies;
    page=1;
    draw();
    focusTable();
  };
  window.RuijingInquiry.init();
  load();
})();
