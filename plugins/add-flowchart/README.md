# 流程图起步 (add-flowchart)

在当前页插入一个带判断分支的流程图起步：「开始」走到「第一步」，进入判断「满足条件?」，
「是」走左侧的「执行方案 A」，「否」走右侧的「执行方案 B」，两条分支都汇到「结束」。
六个图形围绕页面原点排布，互不重叠；开始与结束是椭圆，步骤与方案是圆角矩形，判断是菱形，
六条连线已接好，判断的两条分支各带「是」「否」标签。

- `manifest.json` — 插件清单：接口版本 `2`，申请 `add_nodes` 与 `add_edges` 两项权限，贡献命令 `add-flowchart.insert`。
- `add-flowchart.wat` — 插件源码；只导入 `opmio.api_version` 与 `opmio.request`，注释标出每个 postcard 字段。
- `plugin.wasm` — 由上面的 WAT 汇编得到。
- `add-flowchart.opmio-plugin` — 可安装的 zip 包，根目录是 `manifest.json`、`plugin.wasm` 和这份 README。
- `market.json` — 商店展示信息，只用于生成本仓库的 `index.json`。

## 怎么用

安装并启用后，在「插件」面板点「插入流程图起步」，或在命令面板（⌘K）里搜索并执行「插入流程图起步」。

## 权限与边界

需要「新建图形」（`add_nodes`）与「连接图形」（`add_edges`）两项权限：执行时通过一次 `Request::ApplyOps`
请宿主把六个图形和六条连线作为同一批加入，连线用图形的 key 指向同一批里前面的图形。
它不读取文档内容、文件或网络，也不修改已有图形和选区；每次执行都只是在当前页追加一组新图形，
宿主会把整批操作作为一步可撤销的编辑。

接口版本为 `2`，可在 opmio 2.6.1 及以上版本运行。
