# 贡献指南 · Contributing

感谢你为 opmio market 添内容。这个仓库只收**原创、可校验、跨平台**的文本内容和小型
wasm 包；所有改动都要能通过 `npm run validate`。

## 内容准则

- **原创**：主题、配色、模版、贴纸组合与插件代码都应是原创或有权再分发。不要复制他人的
  主题、商业图标包或截图。
- **中文优先**：面向人的名字、说明与 README 用简洁中文；技术字段、枚举和代码注释可以用英文。
- **id 稳定**：`id` 一旦发布就不要再改；它同时是文件名、安装后的文件夹名和设置里的键。
  只使用 ASCII 小写字母、数字与 `-`，不能以 `.` 开头。
- **不提交秘密**：没有 token、cookie、私钥、个人路径或内网地址。所有下载 URL 必须是 https。
- **小**：不提交字体、图片、录屏或 `node_modules`。仓库只保留 JSON、Markdown、WAT、wasm
  与插件 zip。
- **可复现**：每个 wasm 都要有对应的 `.wat` 与重新汇编的命令；每个包都要能由
  `npm run build` 重新算出相同的 `sha256` 与 `size`（zip 允许时间戳不同，哈希以当前文件为准）。
- **三平台**：不要把效果做成只有 macOS 成立。主题只使用应用已有的材质与枚举；插件只做
  与平台无关的几何计算。

## 作者与署名

- 每个条目的 `author` 是 `authors.json` 里的作者 id。现有内容都属于 `opmio-market`；
  新作者请在同一 PR 里往 `authors.json` 的 `authors` 数组加一项：

  ```json
  { "id": "your-handle", "name": "你的名字", "role": "社区", "url": "https://github.com/you", "bio": "一句话介绍" }
  ```

  `id` 只用小写字母、数字与 `-`；`url` / `avatar` 可省略，出现时必须是 `https://`。
  然后在内容里写 `"author": "your-handle"`。配色、主题、模版与插件都按这个 id 记名；
  没写 `author` 的旧内容默认归 `opmio-market`。
- 第一次投稿不用先学完所有格式：在 Issues 里用「提交作品」表单交稿，或先跑
  `npm run new -- palette <id>` / `npm run new -- shape-pack <id>` 生成可用的起点，
  再改内容、跑 `npm run build && npm run validate && npm run check`。
- 想讨论想法、贴预览或问流程，用 GitHub Discussions；想请人做某类内容，用「许愿 / 需求」表单。
- 提交即表示同意以 MIT 许可发布；请只提交原创或有权再分发的内容。引用第三方素材时写清来源与许可。

## 主题

一个主题是一个文件，管到应用的每个地方：它要的三种材质、它的颜色，以及画它的一切——圆角、间距、
每个部件在每种界面材质里的画法，图形、思维导图和 Markdown 正文的画法也在里面。所以
`themes/<id>.json` 就是应用「导出当前主题…」写出来的那个文件：前九个字段给人看，`data` 接近 1 MB，
由应用生成、由应用校验，**不要手写**。

```json
{
  "id": "sea-salt",
  "name": "海盐",
  "summary": "薄荷白画布 · 毛玻璃 · 玻璃形状",
  "dark": false,
  "tint": "mint",
  "interface": "glass",
  "canvas": "dots",
  "shape": "glass",
  "font": null,
  "data": { "paints": [ … ], "theme": { … }, "layers": { … }, "gradients": { … } }
}
```

### 从应用到商店

1. **起一个 id。** 小写字母、数字和 `-`，不能与内置主题重名。它同时是文件名、安装后的文件名和设置里的键。
2. **做主题。** 从任意一个导出的文件开始：改 `id`、`name`、`summary`、三种材质和 `tint`；要自己的颜色与
   画法，就改 `data`（`data.theme.palette` 是颜色，`data.layers.<材质>` 是那种界面材质里的画法）。文件是
   一行 JSON，用任何 JSON 工具格式化后再改。
3. **在应用里看。** 设置 → 「外观」→ 「导入主题…」→ 「选择文件…」把文件装进去，回到「外观」选上它，
   三个编辑器和各种材质都过一遍。
4. **导出。** 用着你的主题时，设置 → 「外观」→ 「导入主题…」→ 「导出当前主题…」。文件写在
   「导出位置」（设置 → 「文件」里改的那个），名字是 `<id>.json`，应用会把它一直借着的画法也写进去，
   整份是完整的。
