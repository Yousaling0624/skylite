# SkyLite · 轻天气

一个零构建、零运行时依赖的开源天气 PWA。使用原生 JavaScript、HTML 和 CSS 编写，可直接托管在 Cloudflare Pages 或 GitHub Pages 上。

天气数据默认来自 [Open-Meteo](https://open-meteo.com/)，也可以在设置中切换到 [和风天气](https://www.qweather.com/)、[彩云天气](https://www.caiyunapp.com/) 或 [Google Maps Platform Weather API](https://developers.google.com/maps/documentation/weather)。城市反查优先使用 [BigDataCloud](https://www.bigdatacloud.com/)，并在不可用时自动回退到 [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) 与 [Photon](https://photon.komoot.io/)。

<p align="center">
  <img src="./docs/screenshot-light.png" alt="SkyLite 桌面端浅色模式" width="68%">
  <img src="./docs/screenshot-mobile-dark.png" alt="SkyLite 移动端深色模式" width="22%">
</p>

## 功能

- **实时天气**：温度、体感、天气状况、最高/最低温，支持手动刷新并绕过旧缓存
- **区县定位**：当前位置优先显示区县，再补充地级市与省级地区，并自动缩短行政区后缀
- **逐小时预报**：未来 24 小时温度、天气图标、降水概率
- **7 天预报**：每日天气、降水概率、温度区间条
- **动态天气图标**：晴天、雨雪、雷电、雾和云层均有独立的分层连续动画
- **详细信息**：湿度、风、紫外线、气压、云量、降水量、日出日落
- **多天气源**：Open-Meteo、和风天气、彩云天气、Google Weather API，可随时切换
- **多城市管理**：搜索、添加、删除，点城市名或左右滑动切换，保存在 `localStorage`
- **定位**：浏览器定位自动获取当前区县与城市，失败时自动回退
- **中英双语**：界面与天气描述均可切换
- **深色 / 浅色主题**：默认跟随系统，可手动切换并记住选择
- **°C / °F**：温度、风速、降水单位同步转换
- **PWA**：可安装到桌面/主屏幕，支持离线打开（应用壳 + 最近一次天气缓存）
- **Liquid Glass 功能层**：底部 Dock、弹层与提示条使用真实的 SVG 折射、双模糊、色调与边缘高光；Chromium 中折射实时页面，其他浏览器自动降级为磨砂
- **响应式**：手机、平板、桌面均可使用；支持安全区域（刘海屏）
- **无追踪**：没有后端、没有分析脚本、没有 Cookie

## 技术栈

- 原生 JavaScript（ES Modules），无框架、无打包步骤
- [Open-Meteo Forecast API](https://open-meteo.com/en/docs) 与 [Geocoding API](https://open-meteo.com/en/docs/geocoding-api)
- [和风天气 API](https://dev.qweather.com/)、[彩云天气 API](https://docs.caiyunapp.com/)、[Google Weather API](https://developers.google.com/maps/documentation/weather)（可选，需自备密钥）
- [BigDataCloud Reverse Geocode](https://www.bigdatacloud.com/geocoding-apis/reverse-geocode-client)（无需 API key）
- [Photon](https://photon.komoot.io/) 与 [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/)（区县反查备选服务；OSM 数据 © OpenStreetMap contributors）
- Service Worker + Web App Manifest
- 内联 SVG 天气图标（不依赖 emoji 或图标库）
- [`@shayxo.dev/liquidglass`](https://github.com/shayann07/liquidglass) 的 `<liquid-glass>` Web Component（Apache-2.0，源码本地内置，不依赖 CDN）

## 本地运行

由于使用了 ES Modules 和 Service Worker，不能直接双击 `index.html`，需要起一个本地静态服务器：

```bash
cd skylite
python3 -m http.server 8080
```

然后打开 <http://localhost:8080>。

> `localhost` 属于安全上下文，定位和 Service Worker 都可以正常测试。若使用其他域名，需要 HTTPS 才能注册 Service Worker。

## 开发与检查

运行时依然是零依赖；以下工具只用于本地检查和 CI：

```bash
npm install
npm test        # Vitest：数据源归一化、时间换算与天气映射
npm run lint    # ESLint
```

推送或提交 PR 时，GitHub Actions 会自动运行 lint 和测试。

## 部署

### GitHub Pages

1. 把整个目录推送到 GitHub 仓库。
2. 打开仓库 **Settings → Pages**。
3. **Build and deployment → Source** 选择 **Deploy from a branch**。
4. 分支选择 `main`，目录选择 `/ (root)`，保存。

仓库已包含 `.nojekyll`，且所有资源都使用相对路径，因此部署在 `https://<用户名>.github.io/<仓库名>/` 这样的子路径下也能正常工作。

### Cloudflare Pages

1. 在 Cloudflare Dashboard 中进入 **Workers & Pages → Create → Pages**。
2. 连接 Git 仓库，或直接上传 `skylite` 目录。
3. 构建设置：
   - **Framework preset**: `None`
   - **Build command**: 留空
   - **Build output directory**: `/`（仓库根目录）
4. 保存并部署。

Cloudflare Pages 自动提供 HTTPS，PWA 可以直接安装。

### 更新 Service Worker

应用壳使用 stale-while-revalidate：改完 CSS/JS 后，已安装用户会在下次访问时自动拿到新资源。新的 Service Worker 安装完成后会立即接管旧页面并自动刷新，避免“新 HTML + 旧 JS”的错配。

如果修改了 `sw.js` 本身，或需要强制淘汰旧缓存，请把顶部的 `VERSION` 加一（例如 `v6` → `v7`）。

### 内容安全策略

`index.html` 通过 `Content-Security-Policy` 把网络请求限制在白名单内。如果你使用不在 `*.qweatherapi.com` / `*.qweather.com` 下的和风天气 API Host，需要把该域名加入 `connect-src`；新增其他数据源时同理。

`script-src` 中的 `'unsafe-inline'` 仅用于 `<head>` 里那两段引导脚本（首次绘制前恢复主题/语言，以及部署后自救更新 Service Worker）。若你移除这几段脚本，可以改用哈希并去掉 `'unsafe-inline'`；彩云天气的 JSONP 域名则单独列在 `script-src` 中。

## 配置天气数据源

点击顶栏的齿轮按钮，选择数据源并填写对应凭据。切换后会立即重新加载当前城市。

| 数据源 | 需要填写 | 说明 |
| --- | --- | --- |
| Open-Meteo | 无 | 默认数据源，免费且无需注册 |
| 和风天气 | API Host + API Key | API Host 在[控制台](https://console.qweather.com/) → 设置中查看，形如 `abcxyz.qweatherapi.com` |
| 彩云天气 | API Token | 在[彩云控制台](https://dashboard.caiyunapp.com/)获取；浏览器端通过 JSONP 请求 |
| Google 天气 | API Key | 在 Google Cloud 中启用 Weather API，并绑定有效的结算账户 |

> **密钥安全**：API Key / Token 只保存在当前浏览器的 `localStorage` 中，不会上传到 SkyLite 的服务器。天气请求会从浏览器直接发往对应服务商，因此密钥会出现在该请求中。请使用权限受限、可随时撤销的密钥，不要在公共电脑上保存。
>
> 彩云天气在浏览器端通过 JSONP 加载数据，返回的脚本会在页面上下文中执行。如果你对此有顾虑，可以改用其他数据源，或自行部署一个代理后修改 `js/sources.js`。
>
> 和风天气、彩云天气和 Google Weather API 均为第三方付费/限额服务，请遵守各自的服务条款。Open-Meteo 默认数据源无需密钥，离线缓存也只对 Open-Meteo 生效。

## 项目结构

```
skylite/
├── index.html              # 页面结构
├── styles.css              # 设计系统、主题、响应式布局
├── manifest.webmanifest    # PWA 清单
├── sw.js                   # Service Worker（应用壳 + API 缓存）
├── js/
│   ├── app.js              # 状态、渲染、事件、初始化
│   ├── glass.js            # Liquid Glass 注册与主题同步
│   ├── vendor/liquid-glass/ # 本地内置的 Liquid Glass HTML 渲染引擎
│   ├── api.js              # 请求封装（天气、搜索与多级逆地理编码）
│   ├── sources.js          # 天气源适配器与统一数据模型
│   ├── i18n.js             # 中英文案与静态文本替换
│   ├── icons.js            # 内联 SVG 图标
│   ├── place.js            # 区县/城市展示名与行政后缀精简
│   ├── store.js            # localStorage 封装
│   └── weather.js          # WMO 天气代码、风向、紫外线等级
├── icons/                  # PWA / Apple Touch / favicon 图标
├── docs/                   # README 截图
├── test/                   # Vitest 单元测试
├── tools/
│   └── make_icons.py       # 用 Pillow 重新生成 PNG 图标
├── .github/workflows/      # CI（lint + test）
├── package.json            # 仅开发依赖与脚本
├── eslint.config.js        # ESLint 配置
├── LICENSE
├── NOTICE                  # 第三方数据与服务说明
└── .nojekyll
```

## 自定义

- **默认城市**：修改 `js/app.js` 中的 `DEFAULT_CITIES`。
- **主题色 / 天空配色**：修改 `styles.css` 顶部的 CSS 变量与 `body[data-sky="..."]` 规则。
- **自动刷新间隔**：修改 `js/app.js` 中的 `REFRESH_MS`（默认 10 分钟）。
- **图标**：修改 `tools/make_icons.py` 后运行：

  ```bash
  python3 tools/make_icons.py
  ```

  需要安装 Pillow：`pip install Pillow`。

- **数据源**：`js/sources.js` 中集中定义了各天气源的请求、字段映射和 WMO 天气代码转换。

## 隐私

SkyLite 没有后端服务，也不会收集任何用户数据：

- 城市列表、语言、主题、单位等偏好只保存在浏览器 `localStorage` 中。
- 天气数据源的 API Key / Token 也只保存在 `localStorage`，不会上传到 SkyLite 的服务器；请求会从浏览器直接发往你选择的服务商。
- 只有在你点击定位或使用定位功能时，坐标才会发送给当前天气数据源（获取天气）以及 BigDataCloud、OpenStreetMap Nominatim、Photon（反查区县与城市名；按顺序回退，前面的服务成功时不会继续请求）。
- 城市搜索的关键词会发送给 Open-Meteo Geocoding API。
- 彩云天气在浏览器端使用 JSONP 加载数据；Google Weather API 的密钥会作为请求参数发送给 Google。

## 数据来源与许可

- **Open-Meteo**：默认天气数据源，由 [Open-Meteo.com](https://open-meteo.com/) 提供，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 许可。Open-Meteo 对非商业用途免费，商业用途需要订阅其付费计划。
- **和风天气**：可选数据源，数据与接口由 [和风天气](https://www.qweather.com/) 提供，使用时需遵守其服务条款与配额限制。
- **彩云天气**：可选数据源，数据与接口由 [彩云天气](https://www.caiyunapp.com/) 提供，使用时需遵守其服务条款与配额限制。
- **Google Weather API**：可选数据源，数据与接口由 [Google Maps Platform](https://developers.google.com/maps/documentation/weather) 提供，使用时需遵守 Google Maps Platform 的服务条款，并自行承担相关费用。
- **城市反查**：优先由 [BigDataCloud](https://www.bigdatacloud.com/) 提供，失败时回退到 [OpenStreetMap Nominatim](https://nominatim.openstreetmap.org/) 与 [Photon](https://photon.komoot.io/)；OpenStreetMap 数据 © OpenStreetMap contributors，采用 ODbL 许可。
- **Liquid Glass 组件**：`js/vendor/liquid-glass/` 来自 [shayann07/liquidglass](https://github.com/shayann07/liquidglass) 的 `@shayxo.dev/liquidglass@1.0.0`，采用 Apache-2.0 许可，许可与声明文件随目录一并保留。
- **代码**：采用 [MIT License](./LICENSE)。第三方数据与服务的说明见 [NOTICE](./NOTICE)。MIT 许可仅适用于本项目的源代码，不适用于第三方天气数据。

如果你部署或修改本项目，请保留页脚中的数据源署名链接。切换数据源后，页脚会自动更新为当前服务商。

## English

SkyLite is a tiny, dependency-free weather PWA written in vanilla JavaScript. It uses Open-Meteo by default and can switch to QWeather, Caiyun Weather, or the Google Maps Platform Weather API from the settings dialog. Features include current conditions, 24-hour and 7-day forecasts, multi-city management, geolocation, English/Chinese UI, dark mode, °C/°F units, offline support for Open-Meteo, and installability.

API keys and tokens are stored only in the browser's `localStorage` and are sent directly to the selected provider. They are never uploaded to a SkyLite server.

Run locally:

```bash
python3 -m http.server 8080
```

Deploy the repository root as a static site on GitHub Pages or Cloudflare Pages. No build step is required. Run `npm test` and `npm run lint` before contributing. Bump `VERSION` in `sw.js` after changing the service worker itself or when you need to evict old caches.

Open-Meteo data is licensed under CC BY 4.0. QWeather, Caiyun, and Google Weather data are subject to their respective providers' terms. The source code is MIT licensed.

## 贡献

欢迎提交 Issue 和 Pull Request。项目没有构建步骤，改完文件直接在本地服务器刷新即可。提交前请至少检查：

- `npm run lint` 与 `npm test` 通过
- 浏览器控制台无报错
- 搜索、定位、城市切换、语言/主题/单位切换正常
- 修改 `sw.js` 后已更新 `VERSION`
