# 三列排布（three-column-layout）

把图形按顺序排成三列，列距 240、行距 110，适合看板与分组。

适合看板、三阶段流程和并列方案。

- `manifest.json` — 插件清单：名称、版本、接口版本 `1`，以及 `read_diagram`、`place_nodes` 两项权限。
- `three-column-layout.wat` — 插件源码。ABI 与内存布局沿用应用自带的 `grid-layout` 示例：导出 `memory`、`alloc`、`free`、`handle`，只导入 `opmio.api_version`。
- `plugin.wasm` — 由上面的 WAT 汇编得到，约 1 KB。
- `three-column-layout.opmio-plugin` — 可安装的 zip 包，里面是 `manifest.json`、`plugin.wasm` 和这份 README。
- `market.json` — 商店展示信息，只用于生成本仓库的 `index.json`，不会装进插件目录。

## 它怎么排

第 n 个图形放在第 `n % 3` 列、第 `n / 3` 行：x = 列 × 240，y = 行 × 110。每个图形保留原来的宽高。

它只读取节点的 id 与宽高，不读取连线、文字或颜色；回答也只给出新的位置。应用把整次排布作为一步可撤销的编辑。

## 安装

在 opmio 的「插件」页选择「演示」分类安装，或把 `three-column-layout.opmio-plugin` 解压到
`<设置目录>/plugins/three-column-layout/`。安装后打开开关，并允许「读取文档内容」与「摆放图形」。

## 重新汇编

仓库不引入 Rust 依赖；按 `CONTRIBUTING.md` 里的 `/tmp/watbuild` 步骤，用 `wat` crate 把
`three-column-layout.wat` 汇编成 `plugin.wasm`，再运行 `npm run build` 更新哈希。

---

**English.** Arranges nodes into three columns, 240 apart across and 110 down, keeping each node's size. It reads node ids and sizes only and answers with new rects; the layout is
applied as one undoable edit.
