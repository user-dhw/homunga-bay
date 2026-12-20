# Homunga Bay · 海边赶海计划

使用 Node 22，运行 `npm ci`、`npm run dev`，打开终端给出的 /homunga-bay/ 地址。
生产构建运行 `npm run build`，再用 `npm run preview` 预览。安装 Chrome 后在另一终端执行 `npm test` 验证预览站。

编辑 trip.json 中的地点、导航、行程 events、分类 groups、提醒和 days 预报。shift 为相对首日顺延的小时数，第七个节点使用当天重点低潮。预报按文件顺序展示，请同步更新 updated、潮位及建议时段。跨季节修改日期时核对 Pacific/Auckland 的 offset（本次夏令时 +13:00）。更换目的地同步修改首页文案及 index.html 分享元数据。

在 GitHub 仓库 Settings → Pages 选择 GitHub Actions，推送 main 后由 .github/workflows/pages.yml 构建发布。换仓库需同步修改 vite.config.js 的 base 和 index.html 的 OG 网址。首次联网等缓存安装后可断网查看，外部地图和链接需网络。勾选记录仅存当前浏览器，公共用品可在确认同伴携带后勾选。

封面 [Overlooking New Chums Beach](https://commons.wikimedia.org/wiki/File:Overlooking_New_Chums_Beach.jpg)，Pseudopanax 摄，缩放压缩版沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。为新西兰海岸氛围图。