5. **检查。** 把文件放进 `themes/`，跑 `npm run validate`：查 schema、`data` 里每个状态点名的画法都在
   文件自己的表里、每一层是一种界面材质。再用应用仓库查一遍——
   `cargo run -p opmio-theme --example complete_theme -- themes/<id>.json`，说 `complete` 才算完：
   应用读得进，写出来和文件一字不差。
6. **提 PR。** `npm run build` 更新 `index.json` 里的 `sha256` 与 `size`，`npm run validate` 与
   `npm run check` 都过之后提交；一个 PR 只做一类内容。

没有 `data` 的旧格式文件（2026-12-17 之前的）现在不收：装进应用再导出，或者在应用仓库里跑
`cargo run -p opmio-theme --example complete_theme -- --write <文件>`，它会把主题一直借着的那个内置主题的
画法写进去。已发布的旧版应用读到带 `data` 的文件会忽略这部分，照旧借内置主题的画法，不会出错。

允许的枚举拼写：

| 字段 | 值 |
| --- | --- |
| `tint` | `plain` `soft` `mint` `navy` `linen` |
| `interface` | `matte` `glass` `liquid` `fluent` `skeuo` `brushed` `linen` |
| `canvas` | `dots` `grid` `blank` |
| `shape` | `flat` `glass` `paper` `metal` `neon` `soft` |
| `font` | 字体家族名字符串，或 `null` |

- `id` 必须与文件名一致，且不能与内置主题（`light`、`fluent`、`fluent-dark`、`skeuo`、
  `skeuo-dark`、`soft`、`mint`、`clear`、`liquid`、`steel`、`paper`、`dark`、`navy`）重名。
- `name` 要短；`summary` 用「材质 · 画布 · 形状」的短句。
- 深色主题把 `dark` 设为 `true`。新增主题时请保持仓库整体 9 浅 / 3 深的平衡，或说明理由。
- `font` 是可选的：只有系统或 `<设置目录>/fonts` 里有该字体时才生效，缺字体时应用会回退。
  不要假设某个平台一定装了某个字体。
- 一个完整的主题接近 1 MB，这是正常的；超过 2 MB 会被提醒——多半是格式化过的，按上面的命令写回一行。

也可以把文件拖进 opmio 窗口预览，或用 `OPMIO_SETTINGS_HOME` 指向一个临时目录启动应用。

## 配色

`palettes/<id>.json` 固定 8 组填充与 8 条描边，颜色写 `#rrggbb` 小写十六进制：

```json
{
  "id": "coast",
  "name": "海岸",
  "summary": "雾蓝、海盐绿与沙色",
  "fills": ["#dcebf4", "…8 个…"],
  "lines": ["#4d7f9c", "…8 个…"],
  "order": 1
}
```

- 填充应足够浅，能承托深色文字；描边是同色系更深的一档，而不是纯黑。
- 同时考虑浅色与深色画布：颜色放在白底和深灰底上都不应刺眼。
- `lines` 可省略（`null` 或删掉），此时形状用文字色的半透明描边；但推荐显式给出。
- `order` 只影响展示顺序，可省略。

## 图表模版

`templates/diagram/<id>.json` 是**纯 `Diagram`**，没有 `format`/`document` 外层：

```json
{
  "nodes": [
    {
      "id": 1,
      "rect": { "x": -80, "y": -28, "w": 160, "h": 56 },
      "shape": "rounded_rectangle",
      "style": { "fill": { "r": 0.86, "g": 0.92, "b": 0.97, "a": 1 }, "stroke": { "color": { "r": 0.3, "g": 0.5, "b": 0.62, "a": 1 }, "width": 1.5 }, "opacity": 1 },
      "text": {
        "text": "开始",
        "align": { "horizontal": "center", "vertical": "middle" },
        "style": { "font_size": 14, "color": { "r": 0.1, "g": 0.1, "b": 0.1, "a": 1 } }
      }
    }
  ],
  "edges": []
}
```

- `id` 在文件内唯一；节点和边共用一个编号空间更省心。
- `rect` 的 `w`/`h` 必须为正；坐标可以为负，模版会按内容整体阅读。
- `shape` 是字符串（`rectangle`、`ellipse`、`diamond`、`pill`、`cylinder`、`note` …），
  或带参数的对象：`{ "rounded_rectangle": { "radius": 8 } }`。
