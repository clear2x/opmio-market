// 图表版面与编号助手 — opmio API v4 插件脚本入口
// 测算画布外接框与 16:9 / A4 适配、检测 1-10px 微对齐错位、并支持原子批量节点编号/去编号/修剪空白。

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
  success: 'accent',
  warn: 'accent',
  danger: 'destructive',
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

function textOf(v) {
  if (v == null) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'object') return textOf(v.text ?? v.plain ?? v.value ?? '');
  return String(v);
}

/** 全面评估画布外接框比例、细微错位、尺寸离散度与连线标签覆盖率。 */
export function auditDiagramLayout(nodes, edges) {
  const list = (Array.isArray(nodes) ? nodes : []).map((n) => ({
    id: Number(n?.id) || 0,
    text: textOf(n?.text),
    x: Number(n?.x) || 0,
    y: Number(n?.y) || 0,
    w: Math.max(0, Number(n?.w) || 0),
    h: Math.max(0, Number(n?.h) || 0),
  }));
  const wires = Array.isArray(edges) ? edges : [];
  if (list.length === 0) {
    return { bbox: null, aspectLabel: '空画布', stats: [], issues: [] };
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const sizeBuckets = new Set();

  for (const n of list) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + n.w);
    maxY = Math.max(maxY, n.y + n.h);
    sizeBuckets.add(`${Math.round(n.w / 10) * 10}×${Math.round(n.h / 10) * 10}`);
  }

  const width = Math.max(1, Math.round(maxX - minX));
  const height = Math.max(1, Math.round(maxY - minY));
  const ratio = width / height;
  let aspectLabel = `${ratio.toFixed(2)}:1`;
  if (ratio >= 1.55 && ratio <= 1.95) aspectLabel = `${ratio.toFixed(2)}:1（贴合 16:9 幻灯片）`;
  else if (ratio >= 0.65 && ratio <= 0.8) aspectLabel = `${ratio.toFixed(2)}:1（贴合 A4 竖排）`;
  else if (ratio > 2.4) aspectLabel = `${ratio.toFixed(2)}:1（偏宽扁，注意导出字号）`;
  else if (ratio < 0.5) aspectLabel = `${ratio.toFixed(2)}:1（偏瘦长，建议分栏）`;

  const nearMisaligned = [];
  for (let i = 0; i < list.length; i += 1) {
    for (let j = i + 1; j < list.length; j += 1) {
      const dx = Math.abs(list[i].x - list[j].x);
      const dy = Math.abs(list[i].y - list[j].y);
      if ((dx >= 1 && dx <= 10) || (dy >= 1 && dy <= 10)) {
        nearMisaligned.push({ a: list[i], b: list[j], dx: Math.round(dx), dy: Math.round(dy) });
      }
    }
  }

  const unlabeledEdges = wires.filter((e) => !textOf(e?.label).trim()).length;
  const dirtySpaceNodes = list.filter((n) => n.text !== n.text.trim() || /  +/.test(n.text)).length;

  const issues = [];
  if (nearMisaligned.length > 0) {
    const sample = nearMisaligned[0];
    const axis = sample.dx >= 1 && sample.dx <= 10 ? `左边缘相差 ${sample.dx}px` : `顶边缘相差 ${sample.dy}px`;
    issues.push({
      severity: 'warn',
      title: `存在 ${nearMisaligned.length} 对细微对齐偏差`,
      detail: `例如「${sample.a.text.trim() || '图形'}」与「${sample.b.text.trim() || '图形'}」${axis}，建议开启吸附微调对齐`,
    });
  }
  if (list.length >= 4 && sizeBuckets.size >= Math.ceil(list.length * 0.75)) {
    issues.push({
      severity: 'info',
      title: '图形尺寸规格较零散',
      detail: `${list.length} 个图形出现了 ${sizeBuckets.size} 种不同宽高规格，同类节点统一尺寸会让版面更精致`,
    });
  }
  if (dirtySpaceNodes > 0) {
    issues.push({
      severity: 'info',
      title: '图形文字含多余空格',
      detail: `${dirtySpaceNodes} 个节点文字包含首尾空白或连续多空格，可点击「清理空白」一键修整`,
    });
  }
  if (wires.length >= 4 && unlabeledEdges === wires.length) {
    issues.push({
      severity: 'info',
      title: '连线均未写标签',
      detail: `当前 ${wires.length} 条连线都没有文字说明，给关键分支补充条件或动词更易读懂`,
    });
  }

  return {
    bbox: { width, height, ratio },
    aspectLabel,
    stats: [
      { label: '外接画幅', value: `${width}×${height}` },
      { label: '宽高比', value: `${ratio.toFixed(2)}:1` },
      { label: '尺寸规格', value: `${sizeBuckets.size} 种` },
      { label: '微错位对', value: nearMisaligned.length },
    ],
    issues,
  };
}

/** 构造按阅读顺序给目标节点批量编号/去编号/清理空白的 ApplyOps 请求。 */
export function buildBatchTextOps(nodes, selectedIds, mode = 'number') {
  const selSet = new Set(Array.isArray(selectedIds) ? selectedIds.map(Number) : []);
  const targets = (Array.isArray(nodes) ? nodes : [])
    .filter((n) => selSet.size === 0 || selSet.has(Number(n.id)))
    .map((n) => ({ id: Number(n.id), x: Number(n.x) || 0, y: Number(n.y) || 0, text: textOf(n.text) }))
    .sort((a, b) => Math.round(a.y / 48) - Math.round(b.y / 48) || a.x - b.x);

  const ops = [];
  targets.forEach((node, idx) => {
    const cleaned = node.text.trim().replace(/[ \t]{2,}/g, ' ');
    const unnumbered = cleaned.replace(/^\d{1,3}[.、)\s]+\s*/, '');
    let next = cleaned;
    if (mode === 'number') {
      const prefix = `${String(idx + 1).padStart(2, '0')}. `;
      next = `${prefix}${unnumbered || '步骤'}`;
    } else if (mode === 'unnumber') {
      next = unnumbered;
    } else if (mode === 'trim') {
      next = cleaned;
    }
    if (next !== node.text) {
      ops.push({ SetText: { target: { Node: node.id }, text: next } });
    }
  });
  return { ApplyOps: { ops } };
}

