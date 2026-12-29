# AGENTS.md

> 给 AI 编码代理看；跨仓库工作看文末「opmio 生态（四个仓库共享）」。

## 本仓库

opmio 的公开内容市场（MIT）：主题、配色、模版、贴纸、图标包与图形包、WASM 插件，生成 `index.json` 并部署到 `market.opmio.app`。目录结构、内容规则、校验与发布命令见 `README.md` 和 `CONTRIBUTING.md`。

`index.json`、`icons/<id>.json`、`shapes/<id>.json` 和画廊 HTML 由 `npm run build` 生成，不要手改；主题格式与插件 ABI 以 `opmio` 为准；提交前跑 `npm run validate` 和 `npm run check`。

## opmio 生态（四个仓库共享）

四个仓库并排在 `/Users/clear2x/ai_ws/`：`opmio`（应用源码，Rust / GPUI，私有）、`opmio-market`（公开内容市场，MIT，`https://market.opmio.app`）、`opmio-app`（安装包与 GitHub Releases，公开，`https://github.com/clear2x/opmio-app`）、`opmio-website`（官网静态单页，`https://www.opmio.app`，私有）。从任一仓库用 `../<目录名>` 访问兄弟仓库。

- **可以跨仓库修改**：需要改哪个仓库就直接改 `../<目录名>`，先读目标仓库的 `AGENTS.md`、`README.md`、`CONTRIBUTING.md`，改完在那里按它的规则验证；不要用复制文件代替改源头。
- **主要流向**：`opmio` 的商店读 `opmio-market` 生成的 `index.json`，格式与 ABI 以 `opmio` 为准；`opmio` 通过 GitHub Actions 构建 macOS / Windows 安装包，默认同步到公开的 `opmio-app` Release 并归档到 Cloudflare R2（`opmio-releases`，自定义域名 `https://dl.opmio.app`）；`opmio` 客户端检查更新与更新日志读取 `https://dl.opmio.app/latest.json`；`opmio-website` 的截图和图标来自 `opmio`。
- **发布红线（强制，详见 `opmio/docs/release-workflow.md`）**：
  - **除非用户主动明确要求「发布到官网」，否则严禁修改、提交或部署 `opmio-website`（`www.opmio.app`）**；默认发版只能同步到公开的 `opmio-app` 仓库（以及将安装包归档到 R2 的 `releases/v<版本>/`）。
  - **除非用户主动明确要求「发布到 R2」或「推客户端更新」，否则不要覆盖 R2 根目录的 `latest.json`**，以免旧版客户端提前收到未确认正式版本的更新提醒。
- **公开/私有边界**：`opmio-market` 和 `opmio-app` 是公开仓库，只放可公开的内容成品、安装包与用户说明；`opmio` 和 `opmio-website` 是私有仓库，不要把私有源码、内部计划、密钥或未发布说明写进公开仓库。
- **UI 审查**：改界面时看真实渲染（截图或运行窗口），不要只读代码，也不是拿原型来对照；以顶级产品经理和 UI 设计师的审美自己挑刺并修复——间距/间隔/留白/对齐、内容挤压、溢出/换行、字体突兀、各主题下字体颜色/反色对比与阅读舒适度。功能跑通不等于完成，能自己发现的问题不留给用户。
- **动效审查**：所有功能/操作都要有恰当的动效反馈（进入/离开、按下/松手、过渡、线性、惯性、回弹等，具体场景具体分析）；以最严苛的动效审核标准检查，能自己发现的问题不留给用户。
- **默认不提交**：用户没要求时不要 `git commit` / `git push`；不要手改或提交生成物、构建目录和工具状态目录（`.git`、`.mimosa`、`.v2c`、`.video_agent`、`.wrangler`、`.zcode`、`node_modules`、`target`、`dist`、`site`、`build`）。
- 改动这一节时四个仓库一起改。
