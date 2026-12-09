// 首页和规格页共用此文件。这里的配置会发送给浏览器，只填写可公开的值。
window.RuijingConfig = {
  // preview 读取本地快照，api 通过下方接口读取目录、提交询价或预约。
  mode: "preview",
  // 接入既有后台时填写其公开接口。可用同域相对路径或 HTTPS 地址。
  catalogEndpoint: "",
  inquiryEndpoint: "",
  // 可选。未配置时分别使用下方联系方式、已有询价接口。
  contactEndpoint: "",
  visitEndpoint: "",
  contact: {
    phone: "",      // 客服电话，使用字符串以保留区号
    wechatId: "",   // 可复制的业务微信号
    wechatQr: "",   // 二维码图片路径，例如 assets/wechat-qr.png
    address: "",    // 到圃看苗地址
    mapUrl: ""      // 公开地图链接
  }
};
