// 首页卡片与规格表采用相同的单位和闭区间。空数据不参与尺寸比较。
window.RuijingPlantFilter = (() => {
  'use strict';
  function numericValue(value) {
    if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  }
  function diameterKind(item) {
    if (item.diameterText) return 'compound';
    return numericValue(item.diameter) === null ? 'missing' : 'single';
  }
  function matchesDimensions(item, bounds) {
    return bounds.every(({key,min,max}) => {
      const hasMin = Number.isFinite(min);
      const hasMax = Number.isFinite(max);
      if (!hasMin && !hasMax) return true;
      if (key === 'diameter' && diameterKind(item) !== 'single') return false;
      const value = numericValue(item[key]);
      return value !== null && (!hasMin || value >= min) && (!hasMax || value <= max);
    });
  }
  return { numericValue, diameterKind, matchesDimensions };
})();