- 颜色是 sRGB 的 `{r,g,b,a}`，每项 0–1，不是 `#rrggbb`。
- 边的两端写成 `{ "node": 3, "port": null }`，或自由点 `{ "at": { "x": 0, "y": 0 } }`。
- 保持文字简短、留白充足；一个模版只表达一个结构（旅程、架构、象限、流程）。

## 思维导图模版

`templates/mind/<id>.json` 是纯 `Mind`：

```json
{
  "root": {
    "id": 1,
    "text": "项目路线图",
    "children": [
      { "id": 2, "text": "阶段一 · 启动", "children": [] }
    ]
  },
  "style": {
    "frame": "rounded",
    "routing": "curve",
    "width": 2,
    "font_size": 14,
    "bold": false,
    "italic": false,
    "background": "dots"
  },
  "relations": []
}
```

- 每个 `Topic` 的 `id` 唯一，建议从 1 递增。
- `relations` 的 `from`/`to` 必须指向存在的主题，不能自连。
- `frame`：`rounded` `pill` `underline` `none`；`routing`：`curve` `elbow` `straight`；
  `background`：`follow` `dots` `blank`。
- 可选的 `marker`（`star` `flag` `one` `two` `three`）、`sticker`、`note`、`link`
  按 `Topic` 的字段写；没有就省略。

## 商店里的模版

每张模版都要在 `templates/catalog.json` 里有一项，商店靠它显示名字、简介与图标：

```json
{
  "id": "release-flow",
  "kind": "diagram",
  "name": "发布流程",
  "summary": "从提交到灰度：五个环节、两次判断，适合工程团队",
  "icon": "workflow",
  "color": "#0f6cbd"
}
```

- `id` 必须与 `templates/<kind>/<id>.json` 的文件名一致；`kind` 是 `diagram` 或 `mind`。
- `icon` 用商店认识的 Lucide 别名：`palette` `type` `code` `cloud` `workflow`
  `presentation` `layout-grid` `plug`。
- `color` 用 `#rrggbb`。`summary` 一句话说清这张图适合什么。
- `npm run build` 会统计图形/主题数并写进 `index.json`，不需要手填。

## 贴纸

`stickers/index.json` 只收 **Lucide 图标名**（PascalCase，例如 `Lightbulb`、`GitBranch`），
按用途分组，每组 8–16 个，总数不少于 40。每一项：

```json
{ "icon": "Rocket", "color": "#0f6cbd", "label": "发布" }
```

- `color` 用 `#rrggbb`；同一组可以有多个颜色，但整体要协调。
- 不复制 SVG；应用与插件按名字取图标。
- 新增图标名必须真的存在于 Lucide 目录中，且拼写与 `IconName` 一致。

## 图标包

`icons/` 收原创的 24 × 24 描边图标。一套图标包是 `icons/<id>/`：一个 `pack.json` 加
`svg/<icon>.svg`。带 SVG 的构建包 `icons/<id>.json` 与 `icons/gallery.html` 都由
`npm run build` 生成，不要手改。

```text
icons/<id>/
├── pack.json          # 名称、类别、图标元数据（schema/icon-pack.schema.json）
└── svg/<icon>.svg     # 每枚图标一个文件，文件名就是 id
```

- `pack.json` 的 `id` 必须与文件夹同名；`categories` 与 `icons` 的 `id` 各自唯一。
- 每枚图标是一个纯描边的 24 × 24 SVG：根元素固定为 24 × 24、`fill="none"`、
  `stroke="currentColor"`、`stroke-width="1.75"`、`stroke-linecap="round"`、
  `stroke-linejoin="round"`，`viewBox="0 0 24 24"`。
- 只允许 `path` `circle` `ellipse` `rect` `line` `polyline` `polygon`；`fill` / `stroke`
  只能用 `none` 或 `currentColor`，小圆点可以用 `fill="currentColor" stroke="none"`。
  不能带脚本、样式、外链、图片、事件属性或 `url(...)`。
- 一个图标只讲一个概念，缩到 16–24 px 也要读得出来。不要临摹品牌的官方标识：画自己的线稿；
  `brand: true` 只表示这个名字是产品名，`note` 里写明商标归各自所有者。
- `name`（中文）、`en`、`summary`（一句话）、`keywords`（中英文与常见别名，1–12 个）都要填。
  `category` 必须指向 `categories` 里的一项。
- 一套图标包不少于 16 枚；新类别要带 `name`、`en`、`color`（`#rrggbb`）与 `description`。

新增或修改之后：

