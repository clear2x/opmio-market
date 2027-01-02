# opmio market

![license](https://img.shields.io/badge/license-MIT-2ea44f)
![plugins](https://img.shields.io/badge/plugins-38-0f6cbd)
![themes](https://img.shields.io/badge/themes-17-8764b8)
![palettes](https://img.shields.io/badge/palettes-20-c55a11)
![templates](https://img.shields.io/badge/templates-31-548235)
![icons](https://img.shields.io/badge/icons-358-2f6fed)
![shapes](https://img.shields.io/badge/shapes-384-7c3aed)

opmio 的公共内容仓库（[官网](https://www.opmio.app/) · [English](https://www.opmio.app/en/) · [市场预览](https://www.opmio.app/market/) · [安装包下载](https://www.opmio.app/download/)）：17 套完整主题、20 套配色、31 套图表与思维导图模版、84 枚贴纸索引、原创的 **Atlas 图标家族**（10 套共 358 枚线稿图标）、**Atlas 图形库**（15 套共 384 个可填入节点图形）、36 款 AI 协作小队形象、36 款 Markdown 交互演示扩展，以及 **38 个实用可安装插件**（6 个 WASM 排布、5 个 WASM 起步图、27 个 API 4 实用脚本面板与挂件，覆盖导出、分析、着色、图标与演示全分类）；收录格式支持 API 1–4。目录由 Cloudflare 在
`https://market.opmio.app` 提供（GitHub Raw 为备源），只放文本、小型 wasm 与可复现的构建产物。

The public content repository for [opmio](https://www.opmio.app/en/) ([Download](https://www.opmio.app/download/?lang=en) · [Live Market](https://www.opmio.app/market/?lang=en) · [Showcase](https://www.opmio.app/showcase/?lang=en)), served from
Cloudflare at `https://market.opmio.app` (GitHub Raw is the fallback): 17 complete themes, 20 palettes, 31 diagram
and mind-map templates, 84 curated Lucide stickers, the original Atlas icon family (10 packs, 358 icons),
the Atlas shape library (15 packs, 384 node shapes), 36 AI crew avatars, 36 interactive Markdown stage extensions, and 38 practical installable plugins (WASM layouts and starter
diagrams, API 4 widgets and script panels) with an API 1–4 market format. The app's store reads [`index.json`](index.json); the catalog carries `themes`,
`palettes`, `templates`, `icons`, `shapes`, `crews`, `markdown` and `plugins`.

## 内容一览

| 目录 | 内容 | 数量 |
| --- | --- | --- |
| `themes/` | 完整 `ThemeFile`——带 `data`，应用导出的文件，每个约 1 MB——12 个浅色、5 个深色；含「风之丘」「北境霜雪」「焙茶宣纸」「黑曜终端」「星云暮紫」等 | 17 |
| `palettes/` | 8 组「填充 + 描边」通过 WCAG 对比度校验的配色（含北欧极简、莫兰迪柔雾、赛博深空、金融投研、植物标本、色觉友好、学术期刊、中国色、青绿山水等） | 20 |
| `templates/diagram/` | 可直接读成 `opmio_model::Diagram` 的图表（微服务、AI Agent、SWOT、C4、湖仓管道、AARRR 漏斗、CI/CD GitOps、商业模式画布、发布、复盘、RAG、教学、实验设计等） | 16 |
| `templates/mind/` | 可直接读成 `Mind` 的思维导图树（PRD、系统架构清单、学术论文、长篇小说总纲、成长规划、项目立项、第二大脑、上线清单、OKR、会议、课程、周/年复盘等） | 15 |
| `stickers/` | 按用途分 7 组的 Lucide 图标名（灵感、工作、技术、数据、创意写作、科学自然、产品交互） | 84 |
| `icons/` | Atlas 图标家族：架构图标 + 电路、水利、科研、生物、化学 + AI 机器学习、金融商业、教育数理、产品交互共 10 套原创 24 × 24 SVG | 358 |
| `shapes/` | Atlas 图形库：15 套领域矢量图形（含新增 AI 大模型架构、云原生 K8s、UML 软件工程、物理力学光学及 11 套既有图形包），节点轮廓 + 文字区与画廊 | 384 |
| `authors.json` | 作者注册表（每个条目的 `author` 必须在这里登记） | 1 |
| `kits.json` | 18 个场景套件（已全部联动推荐主题、配色、模版、图符、图形、交互演示、协作小队与实用插件） | 18 |
| `crews/` | 可自定义的 AI 协作小队角色形象（涵盖机器人、猫、狗、熊猫、狐狸、兔、熊、企鹅、小鸡、小幽灵全 10 种原型） | 36 |
| `markdown/` | 可一键安装的 Markdown 交互演示扩展（算法、数据库、网络安全、分布式、AI/ML、概率几何、力学光学、电路热学、生物与金融经济） | 36 |
| `plugins/` | 可安装的 `.opmio-plugin` 包与源码：6 个 WASM 排布 + 5 个 WASM 起步图 + 27 个 API 4 实用挂件与脚本面板（覆盖导出、分析、着色、图标、演示五大分类） | 38 |
| `locales/` | 语言文件（键是应用里的中文，值是译文） | 1 |
| `schema/` | 上述每种文件的 JSON Schema（2020-12） | 10 |

## 目录

```text
opmio-market/
├── index.json                 # 应用商店读取的目录（插件、主题、配色、模版、图标包、图形包）
├── authors.json               # 作者注册表：id、名字、链接、简介
├── kits.json                  # 11 个场景套件：按使用场景引用主题、配色、模版、图标、图形与插件
├── schema/                    # JSON Schema（2020-12）
│   ├── catalog.schema.json
│   ├── theme.schema.json
│   ├── palette.schema.json
│   ├── diagram-template.schema.json
│   ├── mind-template.schema.json
│   ├── sticker-index.schema.json
│   ├── icon-pack.schema.json
│   └── shape-pack.schema.json
├── themes/                    # 完整的 ThemeFile JSON（带 data）
├── palettes/                  # id / name / fills[8] / lines[8]
├── templates/
│   ├── catalog.json           # 商店里的名字、简介、图标与颜色
│   ├── diagram/               # opmio_model::Diagram JSON
│   └── mind/                  # Mind JSON
├── stickers/index.json        # 分组贴纸目录
├── icons/
│   ├── atlas/                 # 架构图标源：pack.json + svg/*.svg（88 枚）
│   ├── circuit/               # 电路图符源（30 枚）
│   ├── water/                 # 水利图符源（30 枚）
│   ├── research/              # 科研图符源（30 枚）
│   ├── biology/               # 生物图符源（30 枚）
│   ├── chemistry/             # 化学图符源（30 枚）
│   ├── <id>.json              # 每套图标的构建包：带 SVG 与元数据的完整图标包
│   ├── gallery.html           # Atlas 架构图标画廊
│   └── science.html           # 五套学科图符联合画廊（搜索、筛选、深浅色与分尺寸预览）
├── shapes/
│   ├── cloud-basic/           # 云服务基础图形源：pack.json（9 个）
│   ├── flowchart/             # 流程图基础图形源（10 个）
│   ├── network-topology/      # 网络拓扑图形源（10 个）
│   ├── devops-data/           # 数据与研发图形源（9 个）
│   ├── bpmn-core/             # BPMN 核心图形源（8 个）
│   ├── science-figures/       # 科研图形源（9 个）
│   ├── circuit-symbols/       # 电路图形源（48 个）
│   ├── home-plan/             # 房屋设计图形源（49 个）
│   ├── chemistry-lab/         # 化学实验图形源（46 个）
│   ├── industry-scenes/       # 行业场景图形源（40 个）
│   ├── ui-wireframe/          # 界面原型图形源（40 个）
│   ├── <id>.json              # 每套图形的构建包：应用直接安装的 shape pack
│   └── gallery.html           # 图形库画廊（搜索、分类、预览、复制 JSON、下载 SVG）
├── locales/                   # 语言文件（en.json 与贡献规则）
├── plugins/
│   ├── add-quadrant/          # API 2 命令插件「四象限板」：一次加入 5 个图形（分析）
│   ├── add-kanban/            # API 2 命令插件「三列看板」：一次加入 6 个图形（演示）
│   ├── add-flowchart/         # API 2 起步图「流程图」：一次加入 6 个图形与 6 条连线（演示）
│   ├── add-org-chart/         # API 2 起步图「组织架构图」：10 个图形与 9 条连线（分析）
│   ├── add-timeline/          # API 2 起步图「时间线」：细轴线 + 5 个交替标签（分析）
│   ├── canvas-zoom-slider/    # API 4 挂件「缩放进度条」：对数滑块 5%–400%（演示）
│   ├── theme-quick-switch/    # API 4 挂件「主题快切」：标题栏右侧九套主题一键切换（着色）
│   ├── present-bar/           # API 4 挂件「演示条」：画笔 / 适应画布 / 侧栏与检查器（演示）
│   ├── mind-structure-bar/    # API 4 挂件「导图结构切换条」：六种结构 + 折叠 / 展开（演示）
│   ├── doc-checkup/           # API 4 脚本面板「文档体检」：重叠 / 空文字 / 标题跳级等只读检查（分析）
│   └── <id>/                  # 其余 6 个排布插件（演示，API 1）
│       ├── manifest.json      # 插件清单（api 1–4，按需声明权限与 contributes）
│       ├── <id>.wat           # 手写 WAT 源码（WASM 插件）
│       ├── plugin.wasm        # 由 WAT 汇编（WASM 插件）
│       ├── main.js            # 脚本入口（API 3+ 脚本面板 / 挂件配套面板）
│       ├── <id>.opmio-plugin  # zip 包：manifest + wasm 或 main.js + README
│       ├── README.md
│       └── market.json        # 商店展示信息（不进安装包）
├── scripts/
│   ├── build-icons.mjs        # 由 SVG 与 pack.json 生成图标包与两个画廊
│   ├── gallery.template.html  # Atlas 架构图标画廊模板
│   ├── science-gallery.template.html  # 学科图符联合画廊模板
│   ├── build-shapes.mjs       # 由 shapes/<id>/pack.json 生成图形包与 shapes/gallery.html
│   ├── shape-format.mjs       # 图形包校验（SVG 路径语法、尺寸、文字区、id）
│   ├── shapes-gallery.template.html   # 图形库画廊模板
│   ├── build-index.mjs        # 重算 sha256 / size，生成 index.json
│   ├── plugin-rules.mjs       # 插件清单与商店卡片共用的规则（API 1–4、19 项权限、五分类）
│   ├── new.mjs                # 创作者脚手架：npm run new -- palette|shape-pack <id>
│   ├── market-url.mjs         # 市场地址与 ?v=<sha 前缀> 版本化下载链接
│   ├── build-site.mjs         # 把公开成品收进 site/（Cloudflare 发布目录）
│   ├── deploy-cf.mjs          # 部署 site/ 到 Cloudflare Workers 静态资源
│   ├── publish-r2.mjs         # 把 site/ 上传到 Cloudflare R2（开通 R2 后用）
│   ├── wrangler.mjs           # 定位 wrangler（本地 / 同级站点 / npx）
│   └── validate.mjs           # 校验 schema、id、SVG、路径、作者、包内容与哈希
├── wrangler.jsonc             # Cloudflare Worker opmio-market + market.opmio.app
├── site/                      # 构建产物（不入库）：Cloudflare 发布的公开文件
└── .github/
    ├── ISSUE_TEMPLATE/        # 「提交作品」「许愿 / 需求」表单与讨论入口
    ├── PULL_REQUEST_TEMPLATE.md
    └── workflows/
        ├── validate.yml       # validate + check
        └── deploy-cloudflare.yml  # main push / 手动：构建并部署 market.opmio.app
```

## 应用如何读取 `index.json`

opmio 的商店从 Cloudflare 的地址读取目录（主源），读取失败时回退到 GitHub Raw（备源）；
也可以用 `OPMIO_PLUGIN_STORE` 覆盖成任意 URL 或 `file://` 本地目录：

```text
https://market.opmio.app/index.json                                      # 主源（Cloudflare）
https://raw.githubusercontent.com/clear2x/opmio-market/main/index.json   # 备源（GitHub Raw）
```

目录是应用中的 `opmio::plugins::Catalog`。`plugins`、`themes`、`palettes`、`templates`、`icons`、
`shapes` 数组分别对应商店页签；旧目录缺少的项按空数组读入，`Catalog` 会忽略不认识的字段，
所以旧版应用照常工作。目录里每个 `download` 都指向 `https://market.opmio.app/...`，并带
`?v=<sha256 前 12 位>` 版本参数：文件内容一变，下载地址就变，浏览器、边缘缓存和应用 HTTP 缓存
都不会拿到旧版本；`sha256` 与 `size` 仍由本地文件重新计算，`validate.mjs` 逐条核对 URL 与哈希。

```json
{
  "source": "opmio-market 公共市场",
  "plugins": [
    {
      "id": "two-column-layout",
      "name": "双列排布",
      "author": "opmio-market",
      "version": "0.1.0",
      "category": "演示",
      "categoryKey": "demo",
      "icon": "layout-grid",
      "color": "#0f6cbd",
      "license": "MIT",
      "description": "把图形按顺序排成两列。",
      "permissions": [
        { "key": "read_diagram", "title": "读取文档内容", "detail": "读取图形的位置与尺寸" },
        { "key": "place_nodes", "title": "摆放图形", "detail": "作为一步可以撤销的编辑" }
      ],
      "download": "https://market.opmio.app/plugins/two-column-layout/two-column-layout.opmio-plugin?v=70e46e2685e5",
      "sha256": "…64 位小写十六进制…",
      "size": 12345
    }
  ],
  "themes": [
    {
      "id": "amber",
      "name": "琥珀",
      "summary": "暖琥珀 · 拟物软塑 · 凹槽面板",
      "author": "opmio-market",
      "version": "1.0.0",
      "dark": false,
      "tint": "plain",
      "interface": "skeuo",
      "canvas": "dots",
      "shape": "soft",
      "font": null,
      "download": "https://market.opmio.app/themes/amber.json?v=fcde85e03950",
      "sha256": "…",
      "size": 218
    }
  ],
  "palettes": [
    {
      "id": "coast",
      "name": "海岸",
      "summary": "雾蓝、海盐绿与沙色，适合流程与旅程",
      "author": "opmio-market",
      "version": "1.0.0",
      "fills": ["#e3f0f5", "…共 8 个…"],
      "lines": ["#4d7f9c", "…共 8 个，或 null…"],
      "download": "https://market.opmio.app/palettes/coast.json?v=fb3178ed349e",
      "sha256": "…",
      "size": 324
    }
  ],
  "templates": [
    {
      "id": "release-flow",
      "name": "发布流程",
      "kind": "diagram",
      "summary": "从提交到灰度：五个环节、两次判断，适合工程团队",
      "author": "opmio-market",
      "version": "1.0.0",
      "icon": "workflow",
      "color": "#0f6cbd",
      "nodes": 8,
      "download": "https://market.opmio.app/templates/diagram/release-flow.json?v=17ae90ba62ed",
      "sha256": "…",
      "size": 12713
    }
  ],
  "icons": [
    {
      "id": "atlas",
      "name": "Atlas 架构图标",
      "english": "Atlas Architecture Icons",
      "summary": "88 枚原创架构图标：网络、计算、数据、消息、可观测、安全与架构概念。",
      "author": "opmio-market",
      "version": "1.0.0",
      "license": "MIT",
      "icon": "layers",
      "color": "#2f6fed",
      "count": 88,
      "categories": 7,
      "download": "https://market.opmio.app/icons/atlas.json?v=d4cfc2a40990",
      "sha256": "…",
      "size": 72417
    }
  ]
}
```

要点：

- `category` 使用应用 `Category::name()` 的中文名：`着色`、`分析`、`导出`、`图标`、`演示`。
  `categoryKey`（`color` / `analyze` / `export` / `icon` / `demo`）是给脚本和编辑器看的英文
   别名，应用会忽略它。六个排布插件放在 `演示`；起步图、挂件与脚本面板按它真正做的事选分类。
- `download` 必须是 https，指向 Cloudflare 主源 `https://market.opmio.app/...?v=<sha256 前 12 位>`
  （由 `build-index.mjs` 生成，`OPMIO_MARKET_BASE_URL` 可切换镜像，`validate.mjs` 逐条重算比对）。
  插件是 `.opmio-plugin` 包，主题、配色、模版、图标包与图形包是 `.json`；`sha256` 是小写十六进制，
  没有合法哈希时应用拒绝下载。
- `size` 是文件的字节数，仅用于展示。
- 安装时应用先校验 SHA-256，再解析或打开。插件包内必须有 `manifest.json`，以及
  `plugin.wasm` 或 `main.js`；路径不允许越出插件目录。主题与配色的 `id` 还会决定安装后的
  文件名。
- 目录里的 `id` 在每一类里必须唯一，且只能包含 ASCII 字母、数字、`-`、`_`；插件的 id 就是
  安装后的文件夹名。
- `file:///…/index.json` 也可以作为来源，便于离线或本地镜像；包同样支持 `file://`。
- 远程请求只走 http/https，并在连接前解析主机名；本机、回环、内网、链路本地与保留地址
  一律拒绝，重定向也不跟随。
- `icons` / `shapes` 是两个图形目录：`download` 指向 `icons/<id>.json`（带每枚 SVG 的图标包）或
  `shapes/<id>.json`（应用直接安装的图形包），`count`、`categories` 是图形与类别的数量。
  `icons` 目前 6 套（`atlas` + 五套学科图符）；`shapes` 目前 11 套（云服务基础、流程图基础、网络拓扑、
  数据与研发、BPMN 核心、科研图形，以及电路、房屋设计、化学实验、行业场景、界面原型，共 278 个图形）。
- 每个条目的 `author` 必须能在根目录 [`authors.json`](authors.json) 里找到；条目元数据（如
  `tags`、`preview`、`changelog`）的应用会忽略不认识的字段，可以在应用支持之前先写进目录。

`npm run build` 会从插件文件夹与主题、配色、模版文件重新计算哈希和大小并写回 `index.json`，
再由图标源生成每套 `icons/<id>.json` 与两个图标画廊，由图形源生成 `shapes/<id>.json` 与
`shapes/gallery.html`；`npm run check` 只比较、不写文件，CI 用它确认目录与所有构建产物都没有过期。

## 托管与发布（Cloudflare）

商店与资源的主地址是 **`https://market.opmio.app`**，由 Cloudflare 提供边缘缓存：

| 地址 | 内容 |
| --- | --- |
| `https://market.opmio.app/index.json` | 商店目录（`Cache-Control: max-age=60`） |
| `https://market.opmio.app/themes/…` · `palettes/…` · `templates/…` · `icons/…` · `shapes/…` · `plugins/…` · `authors.json` · `kits.json` | 目录里的下载资源（`?v=<sha 前缀>` 版本化，边缘缓存 1 小时） |
| `https://market.opmio.app/icons/science.html` · `icons/gallery.html` · `shapes/gallery.html` | 学科图符联合画廊 / Atlas 架构图标画廊 / 图形库画廊 |

发布流程（`site/` 是构建产物，不入库）：

```bash
npm run build      # 生成 index.json、图标包与画廊
npm run site       # 把商店实际会下载的文件收进 site/（含 _headers / _redirects）
npm run deploy:cf  # = build + site + wrangler deploy -c wrangler.jsonc
```

- **当前方式：Cloudflare Workers 静态资源**（`wrangler.jsonc` 里的 Worker `opmio-market`，自定义域名
  `market.opmio.app`）。`site/` 只收公开成品：目录、成品 JSON、图标包、画廊与 `.opmio-plugin`；
  源码、脚本和文档不会上传。`_headers` 设置 CORS 与缓存（`index.json` 60 秒、`?v=` 资源 1 小时、
  插件包 `application/zip`）；`_redirects` 把 `/` 跳到学科图符画廊。
- **为什么先用 Workers 静态资源而不是 R2**：本机 Cloudflare 登录可见，但账户的 R2 还没开通
  （`wrangler r2 bucket list` 返回 `code 10042: Please enable R2 through the Cloudflare Dashboard`）。
  R2 的免费额度是每月 10 GB 存储、100 万次 Class A、1000 万次 Class B，出站流量免费；首次开通要在
  Dashboard 完成 R2 订阅（Storage & databases → R2 → Overview，通常需要绑定付款方式）。
- **R2 就绪路径**（开通后执行，商店地址保持 `https://market.opmio.app` 不变）：
  1. `npx wrangler r2 bucket create opmio-market --location apac`
  2. `npm run deploy:r2`（构建 `site/` 后由 `scripts/publish-r2.mjs` 逐文件上传，并为每个对象写入
     `Content-Type` / `Cache-Control`；R2 不读取 `_headers` / `_redirects`）
  3. 在 R2 桶的 Settings → Custom Domains 绑定 `market.opmio.app`（或把 Worker 的自定义域名解绑后再绑到桶）。
     绑定后 `index.json` 与所有资源继续走同一 URL，`index.json` 的 1 分钟缓存保证切换后最多 1 分钟生效。
- **镜像构建**：`OPMIO_MARKET_BASE_URL` 可改下载基地址（例如测试 GitHub Raw 镜像时设为
  `https://raw.githubusercontent.com/clear2x/opmio-market/main`）；`build-index.mjs`、`validate.mjs`
  与 `market-url.mjs` 共用同一个变量，避免地址与哈希校验脱节。
- **应用指针**：`opmio` 应用里的 `DEFAULT_CATALOG_URL` 已改为 `https://market.opmio.app/index.json`，
  主源失败时回退到 GitHub Raw；`OPMIO_PLUGIN_STORE` 仍可覆盖为任意源或 `file://`。
- **部署凭据**：本机用 `wrangler login` 的 OAuth；CI 可用 `CLOUDFLARE_API_TOKEN` +
  `CLOUDFLARE_ACCOUNT_ID`，`deploy-cf.mjs` 会按 `$WRANGLER_BIN` → 本地 `node_modules/.bin/wrangler` →
  同级 `opmio-website` 的 wrangler → `npx wrangler@4.176.2` 的顺序寻找 wrangler。
  `.github/workflows/deploy-cloudflare.yml` 在 `main` push 或手动触发时构建并部署；仓库 Secrets 里配置了
  `CLOUDFLARE_API_TOKEN` + `CLOUDFLARE_ACCOUNT_ID` 才真正执行，未配置时自动跳过；部署成功后自动跑
  `npm run smoke -- --quick`。

## 安装与使用

### 插件

1. **商店安装**：在 opmio 的「商店 → 插件」里按分类（`着色` `分析` `导出` `图标` `演示`）挑插件。
   应用会校验哈希，解包到 `<设置目录>/plugins/<id>/`。现有 **38 个实用插件**：
   - `导出`（5 个）：**画布转文档大纲** `diagram-to-markdown`、**导图转结构化文稿** `mind-to-markdown`、**文档多格式导出器** `md-multi-export`、**本地快照与版本备份** `doc-snapshot-backup`、**网文排版与多平台发稿** `novel-publish-format`；
   - `分析`（9 个）：**文档体检** `doc-checkup`、**文档大纲与待办看板** `markdown-outline-toc`、**图表版面与编号助手** `diagram-metrics-audit`、**会议纪要与行动项提取** `meeting-action-extractor`、**番茄专注与工作日志** `pomodoro-worklog`、**网文敏感词与文风体检** `novel-proofread`、**四象限板** `add-quadrant`、**组织架构图起步** `add-org-chart`、**时间线起步** `add-timeline`；
   - `着色`（4 个）：**主题快切** `theme-quick-switch`、**文档排版与护眼台** `markdown-reading-studio`、**配色方案与对比度工坊** `palette-contrast-studio`、**画布网格与对齐快控** `canvas-grid-snapping`；
   - `图标`（2 个）：**图例与状态徽章工坊** `diagram-legend-badges`、**文档组件与图示速插** `mermaid-markdown-snips`；
   - `演示`（18 个）：**文本大纲一键生图** `text-to-diagram`、**商业与架构起步库** `starter-frameworks`、**导图思维模型速展** `mind-brainstorm-kit`、**接口调试与文档生成** `http-api-inspector`、**缩放进度条** `canvas-zoom-slider`、**演示条** `present-bar`、**导图结构切换条** `mind-structure-bar`、**码字专注条** `novel-focus-bar`、**小说起名工坊** `novel-name-forge`、**小说设定工坊** `novel-world-kit`、**三列看板** `add-kanban`、**流程图起步** `add-flowchart`，以及 6 套 WASM 排布插件（左对齐、双列、三列、单行、九宫格、环形）。

   收录格式支持 API 1–4（WASM 排布与命令、声明式挂件、脚本面板，可附带主题/字体/语言/图形资源），见下方 ABI 与
   [`CONTRIBUTING.md`](CONTRIBUTING.md#插件)。API 4 插件（挂件与脚本面板）需要 opmio 2.8.6 及以上；旧版应用会忽略它们。
2. **离线安装**：把 `plugins/<id>/<id>.opmio-plugin` 解压到
   `<设置目录>/plugins/<id>/`，或在启动应用前设置
   `OPMIO_PLUGIN_STORE=file:///绝对路径/opmio-market/index.json`。
3. 安装后在插件面板中打开开关，并逐项允许清单声明的权限（排布插件是 `read_diagram` 与
   `place_nodes`；API 2 起还有 `add_nodes`、`add_edges`、`set_text`、`read_selection`；API 3 起有
   `viewport_control`、`write_mindmap`、`ui_control` 等编辑器与界面权限；API 4 的 `read_files`、
   `write_files`、`network` 为敏感权限，首次使用时弹窗确认，可随时在「设置 → 插件」撤销）。插件只有在
   开启且所有权限都被允许时才会运行；它的编辑作为一步可撤销的编辑应用。挂件类插件安装后直接出现在
   画布 / 标题栏对应位置，右键挂件可移到其他插槽。

设置目录：

| 平台 | 路径 |
| --- | --- |
| macOS | `~/Library/Application Support/opmio` |
| Windows | `%APPDATA%\opmio` |
| Linux | `$XDG_CONFIG_HOME/opmio`，没有则为 `~/.config/opmio` |

设置 `OPMIO_SETTINGS_HOME` 时，目录变为 `$OPMIO_SETTINGS_HOME/opmio`。

### 主题

在 opmio 的「商店 → 主题」里点「安装并应用」：应用会校验哈希，把文件写到
`<设置目录>/themes/<id>.json` 并立刻换上。也可以把 `themes/*.json` 拖到 opmio 窗口，或复制到
`<设置目录>/themes/<id>.json`，下次启动会自动读取。主题 `id` 必须唯一且不能与内置主题重名
（`light`、`fluent`、`dark`、`paper`、`navy` 等）。

市场现有 17 套主题（12 浅 / 5 深）：琥珀、画室、森林书房、石墨、靛青、手稿、晨雾、Office、极夜、樱纸、学术、海盐、**风之丘**（`windy-hill`）、**北境霜雪**（`nordic-frost`）、**焙茶宣纸**（`tea-parchment`）、**黑曜终端**（`obsidian-code`）与**星云暮紫**（`violet-nebula`）。

主题是一个文件，管到应用的每个地方：颜色、圆角、间距，以及图形、思维导图和 Markdown 正文的画法。
想把自己的主题放上来：在应用里做好并「导出当前主题…」，照 [CONTRIBUTING.md 的「主题」](CONTRIBUTING.md#主题)
提 PR；仓库只收带 `data` 的完整文件。

### 配色、模版与贴纸

- 在「商店 → 配色」里点「安装并使用」：文件写到 `<设置目录>/palettes/<id>.json`，当前文档
  马上把它作为新图形的取色表；设置 → 配色 里也能再选它、星标成新文档的默认。
- 在「商店 → 模版」里点「以此新建」：图表模版直接新建一页，思维导图模版直接新建一张图，
  内容都可以继续编辑。模版文件不落盘。
- `palettes/*.json` 是 8 组「填充 + 描边」的配色数据，供插件、导出工具或编辑器读取。
- `templates/diagram/*.json` 是纯 `opmio_model::Diagram`：`nodes` 与 `edges`，没有外层
  `document` 包装，可直接用 serde 读入。`templates/mind/*.json` 是纯 `Mind` 树。
  `templates/catalog.json` 给商店提供名字、简介、图标与颜色；每个模版文件都必须在这里有一项。
- `stickers/index.json` 只记录 Lucide 图标名与建议颜色，不包含 SVG 资源；应用和插件都按
  名字取图标。图标名来自 Lucide（ISC 许可）。

### 图标包 · Atlas 图标家族

所有图标共用同一套语言：24 × 24 网格、1.75 描边、圆角端点、`currentColor` 纯描边 SVG，
一套 2 KB 以内，可无损缩放，也能在 Figma、Keynote 或代码里直接改路径。目前共 10 套、358 枚：

| 包 id | 名称 | 枚数 | 类别 | 适合画什么 |
| --- | --- | --- | --- | --- |
| `atlas` | Atlas 架构图标 | 88 | 7 | 系统架构、技术方案与白板：从 DNS、CDN、负载均衡到 Redis、S3、Kafka、Kubernetes |
| `circuit` | 电路图符 | 30 | 5 | 电路图与电子笔记：电阻、电容、二极管、三极管、MOSFET、运放、逻辑门、电源与测量 |
| `water` | 水利图符 | 30 | 5 | 水利与水文图：雨量站、水位尺、大坝、溢洪道、水闸、渡槽、泵站、水处理与洪水预警 |
| `research` | 科研图符 | 30 | 5 | 论文插图与科研图：显微镜、望远镜、误差棒、热图、等高线、原子、行星与科研方法 |
| `biology` | 生物图符 | 30 | 5 | 生物与生态图：动物 / 植物细胞、DNA、染色体、病毒、抗体、叶绿体、神经元、心脏 |
| `chemistry` | 化学图符 | 30 | 5 | 化学与实验图：烧杯、锥形瓶、冷凝管、滴定、苯环、晶体点阵、反应箭头与元素周期表 |
| `ai-ml` | AI 与机器学习图符 | 30 | 5 | 大模型与 AI 应用架构：神经网络、注意力头、RAG 检索、Agent 回路、MCP 桥接、LoRA 微调、安全护栏与基准评测 |
| `finance` | 金融与商业图符 | 30 | 5 | 商业分析与金融科技：K 线、资产负债表、现金流、跨境汇款、KYC 风控、转化漏斗、ARR 与股权结构 |
| `education` | 教育与数理图符 | 30 | 5 | 课堂教学与学术论文：微积分、矩阵、韦恩图、三棱镜、凸透镜、弹簧斜面、记忆闪卡、试卷与同行评审 |
| `product-ux` | 产品与交互设计图符 | 30 | 5 | PRD 与设计评审：触控手势、弹窗抽屉、用户画像、旅程地图、A/B 分流、热力图、设计 Token 与迭代看板 |

- [`icons/science.html`](icons/science.html) 是五套学科图符的联合画廊：按学科页签切换、搜索全部 150 枚、
  按类别筛选、深浅色、16–64 px 分尺寸预览、复制或下载 SVG；[`icons/gallery.html`](icons/gallery.html)
  是 Atlas 架构图标的单独画廊。
- 每个构建包 `icons/<id>.json` 的 `icons[]` 里每项带 `id`、中文名、英文名、`category`、
  `keywords`、`summary` 与完整的 `svg` 字符串；`index.json` 的 `icons` 数组列出全部 6 套。
- 源码在 `icons/<id>/`：`pack.json` 管名称、类别、关键词与摘要，`svg/<icon>.svg` 是图标源文件。
  格式、字段与贡献规则见 [`icons/README.md`](icons/README.md)。

```js
// index.json → icons[] → icons/<id>.json → 一枚图标的 svg
const index = await fetch('https://market.opmio.app/index.json').then((r) => r.json());
const circuit = index.icons.find((pack) => pack.id === 'circuit');
const pack = await fetch(circuit.download).then((r) => r.json());
const resistor = pack.icons.find((icon) => icon.id === 'resistor');
document.body.insertAdjacentHTML('beforeend', resistor.svg);
```

Atlas 图标均为原创作品，随仓库以 MIT 发布；Atlas 架构图标中出现的产品名称仅用于说明用途，
不是官方标识，商标归各自所有者。

### 图形包 · Atlas 图形库

给商店「图形」页签与图形面板用的原创矢量图形：每个图形是一组 SVG 轮廓（写在它自己的 `w × h`
盒子里）和一个可选的文字区；填充与描边由节点当前样式决定，文字放进预留的标签区。目前 15 套、384 个：

| 包 id | 名称 | 图形数 | 类别 | 包含什么 |
| --- | --- | --- | --- | --- |
| `cloud-basic` | 云服务基础图形 | 9 | 计算 / 网络 / 数据 | 负载均衡、服务器、数据库、对象存储、云、消息队列、容器、API 网关、函数 |
| `flowchart` | 流程图基础图形 | 10 | 基础 / 输入输出 / 辅助 | 起止、处理、判断、数据、文档、数据库、手动输入、准备、连接点、注释 |
| `network-topology` | 网络拓扑图形 | 10 | 边界接入 / 交换承载 / 终端 | 路由器、防火墙、无线接入点、互联网、交换机、调制解调器、服务器、客户端、笔记本、打印机 |
| `devops-data` | 数据与研发图形 | 9 | 交付流水线 / 数据消息 / 运行观测 | 代码仓库、流水线、制品包、消息队列、数据管道、数据仓库、任务、监控、日志 |
| `bpmn-core` | BPMN 核心图形 | 8 | 事件 / 任务 / 网关 | 开始、结束、中间事件，任务、用户任务、服务任务，排他网关、并行网关 |
| `science-figures` | 科研图形 | 9 | 图表与标注 / 实验器具 | 图表面板、图例框、标注气泡、放大标注、培养皿、锥形瓶、烧杯、载玻片、样品管 |
| `circuit-symbols` | 电路图形 | 48 | 无源元件 / 半导体器件 / 电源与参考 / 开关与保护 / 信号与测量 / 数字与逻辑 | 电阻器、电位器、电容器、电解电容、电感器、变压器、石英晶振、二极管、稳压二极管、发光二极管、光电二极管、NPN 三极管、PNP 三极管、场效应管、晶闸管、整流桥、电池组、直流电源、交流电源、电流源、接地、电源轨、接地轨、单刀开关、单刀双掷、按钮开关、继电器、熔断器、断路器、热敏电阻、压敏电阻、运算放大器、天线、扬声器、麦克风、电动机、指示灯、蜂鸣器、电流表、电压表、与门、或门、非门、与非门、或非门、异或门、集成芯片、排针 |
| `home-plan` | 房屋设计图形 | 49 | 墙体与门窗 / 楼梯与设施 / 客厅与卧室 / 厨房 / 卫生间 / 照明与电气 / 标注符号 | 墙体、转角墙、单开门、双开门、推拉门、窗户、推拉窗、凸窗、门洞、上楼梯、下楼梯、电梯、坡道、柱子、三人沙发、扶手椅、茶几、电视柜、双人床、单人床、床头柜、衣柜、书架、书桌、餐桌、座椅、橱柜台面、L 型橱柜、水槽、灶台、冰箱、中岛台、洗碗机、马桶、浴缸、淋浴间、洗手台、洗衣机、吸顶灯、吊灯、壁灯、筒灯、吊扇、插座、开关、指北针、尺寸标注、标高符号、剖切符号 |
| `chemistry-lab` | 化学实验图形 | 46 | 玻璃仪器 / 加热与反应 / 计量与称量 / 成套装置 / 安全防护 / 流程与记录 | 圆底烧瓶、平底烧瓶、容量瓶、蒸馏烧瓶、试管、试管架、量筒、滴定管、分液漏斗、漏斗、蒸发皿、试剂瓶、洗气瓶、冷凝管、酒精灯、煤气灯、酒精喷灯、坩埚、三脚架、电热板、水浴锅、研钵、温度计、pH 计、电子天平、铁架台、秒表、气体发生装置、蒸馏装置、过滤装置、滴定装置、回流装置、加热装置、护目镜、实验服、防护手套、通风橱、灭火器、洗眼器、警示标识、反应箭头、实验步骤、实验现象、数据记录、结论、化学方程式 |
| `industry-scenes` | 行业场景图形 | 40 | 企业与组织 / 生产制造 / 物流供应链 / 能源电力 / 医疗健康 / 零售电商 / 农业食品 / 文旅教育 | 公司、部门、团队、合作伙伴、会议、工厂、机械臂、传送带、AGV 小车、数控机床、仓库、卡车、货轮、港口吊机、集装箱、太阳能板、风力发电机、储能电站、充电桩、变电站、医院、医生、患者、药品、救护车、门店、购物车、支付、包裹、直播带货、农田、温室、拖拉机、粮仓、食品、学校、博物馆、酒店、景点、体育场 |
| `ui-wireframe` | 界面原型图形 | 40 | 设备与框架 / 输入控件 / 导航 / 内容与媒体 / 反馈与状态 / 标注与流转 | 手机、平板、浏览器窗口、弹窗、卡片、分栏布局、按钮、输入框、多行输入、复选框、单选框、开关、滑块、下拉框、步进器、导航栏、标签栏、面包屑、分页、抽屉、步骤条、图片占位、视频、头像、列表项、表格、图表、轮播、横幅、标签、进度条、提示条、轻提示、加载中、成功状态、错误状态、热点、注释、转场箭头、用户角色 |
| `ai-architecture` | AI 与大模型架构图形 | 28 | 模型引擎 / 检索记忆 / 智能体编排 / 训练算力 / 安全评测 | 大模型引擎、Transformer 块、多模态模型、视觉/语音编码、模型路由器、流式输出、向量数据库、Embedding、RAG 检索器、长期记忆库、知识图谱、提示词模板、AI 智能体、MCP 工具服务、代码沙箱、工作流编排、工具箱、GPU 算力池、微调 LoRA、KV 缓存、训练语料、特征仓库、安全护栏、评测基准、人工审核、Token 计费、链路追踪 |
| `aws-k8s-infra` | 云原生与 K8s 架构图形 | 26 | K8s 工作负载 / 服务与网络 / 存储与配置 / 边缘与安全 / 弹性与观测 | K8s 集群、Pod、Deployment、StatefulSet、DaemonSet、CronJob、Service、Ingress、Service Mesh、VPC、可用区子网、NAT 网关、PVC、ConfigMap、Secret、对象存储桶、镜像仓库、CDN 边缘、WAF、DNS、Serverless 函数、云事件总线、HPA 弹性伸缩、时序监控库、日志聚合、分布式链路追踪 |
| `uml-software` | UML 与软件工程图形 | 26 | 用例与角色 / 组件与部署 / 状态与活动 / 时序与交互 / 标注与契约 | 参与者 Actor、用例椭圆、系统边界、子系统、组件、棒棒糖接口、部署节点、包目录、工件、数据表模式、初始/终止/历史状态、状态盒、分叉汇合条、发送/接收信号、定时器、生命线头、激活条、组合片段、边界/控制/实体对象、折角注解、外部系统 |
| `physics-mechanics` | 物理力学与光学图形 | 26 | 经典力学 / 几何光学 / 电磁与场 / 热学与测量 | 物块、光滑斜面、定/动滑轮、弹簧振子、单摆、杠杆支点、力学小车、凸/凹透镜、平面镜、三棱镜、平行光源、光屏、双缝挡板、条形磁铁、平行极板、螺线管、匀强磁场、带电粒子、气缸活塞、U 形压强计、天平、直尺、波形发生器、直角坐标系 |

- [`shapes/gallery.html`](shapes/gallery.html) 是图形库画廊：按包切换、分类筛选、搜索、深浅色、复制图形
  JSON、下载 SVG。
- 源码在 `shapes/<id>/pack.json`，构建包 `shapes/<id>.json` 就是应用安装的 shape pack；`index.json`
  的 `shapes` 数组列出全部 15 套。格式、路径约束（填充并描边每条路径、单一文字区）与贡献规则见
  [`CONTRIBUTING.md` 的「图形包」](CONTRIBUTING.md#图形包)。
- 图形是应用 2.6.2 起的新页签；当前已发布版本看不到该页签，但目录里带 `shapes` 不影响旧版读取。

```js
// index.json → shapes[] → shapes/<id>.json → shapes[]
const pack = await fetch(index.shapes.find((p) => p.id === 'flowchart').download).then((r) => r.json());
const decision = pack.shapes.find((shape) => shape.id === 'flowchart/decision');
// { id, name, w, h, paths: ["M … Z"], text: { x, y, w, h }, category, keywords }
```

图形包为原创轮廓，随仓库以 MIT 发布。

### 场景套件 · `kits.json`

[`kits.json`](kits.json) 把已有条目按“要完成什么”组合成 18 个套件，线上地址
`https://market.opmio.app/kits.json`（应用当前会忽略这个独立文件，供官网、合集页与后续“一键装整套”
使用）。每个套件只引用已有 id，校验会检查引用都存在：

| 套件 id | 名称 | 适合谁 | 组合亮点 |
| --- | --- | --- | --- |
| `research-paper` | 科研论文包 | 研究生、科研人员 | 学术主题 + 期刊配色 + 科研/教育图符 + 论文大纲与统计交互演示 + 排版/体检插件 |
| `system-architecture` | 系统架构包 | 后端、架构师 | 蓝图/北欧配色 + 微服务/C4 模版 + 云/K8s/网络图形 + 文本生图/版面审计/徽章插件 |
| `ai-engineering` | AI 与大模型工程包 | AI 应用工程师、算法研究员 | 暗色代码主题 + AI/ML 图符 + AI 架构图形 + Transformer/反向传播/CNN 演示 + API/文本生图插件 |
| `cloud-native-devops` | 云原生与 DevOps 包 | SRE、平台工程团队 | 终端/霓虹配色 + GitOps/微服务模版 + K8s/DevOps 图形 + TLS/限流/熔断演示 + 快照/API 插件 |
| `software-architecture` | 软件工程与 UML 包 | 软件工程师、计算机学生 | C4/系统设计模版 + UML 图形 + 快排/二分/B+ 树/LRU 演示 + 文本生图/文档速插插件 |
| `novel-creation` | 网文与小说创作包 | 网文作者、小说与编剧 | 暖茶宣纸/风起之丘主题 + 小说大纲模版 + 5 款小说创作插件 + 本地快照备份 |
| `review-okr` | 复盘与 OKR 包 | 团队负责人、个人复盘 | 周/季/年度复盘与项目启动模版 + 会议行动项提取 + 导图思维模型 + 番茄日志插件 |
| `product-review` | 产品评审包 | 产品经理、设计师 | PRD/用户旅程/增长漏斗/发布清单模版 + 产品交互图符 + 线框/BPMN 图形 + 会议/框架插件 |
| `finance-strategy` | 金融投研与商业分析包 | 咨询顾问、投研分析师 | 金融信任配色 + 商业画布/SWOT 模版 + 金融图符 + 复利/供需演示 + 对比度/演示插件 |
| `physics-math-stem` | 数理化教学与科普包 | 数理教师、科普博主、理工生 | 教育/科研图符 + 力学光学图形 + 7 个物理数学动画演示 + 护眼排版/组件速插插件 |
| `efficient-writing` | 高效写作与知识管理包 | 知识工作者、技术博主 | 第二大脑/成长规划模版 + 大纲待办看板 + 多格式导出 + 导图转文稿 + 番茄与快照插件 |
| `classroom` | 教学课堂包 | 教师、讲师、学生 | 教案/课堂/读书笔记模版 + 教育/科研图符 + 几何/轨道演示 + 演示条与导图转文稿插件 |
| `circuit-lab` | 电路实验包 | 电子工程师、实验教师 | 蓝图/终端配色 + 电路图符 + 48 个电路元件图形 + RC 充放电/电磁感应演示 + 网格快控插件 |
| `home-design` | 房屋设计包 | 室内设计师、装修业主 | 工作室/莫兰迪配色 + 49 个户型家具平面图形 + 网格快控/缩放滑块/配色对比度插件 |
| `chemistry-lab` | 化学实验包 | 化学教师、高校实验室 | 学术/期刊配色 + 化学图符 + 46 个化学实验装置图形 + 配平/气体/酶促反应演示 |
| `industry-analysis` | 行业分析包 | 咨询顾问、行业研究员 | 商业画布/SWOT/OKR 模版 + 金融/架构图符 + 40 个行业场景图形 + 框架/导出插件 |
| `ui-wireframe` | 界面原型包 | 产品经理、交互与视觉设计师 | 产品交互图符 + 40 个线框原型图形 + 贝塞尔曲线演示 + 配色对比度/徽章/网格插件 |
| `water-engineering` | 水利工程包 | 水利/水文工程师、地理教师 | 海盐主题 + 青绿山水配色 + 水利图符 + 拓扑图形 + 多普勒演示 + 版面审计插件 |

## 插件 ABI（摘要）

插件有三种形态，收录格式支持 API 1–4：

| 形态 | 入口 | 适用 | 本仓库示例 |
| --- | --- | --- | --- |
| WebAssembly 计算插件 | `plugin.wasm`（手写 WAT 汇编） | 排布算法、一次批量构图 | 6 个排布、四象限板、看板、流程图、组织架构图、时间线 |
| 声明式挂件 | `manifest.json` 的 `contributes.widgets` + `main.js` 说明面板 | 缩放滑块、主题切换、工具条、启动按钮 | 缩放进度条、主题快切、演示条、导图结构切换条、文档体检启动按钮 |
| 脚本面板 | `main.js`（QuickJS，`import { View, div } from 'gpui-kit'`、`import * as opmio from 'opmio'`） | 复杂交互、文档分析、文件 / 网络 | 文档体检 |

WASM 插件导出一个 32 位线性内存和四个函数：

| 导出 | 作用 |
| --- | --- |
| `memory` | 宿主读写消息的内存 |
| `alloc(len) -> ptr` | 为一条回答分配内存 |
| `free(ptr, len)` | 预留；当前宿主不要求释放 |
| `handle(ptr, len) -> i64` | 处理一条请求；低 32 位是回答的指针，高 32 位是长度 |

- **API 1**：只允许导入 `opmio.api_version`；请求只有 `Ping` 与 `Layout`（`read_diagram` + `place_nodes`）。
- **API 2**：还可导入 `opmio.request`，向宿主发 `AddNodes`、`AddEdges`、`SetText`、`ReadSelection`、
  `ApplyOps`（权限 `add_nodes`、`add_edges`、`set_text`、`read_selection`）。`ApplyOps` 把节点与连线放进
  同一个原子批次，起步图插件用它一次接好整张图。
- **API 3**：增加 `Invoke` 请求，把一个插件贡献的多条命令区分开；可在 `manifest.contributes` 里声明
  `commands`、`panels`、`themes`、`fonts`、`locales`、`shapes`、`snippets`；新增导图 / Markdown 读写、
  `viewport_control`、`clipboard`、`storage`、`ui_control` 等权限。
- **API 4**：增加 `contributes.widgets` 声明式挂件（13 处插槽，JSON 描述 `row / button / toggle / segmented /
  slider / badge…` 节点，绑定 `zoom`、`theme`、`tool`、`state.<key>` 等实时状态，动作如 `set_theme`、
  `mind_layout`、`fit_view`），以及 `read_files`、`write_files`、`network` 三项敏感权限。

```text
layout 请求  1 | 节点数 | 每个节点: id | x y w h (4×f32) | 文本长度 | 文本
layout 回答  1 | 数量   | 每个位置: id | x y w h (4×f32)
```

完整消息表、挂件节点与动作、19 项权限以应用仓库的 `docs/plugin-development.md`、`examples/plugins/README.md` 与
`opmio-plugin-api` 为准；WASM 插件的 WAT 源码都在 `plugins/<id>/<id>.wat`，宿主限制（时间、指令、内存、
消息大小）由应用执行。`add-quadrant` 与 `add-kanban` 是 API 2 命令插件的两个最小示例：`Ping` 时向宿主发
`AddNodes`，再加入带圆角、填充与描边的节点；`add-flowchart` 与 `add-org-chart` 用 `ApplyOps` 把节点和
带标签的连线一次加入；`canvas-zoom-slider` 是声明式挂件的最小示例；`doc-checkup` 是脚本面板 + 启动挂件的
组合示例。它们都只申请真正用到的权限，不读取也不改动已有图形（文档体检只读）。市场校验规则
在 `scripts/plugin-rules.mjs` 与 `scripts/validate.mjs`：`api ∈ 1..4`、权限按需声明且不低于其最低 API、
`manifest.permissions` 与 `market.json` 一致、分类为 `着色/分析/导出/图标/演示` 之一、包内含
`manifest.json` 与 `plugin.wasm` 或 `main.js`。

## 校验

只需要 Node 22+，脚本只用内置模块：

```bash
npm run validate   # schema、JSON、id、SVG、路径、作者、包内容、哈希与下载 URL，失败时非零退出
npm run build      # 重算 sha256/size 并写 index.json；生成图标包、形状包与三个画廊
npm run check      # CI：确认 index.json、图标包、形状包与画廊都与源文件一致
npm run site       # 把公开成品收进 site/（Cloudflare 发布目录）
npm run deploy:cf  # build + site + 部署 https://market.opmio.app（需 wrangler 登录）
npm run deploy:r2  # 开通 R2 后：build + site + 上传到 R2 桶 opmio-market
npm run new -- palette <id>      # 脚手架：新建配色
npm run new -- shape-pack <id>   # 脚手架：新建图形包
npm run smoke                    # 线上冒烟：拉取 index.json，逐项核对 hash / size / 画廊 / 作者
npm run smoke -- --quick         # 只抽查每类第一项（代理环境加 node --use-env-proxy）
```

GitHub Actions 在每次 push 与 PR 上运行 `validate`，另有一个 `catalog` 任务运行
`npm run check`；`deploy-cloudflare.yml` 在配置了 Cloudflare Secrets 时把 `main` 自动发布到
`market.opmio.app`。

## 贡献

新增主题、配色、模版、图标包、图形包或插件前，请读 [CONTRIBUTING.md](CONTRIBUTING.md)。内容规则很短：
原创、可复现、id 唯一、下载地址 https、包可校验、三平台不降级；所有作者都登记在
[`authors.json`](authors.json)。

- **第一次投稿**：不用先学 Git 流程——用 [「提交作品」表单](https://github.com/clear2x/opmio-market/issues/new?template=submit.yml)
  交稿，维护者会帮你转成 PR；想许愿内容用 [「许愿 / 需求」表单](https://github.com/clear2x/opmio-market/issues/new?template=request.yml)。
- **自己动手**：`npm run new -- palette <id>` 或 `npm run new -- shape-pack <id>` 生成起点；
  也可以在 [Discussions](https://github.com/clear2x/opmio-market/discussions) 里讨论和贴预览。
- **提 PR**：使用仓库的 PR 模板，跑通 `npm run build && npm run validate && npm run check`，
  附上画廊/截图预览；新作者同时在 `authors.json` 里加自己。

## 许可

仓库内容以 [MIT](LICENSE) 发布。Lucide 图标名属于 [Lucide](https://lucide.dev)，
其图标以 ISC 许可发布；本仓库不重新分发图标文件。Atlas 图标家族（架构图标与九套学科图符）
均为原创线稿，同样以 MIT 发布；Atlas 架构图标中提及的产品名称只用于说明用途，商标归各自所有者。

---

**English.** This repository is the public catalog for opmio's store. It contains
17 complete themes, 20 WCAG-verified palettes, 31 diagram and mind-map templates, an 84-icon Lucide
sticker index, 10 original Atlas icon packs (358 icons across architecture and 9 discipline packs,
browsable in [`icons/gallery.html`](icons/gallery.html) and [`icons/science.html`](icons/science.html)),
15 original Atlas vector shape packs (384 node shapes, [`shapes/gallery.html`](shapes/gallery.html)),
36 AI crew avatar packs, 36 interactive Markdown `opmio-stage` demos, 18 curated scenario kits
(`kits.json`), and 38 plugins spanning hand-written WAT/WASM layouts and starters, API 4 declarative
widgets, and practical script-panel utilities (export, audit, color/WCAG, frameworks, text-to-diagram,
meeting extraction, HTTP API inspection, snapshots, pomodoro worklog, and fiction writing tools).
`index.json` follows the app's `Catalog` shape and is served from Cloudflare at
`https://market.opmio.app/index.json` (GitHub Raw stays as the fallback and source of truth). Every
download is content-addressed with SHA-256 and carries a `?v=<sha prefix>` version query;
`npm run build && npm run deploy:cf` publishes the staged `site/` through Workers Static Assets,
and `npm run deploy:r2` uploads the same tree to R2 once R2 is enabled on the account. Every entry's
`author` lives in `authors.json`; new creators can start with `npm run new -- palette|shape-pack <id>`
or the 「提交作品」 issue form. Run `npm run validate` before sending a pull request. Content is MIT licensed.
