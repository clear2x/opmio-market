# 时间线起步 (add-timeline)

在当前页插入一条横向时间线：一根细轴线横贯页面原点，五个彩色标签「起点」「阶段一」「阶段二」「阶段三」「目标」
在轴线上下交替，描边用各自的里程碑颜色。六个图形围绕页面原点排布，互不重叠；轴线没有文字，标签可直接改写。

- `manifest.json` — 插件清单：接口版本 `2`，只申请 `add_nodes` 一项权限，贡献命令 `add-timeline.insert`。
- `add-timeline.wat` — 插件源码；只导入 `opmio.api_version` 与 `opmio.request`，注释标出每个 postcard 字段。
- `plugin.wasm` — 由上面的 WAT 汇编得到。
- `add-timeline.opmio-plugin` — 可安装的 zip 包，根目录是 `manifest.json`、`plugin.wasm` 和这份 README。
- `market.json` — 商店展示信息，只用于生成本仓库的 `index.json`。

## 怎么用

安装并启用后，在「插件」面板点「插入时间线起步」，或在命令面板（⌘K）里搜索并执行「插入时间线起步」。

## 权限与边界

需要「新建图形」（`add_nodes`）权限：执行时通过一次 `Request::AddNodes` 请宿主加入这六个图形。
它不读取文档内容、文件或网络，也不修改已有图形和选区；每次执行都只是在当前页追加一组新图形，
宿主会把整次添加作为一步可撤销的编辑。

接口版本为 `2`，可在 opmio 2.6.1 及以上版本运行。
