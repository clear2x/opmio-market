# 接口调试与文档生成（http-api-inspector）

在 opmio 里直接完成 REST API 联调 → JSON 字段推理 → 文档/架构图落地：

- **非阻塞联网请求**：走 opmio API v4 异步网络通道（受宿主防 SSRF 安全红线保护，绝不卡主界面）。
- **JSON 字段类型自动推断**：自动提取顶层及嵌套对象的字段名、类型（`string` / `number` / `boolean` / `array` / `object`）与示例值。
- **一键写 Markdown 接口文档**：自动生成接口地址、HTTP 状态码、字段规格表与 JSON 响应示例，一键插入正文或复制。
- **一键画布生成数据模型图**：把接口端点和核心返回实体直接画成带连线的画布节点（支持 `⌘Z` 一次撤销）。
- 支持在插件 `data/storage.json` 的 `customEndpoints` 中添加你自己的常用调试 URL。
