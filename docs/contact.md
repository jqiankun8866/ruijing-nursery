# 电话、微信、询价清单和看苗预约

以下资源和脚本路径均相对于项目中的 `web/` 目录。联系方式由企业提供，接口启用方式见[公开接口约定](api.md)。

## 联系方式

在 `js/config.js` 的 `contact` 对象填写公司确认可公开的业务信息。页面刷新后生效。

| 字段 | 显示用途 |
| --- | --- |
| `phone` | 业务手机或固定电话；弹窗展示、复制号码及 `tel:` 拨号 |
| `wechatId` | 业务微信号，支持复制 |
| `wechatQr` | 实际业务二维码，可用 `assets/wechat-qr.png` 这样的相对地址或公开 HTTPS 地址 |
| `address` | 预约表单中的实际到访地址 |
| `mapUrl` | 企业确认过的公开地图链接 |

电话和微信尚未配置时，咨询面板转入「填写询价单」。只提供微信号或只提供有效二维码也可启用微信咨询。业务号码和微信号需使用字符串，确保前导零保留。

配置中心可在 `mode: "api"` 下指定 `contactEndpoint`，由前端 GET 读取公开设置，失败时使用本地 `contact`。不携带员工 Cookie。返回体可按字段覆盖本地配置：

```json
{
  "contact": { "phone": "", "wechatId": "", "wechatQr": "", "address": "", "mapUrl": "" }
}
```

`css/contact.css` 和 `js/contact.js` 提供桌面侧栏与手机底部联系栏。模块读取 `js/config.js`、`js/api.js`。打开任一渠道使用 `data-contact="phone"` 或 `data-contact="wechat"`；`data-visit` 打开预约，`data-basket` 查看多株清单，`data-inquire` 直接按项目询价。可通过 `await RuijingContact.ready` 和 `RuijingContact.configured("wechat")` 查询配置是否有效。

## 多株询价

产品组件发送 `document.dispatchEvent(new CustomEvent("ruijing:add", {detail:{plant}}))`。每株保留一行，重复添加时提示已存在。指定该株固定数量为 1，采购同规格可填写所需株数。清单保存在当前浏览器标签页的 sessionStorage 中，仅记录树号、名称、规格摘要和需求数量。联系人与项目表单仅在页面内存中。URL 同源部署即可在首页和规格页之间沿用清单。

使用现有 POST 询价接口，沿用重复提交保护和成功回执 `{"inquiryId":"业务编号"}`。从清单提交时，`plantId`、`quantity` 为 null，额外带 `items`：

```json
[
  { "plantId": "A1-770", "kind": "specific", "quantity": 1 },
  { "plantId": "A4-1129", "kind": "similar", "quantity": 5 }
]
```

单株详情直询仍使用既有单株字段。采购方填写后会额外提交到货地点 `deliveryLocation` 和用苗日期 `neededOn`。日期统一为 YYYY-MM-DD。服务端应逐行核对公开树号与需求数量，结合 `kind` 识别指定单株与同规格需求，询价本身不锁定库存。

## 看苗预约

预约带 `requestType: "visit"`、意向日期 `visitOn` 和正整数人数 `visitors`；意向树种和时段可填入 `requirements`。前端继续收集项目名、联系人、电话。配置 `visitEndpoint` 后提交到专门的预约 POST 接口，接受 `{"visitId":"预约申请编号"}`；未配置时由已有询价接口承接该请求并返回 `inquiryId`。上线前需让接收接口支持这些字段。回执表示申请已送达，实际到访时间由工作人员确认。

预览模式仅生成可复制的询价清单和预约意向。所有业务写入均需切换为 API 模式并配置可用的公开接口。
