// 画布转文档大纲 — opmio API v4 插件脚本入口
// 自动按空间坐标将画布图形分组排序，输出结构化 Markdown 大纲、节点表、SOP 待办清单或 CSV。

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

const FORMATS = [
  { id: 'outline', label: '分层大纲' },
  { id: 'table', label: '节点表格' },
  { id: 'checklist', label: 'SOP 清单' },
  { id: 'csv', label: 'CSV 表格' },
];

const DIRECTIONS = [
  { id: 'tb', label: '从上到下分层' },
  { id: 'lr', label: '从左到右分阶段' },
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

export function textOf(value) {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') return textOf(value.text ?? value.plain ?? value.value ?? '');
  return String(value);
}

function cleanLine(text) {
  return textOf(text).replace(/\r?\n/g, ' / ').replace(/\s+/g, ' ').trim() || '（未命名图形）';
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** 将画布节点按主轴聚合成行（tb）或列（lr），每层内按次轴升序排列。 */
export function groupDiagramLayers(nodes, direction = 'tb', tolerance = 56) {
  const normalized = (Array.isArray(nodes) ? nodes : []).map((n, index) => {
    const x = Number(n?.x) || 0;
    const y = Number(n?.y) || 0;
    const w = Math.max(1, Number(n?.w) || 0);
    const h = Math.max(1, Number(n?.h) || 0);
    return {
      id: n?.id ?? index + 1,
      text: cleanLine(n?.text),
      x: Math.round(x),
      y: Math.round(y),
      w: Math.round(w),
      h: Math.round(h),
      cx: x + w / 2,
      cy: y + h / 2,
    };
  });

  const primary = direction === 'lr' ? (item) => item.cx : (item) => item.cy;
  const secondary = direction === 'lr' ? (item) => item.cy : (item) => item.cx;
  const sorted = normalized.slice().sort((a, b) => primary(a) - primary(b) || secondary(a) - secondary(b));

  const layers = [];
  for (const item of sorted) {
    const last = layers[layers.length - 1];
    if (last && Math.abs(primary(item) - last.anchor) <= tolerance) {
      last.items.push(item);
      last.anchor = (last.anchor * (last.items.length - 1) + primary(item)) / last.items.length;
    } else {
      layers.push({ anchor: primary(item), items: [item] });
    }
  }
  for (const layer of layers) {
    layer.items.sort((a, b) => secondary(a) - secondary(b));
  }
  return layers;
}

/** 将画布节点与连线转为指定格式文本（纯函数，便于单测）。 */
export function convertDiagramToText(nodes, edges, format = 'outline', direction = 'tb') {
  const layers = groupDiagramLayers(nodes, direction);
  const flat = layers.flatMap((layer) => layer.items);
  const edgeLabels = (Array.isArray(edges) ? edges : [])
    .map((e) => textOf(e?.label).trim())
    .filter(Boolean);

  if (flat.length === 0) {
    return '# 画布文档说明\n\n> 当前画布尚无图形节点。\n';
  }

  if (format === 'csv') {
    const rows = ['序号,分组,图形文字,X,Y,宽,高'];
    let seq = 0;
    layers.forEach((layer, idx) => {
      for (const item of layer.items) {
        seq += 1;
        rows.push([
          seq,
          direction === 'lr' ? `阶段 ${idx + 1}` : `第 ${idx + 1} 层`,
          csvCell(item.text),
          item.x,
          item.y,
          item.w,
          item.h,
        ].join(','));
      }
    });
    return `${rows.join('\n')}\n`;
  }

  if (format === 'table') {
    const lines = [
      '# 画布节点清单',
      '',
      `> 共 **${flat.length}** 个图形，**${Array.isArray(edges) ? edges.length : 0}** 条连线。`,
      '',
      '| 序号 | 分组 | 内容 | 尺寸 (W×H) | 坐标 (X, Y) |',
      '| --- | --- | --- | --- | --- |',
    ];
    let seq = 0;
    layers.forEach((layer, idx) => {
      const groupName = direction === 'lr' ? `阶段 ${idx + 1}` : `第 ${idx + 1} 层`;
      for (const item of layer.items) {
        seq += 1;
        const safeText = item.text.replaceAll('|', '\\|');
        lines.push(`| ${seq} | ${groupName} | ${safeText} | ${item.w}×${item.h} | (${item.x}, ${item.y}) |`);
      }
    });
    if (edgeLabels.length > 0) {
      lines.push('', '## 连线标签汇总', '');
      edgeLabels.forEach((label, idx) => lines.push(`${idx + 1}. ${label}`));
    }
    return `${lines.join('\n')}\n`;
  }

  if (format === 'checklist') {
    const lines = ['# 流程执行核对单（由画布生成）', ''];
    layers.forEach((layer, idx) => {
      const title = direction === 'lr' ? `阶段 ${idx + 1}` : `步骤组 ${idx + 1}`;
      lines.push(`## ${title}`, '');
      for (const item of layer.items) {
        lines.push(`- [ ] ${item.text}`);
      }
      lines.push('');
    });
    if (edgeLabels.length > 0) {
      lines.push('## 分支与流转条件', '');
      for (const label of edgeLabels) lines.push(`- 关注条件：${label}`);
      lines.push('');
    }
    return lines.join('\n');
  }

  // outline (default)
  const lines = [
    '# 画布结构说明文档',
    '',
    `> 由 opmio 画布自动整理：共 **${flat.length}** 个核心节点、**${Array.isArray(edges) ? edges.length : 0}** 条关系连线，划分为 **${layers.length}** 个逻辑层级。`,
    '',
  ];
  layers.forEach((layer, idx) => {
    const heading = direction === 'lr' ? `阶段 ${idx + 1}` : `层级 ${idx + 1}`;
    lines.push(`## ${heading}`, '');
    for (const item of layer.items) {
      lines.push(`- **${item.text}**`);
    }
    lines.push('');
  });
  if (edgeLabels.length > 0) {
    lines.push('## 关键流转与条件标注', '');
    for (const label of edgeLabels) lines.push(`- ${label}`);
    lines.push('');
  }
  return lines.join('\n');
}

export default class DiagramToMarkdownPanel extends View {
  init() {
    this.format = 'outline';
    this.direction = 'tb';
    this.status = '';

    for (const [key, reason] of [
      ['read_diagram', '读取当前画布的图形与连线用于生成文档大纲'],
      ['clipboard', '一键复制生成的 Markdown 或 CSV 文本'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  copyOutput(output, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制生成的文档文本到剪贴板');
      const res = parse(call('writeClipboard', output));
      this.status = res.ok ? '已复制到剪贴板，可直接粘贴使用。' : '复制失败：请先授予剪贴板权限。';
      if (res.ok) call('notify', '已复制画布文档大纲', 'info');
    } catch (_) {
      this.status = '复制失败';
    }
    cx.notify();
  }

  insertToMarkdown(output, cx) {
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将生成的说明追加到当前 Markdown 文档');
      const res = parse(call('insertMarkdown', `\n${output}\n`));
      this.status = res.ok ? '已追加到当前 Markdown 文档！' : (res.error || '请先打开一篇 Markdown 文档并授予写入权限');
      if (res.ok) call('notify', '已插入当前 Markdown', 'info');
    } catch (_) {
      this.status = '插入 Markdown 失败';
    }
    cx.notify();
  }

  async exportFile(output, cx) {
    try {
      if (!opmio.isGranted('write_files')) opmio.requestPermission('write_files', '将转换结果保存到插件 data/exports/ 目录');
      await call('fsMkdir', 'exports');
      const ext = this.format === 'csv' ? 'csv' : 'md';
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const file = `exports/diagram-${this.format}-${stamp}.${ext}`;
      const res = parse(await call('fsWriteText', file, output));
      this.status = res.ok ? `已导出到插件数据目录：${file}` : (res.error || '导出失败：请允许写入本地文件权限');
      if (res.ok) call('notify', `已导出 ${file}`, 'info');
    } catch (_) {
      this.status = '本地导出失败';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const reply = parse(call('getDiagram'));
    const nodes = reply.ok && Array.isArray(reply.data?.nodes) ? reply.data.nodes : [];
    const edges = reply.ok && Array.isArray(reply.data?.edges) ? reply.data.edges : [];
    const output = reply.ok ? convertDiagramToText(nodes, edges, this.format, this.direction) : '';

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
      .child(div().text_size(14).font_weight(600).child('画布转文档大纲'))
      .child(div().text_size(12).text_color(c('muted')).child(reply.ok ? `${nodes.length} 图形 · ${edges.length} 连线` : '未读取画布'));

    const formatRow = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        FORMATS.map((item) =>
          btn(`fmt-${item.id}`, item.label, (cx) => {
            this.format = item.id;
            cx.notify();
          }, this.format === item.id),
        ),
      );

    const dirRow = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        DIRECTIONS.map((item) =>
          btn(`dir-${item.id}`, item.label, (cx) => {
            this.direction = item.id;
            cx.notify();
          }, this.direction === item.id),
        ),
      );

    const actions = reply.ok
      ? h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('copy', '复制结果', (cx) => this.copyOutput(output, cx), true))
          .child(btn('insert-md', '插入 Markdown', (cx) => this.insertToMarkdown(output, cx)))
          .child(btn('export', '导出本地文件', (cx) => this.exportFile(output, cx)))
          .child(btn('refresh', '刷新', (cx) => cx.notify()))
      : div().text_size(12).text_color(c('muted')).child('请先打开一张图表画布并允许「读取文档内容」权限。');

    const preview = v_flex()
      .gap(6)
      .p(10)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'))
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('实时预览（前 18 行）'))
      .child(
        div()
          .text_size(12)
          .line_height(1.55)
          .child(output ? output.split('\n').slice(0, 18).join('\n') : '暂无内容'),
      );

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(formatRow)
      .child(dirRow)
      .child(actions);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(preview);
  }
}
