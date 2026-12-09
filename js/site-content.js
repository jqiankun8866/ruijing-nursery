// 首页可编辑内容。图片可以使用 web/ 下的相对路径，或公开的 HTTPS 地址。
// 同一张图片既用于轮播也用于工程栏目时，两处共用下面的场景对象。
window.RuijingSite = (() => {
  const brand = {
    image: 'assets/hero-concept.webp',
    alt: '以基地航拍为参考创作的苗圃宣传图，自然光下可见疏密各异的树冠、土壤与圃道',
    caption: '苗圃形象宣传图 · AI 创作'
  };
  const road = {
    type: '市政道路',
    image: 'assets/scenes/road.webp',
    alt: '城市道路两侧连续的行道树和步行空间',
    caption: '市政道路　·　AI 场景示意',
    title: '先核对同一路段的树形与分枝高度',
    description: '道路补植可先提供原有行道树的照片、胸径和分枝点高度。成排栽植时，再核对同批苗木的树形、数量与到场批次。'
  };
  const campus = {
    type: '企业园区',
    image: 'assets/scenes/campus.webp',
    alt: '办公园区入口附近的主景树与开敞草地',
    caption: '企业园区　·　AI 场景示意',
    title: '按入口和主路的位置挑树',
    description: '入口主景适合逐株看树冠和姿态。园区道路更看重冠形与间距。询价时带上栽植位置、可用宽度以及车辆进场条件。'
  };
  const residential = {
    type: '住宅小区',
    image: 'assets/scenes/residential.webp',
    alt: '住宅楼之间的林荫步道和邻里休息空间',
    caption: '住宅小区　·　AI 场景示意',
    title: '从楼间尺度和通行空间选起',
    description: '先确认种植点与楼体、步道的距离，再核对树高和冠幅。零星补植时可附现状照片，方便对照原有树形。'
  };
  return {
    // 第一项就是首屏；可以调整顺序、移除照片，或新增 { image, alt, caption }。
    heroSlides: [brand, road, campus, residential],
    scenes: [road, campus, residential],
    guides: [
      {
        question: '拿到工程清单，询价时需要提供什么？',
        answer: '列出树种、规格、数量、到货地点和计划用苗时间。已有意向单株时附树号，销售可以逐项核对。'
      },
      {
        question: '看胸径、树高和冠幅，分别能判断什么？',
        answer: '胸径描述树干粗细，树高反映竖向尺度，冠幅反映树冠展开的宽度。多杆苗保留各杆的测量记录，比较时应采用相同口径。'
      },
      {
        question: '上车价和送到项目现场的价格如何比较？',
        answer: '先确认起挖、土球包装、装车、运输、卸货和税费各由谁承担，再按同一交付地点和数量比较总价。'
      },
      {
        question: '如何到基地看中意的苗木？',
        answer: '记下苗木编号、意向日期、人数和联系方式，通过预约看苗入口提交意向。行程及树木的可供状态由工作人员确认。'
      }
    ],
    // 每条填写稳定 id、title、summary。可选 category、location、role、species、
    // image、alt、images（照片路径列表）、plantIds（单株编号列表）。空数组会隐藏案例栏目。
    cases: []
  };
})();
