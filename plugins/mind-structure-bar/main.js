// 导图结构切换条 — opmio API v4 插件脚本入口（声明式挂件的说明面板）
import { View, div } from 'gpui-kit';
import * as opmio from 'opmio';

export default class MindStructureBarPanel extends View {
  render() {
    const state = JSON.parse(opmio.getHostState() || '{}');
    const theme = JSON.parse(opmio.getTheme() || '{}');
    return div().p(16).child(`导图结构切换条：底部切换六种结构，全部折叠 / 展开 · 当前编辑器 ${state.editor || 'diagram'} · 缩放 ${state.zoomPercent ?? 100}% · 主题 ${theme.themeId || 'default'}`);
  }
}
