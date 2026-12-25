# Atlas 图标家族 · Atlas Icon Family

> 六个包，一种线。把架构、电流、水、实验、生命与分子，画成同一种语言。

opmio-market 的原创线稿图标家族：**6 套、238 枚**，其中 [Atlas 架构图标](#atlas-架构图标) 88 枚、7 个类别，
[Atlas 学科图符](#atlas-学科图符) 五套共 150 枚、每套 5 个类别。所有图标共用同一套规范：24 × 24 网格、
1.75 描边、圆角端点；只用 `currentColor` 描边，没有渐变、阴影与多余的字。

在浏览器里打开画廊逛一逛：

- [`science.html`](science.html) — **学科图符联合画廊**：电路、水利、科研、生物、化学五套，搜索全部 150 枚、
  按学科与类别筛选、深浅色、16–64 px 预览，直接复制或下载 SVG。
- [`gallery.html`](gallery.html) — **Atlas 架构图标画廊**：搜索、按类别筛选、深浅色、分尺寸预览。

![license](https://img.shields.io/badge/license-MIT-2ea44f)
![icons](https://img.shields.io/badge/icons-238-2f6fed)
![packs](https://img.shields.io/badge/packs-6-0f6cbd)
![categories](https://img.shields.io/badge/categories-32-64708a)

## 图标包一览

| 包 id | 名称 | 英文名 | 枚数 | 类别 | 主色 | 画廊 |
| --- | --- | --- | --- | --- | --- | --- |
| `atlas` | Atlas 架构图标 | Atlas Architecture Icons | 88 | 7 | `#2f6fed` | [`gallery.html`](gallery.html) |
| `circuit` | 电路图符 | Circuit Diagram Icons | 30 | 5 | `#d97706` | [`science.html`](science.html) |
| `water` | 水利图符 | Hydraulic & Water Icons | 30 | 5 | `#0e8fa8` | [`science.html`](science.html) |
| `research` | 科研图符 | Research & Science Icons | 30 | 5 | `#6d5bd0` | [`science.html`](science.html) |
| `biology` | 生物图符 | Biology Icons | 30 | 5 | `#14966b` | [`science.html`](science.html) |
| `chemistry` | 化学图符 | Chemistry Icons | 30 | 5 | `#c2478f` | [`science.html`](science.html) |

## Atlas 架构图标

一套为系统架构图、技术方案与白板讨论而作的原创线描图标：**88 枚，7 个类别**。

| 类别 | id | 图标 | 说明 |
| --- | --- | --- | --- |
| 网络与接入 | `network` | 15 | 从域名到边缘，把请求送进系统的那一层。 |
| 计算与编排 | `compute` | 10 | 容器、虚拟机与集群：代码真正运行的地方。 |
| 数据与存储 | `data` | 16 | 缓存、数据库、对象与文件：记住一切。 |
| 消息与集成 | `messaging` | 12 | 把事件送达，把系统连成一张网。 |
| 可观测与治理 | `observability` | 15 | 看得见指标、日志与追踪，也守得住限流与熔断。 |
| 安全与身份 | `security` | 11 | 每一次访问，都要先回答「你是谁」。 |
| 架构与概念 | `concepts` | 9 | 分片、共识、边车：画在框与框之间的词。 |

覆盖的常见中间件、云服务与产品名（均为原创线稿，不是官方标识）：
Redis、S3、MongoDB、Elasticsearch、ClickHouse、Kafka、RabbitMQ、Kubernetes、Docker、
GraphQL、Prometheus、OAuth、JWT、TLS；概念图标包括负载均衡、反向代理、API 网关、WAF、
VPN、VPC、CDN、DNS、对象 / 块 / 文件存储、数据湖、向量数据库、数据分片、主从复制、
消息队列、发布订阅、事件总线、事件流、Webhook、ETL、链路追踪、服务网格、熔断器、限流、
零信任、分布式锁、边车、幂等、最终一致、多地域等。

## Atlas 学科图符

五套为工程图、论文插图、实验记录与教学稿而作的原创学科图符，每套 30 枚，封面的 24 枚在
[`science.html`](science.html) 里联合陈列。它们遵循各领域的通用符号习惯，再收进同一套描边语言；
不是对任何标准图集、出版社图库或品牌标识的复制。

| 包 | 类别（各 6 枚） | 覆盖内容 |
| --- | --- | --- |
| `circuit` 电路图符 | `passive` 无源元件 · `semiconductor` 半导体与有源 · `power` 电源与参考 · `switch-protect` 开关与保护 · `instrument` 信号与测量 | 电阻、电容、电感、变压器、二极管、稳压管、LED、光电二极管、NPN、MOSFET、电池、交直流源、电流源、接地、电源轨、开关、继电器、熔断器、断路器、热敏电阻、运放、逻辑门、芯片、天线、电流表、电压表 |
| `water` 水利图符 | `hydrology` 水文观测 · `structures` 水工建筑 · `conveyance` 输配水 · `treatment` 水处理与利用 · `risk-ecology` 风险与生态 | 雨量站、水位标尺、水文站、流量计、蒸发皿、地下水井、水坝、溢洪道、水闸、溢流堰、堤防、水电站、水库、渠道、渡槽、输水管道、泵站、阀门、水处理厂、沉淀池、滤池、曝气池、灌溉、排水口、洪水、干旱、洪水预警、流域、湿地、水质监测 |
| `research` 科研图符 | `instruments` 实验仪器 · `figures` 图表语言 · `physics` 物理符号 · `exploration` 天文与地学 · `method` 科研方法 | 显微镜、望远镜、离心机、光谱仪、分析天平、示波器、折线图、散点图、误差棒、箱线图、热图、等高线图、原子、磁铁、波、单摆、滑轮、透镜、行星、轨道、人造卫星、巡视器、火箭、地层、数据表、曲线拟合、抽样、校准、传感器、实验记录 |
| `biology` 生物图符 | `cell` 细胞与分子 · `genetics` 遗传与表达 · `microbes` 微生物与免疫 · `plants` 植物与生态 · `physiology` 人体与生理 | 动物细胞、植物细胞、细胞核、线粒体、细胞膜、核糖体、DNA、RNA、染色体、基因、复制叉、基因编辑、细菌、病毒、噬菌体、抗体、免疫细胞、疫苗、叶片、花、根系、树木、叶绿体、食物网、心脏、神经元、突触、肺、脑、血管 |
| `chemistry` 化学图符 | `glassware` 玻璃仪器 · `apparatus` 实验装置 · `structure` 分子与结构 · `reaction` 反应与机理 · `analysis` 分析与实验 | 烧杯、锥形瓶、圆底烧瓶、试管、量筒、容量瓶、本生灯、冷凝管、分液漏斗、过滤装置、滴定装置、蒸发皿、球棍分子、苯环、高分子链、晶体点阵、原子轨道、共价键、反应箭头、可逆反应、催化剂、活化能、沉淀、气体生成、色谱分析、pH 计、试剂瓶、胶头滴管、元素周期表、护目镜 |

## 文件

```text
icons/
├── atlas/                 # 架构图标源：pack.json + svg/<icon>.svg（88 枚）
├── circuit/               # 电路图符源（30 枚）
├── water/                 # 水利图符源（30 枚）
├── research/              # 科研图符源（30 枚）
├── biology/               # 生物图符源（30 枚）
├── chemistry/             # 化学图符源（30 枚）
├── <id>.json              # 每套的构建包：元数据 + 每枚图标的 svg 字符串（index.json 的下载目标）
├── gallery.html           # Atlas 架构图标画廊（由模板 + 构建包生成）
├── science.html           # 五套学科图符联合画廊（由模板 + 五套构建包生成）
└── README.md
```

每个 `icons/<id>/` 目录里，`pack.json` 管名称、类别、关键词与摘要（`schema/icon-pack.schema.json`），
`svg/<icon>.svg` 是图标源文件。`icons/<id>.json`、`gallery.html` 与 `science.html` 由
`npm run build` 生成；要修改一枚图标，改 `icons/<id>/svg/<id>.svg` 或 `icons/<id>/pack.json`，
再运行 `npm run build`，不要手改构建产物。

## 在代码里使用

`index.json` 的 `icons` 数组列出全部 6 套；每个条目指向 `icons/<id>.json`，图标包本身是普通 JSON：

```js
const index = await fetch(
  'https://market.opmio.app/index.json'
).then((r) => r.json());

const entry = index.icons.find((pack) => pack.id === 'circuit');
const pack = await fetch(entry.download).then((r) => r.json());

const resistor = pack.icons.find((icon) => icon.id === 'resistor');
// resistor.svg 是完整的 <svg> 字符串；stroke="currentColor"，颜色跟随宿主文字色
document.body.insertAdjacentHTML('beforeend', resistor.svg);
```

成品图标包在 Cloudflare：`https://market.opmio.app/icons/circuit.json`（目录里的 `download`
带 `?v=<sha 前缀>` 版本参数）；单枚 SVG 的源文件仍在 GitHub 仓库
`icons/circuit/svg/resistor.svg`（把 `circuit` 与 `resistor` 换成任意包 id 与图标 id）。

每一枚图标带这些字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 稳定的 ASCII slug，也是 SVG 文件名；例如 `redis`、`resistor`、`dam` |
| `name` | 中文展示名，例如 `Redis`、`电阻器`、`水坝` |
| `en` | 英文名，例如 `Load Balancer`、`Resistor`、`Dam` |
| `category` | 所属类别 id，在所属包的 `categories` 里唯一 |
| `summary` | 一句话说明这个图标画的是什么 |
| `keywords` | 中英文搜索词与常见别名，1–12 个（本家族各套为 5–9 个） |
| `brand` | 可选；`true` 表示名字是产品名（图形仍为原创，不是官方标识） |
| `svg` | 只在构建包 `icons/<id>.json` 中：完整的 SVG 源码 |

图标包顶层的字段（`id` `name` `en` `tagline` `summary` `description` `note` `author` `version`
`license` `icon` `color` `grid` `stroke` `categories` `icons`）见
[`schema/icon-pack.schema.json`](../schema/icon-pack.schema.json)。

## 设计语言

| 规格 | 值 |
| --- | --- |
| 网格 | 24 × 24，`viewBox="0 0 24 24"`，作品留在约 2.2–21.8 的安全区内 |
| 描边 | 1.75，圆角端点与圆角连接 |
| 颜色 | `stroke="currentColor"`；实心小点用 `fill="currentColor" stroke="none"` |
| 元素 | 只用 `path` `circle` `ellipse` `rect` `line` `polyline` `polygon` |
| 语义 | 一个图标一个概念；16–24 px 仍可辨认 |
| 体积 | 单枚 250 B–1.1 KB；每套 30 枚的构建包约 24–32 KB |
| 学科符号 | 电路遵循通用原理图符号；水利、科研、生物、化学采用各领域通行的制图语汇并统一简化 |
| 类别色 | 只用于画廊底板与检索标签；SVG 本身不着色，始终跟随宿主 `currentColor` |

不允许脚本、`<style>`、`<g>`、`<text>`、`transform`、外链、图片、事件属性或 `url(...)`；
`fill` / `stroke` 只接受 `none` 与 `currentColor`。这些规则由 `npm run validate` 逐文件检查，
视觉上还要在 16 / 24 / 48 px 三档都读得清楚——画廊里的分尺寸预览就是为这件事准备的。

## 贡献

读 [`CONTRIBUTING.md`](../CONTRIBUTING.md) 的「图标包」一节。要点：ids 唯一、id 与文件名一致、
`category` 指向存在的类别、`keywords` 与 `summary` 写清楚，之后运行：

```bash
npm run build
npm run validate
npm run check
```

新增图标包不需要改构建脚本：`icons/<id>/pack.json` + `svg/*.svg` 会被 `build-icons.mjs` 自动打包并写入
`index.json`。`icons/science.html` 目前固定展示 `circuit`、`water`、`research`、`biology`、`chemistry`
五套；新增其它学科包需要在 `scripts/build-icons.mjs` 里补进联合画廊（或只保留自动生成的构建包）。

## 许可

图标为原创作品，随 [opmio-market](../LICENSE) 以 MIT 许可发布。Atlas 架构图标中出现或提及的产品名称
（Redis、Amazon S3、Kafka、Kubernetes 等）只用于说明用途；它们不是各品牌的官方标识，
相应商标归各自所有者。[Lucide](https://lucide.dev) 是 `stickers/` 一角的另一套线稿目录，
与本图标家族无关，见仓库 [README](../README.md#许可)。
