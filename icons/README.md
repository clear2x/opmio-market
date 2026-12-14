# Atlas 架构图标 · Atlas Architecture Icons

> 把互联网的骨与脉络，画成同一种语言。

一套为系统架构图、技术方案与白板讨论而作的原创线描图标：**88 枚，7 个类别**。统一的
24 × 24 网格、1.75 描边、圆角端点；只用 `currentColor` 描边，没有渐变、阴影与多余的字。

在浏览器里打开 [`gallery.html`](gallery.html) 逛一逛：搜索、按类别筛选、深浅色、分尺寸预览，
也可以直接复制或下载 SVG。

![license](https://img.shields.io/badge/license-MIT-2ea44f)
![icons](https://img.shields.io/badge/icons-88-2f6fed)
![categories](https://img.shields.io/badge/categories-7-64708a)

## 类别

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

## 文件

```text
icons/
├── atlas/
│   ├── pack.json          # 名称、类别、关键词、摘要（schema/icon-pack.schema.json）
│   └── svg/<icon>.svg     # 88 枚原创 24 × 24 SVG 源
├── atlas.json             # 构建包：元数据 + 每枚图标的 svg 字符串（index.json 的下载目标）
├── gallery.html           # 自包含的画廊（由模板 + 构建包生成）
└── README.md
```

`atlas.json` 与 `gallery.html` 由 `npm run build` 生成。要修改一枚图标，改
`atlas/svg/<id>.svg` 或 `atlas/pack.json`，再运行 `npm run build`；不要手改构建产物。

## 在代码里使用

`index.json` 的 `icons` 数组指向这个图标包；图标包本身是普通 JSON：

```js
const pack = await fetch(
  'https://raw.githubusercontent.com/clear2x/opmio-market/main/icons/atlas.json'
).then((r) => r.json());

const redis = pack.icons.find((icon) => icon.id === 'redis');
// redis.svg 是完整的 <svg> 字符串；stroke="currentColor"，颜色跟随宿主文字色
document.body.insertAdjacentHTML('beforeend', redis.svg);
```

也可以用原始 SVG 文件：`https://raw.githubusercontent.com/clear2x/opmio-market/main/icons/atlas/svg/redis.svg`。

每一枚图标带这些字段：

| 字段 | 说明 |
| --- | --- |
| `id` | 稳定的 ASCII slug，也是 SVG 文件名；例如 `redis`、`load-balancer` |
| `name` | 中文展示名，例如 `Redis`、`负载均衡` |
| `en` | 英文名，例如 `Redis`、`Load Balancer` |
| `category` | 类别 id：`network` `compute` `data` `messaging` `observability` `security` `concepts` |
| `summary` | 一句话说明这个图标画的是什么 |
| `keywords` | 中英文搜索词与常见别名（如 `postgresql`、`k8s`、`mq`），1–12 个 |
| `brand` | 可选；`true` 表示名字是产品名（图形仍为原创，不是官方标识） |
| `svg` | 只在构建包 `atlas.json` 中：完整的 SVG 源码 |

图标包顶层的字段（`id` `name` `en` `tagline` `summary` `description` `note` `author` `version`
`license` `icon` `color` `grid` `stroke` `categories` `icons`）见
[`schema/icon-pack.schema.json`](../schema/icon-pack.schema.json)。

## 设计语言

| 规格 | 值 |
| --- | --- |
| 网格 | 24 × 24，`viewBox="0 0 24 24"` |
| 描边 | 1.75，圆角端点与圆角连接 |
| 颜色 | `stroke="currentColor"`；实心小点用 `fill="currentColor" stroke="none"` |
| 元素 | 只用 `path` `circle` `ellipse` `rect` `line` `polyline` `polygon` |
| 语义 | 一个图标一个概念；16–24 px 仍可辨认 |
| 类别色 | `#2f6fed` `#7a5af8` `#0e9f87` `#d9822b` `#0d9bb5` `#d94f6d` `#64708a`（只用于画廊底板，SVG 本身不着色） |

不允许脚本、`<style>`、外链、图片、事件属性或 `url(...)`；`fill` / `stroke` 只接受 `none`
与 `currentColor`。这些规则由 `npm run validate` 逐文件检查。

## 贡献

读 [`CONTRIBUTING.md`](../CONTRIBUTING.md) 的「图标包」一节。要点：ids 唯一、id 与文件名一致、
`category` 指向存在的类别、`keywords` 与 `summary` 写清楚，之后运行：

```bash
npm run build
npm run validate
npm run check
```

## 许可

图标为原创作品，随 [opmio-market](../LICENSE) 以 MIT 许可发布。图标中出现或提及的产品名称
（Redis、Amazon S3、Kafka、Kubernetes 等）只用于说明用途；它们不是各品牌的官方标识，
相应商标归各自所有者。[Lucide](https://lucide.dev) 是 `stickers/` 一角的另一套线稿目录，
与本图标包无关，见仓库 [README](../README.md#许可)。
