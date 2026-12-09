# 仓储后台公开接口

前端从 `js/config.js` 读取地址。推荐把公开接口和网页置于同域，将现有仓储字段在服务端映射成以下格式。也可在 `js/api.js` 统一适配已有 JSON 结构。以下路径为联调示例。

| 配置项 | 方法与示例路径 | 用途 |
| --- | --- | --- |
| `catalogEndpoint` | `GET /public/catalog` | 返回允许公开的单株与规格 |
| `inquiryEndpoint` | `POST /public/inquiries` | 接收按清单询价、单株询价和多株询价 |
| `visitEndpoint` | `POST /public/visits` | 可选。留空时预约提交至询价接口 |
| `contactEndpoint` | `GET /public/contact` | 可选。按字段覆盖本地电话、微信等公开联系方式 |

联调时将 `mode` 设为 `"api"`，并在 HTTP 服务中打开网页。前端请求设置 `credentials: "omit"`。跨域部署时服务端需允许网页来源、相应的 GET／POST 与预检请求，以及 `Content-Type`、`Idempotency-Key` 请求头。凭据、成本价和内部备注保存在服务端。

## 读取目录

返回 HTTP 200 及 JSON 对象。所有已发布记录放入 `items` 数组，两页共用同一个读取方法，在浏览器中筛选和分页。撤架后从数组中移除相应记录。若已有接口强制分页，适配时需取得完整目录或同步调整前端分页。

```json
{
  "items": [{
    "id": "A1-770",
    "name": "造型斜飘朴树",
    "species": "朴树",
    "diameter": 30,
    "height": 7,
    "crown": 7,
    "image": "assets/catalog/p001.webp",
    "thumbnail": "assets/catalog/p001-thumb.webp",
    "publicPrice": null,
    "available": null
  }]
}
```

| 字段 | 映射 |
| --- | --- |
| `id`、`name`、`species` | 稳定的公开标识、商品展示名、树种名。详情和询价都使用同一个 `id` |
| `diameter`、`height`、`crown` | 数值。胸径用厘米，树高、冠幅用米。复合胸径可传 `diameter: null` 和 `diameterText: "21+21 cm"` |
| `image`、`thumbnail` | 相对于网页的图片路径或公开 HTTPS 地址 |
| `images`、`photoDate` | 可选。`images` 为同株的补充实拍数组，项可为图片地址或含 `url`、`alt`、`photoDate` 的对象。顶层 `photoDate` 是主图的拍摄日期；各角度可单独提供拍摄日期。 |
| `publicPrice`、`priceBasis` | 公开单价，单位为元/株。若库内存分，返回时除以 100。报价口径可填「上车价」等企业核定文字 |
| `available`、`supplyStatus` | 可售株数为非负整数，供货状态为可对客展示的文字。未核实的价格或数量可省略或设为 `null`，已确认的零值返回数字 `0` |
| `sourceNumber`、`sourcePage`、`sourcePages`、`sourceSpec` | 可选，用于原图册编号、页码、多页合并及原始规格的对照 |

## 接收询价与预约

请求头包含 `Content-Type: application/json` 和 `Idempotency-Key`。公共字段为 `projectName`、`contactName`、`phone`、`projectType`、`requirements`、`plantId`、`quantity`。项目名、联系人、联系电话必填。询价可另带 `deliveryLocation`、`neededOn`，日期使用 YYYY-MM-DD。

| 操作 | 请求中如何区分 |
| --- | --- |
| 按工程清单询价 | `plantId`、`quantity` 为 `null`，`requirements` 填写采购需求 |
| 单株详情直接询价 | `plantId` 为该树编号，`quantity` 为所需同规格总株数 |
| 多株合并询价 | 顶层 `plantId`、`quantity` 为 `null`，每一行放在 `items`。行内 `kind: "specific"` 表示指定该株，数量为 1。 `"similar"` 表示按这株规格配苗，数量为正整数 |
| 预约看苗 | 多出 `requestType: "visit"`、`visitOn` 与 `visitors`。日期为意向到访日，人数为正整数，由工作人员确认到访安排 |

下例是 `items` 字段，客户指定第一株，并希望按第二株的规格再配五株。

```json
[
  { "plantId": "A1-770", "kind": "specific", "quantity": 1 },
  { "plantId": "A4-1129", "kind": "similar", "quantity": 5 }
]
```

服务端校验公开树号、联系人和数量，保存客户需求后返回 HTTP 200 或 201 和 `{"inquiryId":"业务编号"}`。专用预约接口支持 `{"visitId":"预约编号"}`。询价和预约只产生申请，库存预留和出圃在现有仓储流程中确认。

同一次提交暂时失败后，页面保留表单，相同内容重试会复用幂等键。服务端用该键原子去重，返回已创建记录的编号。对于同键而载荷不同的请求返回冲突。前端对失败响应提示重试，请按真实处理结果返回 HTTP 状态。

## 联调时核对

通过测试环境发布一条有公开规格的苗木，在首页与规格页查到同一树号。调整价格、库存或撤架后刷新核对。再提交一次多株询价和一次预约，用页面上的回执编号到后台核对行明细、人数和日期。已配置联系方式的呈现与 GET 返回体见[咨询功能说明](contact.md)。
