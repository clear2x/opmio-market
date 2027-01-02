// 图例与状态徽章工坊 — opmio API v4 插件脚本入口
// 一键向画布插入语义状态胶囊、架构分层横幅、调用链路图例与便签注释卡。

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

export const STATUS_BADGES = [
  { id: 'p0', label: 'P0 紧急', fill: { r: 0.996, g: 0.886, b: 0.886, a: 1 }, stroke: { r: 0.863, g: 0.149, b: 0.149, a: 1 } },
  { id: 'wip', label: '进行中', fill: { r: 0.859, g: 0.918, b: 0.996, a: 1 }, stroke: { r: 0.145, g: 0.388, b: 0.922, a: 1 } },
  { id: 'done', label: '已完成', fill: { r: 0.863, g: 0.988, b: 0.906, a: 1 }, stroke: { r: 0.086, g: 0.639, b: 0.290, a: 1 } },
  { id: 'blocked', label: '已阻塞', fill: { r: 1.0, g: 0.929, b: 0.835, a: 1 }, stroke: { r: 0.918, g: 0.345, b: 0.047, a: 1 } },
  { id: 'review', label: '待评审', fill: { r: 0.953, g: 0.910, b: 1.0, a: 1 }, stroke: { r: 0.486, g: 0.227, b: 0.929, a: 1 } },
  { id: 'critical', label: '核心链路', fill: { r: 0.996, g: 0.953, b: 0.780, a: 1 }, stroke: { r: 0.706, g: 0.325, b: 0.035, a: 1 } },
  { id: 'external', label: '外部依赖', fill: { r: 0.812, g: 0.980, b: 0.996, a: 1 }, stroke: { r: 0.031, g: 0.569, b: 0.698, a: 1 } },
  { id: 'deprecated', label: '已废弃', fill: { r: 0.945, g: 0.961, b: 0.976, a: 1 }, stroke: { r: 0.392, g: 0.455, b: 0.545, a: 1 } },
];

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

export function buildSingleBadgeOps(badge, offsetIndex = 0) {
  return {
    ApplyOps: {
      ops: [
        {
          AddNode: {
            key: `badge-${badge.id}`,
            text: badge.label,
            rect: { x: 80 + (offsetIndex % 4) * 124, y: 60 + Math.floor(offsetIndex / 4) * 52, w: 108, h: 36 },
            shape: 'pill',
            fill: badge.fill,
            stroke: { color: badge.stroke, width: 1.8 },
          },
        },
      ],
    },
  };
}

export function buildStatusLegendSetOps() {
  const picks = STATUS_BADGES.slice(0, 5);
  return {
    ApplyOps: {
      ops: [
        {
          AddNode: {
            key: 'lg-title',
            text: '图例 · 状态标识',
            rect: { x: 40, y: 24, w: 136, h: 36 },
            shape: { rounded_rectangle: { radius: 8 } },
            fill: { r: 0.96, g: 0.97, b: 0.98, a: 1 },
            stroke: { color: { r: 0.45, g: 0.52, b: 0.62, a: 1 }, width: 1.5 },
          },
        },
        ...picks.map((b, idx) => ({
          AddNode: {
            key: `lg-${b.id}`,
            text: b.label,
            rect: { x: 192 + idx * 116, y: 24, w: 104, h: 36 },
            shape: 'pill',
            fill: b.fill,
            stroke: { color: b.stroke, width: 1.8 },
          },
        })),
      ],
    },
  };
}

export function buildArchLayersOps() {
  const layers = [
    { key: 'l-client', text: '01 · 接入与终端层（Web / App / 开放 API）', fill: { r: 0.93, g: 0.96, b: 1.0, a: 1 }, stroke: { r: 0.15, g: 0.39, b: 0.92, a: 1 } },
    { key: 'l-gw', text: '02 · 网关与鉴权层（CDN / WAF / API Gateway）', fill: { r: 0.95, g: 0.92, b: 1.0, a: 1 }, stroke: { r: 0.49, g: 0.23, b: 0.93, a: 1 } },
    { key: 'l-svc', text: '03 · 核心业务服务层（微服务 / 规则引擎 / 工作流）', fill: { r: 0.93, g: 0.99, b: 0.95, a: 1 }, stroke: { r: 0.06, g: 0.58, b: 0.38, a: 1 } },
    { key: 'l-data', text: '04 · 数据与消息基座（DB / Redis / Kafka / 对象存储）', fill: { r: 1.0, g: 0.96, b: 0.90, a: 1 }, stroke: { r: 0.85, g: 0.47, b: 0.02, a: 1 } },
  ];
  return {
    ApplyOps: {
      ops: layers.map((layer, idx) => ({
        AddNode: {
          key: layer.key,
          text: layer.text,
          rect: { x: 40, y: 40 + idx * 110, w: 680, h: 84 },
          shape: { rounded_rectangle: { radius: 10 } },
          fill: layer.fill,
          stroke: { color: layer.stroke, width: 1.6 },
        },
      })),
    },
  };
}