export default class DiagramMetricsAuditPanel extends View {
  init() {
    this.status = '';
    for (const [key, reason] of [
      ['read_diagram', '读取当前画布节点坐标、尺寸与连线标签进行版面审计'],
      ['read_selection', '识别当前选中节点以执行局部批量编号'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  runBatchText(nodes, mode, label, cx) {
    try {
      if (!opmio.isGranted('set_text')) opmio.requestPermission('set_text', `批量${label}图形文字`);
      const selReply = parse(call('request', '"ReadSelection"'));
      const selectedIds = Array.isArray(selReply.Selection?.nodes) ? selReply.Selection.nodes : [];
      const req = buildBatchTextOps(nodes, selectedIds, mode);
      if (req.ApplyOps.ops.length === 0) {
        this.status = '没有需要改动的节点文字。';
        cx.notify();
        return;
      }
      const res = parse(call('request', JSON.stringify(req)));
      if (res.OpsApplied) {
        const scope = selectedIds.length > 0 ? `选中的 ${selectedIds.length} 个图形` : '全部图形';
        this.status = `已对${scope}完成「${label}」（更新 ${res.OpsApplied.count} 处，支持 ⌘Z 撤销）`;
        call('notify', `已完成${label}`, 'info');
      } else {
        this.status = '操作未执行：请确认已授予「改写文字」权限';
      }
    } catch (_) {
      this.status = '批量文字操作失败';
    }
    cx.notify();
  }

  copyReport(audit, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制版面审计摘要到剪贴板');
      const lines = [
        '【opmio 图表版面审计报告】',
        `画幅适配：${audit.aspectLabel}`,
        audit.stats.map((s) => `${s.label}：${s.value}`).join(' ｜ '),
        ...(audit.issues.length === 0 ? ['结论：版面规整，未发现明显错位或规格问题。'] : audit.issues.map((i) => `- ${i.title}：${i.detail}`)),
      ];
      const res = parse(call('writeClipboard', lines.join('\n')));
      this.status = res.ok ? '已复制审计报告到剪贴板' : '请先允许剪贴板权限';
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const reply = parse(call('getDiagram'));
    const nodes = reply.ok && Array.isArray(reply.data?.nodes) ? reply.data.nodes : [];
    const edges = reply.ok && Array.isArray(reply.data?.edges) ? reply.data.edges : [];
    const audit = reply.ok ? auditDiagramLayout(nodes, edges) : null;

    const btn = (id, label, onClick, primary = false) =>
      div()
        .id(id)
        .px(9)
        .py(4)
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

    const header = h_flex()
      .items_center()
      .justify_between()
      .child(div().text_size(14).font_weight(600).child('图表版面与编号助手'))
      .child(btn('refresh', '重新分析', (cx) => cx.notify()));

    const batchBar = reply.ok
      ? h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('num', '一键顺序编号', (cx) => this.runBatchText(nodes, 'number', '顺序编号', cx), true))
          .child(btn('unnum', '移除编号', (cx) => this.runBatchText(nodes, 'unnumber', '移除编号', cx)))
          .child(btn('trim', '清理空白', (cx) => this.runBatchText(nodes, 'trim', '清理空白', cx)))
          .child(btn('cp', '复制报告', (cx) => audit && this.copyReport(audit, cx)))
      : div().text_size(12).text_color(c('muted')).child('请先打开图表画布并允许「读取文档内容」权限。');

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(batchBar);

    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));

    if (audit && audit.bbox) {
      root.child(
        v_flex()
          .gap(6)
          .p(10)
          .rounded(8)
          .bg(c('surface2'))
          .border_1()
          .border_color(c('border'))
          .child(div().text_size(12).font_weight(600).child(`画幅评估：${audit.aspectLabel}`))
          .child(
            h_flex()
              .gap(10)
              .flex_wrap()
              .children(
                audit.stats.map((s) =>
                  h_flex()
                    .gap(4)
                    .child(div().text_size(12).text_color(c('muted')).child(s.label))
                    .child(div().text_size(12).font_weight(600).child(String(s.value))),
                ),
              ),
          ),
      );

      if (audit.issues.length === 0) {
        root.child(
          div()
            .p(10)
            .rounded(8)
            .bg(c('surface2'))
            .text_size(12)
            .text_color(c('success'))
            .child('版面规整：未检出微对齐错位或多余空白，可直接导出汇报！'),
        );
      } else {
        for (const issue of audit.issues) {
          root.child(
            v_flex()
              .gap(2)
              .p(10)
              .rounded(8)
              .bg(c('surface2'))
              .border_1()
              .border_color(c('border'))
              .child(div().text_size(13).font_weight(600).text_color(issue.severity === 'warn' ? c('warn') : c('foreground')).child(issue.title))
              .child(div().text_size(12).text_color(c('muted')).child(issue.detail)),
          );
        }
      }
    }
    return root;
  }
}
