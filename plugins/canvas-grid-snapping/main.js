// 画布网格与对齐快控 — 配套状态说明与快捷面板
import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const FALLBACK = {
  surface: 'surface',
  surface2: 'surface',
  foreground: 'foreground',
  muted: 'muted_foreground',
  border: 'border',
  accent: 'accent',
};

function parse(raw) {
  try {
    return JSON.parse(raw || '{}') || {};
  } catch (_) {
    return {};
  }
}

function call(name, ...args) {
  try {
    const fn = opmio[name];
    return typeof fn === 'function' ? fn(...args) : '';
  } catch (_) {
    return '';
  }
}

export function summarizeCanvasState(state) {
  const s = state || {};
  return {
    zoomPct: Number(s.zoomPercent) || 100,
    nodes: Number(s.nodeCount) || 0,
    edges: Number(s.edgeCount) || 0,
    selected: Number(s.selectionCount) || 0,
    grid: Boolean(s.gridShown),
    snap: Boolean(s.snapOn),
  };
}

export default class CanvasGridPanel extends View {
  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const summary = summarizeCanvasState(parse(call('getHostState')));

    const btn = (id, label, action, active = false) =>
      div()
        .id(id)
        .px(10)
        .py(5)
        .rounded(6)
        .cursor_pointer()
        .bg(active ? c('accent') : c('surface2'))
        .border_1()
        .border_color(active ? c('accent') : c('border'))
        .text_size(12)
        .text_color(active ? c('surface') : c('foreground'))
        .on_click((_, cx) => {
          call('dispatchAction', JSON.stringify(action));
          cx.notify();
        })
        .child(label);

    return v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(div().text_size(14).font_weight(600).child('画布网格与对齐快控'))
      .child(
        div()
          .text_size(12)
          .text_color(c('muted'))
          .child(`缩放 ${summary.zoomPct}% · ${summary.nodes} 图形 · ${summary.edges} 连线 · 选中 ${summary.selected}`),
      )
      .child(
        h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('t-grid', summary.grid ? '网格：开' : '网格：关', { type: 'toggle_grid' }, summary.grid))
          .child(btn('t-snap', summary.snap ? '吸附：开' : '吸附：关', { type: 'toggle_snap' }, summary.snap))
          .child(btn('t-layout', '一键自动布局', { type: 'one_click_layout' }))
          .child(btn('t-fit', '适应画布', { type: 'fit_view' })),
      )
      .child(div().text_size(12).text_color(c('muted')).child('提示：右键画布顶部快控条可将其移动到任意插槽。'));
  }
}
