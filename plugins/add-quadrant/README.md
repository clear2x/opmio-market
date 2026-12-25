# 四象限板（add-quadrant）

在当前页插入一个 2×2 的优先级四象限板：顶部标题条写着「四象限 · 重要 × 紧急」，
下面四张圆角卡片分别是「重要且紧急 / 立即处理」「重要不紧急 / 计划推进」
「紧急不重要 / 授权处理」「不重要不紧急 / 稍后再看」。五张图形围绕页面原点排布，互不重叠。

- `manifest.json` — 插件清单：接口版本 `2`，只申请 `add_nodes` 一项权限，贡献命令 `add-quadrant.insert`。
- `add-quadrant.wat` — 插件源码；只导入 `opmio.api_version` 与 `opmio.request`，注释标出每个 postcard 字段。
- `plugin.wasm` — 由上面的 WAT 汇编得到。
- `add-quadrant.opmio-plugin` — 可安装的 zip 包，根目录是 `manifest.json`、`plugin.wasm` 和这份 README。
- `market.json` — 商店展示信息，只用于生成本仓库的 `index.json`。

## 怎么用

安装并启用后，在「插件」面板点「添加四象限板」，或在命令面板（⌘K）里搜索并执行「添加四象限板」。

## 权限与边界

需要「新建图形」（`add_nodes`）权限：执行时通过一次 `Request::AddNodes` 请宿主加入这五张圆角矩形。
它不读取文档内容、文件或网络，也不修改已有图形和选区；每次执行都只是在当前页追加一组新图形，
宿主会把整次添加作为一步可撤销的编辑。

接口版本为 `2`，可在 opmio 2.6.1 及以上版本运行。
