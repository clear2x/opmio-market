// 演示条 — opmio API v4 插件脚本入口（声明式挂件的说明面板）
import { View, div } from 'gpui-kit';
import * as opmio from 'opmio';

export default class PresentBarPanel extends View {
  render() {
    const state = JSON.parse(opmio.getHostState() || '{}');
    const theme = JSON.parse(opmio.getTheme() || '{}');
    return div().p(16).child(`演示条：画笔标注、适应画布、收起侧栏与检查器 · 当前编辑器 ${state.editor || 'diagram'} · 缩放 ${state.zoomPercent ?? 100}% · 主题 ${theme.themeId || 'default'}`);
  }
}
