# 瑞景苗木官网

明光市瑞景苗木有限公司的对客苗木网站。客户可按树号或规格查找单株，整理工程询价清单，预约到圃看苗。01 版为默认首页。公开图册收录 308 份单株档案，涉及乌桕、朴树和榔榆。[访问官网](https://114.132.247.164/ruijing/)

## 本地预览

双击根目录的 `index.html` 打开首页，或打开 `specs.html` 进入规格表。也可以在仓库根目录运行以下命令，再访问浏览器中的本机地址。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

[打开本机预览](http://127.0.0.1:8000/)

## 修改入口

| 内容 | 文件 |
| --- | --- |
| 首页的栏目、标题与导航 | `index.html` |
| 默认首页排版、共用样式 | `skins/01.css`、`skins/shared.css` |
| 轮播、工程用苗、采购指南、项目案例 | `js/site-content.js` |
| 场景实拍与出处 | `photos/`、`credits.html` |
| 规格页、筛选与单株详情 | `specs.html`、`js/spec-guide.js`、`js/plant-filter.js`、`js/catalog.js` |
| 公开图册快照与单株照片 | `js/catalog-data.js`、`assets/catalog/` |
| 公共接口与联系方式 | `js/config.js`、`js/api.js` |

默认预览模式可以查询图册及生成可复制的询价清单。正式询价、预约、公开价格与供货状态按企业接入的仓储服务返回。修改图片时保留原作者、出处、许可和调整说明，摄影许可逐张见影像来源页。[接口说明](docs/api.md) · [电话、微信与预约](docs/contact.md)

## 校验与发布

在根目录执行 `python tools/check_site.py`，核对 HTML 本地引用、公开图册、单株照片和缩略图。Windows 可使用 `py -3` 替代 `python`。

向 GitHub 提交源码不会自动更新官网。维护者完成验证后，另行发布到网站环境。[协作与发布流程](CONTRIBUTING.md)
