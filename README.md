# Homunga Bay · 海边赶海计划

使用 Node 22，运行 `npm ci`、`npm run dev`，打开终端给出的 /homunga-bay/ 地址。
生产构建运行 `npm run build`，再用 `npm run preview` 预览。安装 Chrome 后在另一终端执行 `npm test` 验证预览站。

编辑 trip.json 中的地点、导航、行程 events、分类 groups、提醒和 days 预报。只保留 12 月 25 日一套计划，events 直接填写当天的新西兰当地时间，第七个节点与当天重点低潮保持一致。请同步核对 days 内的潮位、建议时段与潮汐查询日期 tidesChecked。跨季节修改日期时核对 Pacific/Auckland 的 offset（本次夏令时 +13:00）。更换目的地同步修改首页文案及 index.html 分享元数据。

在 GitHub 仓库 Settings → Pages 选择 GitHub Actions，推送 main 后由 .github/workflows/pages.yml 构建发布。换仓库需同步修改 vite.config.js 的 base 和 index.html 的 OG 网址。首次联网等缓存安装后可断网查看，外部地图和链接需网络。勾选记录仅存当前浏览器，公共用品可在确认同伴携带后勾选。

封面 [Overlooking New Chums Beach](https://commons.wikimedia.org/wiki/File:Overlooking_New_Chums_Beach.jpg)，Pseudopanax 摄，缩放压缩版沿用 [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)。为新西兰海岸氛围图。

## 天气与海浪

- 出行卡片使用本次行程对 [Waihi 七天预报](https://www.metservice.com/rural/regions/coromandel/locations/waihi/7-days) 和 [Waihī Beach 海况](https://www.metservice.com/marine/regions/bay-of-plenty/surf/locations/waihi-beach) 的简短整理。陆地天气参考 Coromandel，气温参考 Thames。海浪预报的 10:00 和 16:00 是两个时间点，不能代表全天最大浪高。
- 在 `trip.json` 的 `days[].brief` 更新对应日期的出行摘要。使用包含 UTC 偏移量的时间填写 `issuedAt`（区域预报发布时间）及 `updatedAt`（手动摘要更新时间）。摘要超过 24 小时会提示复查。仅显示与出行日期一致的摘要，潮汐沿用原行程资料。
- [MetService 官方组件](https://about.metservice.com/widget-builder) 显示 Thames 从今天起三天的预报。可见页面保持联网时每小时重新加载组件，预报的实际发布时间由 MetService 决定。离线可查看上次安装时的出行摘要及潮汐。使用组件须遵守[组件条款](https://about.metservice.com/metservice-widget-terms)。

### 可选的定点预报自动发布（默认关闭）

取得允许公开展示的 [MetOcean Point Forecast API](https://developer.metservice.com/docs/api-catalog/point-forecast-api/) 订阅并核对[用量及费用](https://developer.metservice.com/docs/api-catalog/point-forecast-api/pricing/) 后，在 GitHub 仓库 Settings → Secrets and variables → Actions 配置以下项目。

1. 在 Secrets 添加 `METOCEAN_API_KEY`，请勿放入前端、提交到仓库或设置 VITE_ 前缀。
2. 在 Variables 设置 `METOCEAN_ATTRIBUTION` 为授权要求的完整公开署名和免责声明。确认用途、额度、时区和近海坐标 `metservice.offshore` 后，将 `METOCEAN_PUBLIC_FORECAST` 设为 `true`。
3. 手动运行 Pages 工作流。开启后，推送、手动触发及 12 月 19–25 日（UTC）每 6 小时的计划任务都可请求一次。仅在最后一个预报时间点前 9 天内运行，变更行程时同步调整工作流日期。

启用后出行卡片改用 Waihī Beach 附近海上模式点的两时次气温、有效浪高及阵风，数据可与网站的人工区域预报不同。构建时生成临时 `forecast.generated.json`，只包含时间、所需数值和署名。未知单位、授权失败或数据不全会阻止这次部署，保留上次成功版本。模式数据获取超过 12 小时会提示复查。运行 `node --test scripts/forecast.test.mjs` 可离线测试模拟响应，无需密钥。
