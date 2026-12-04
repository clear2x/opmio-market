# opmio market

![license](https://img.shields.io/badge/license-MIT-2ea44f)
![plugins](https://img.shields.io/badge/plugins-6-0f6cbd)
![themes](https://img.shields.io/badge/themes-8-8764b8)
![palettes](https://img.shields.io/badge/palettes-6-c55a11)

opmio 的公共内容仓库：主题、配色、图表与思维导图模版、贴纸索引，以及可以直接安装的
WebAssembly 排布插件。仓库只放文本与小型 wasm，不放大字体、图片或构建产物。

The public content repository for [opmio](https://github.com/clear2x/opmio): themes, palettes,
diagram and mind-map templates, a curated Lucide sticker index, and six small WebAssembly layout
plugins. The app's store reads [`index.json`](index.json) and shows plugins, themes, palettes and
templates on four tabs.

## 内容一览

| 目录 | 内容 | 数量 |
| --- | --- | --- |
| `themes/` | 完整 `ThemeFile`，5 个浅色、3 个深色 | 8 |
| `palettes/` | 8 组「填充 + 描边」配色 | 6 |
| `templates/diagram/` | 可直接读成 `opmio_model::Diagram` 的图表 | 4 |
| `templates/mind/` | 可直接读成 `Mind` 的思维导图树 | 3 |
| `stickers/` | 按用途分组的 Lucide 图标名 | 48 |
| `plugins/` | 可安装的 `.opmio-plugin` 包与 WAT 源码 | 6 |
| `locales/` | 语言文件（键是应用里的中文，值是译文） | 1 |
| `schema/` | 上述每种文件的 JSON Schema | 6 |

## 目录

```text
opmio-market/
├── index.json                 # 应用商店读取的目录（插件、主题、配色、模版）
├── schema/                    # JSON Schema（2020-12）
│   ├── catalog.schema.json
│   ├── theme.schema.json
│   ├── palette.schema.json
│   ├── diagram-template.schema.json
│   ├── mind-template.schema.json
│   └── sticker-index.schema.json
├── themes/                    # ThemeFile JSON
├── palettes/                  # id / name / fills[8] / lines[8]
├── templates/
│   ├── catalog.json           # 商店里的名字、简介、图标与颜色
│   ├── diagram/               # opmio_model::Diagram JSON
│   └── mind/                  # Mind JSON
├── stickers/index.json        # 分组贴纸目录
├── locales/                   # 语言文件（en.json 与贡献规则）
├── plugins/
│   └── <id>/
│       ├── manifest.json      # 插件清单（api 1）
│       ├── <id>.wat           # 手写 WAT 源码
│       ├── plugin.wasm        # 由 WAT 汇编
│       ├── <id>.opmio-plugin  # zip 包：manifest + wasm + README
│       ├── README.md
│       └── market.json        # 商店展示信息（不进安装包）
├── scripts/
│   ├── build-index.mjs        # 重算 sha256 / size，生成 index.json
│   └── validate.mjs           # 校验 schema、id、包内容与哈希
└── .github/workflows/validate.yml
```

## 应用如何读取 `index.json`

opmio 的商店从下面的地址读取目录，也可以用 `OPMIO_PLUGIN_STORE` 覆盖：

```text
https://raw.githubusercontent.com/clear2x/opmio-market/main/index.json
```

目录是应用中的 `opmio::plugins::Catalog`。四个数组分别对应商店的四个页签；旧目录只有
`plugins` 时，其余三项按空数组读入：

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
      "download": "https://raw.githubusercontent.com/clear2x/opmio-market/main/plugins/two-column-layout/two-column-layout.opmio-plugin",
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
      "download": "https://raw.githubusercontent.com/clear2x/opmio-market/main/themes/amber.json",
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
      "download": "https://raw.githubusercontent.com/clear2x/opmio-market/main/palettes/coast.json",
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
      "download": "https://raw.githubusercontent.com/clear2x/opmio-market/main/templates/diagram/release-flow.json",
      "sha256": "…",
      "size": 12713
    }
  ]
}
```

要点：

- `category` 使用应用 `Category::name()` 的中文名：`着色`、`分析`、`导出`、`图标`、`演示`。
  `categoryKey`（`color` / `analyze` / `export` / `icon` / `demo`）是给脚本和编辑器看的英文
  别名，应用会忽略它。排布插件统一放在 `演示`。
- `download` 必须是 https，并指向本仓库 `main` 分支上的文件：插件是 `.opmio-plugin` 包，
  主题、配色与模版是 `.json`。`sha256` 是小写十六进制；没有合法哈希时，应用拒绝下载。
- `size` 是文件的字节数，仅用于展示。
- 安装时应用先校验 SHA-256，再解析或打开。插件包内必须有 `manifest.json`，以及
  `plugin.wasm` 或 `main.js`；路径不允许越出插件目录。主题与配色的 `id` 还会决定安装后的
  文件名。
- 目录里的 `id` 在每一类里必须唯一，且只能包含 ASCII 字母、数字、`-`、`_`；插件的 id 就是
  安装后的文件夹名。
- `file:///…/index.json` 也可以作为来源，便于离线或本地镜像；包同样支持 `file://`。
- 远程请求只走 http/https，并在连接前解析主机名；本机、回环、内网、链路本地与保留地址
  一律拒绝，重定向也不跟随。

`npm run build` 会从插件文件夹与主题、配色、模版文件重新计算哈希和大小并写回
`index.json`；`npm run check` 只比较、不写文件，CI 用它确认目录没有过期。

## 安装与使用

### 插件

1. **商店安装**：在 opmio 的「商店 → 插件」里选择「演示」，安装任一排布插件。应用会校验
   哈希，解包到 `<设置目录>/plugins/<id>/`。
2. **离线安装**：把 `plugins/<id>/<id>.opmio-plugin` 解压到
   `<设置目录>/plugins/<id>/`，或在启动应用前设置
   `OPMIO_PLUGIN_STORE=file:///绝对路径/opmio-market/index.json`。
3. 安装后在插件面板中打开开关，并逐项允许 `read_diagram` 与 `place_nodes`。插件只有在
   开启且所有权限都被允许时才会运行；排布结果作为一步可撤销的编辑应用。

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

## 插件 ABI（摘要）

每个排布插件是一个 WebAssembly 模块，导出一个 32 位线性内存和三个函数：

| 导出 | 作用 |
| --- | --- |
| `memory` | 宿主读写消息的内存 |
| `alloc(len) -> ptr` | 为一条回答分配内存 |
| `free(ptr, len)` | 预留；当前宿主不要求释放 |
| `handle(ptr, len) -> i64` | 处理一条请求；低 32 位是回答的指针，高 32 位是长度 |

唯一允许的导入是 `opmio.api_version`。请求与回答是 postcard 编码：

```text
请求  1 (layout) | 节点数 | 每个节点: id | x y w h (4×f32) | 文本长度 | 文本
回答  1 (layout) | 数量   | 每个位置: id | x y w h (4×f32)
```

完整契约见 `opmio-plugin-api`；六个插件的 WAT 源码都在 `plugins/<id>/<id>.wat`，宿主限制
（时间、指令、内存、消息大小）由应用执行。

## 校验

只需要 Node 22+，脚本只用内置模块：

```bash
npm run validate   # schema、JSON、id、包内容、哈希，失败时非零退出
npm run build      # 重算 sha256/size 并写 index.json
npm run check      # CI：确认 index.json 与源文件一致
```

GitHub Actions 在每次 push 与 PR 上运行 `validate`，另有一个 `catalog` 任务运行
`npm run check`。

## 贡献

新增主题、配色、模版、贴纸或插件前，请读 [CONTRIBUTING.md](CONTRIBUTING.md)。内容规则很短：
原创、可复现、id 唯一、下载地址 https、包可校验、三平台不降级。

## 许可

仓库内容以 [MIT](LICENSE) 发布。Lucide 图标名属于 [Lucide](https://lucide.dev)，
其图标以 ISC 许可发布；本仓库不重新分发图标文件。

---

**English.** This repository is the public catalog for opmio's store. It contains
original theme/palette JSON, diagram and mind-map templates, a Lucide sticker index, and six
hand-written WAT layout plugins compiled to WASM. `index.json` follows the app's `Catalog`
shape with `plugins`, `themes`, `palettes` and `templates`; every file is content-addressed with
SHA-256 and served over HTTPS. Run `npm run validate` before sending a pull request. Content is
MIT licensed.