```bash
npm run build       # 生成 icons/<id>.json、icons/gallery.html 与 icons/science.html，再写 index.json
npm run validate    # 校验 schema、SVG 规则、构建包与哈希
npm run check
```

`index.json` 的 `icons` 由 `build-index.mjs` 生成：`count` 与 `categories` 来自构建包，
`sha256` / `size` 量的是 `icons/<id>.json`。改图标请改 `icons/<id>/svg/<icon>.svg` 后重新
`npm run build`；不要直接改构建包或画廊。`icons/science.html` 是 `circuit`、`water`、`research`、
`biology`、`chemistry` 五套学科图符的联合画廊，由 `scripts/science-gallery.template.html` 生成；
改动这五套中的任意一套后重新 `npm run build`，画廊会一起更新。

## 图形包

图形包给商店的「图形」页签和图形面板使用：每个图形是应用的节点轮廓，填充与描边跟随节点样式，
可选一个文字区放标签。源码在 `shapes/<id>/pack.json`，`npm run build` 生成 `shapes/<id>.json`
与 `shapes/gallery.html`。

```json
{
  "format": 1, "id": "cloud-basic", "name": "云服务基础图形", "en": "Cloud & Service Shapes",
  "tagline": "…", "summary": "…", "description": "…", "note": "原创轮廓…",
  "author": "opmio-market", "version": "1.0.0", "license": "MIT",
  "icon": "cloud", "color": "#2563eb",
  "categories": [{ "id": "compute", "name": "计算", "en": "Compute", "color": "#2563eb", "description": "…" }],
  "shapes": [{
    "id": "cloud-basic/server", "name": "服务器", "en": "Server", "category": "compute",
    "w": 120, "h": 84,
    "paths": ["M 8 6 H 112 Q 116 6 116 10 V 74 Q 116 78 112 78 H 8 Q 4 78 4 74 V 10 Q 4 6 8 6 Z"],
    "text": { "x": 0.12, "y": 0.62, "w": 0.76, "h": 0.26 },
    "keywords": ["服务器", "server", "主机", "host", "计算节点"]
  }]
}
```

- 图形 id 必须是 `<包 id>/<slug>`；全仓库唯一（跨包也不能重名）。`w`、`h` 在 16–1200 之间，
  每个包 1–64 个图形、每个图形 1–24 条路径、3–12 个关键词。
- `paths` 是 SVG 路径，支持 `M L H V C S Q T A Z`（大小写与相对坐标均可），必须以 `M/m` 开头、
  至少有一条画线命令。应用会**填充并描边每一条路径**：请画闭合轮廓和小块闭合细节，不要依赖
  `fill-rule` 镂空；坐标写在 `0..w × 0..h` 的盒子里，四周留约 3–5 单位避免描边被裁。
- `text` 可选，四个数都在 `0..1` 之间，表示文字区占盒子的比例；标签居中画在里面。一个图形只有
  一个文字区——适合“轮廓 + 名字”，不适合多栏卡片（UML 类分栏等需要等格式扩展）。
- 新包可以先跑 `npm run new -- shape-pack <id>` 生成两个示例图形，再替换内容；改完运行
  `npm run build && npm run validate && npm run check`，在 `shapes/gallery.html` 里 70px 左右检查
  轮廓是否一眼可认、标签是否压到细节。许可与署名写在 `pack.json`，新作者同时登记到 `authors.json`。

## 插件

插件有三种形态，任选其一（也可组合：一个插件同时带 `plugin.wasm` 与 `main.js`）：

| 形态 | 入口 | 适合 |
| --- | --- | --- |
| WASM 计算插件 | `<id>.wat` → `plugin.wasm` | 排布算法、一次批量构图 |
| 声明式挂件 | `manifest.json` 的 `contributes.widgets`（+ 可选 `main.js` 说明面板） | 缩放滑块、主题切换、工具条、启动按钮（API 4） |
| 脚本面板 | `main.js` | 复杂交互、文档分析、文件 / 网络（API 3–4） |

### 目录与清单

```text
plugins/<id>/
├── manifest.json          # 必填
├── <id>.wat               # WASM 插件：手写源码
├── plugin.wasm            # WASM 插件：由 WAT 汇编
├── main.js                # 脚本面板 / 挂件说明面板
├── <id>.opmio-plugin      # zip：manifest + wasm 或 main.js + README（不含 market.json）
├── README.md
└── market.json
```

`manifest.json`（会进入安装包，也是宿主实际读取的权限来源）：

