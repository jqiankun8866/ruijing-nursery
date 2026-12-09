/* Public catalogue UI. The API adapter owns data transport and normalization. */
(() => {
  'use strict';

  const PAGE_SIZE = 12;
  const DIMENSIONS = [
    { key: 'diameter', label: '胸径', unit: 'cm' },
    { key: 'height', label: '树高', unit: 'm' },
    { key: 'crown', label: '冠幅', unit: 'm' }
  ];
  let initialized = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(className, text, onClick) {
    const node = element('button', className, text);
    node.type = 'button';
    node.addEventListener('click', onClick);
    return node;
  }

  function display(value) {
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  }

  function measure(value, unit) {
    const v = display(value);
    return v ? v + ' ' + unit : '待确认';
  }

  function photoUrl(raw) {
    if (!raw || /[\\\u0000-\u001f\u007f]/.test(raw) || raw.startsWith('//') || /^[?#]/.test(raw)) return '';
    try {
      const url = new URL(raw, document.baseURI);
      const isRelative = !/^[a-z][a-z0-9+.-]*:/i.test(raw);
      if (['https:', 'http:'].includes(url.protocol) ||
          (isRelative && url.protocol === 'file:' && !raw.startsWith('/'))) return url.href;
    } catch { /* Invalid sources are omitted from the gallery. */ }
    return '';
  }

  function photo(item, { full = false, eager = false, alt = '' } = {}) {
    const frame = element('div', full ? 'tree-photo tree-photo-full' : 'tree-photo');
    const raw = display((!full && item.thumbnail) || item.image?.url || item.image);
    function showPlaceholder() {
      frame.replaceChildren(element('span', 'tree-photo-missing', '图片待补充'));
    }
    if (!photoUrl(raw)) {
      showPlaceholder();
      return frame;
    }
    const img = element('img');
    img.alt = alt || display(item.name || item.species) + '树形';
    img.loading = full || eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', showPlaceholder, { once: true });
    img.src = raw;
    frame.append(img);
    return frame;
  }

  function detailGallery(item, setPhotoDate) {
    const records = new Map();
    function add(entry, date = '') {
      const raw = typeof entry === 'string' ? entry.trim() : typeof entry?.url === 'string' ? entry.url.trim() : '';
      const key = photoUrl(raw);
      if (!key) return;
      const existing = records.get(key) || { raw, alt: '', date: '' };
      existing.alt ||= display(entry?.alt);
      existing.date ||= display(entry?.photoDate) || date;
      records.set(key, existing);
    }
    add(item.image, display(item.photoDate));
    if (Array.isArray(item.images)) item.images.forEach(entry => add(entry));
    const images = [...records.values()];

    function frameAt(index) {
      const record = images[index];
      setPhotoDate(record?.date || '');
      const frame = photo({name: item.name, species: item.species, image: record?.raw}, {full: true, alt: record?.alt});
      if (record) {
        const expand = element('a', 'tree-photo-expand', '查看原图');
        expand.href = record.raw;
        expand.target = '_blank';
        expand.rel = 'noopener';
        frame.append(expand);
      }
      return frame;
    }
    if (images.length <= 1) return frameAt(0);
    const gallery = element('div', 'tree-gallery');
    const stage = element('div', 'tree-gallery-stage');
    const controls = element('div', 'tree-gallery-controls');
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', '单株照片');
    const position = element('span', 'tree-gallery-position');
    position.setAttribute('role', 'status');
    let index = 0;
    const prev = button('tree-photo-prev', '上一张', () => select(index - 1));
    const next = button('tree-photo-next', '下一张', () => select(index + 1));
    function select(value) {
      index = (value + images.length) % images.length;
      stage.replaceChildren(frameAt(index));
      position.textContent = '第 ' + (index + 1) + ' / ' + images.length + ' 张';
    }
    controls.append(prev, position, next);
    gallery.append(stage, controls);
    select(0);
    return gallery;
  }

  function specs(rows, className) {
    const list = element('dl', className);
    for (const [label, value] of rows) {
      const cell = element('div');
      cell.append(element('dt', '', label), element('dd', '', value));
      list.append(cell);
    }
    return list;
  }

  function dimensions(item) {
    return window.RuijingPlantFields.dimensions(item).map(([label, value]) => [label, value || '待确认']);
  }

  function treeLink(id) {
    return '#tree=' + encodeURIComponent(id);
  }

  function init() {
    const root = document.getElementById('catalog-root');
    const dialog = document.getElementById('tree-dialog');
    if (!root || !dialog || initialized) return;
    initialized = true;

    let items = [];
    let selectedSpecies = '';
    let pageNumber = 1;
    let ready = false;
    let activeDetail = '';
    let pendingInquiry = null;
    let lastCard = null;

    const heading = element('div', 'catalog-heading');
    const title = element('h2', 'catalog-title', '苗木目录');
    const searchWrap = element('label', 'catalog-search');
    searchWrap.append(element('span', 'catalog-search-icon'));
    const search = element('input');
    search.type = 'search';
    search.placeholder = '搜索树种、编号';
    search.setAttribute('aria-label', '搜索树种或苗木编号');
    searchWrap.append(search);
    heading.append(title, searchWrap);

    const toolbar = element('div', 'catalog-toolbar');
    const filters = element('div', 'catalog-filters');
    filters.setAttribute('role', 'group');
    filters.setAttribute('aria-label', '按树种筛选');
    const status = element('span', 'catalog-count');
    status.setAttribute('role', 'status');
    toolbar.append(filters, status);
    const dimensionsBar = element('div', 'catalog-dimensions');
    const ranges = DIMENSIONS.map(({key, label, unit}) => {
      const group = element('fieldset', 'catalog-range');
      group.append(element('legend', '', label + '（' + unit + '）'));
      const pair = element('div', 'catalog-range-pair');
      const inputs = ['Min', 'Max'].map((edge, index) => {
        const input = element('input');
        input.type = 'number';
        input.name = key + edge;
        input.id = 'catalog-' + input.name;
        input.min = '0';
        input.step = 'any';
        input.inputMode = 'decimal';
        input.placeholder = index ? '最大' : '最小';
        input.setAttribute('aria-label', label + (index ? '上限' : '下限') + '（' + unit + '）');
        if (index) pair.append(element('span', 'catalog-range-to', '至'));
        pair.append(input);
        return input;
      });
      group.append(pair);
      dimensionsBar.append(group);
      return {key, label, inputs};
    });
    const rangeActions = element('div', 'catalog-range-actions');
    const clear = button('catalog-text-button', '清除条件', reset);
    const specLink = element('a', 'catalog-spec-link', '完整规格与报价');
    rangeActions.append(clear, specLink);
    const rangeAlert = element('p', 'catalog-range-alert');
    rangeAlert.id = 'catalog-range-message';
    rangeAlert.setAttribute('role', 'status');
    const diameterNote = element('p', 'catalog-range-note', '胸径范围适用于有单一胸径数值的记录。清空胸径范围可同时查看复合胸径。');
    diameterNote.hidden = true;
    dimensionsBar.append(rangeActions, rangeAlert, diameterNote);
    const results = element('div', 'catalog-results');
    root.replaceChildren(heading, toolbar, dimensionsBar, results);
    dialog.classList.add('tree-dialog');
    dialog.setAttribute('aria-labelledby', 'tree-dialog-title');

    function reset() {
      search.value = '';
      selectedSpecies = '';
      for (const {inputs} of ranges) for (const input of inputs) input.value = '';
      pageNumber = 1;
      drawFilters();
      drawResults();
    }

    function drawFilters() {
      filters.replaceChildren();
      const species = [...new Set(items.map(item => display(item.species)).filter(Boolean))];
      for (const name of ['', ...species]) {
        const filter = button('catalog-filter', name || '全部', () => {
          selectedSpecies = name;
          pageNumber = 1;
          for (const node of filters.children) {
            node.setAttribute('aria-pressed', String(node === filter));
          }
          drawResults();
        });
        filter.setAttribute('aria-pressed', String(name === selectedSpecies));
        filters.append(filter);
      }
    }

    function card(item, index) {
      const link = element('a', 'tree-card');
      link.href = treeLink(item.id);
      const number = window.RuijingPlantFields.number(item);
      link.setAttribute('aria-label', '查看' + display(item.name || item.species) + '，编号' + number);
      link.addEventListener('click', e => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        lastCard = link;
        history.pushState({ ruijingTree: display(item.id) }, '', link.hash);
        syncRoute();
      });
      const body = element('div', 'tree-card-body');
      const identity = element('div', 'tree-card-identity');
      identity.append(element('h3', '', display(item.name || item.species) || '苗木'),
        element('span', 'tree-card-id', number));
      body.append(identity, specs(dimensions(item), 'tree-card-specs'));
      link.append(photo(item, { eager: index < 3 }), body);
      return link;
    }

    function drawResults() {
      if (!ready) return;
      const normalize = value => display(value).normalize('NFKC').toLowerCase().replace(/\s+/g, '');
      const query = normalize(search.value);
      const specUrl = new URL('specs.html#spec-table', document.baseURI);
      if (selectedSpecies) specUrl.searchParams.set('species', selectedSpecies);
      if (search.value.trim()) specUrl.searchParams.set('q', search.value.trim());
      const errors = [];
      const bounds = ranges.map(({key, label, inputs}) => {
        const [min, max] = inputs.map(input => input.valueAsNumber);
        const reversed = min > max;
        if (inputs.some(input => !input.validity.valid)) errors.push(label + '须填写大于或等于 0 的数字。');
        else if (reversed) errors.push(label + '下限不能高于上限。');
        for (const input of inputs) {
          const invalid = !input.validity.valid || reversed;
          input.setAttribute('aria-invalid', String(invalid));
          if (invalid) input.setAttribute('aria-describedby', rangeAlert.id);
          else input.removeAttribute('aria-describedby');
          if (input.value) specUrl.searchParams.set(input.name, input.value);
        }
        return {key, min, max};
      });
      specLink.href = specUrl.href;
      clear.disabled = !search.value && !selectedSpecies && !errors.length && !bounds.some(b => Number.isFinite(b.min) || Number.isFinite(b.max));
      rangeAlert.textContent = errors.join(' ');
      diameterNote.hidden = errors.length > 0 || !bounds.some(b => b.key === 'diameter' && (Number.isFinite(b.min) || Number.isFinite(b.max)));
      if (errors.length) {
        status.textContent = '';
        results.replaceChildren();
        return;
      }
      const filtered = items.filter(item => {
        const matchesSpecies = !selectedSpecies || display(item.species) === selectedSpecies;
        const matchesQuery = [item.name, item.species, item.id, item.zone, item.sourceNumber]
          .some(v => normalize(v).includes(query));
        return matchesSpecies && matchesQuery && window.RuijingPlantFilter.matchesDimensions(item, bounds);
      });
      const pages = Math.ceil(filtered.length / PAGE_SIZE);
      status.textContent = filtered.length + ' 条苗木记录';
      results.replaceChildren();
      if (!filtered.length) {
        const panel = element('div', 'catalog-message');
        panel.append(element('p', '', items.length ? '没有找到符合条件的苗木。' : '暂无已发布的苗木。'));
        if (items.length) panel.append(button('catalog-text-button', '清除筛选', reset));
        results.append(panel);
        return;
      }
      const grid = element('div', 'tree-grid');
      const offset = (pageNumber - 1) * PAGE_SIZE;
      filtered.slice(offset, offset + PAGE_SIZE).forEach((item, index) => grid.append(card(item, index)));
      results.append(grid);
      if (pages > 1) {
        const pager = element('nav', 'catalog-pager');
        pager.setAttribute('aria-label', '苗木目录翻页');
        const turnPage = number => {
          pageNumber = number;
          drawResults();
          results.querySelector('.tree-card')?.focus({preventScroll:true});
          toolbar.scrollIntoView({block:'start',behavior:'instant'});
        };
        const prev = button('catalog-page-button', '上一页', () => turnPage(pageNumber - 1));
        const next = button('catalog-page-button', '下一页', () => turnPage(pageNumber + 1));
        prev.disabled = pageNumber === 1;
        next.disabled = pageNumber === pages;
        const select = element('select');
        select.setAttribute('aria-label', '选择目录页码');
        for (let n = 1; n <= pages; n++) {
          const option = element('option', '', '第 ' + n + ' / ' + pages + ' 页');
          option.value = n;
          option.selected = n === pageNumber;
          select.append(option);
        }
        select.addEventListener('change', () => turnPage(Number(select.value)));
        pager.append(prev, select, next);
        results.append(pager);
      }
    }

    function closeDetail() {
      if (history.state?.ruijingTree && treeLink(history.state.ruijingTree) === location.hash) {
        history.back();
      } else {
        history.replaceState(null, '', '#catalog');
        syncRoute();
        root.scrollIntoView({ block: 'start' });
      }
    }

    function renderDetail(item) {
      const wrap = element('div', 'tree-detail');
      const close = button('tree-close', '×', closeDetail);
      close.setAttribute('aria-label', '关闭苗木详情');
      if (!item) {
        const missing = element('h2', '', '这条苗木记录暂未公开');
        missing.id = 'tree-dialog-title';
        const message = element('div', 'tree-detail-info');
        message.append(missing, button('catalog-text-button', '返回苗木目录', closeDetail));
        wrap.classList.add('tree-detail-missing');
        wrap.append(message, close);
        dialog.replaceChildren(wrap);
        return;
      }
      const info = element('div', 'tree-detail-info');
      const name = element('h2', '', display(item.name || item.species) || '苗木');
      name.id = 'tree-dialog-title';
      const ref = element('p', 'tree-detail-ref', '编号 ' + window.RuijingPlantFields.number(item));
      const rows = [...dimensions(item)];
      if (display(item.zone)) rows.push(['种植区', display(item.zone)]);
      rows.push(['可供数量', display(item.available) ? measure(item.available, '株') : '询价确认']);
      if (display(item.supplyStatus)) rows.push(['供应状态', display(item.supplyStatus)]);
      const hasPrice = Number.isFinite(item.publicPrice) && item.publicPrice >= 0;
      const price = hasPrice ? item.publicPrice.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) + ' 元/株' : '询价';
      rows.push(['公开价格', price]);
      if (hasPrice && display(item.priceBasis)) rows.push(['报价口径', display(item.priceBasis)]);
      if (display(item.sourceNumber)) rows.push(['图册原编号', item.sourceNumber]);
      if (display(item.sourceSpec)) rows.push(['图册原规格', item.sourceSpec]);
      const pageLabel = Array.isArray(item.sourcePages) ? item.sourcePages.join('、') : display(item.sourcePage);
      if (pageLabel) rows.push(['图册页码', '第 ' + pageLabel + ' 页']);
      if (display(item.catalogDate)) rows.push(['图册更新', item.catalogDate]);
      const detailSpecs = specs(rows, 'tree-detail-specs');
      const photoDateRow = element('div');
      const photoDateText = element('dd');
      photoDateRow.append(element('dt', '', '拍摄日期'), photoDateText);
      detailSpecs.append(photoDateRow);
      info.append(ref, name, detailSpecs);
      const actions = element('div', 'tree-actions');
      actions.append(button('tree-inquire', '按此规格询价', () => {
        pendingInquiry = item;
        closeDetail();
      }));
      actions.append(button('catalog-text-button', '加入询价清单', () => {
        document.dispatchEvent(new CustomEvent('ruijing:add', {detail: {plant: item}}));
      }));
      if (['https:', 'http:'].includes(location.protocol)) {
        const feedback = element('span', 'tree-share-status');
        feedback.setAttribute('role', 'status');
        const copy = button('catalog-text-button', '复制详情链接', async () => {
          try {
            await navigator.clipboard.writeText(location.href);
            feedback.textContent = '链接已复制';
          } catch {
            const field = element('input', 'tree-share-field');
            field.readOnly = true;
            field.setAttribute('aria-label', '苗木详情链接');
            field.value = location.href;
            feedback.replaceChildren(field);
            field.focus();
            field.select();
          }
        });
        actions.append(copy, feedback);
      }
      info.append(actions);
      const figure = detailGallery(item, date => {
        photoDateRow.hidden = !date;
        photoDateText.textContent = date;
      });
      wrap.append(figure, info, close);
      dialog.replaceChildren(wrap);
    }

    function syncRoute() {
      if (!location.hash.startsWith('#tree=')) {
        activeDetail = '';
        if (dialog.open) {
          dialog.close();
          lastCard?.focus({ preventScroll: true });
          lastCard = null;
        }
        if (pendingInquiry) {
          const plant = pendingInquiry;
          pendingInquiry = null;
          document.dispatchEvent(new CustomEvent('ruijing:inquire', { detail: { plant } }));
        }
        return;
      }
      if (!ready || (dialog.open && activeDetail === location.hash)) return;
      activeDetail = location.hash;
      let id = '';
      try { id = decodeURIComponent(location.hash.slice(6)); } catch { /* Show unavailable record. */ }
      renderDetail(items.find(item => display(item.id) === id));
      if (!dialog.open) dialog.showModal();
    }

    async function load() {
      ready = false;
      search.disabled = true;
      filters.replaceChildren();
      results.replaceChildren();
      status.textContent = '正在加载苗木目录…';
      try {
        const data = await window.RuijingApi.listPlants();
        if (!Array.isArray(data)) throw new Error('Invalid catalogue');
        items = data.filter(item => item && display(item.id));
        document.dispatchEvent(new CustomEvent('ruijing:catalog-ready', {detail: {items}}));
        search.disabled = false;
        ready = true;
        drawFilters();
        drawResults();
        syncRoute();
      } catch {
        status.textContent = '苗木目录暂时无法读取。';
        results.append(button('catalog-more', '重新加载', load));
      }
    }

    function updateResults() {
      pageNumber = 1;
      drawResults();
    }
    search.addEventListener('input', updateResults);
    dimensionsBar.addEventListener('input', updateResults);
    dialog.addEventListener('cancel', e => { e.preventDefault(); closeDetail(); });
    dialog.addEventListener('click', e => { if (e.target === dialog) closeDetail(); });
    window.addEventListener('hashchange', syncRoute);
    return load();
  }

  window.RuijingCatalogUI = { init };
})();
