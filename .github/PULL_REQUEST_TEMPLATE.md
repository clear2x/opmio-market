<!-- 感谢投稿！一个 PR 只做一类内容（例如只加一套配色）。 -->
## 这个 PR 改了什么

- 类型：配色 / 模版 / 图形包 / 图标包 / 主题 / 插件（保留一个）
- 新增或修改的 id：
- 一句话说明：

## 作者与许可

- 署名（与 `author` 字段一致）：
- [ ] 已在 `authors.json` 登记（新作者）
- [ ] 内容为原创，或我有权以 MIT 许可发布；不含品牌官方标识或未授权素材

## 预览（必填一项）

- [ ] 已贴截图或画廊链接（模版、图形包、图标包、主题请务必附上）
- [ ] 只改了文字 / 元数据，不需要新预览

## 提交前检查

- [ ] `npm run build`（会重算 `index.json`、图标包、形状包与画廊；不要手改下载地址）
- [ ] `npm run validate` 通过
- [ ] `npm run check` 通过
- [ ] 如果是插件：`manifest.json` 的 `api` 为 1–3，`permissions` 与 `market.json` 一致，权限只勾选实际用到的
- [ ] 如果是图形包：每个图形都在 `shapes/<id>/pack.json` 里写清 `w`、`h`、`paths`、可选的 `text`；已用 `shapes/gallery.html` 看过
- [ ] 已读 [CONTRIBUTING.md](../CONTRIBUTING.md) 的对应章节

## 备注

<!-- 截图、设计想法、需要维护者帮忙确认的地方。 -->