```json
{
  "name": "<id>",
  "version": "0.1.0",
  "api": 2,
  "description": "一句中文说明。",
  "permissions": ["add_nodes", "add_edges"],
  "contributes": {
    "commands": [{ "id": "<id>.insert", "title": "插入起步图", "description": "一句话说明。" }]
  }
}
```

- `name` 必须与文件夹同名；`version` 是 `x.y.z`；`api` 可为 `1`、`2`、`3`、`4`。
  API 4（声明式挂件、脚本面板、`read_files` / `write_files` / `network`）需要 opmio 2.8.6 及以上。
- 权限按需声明，只能从 19 项里选，且不能低于它的最低 API：`read_diagram`、`place_nodes`（API 1）；
  `add_nodes`、`add_edges`、`set_text`、`read_selection`（API 2 起）；`delete_elements`、`style_elements`、
  `viewport_control`、`read_mindmap`、`write_mindmap`、`read_markdown`、`write_markdown`、`clipboard`、
  `storage`、`ui_control`（API 3 起）；`read_files`、`write_files`、`network`（API 4 起，敏感权限，
  首次使用时弹窗确认）。排布插件要同时声明 `read_diagram` 与 `place_nodes`；其余插件只申请它真正用到的权限
  （声明式挂件里 `set_theme` 要 `ui_control`、`mind_layout` 要 `write_mindmap`、`fit_view` / `set_tool` 不要权限）。
- `market.json` 只用于生成目录：`name`（展示名）、`author`、`category`（`着色` `分析` `导出` `图标` `演示`
  之一）、`categoryKey`（`color` `analyze` `export` `icon` `demo`，与 `category` 对应）、`icon`、
  `color`、`license`、`description` 与 `permissions` 的标题/说明。`permissions[].key` 必须与
  `manifest.permissions` 完全一致（顺序相同，可为空数组），不进入安装包。`icon` 用 `scripts/validate.mjs`
  里 `SUPPORTED_ICONS` 之一，否则商店会显示一个插头。
- 可选的 `contributes` 会随清单进入应用：`themes`、`fonts`、`locales`、`shapes`、`snippets`、
  `commands`、`panels`、`widgets`、`demos`。相应文件放在插件目录的 `themes/`、`fonts/`、`locales/`、
  `shapes/` 下；完整字段、13 处挂件插槽、挂件节点与动作见应用仓库 `docs/plugin-development.md`。
- 打包：WASM 插件是 `manifest.json` + `plugin.wasm` + `README.md`，脚本面板是 `manifest.json` + `main.js` +
  `README.md`（若有贡献资源一并按子目录放进 zip）；根目录直接放文件，不要套一层外目录。

### 声明式挂件（API 4）

挂件是 `contributes.widgets[]` 里的一段 JSON：`slot`（如 `stage_bottom_left`、`stage_bottom_center`、
`title_bar_right`）、`editors`（`diagram` / `mind` / `markdown` 子集，省略为全部）、`ui` 根节点（舞台插槽
里根节点必须是单行 `row`，总宽控制在 450 以内，否则会和原生工具栏、缩放胶囊挤在一起）。按钮、分段控件、
开关通过 `bind` 读实时状态（`zoom`、`theme`、`tool`、`dock_shown`、`state.<key>`…），通过 `action` 调宿主
能力。零权限的挂件（只用 `fit_view`、`set_tool`、`toggle_dock` 这类动作）`permissions` 写 `[]`。
参考 `plugins/canvas-zoom-slider`、`plugins/present-bar`、`plugins/theme-quick-switch`。

### 脚本面板（`main.js`）

默认导出一个 `View`，`import { View, div } from 'gpui-kit'`、`import { h_flex, v_flex } from 'gpui-base'`，
`import * as opmio from 'opmio'`。颜色只从 `opmio.getTheme()` 取，不写死黑白。`opmio.getDiagram()` 的
`nodes[].text` 是富文本对象（`{ text, align, style }`）而非字符串，取文字要兼容两种形状。权限未授予时
调用返回 `{ ok: false, permission_needed }`；`requestPermission` 只在 `init()` 里调，不要在 `render()` 里调。
分析逻辑写成具名导出的纯函数，方便在 Node 里用 mock 测试。参考 `plugins/doc-checkup`。

### ABI

