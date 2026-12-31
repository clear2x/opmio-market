// 画布缩放进度条 — opmio API v4 插件脚本入口
import { View, div } from 'gpui-kit';
import * as opmio from 'opmio';

export default class CanvasZoomSliderPanel extends View {
  render() {
    const state = JSON.parse(opmio.getHostState() || '{}');
    const theme = JSON.parse(opmio.getTheme() || '{}');
    const pct = state.zoomPercent ?? 100;
    return div()
      .p(16)
      .child(`画布缩放进度条 · 当前倍率 ${pct}% · 主题 ${theme.themeId || 'default'}`);
  }
}
