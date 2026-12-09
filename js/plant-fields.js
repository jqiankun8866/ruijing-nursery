// Public measurement and label formatting, shared between catalogue and enquiry.
window.RuijingPlantFields = {
  number(item) {
    return item.needsNumberCheck ? '图册第 ' + item.sourcePage + ' 页（原表树号待核）' : String(item.id);
  },
  dimensions(item) {
    const unit = (v, suffix) => v == null || v === '' ? '' : String(v) + ' ' + suffix;
    return [
      ['胸径', item.diameterText || unit(item.diameter, 'cm')],
      ['树高', unit(item.height, 'm')],
      ['冠幅', unit(item.crown, 'm')]
    ];
  }
};
