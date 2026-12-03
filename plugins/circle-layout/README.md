# 环形排布（circle-layout）

把图形均匀放在一个圆环上，数量越多半径越大，适合关系与生态图。

适合生态图、关系图和以中心概念为核心的页面。

- `manifest.json` — 插件清单：名称、版本、接口版本 `1`，以及 `read_diagram`、`place_nodes` 两项权限。
- `circle-layout.wat` — 插件源码。ABI 与内存布局沿用应用自带的 `grid-layout` 示例：导出 `memory`、`alloc`、`free`、`handle`，只导入 `opmio.api_version`。
- `plugin.wasm` — 由上面的 WAT 汇编得到，约 1 KB。
- `circle-layout.opmio-plugin` — 可安装的 zip 包，里面是 `manifest.json`、`plugin.wasm` 和这份 README。
- `market.json` — 商店展示信息，只用于生成本仓库的 `index.json`，不会装进插件目录。

## 它怎么排

第 i 个图形的中心在角度 `i × 2π / n`、半径 `clamp(240, 420, n × 38)` 的圆上（n 为 1 时半径 0）。三角函数由 WAT 中的多项式近似，每个图形保留原来的宽高。

它只读取节点的 id 与宽高，不读取连线、文字或颜色；回答也只给出新的位置。应用把整次排布作为一步可撤销的编辑。

## 安装

在 opmio 的「插件」页选择「演示」分类安装，或把 `circle-layout.opmio-plugin` 解压到
`<设置目录>/plugins/circle-layout/`。安装后打开开关，并允许「读取文档内容」与「摆放图形」。

## 重新汇编

仓库不引入 Rust 依赖；按 `CONTRIBUTING.md` 里的 `/tmp/watbuild` 步骤，用 `wat` crate 把
`circle-layout.wat` 汇编成 `plugin.wasm`，再运行 `npm run build` 更新哈希。

---

**English.** Places node centres evenly on a circle whose radius grows with the count, keeping each node's size. It reads node ids and sizes only and answers with new rects; the layout is
applied as one undoable edit.