- WASM 插件只允许导入 `opmio.api_version`（API 1–4）与 `opmio.request`（API 2 起）；导出
  `memory`、`alloc`、`free`、`handle`。`handle(ptr, len)` 的低 32 位返回回答指针，高 32 位返回长度。
  一次加入节点与连线用 `ApplyOps`（variant `6`），`Op::AddNode` 标签 `0`、`Op::AddEdge` 标签 `1`，
  连线用同一批次里靠前的 `key` 引用节点；参考 `plugins/add-flowchart`。
- 请求/回答使用 postcard；布局请求是 variant `1`，节点依次是 `id`、`x y w h`（4 个 little-endian f32）、
  文本长度、文本；回答是 variant `1`、数量、每个 `id` 与四个 f32。API 2 起插件可以反过来向宿主发
  `AddNodes`、`AddEdges`、`SetText`、`ReadSelection`、`ApplyOps` 请求；API 3 的 `Invoke` 把被选中的
  命令 id 告诉插件。完整消息表以应用 `examples/plugins/README.md` 为准。
- 宿主有指令数、时间、内存与消息大小限制；不要做无界循环，也不要读写越界。
- 从 `examples/plugins/grid-layout/`（排布）或 `examples/plugins/add-node/`（API 2 命令）的骨架开始
  最稳妥：bump allocator、varint 读写、只读需要的数据。

汇编 WAT（不要在仓库里加 Rust 依赖）：

```bash
mkdir -p /tmp/watbuild/src
cd /tmp/watbuild
cargo init --bin --name watbuild
cargo add wat
cat > src/main.rs <<'RS'
fn main() {
    let src = std::env::args().nth(1).unwrap();
    let out = std::env::args().nth(2).unwrap();
    let wat = std::fs::read_to_string(&src).unwrap();
    std::fs::write(&out, wat::parse_str(&wat).unwrap()).unwrap();
}
RS
cargo run --release -- plugins/<id>/<id>.wat plugins/<id>/plugin.wasm
```

打完 wasm 后，把 `manifest.json`、`plugin.wasm`、`README.md` 压成 `<id>.opmio-plugin`
（zip，根目录直接放这三个文件；脚本面板插件换成 `main.js`），再运行：

```bash
cd plugins/<id> && zip -q -X <id>.opmio-plugin manifest.json plugin.wasm README.md
npm run build
npm run validate
```

`build-index.mjs` 会重算包的 `sha256` 与 `size`；`validate.mjs` 会检查 zip 内容、清单、
目录是否一致。

## 提交前检查

```bash
npm run build      # 重算 index.json、图标包、形状包与画廊（不要手改产物）
npm run validate   # schema、SVG、路径、包内容、作者、哈希与下载 URL
npm run check      # CI：确认产物与源文件一致
git status
```

- 一个 PR 只做一类内容（例如只加主题），便于审查。
- 说明新增/修改了什么、为什么适合 opmio 的现有材质与三平台。
- 新作者同时登记到 `authors.json`，内容里写同一个 `author`；并在 PR 里贴上预览或画廊链接。
- CI 必须全绿；`catalog` 任务会拒绝没有更新 `index.json` 的内容改动。
- 提交即表示你同意以 MIT 许可发布这些内容。
- 合并后由维护者发布：`npm run deploy:cf` 把 `build` 成品推到 Cloudflare 的
  `https://market.opmio.app`（主源）；同时把提交推到 GitHub（备源与源码）。`download` 地址由
  `build-index.mjs` 自动生成，不要手填。

---

**English.** Keep content original and small. All ids are stable ASCII slugs; all network URLs
are HTTPS. Every entry's `author` must exist in `authors.json`; register yourself there before
submitting. Themes must use the app's enum spellings and carry `data`: export a theme from the app
rather than write one by hand (see 主题 above). Diagram files are plain `Diagram` JSON; mind files
are plain `Mind` JSON. Icon packs are original 24 × 24 stroke SVGs with a pack.json. Shape packs
live in `shapes/<id>/pack.json`: each shape has an SVG outline in its own `w × h` box and an
optional `text` rect in 0..1 fractions; `npm run new -- shape-pack <id>` scaffolds one, and
`npm run build` writes `shapes/<id>.json` plus `shapes/gallery.html`. Plugins are WAT compiled to
wasm, declarative widgets in `manifest.json`, or `main.js` script panels; `api` may be 1–4, permissions
come from the 19 the app enforces (each with its minimum API), and `manifest.permissions`
must match `market.json`. Run `npm run build`, `npm run validate` and `npm run check` before opening
a PR. Photos, previews and discussion belong in the PR or Discussions; a first contribution can
also start as a 「提交作品」 issue form.