export function buildFlowLegendOps() {
  return {
    ApplyOps: {
      ops: [
        { AddNode: { key: 'a1', text: '调用方', rect: { x: 40, y: 40, w: 96, h: 38 }, shape: { rounded_rectangle: { radius: 8 } }, fill: { r: 0.93, g: 0.96, b: 1.0, a: 1 }, stroke: { color: { r: 0.15, g: 0.39, b: 0.92, a: 1 }, width: 1.5 } } },
        { AddNode: { key: 'a2', text: '同步服务', rect: { x: 240, y: 40, w: 104, h: 38 }, shape: { rounded_rectangle: { radius: 8 } }, fill: { r: 0.93, g: 0.99, b: 0.95, a: 1 }, stroke: { color: { r: 0.06, g: 0.58, b: 0.38, a: 1 }, width: 1.5 } } },
        { AddNode: { key: 'a3', text: '异步队列', rect: { x: 448, y: 40, w: 104, h: 38 }, shape: 'cylinder', fill: { r: 1.0, g: 0.96, b: 0.88, a: 1 }, stroke: { color: { r: 0.85, g: 0.47, b: 0.02, a: 1 }, width: 1.5 } } },
        { AddEdge: { from_key: 'a1', to_key: 'a2', label: 'RPC / HTTP', arrow: 'classic' } },
        { AddEdge: { from_key: 'a2', to_key: 'a3', label: 'MQ 异步事件', arrow: 'open' } },
      ],
    },
  };
}

export default class DiagramLegendBadgesPanel extends View {
  init() {
    this.count = 0;
    this.status = '';
    for (const [key, reason] of [
      ['add_nodes', '在画布插入状态徽章、架构分层横幅与图例图形'],
      ['add_edges', '插入调用链路图例时连接示例箭头'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  emitOps(ops, label, cx) {
    try {
      if (!opmio.isGranted('add_nodes')) opmio.requestPermission('add_nodes', `在画布插入${label}`);
      const res = parse(call('request', JSON.stringify(ops)));
      if (res.OpsApplied) {
        this.count += 1;
        this.status = `已插入「${label}」（支持 ⌘Z 撤销）`;
        call('notify', `已插入${label}`, 'info');
      } else {
        this.status = '请先切换到「图表画布」并允许建点/连线权限';
      }
    } catch (_) {
      this.status = '插入失败';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;

    const btn = (id, label, onClick, primary = false) =>
      div()
        .id(id)
        .px(9)
        .py(5)
        .rounded(6)
        .cursor_pointer()
        .bg(primary ? c('accent') : c('surface2'))
        .border_1()
        .border_color(primary ? c('accent') : c('border'))
        .text_size(12)
        .font_weight(primary ? 600 : 400)
        .text_color(primary ? c('surface') : c('foreground'))
        .on_click((_, cx) => onClick(cx))
        .child(label);

    const root = v_flex()
      .size_full()
      .gap(12)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(div().text_size(14).font_weight(600).child('图例与状态徽章工坊'));

    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));

    root.child(
      v_flex()
        .gap(6)
        .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('单击插入语义状态胶囊'))
        .child(
          h_flex()
            .gap(6)
            .flex_wrap()
            .children(
              STATUS_BADGES.map((b) =>
                btn(`b-${b.id}`, b.label, (cx) => this.emitOps(buildSingleBadgeOps(b, this.count), `徽章「${b.label}」`, cx)),
              ),
            ),
        ),
    );

    root.child(
      v_flex()
        .gap(6)
        .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('成套图例与分层底框'))
        .child(btn('set-status', '插入完整状态图例条（5 枚）', (cx) => this.emitOps(buildStatusLegendSetOps(), '状态图例条', cx), true))
        .child(btn('set-layers', '插入四层架构分层底框', (cx) => this.emitOps(buildArchLayersOps(), '四层架构底框', cx)))
        .child(btn('set-flow', '插入同步 / 异步调用链路图例', (cx) => this.emitOps(buildFlowLegendOps(), '调用链路图例', cx))),
    );

    return root;
  }
}
