// 文本大纲一键生图 — opmio API v4 插件脚本入口
// 自动解析箭头流语法（A -> B / A --label--> B）、Markdown 标题树与列表步骤，原子生成画布图表。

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

const PALETTE = [
  { fill: { r: 0.91, g: 0.95, b: 1.0, a: 1 }, stroke: { r: 0.15, g: 0.39, b: 0.92, a: 1 } },
  { fill: { r: 0.91, g: 0.98, b: 0.94, a: 1 }, stroke: { r: 0.06, g: 0.58, b: 0.38, a: 1 } },
  { fill: { r: 0.96, g: 0.93, b: 1.0, a: 1 }, stroke: { r: 0.49, g: 0.23, b: 0.93, a: 1 } },
  { fill: { r: 1.0, g: 0.96, b: 0.88, a: 1 }, stroke: { r: 0.85, g: 0.47, b: 0.02, a: 1 } },
  { fill: { r: 0.89, g: 0.97, b: 0.99, a: 1 }, stroke: { r: 0.03, g: 0.57, b: 0.70, a: 1 } },
];

const LAYOUTS = [
  { id: 'lr', label: '横向流程' },
  { id: 'tb', label: '纵向流程' },
  { id: 'tree', label: '分层树状' },
];

const SAMPLE_FLOW = '客户端 -> API 网关 --JWT 鉴权--> 订单服务 -> 库存服务\n订单服务 --异步事件--> 消息队列 -> 通知服务';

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

/** 解析任意文本（箭头语法 / Markdown 标题树 / 步骤列表）为 { nodes, edges, mode }。 */
export function parseTextToGraph(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.replace(/\t/g, '  '))
    .filter((l) => l.trim() !== '' && !/^\s*```/.test(l));

  const arrowLines = lines.filter((l) => /(?:--|->|=>|→)/.test(l));
  if (arrowLines.length > 0) {
    const nodeMap = new Map();
    const nodes = [];
    const edges = [];
    const ensure = (rawLabel) => {
      const text = rawLabel.trim();
      if (!text) return null;
      if (nodeMap.has(text)) return nodeMap.get(text);
      const key = `n${nodes.length + 1}`;
      const node = { key, text, depth: 0 };
      nodeMap.set(text, node);
      nodes.push(node);
      return node;
    };

    for (const line of arrowLines) {
      const clean = line.replace(/^\s*[-*+\d.)]+\s*/, '').trim();
      // 支持：A --标签--> B 或 A -> B -> C 或 A → B
      const parts = clean.split(/\s*(?:--([^->]+?)-->|->|=>|→)\s*/);
      // split with capture group produces [node0, label0OrUndef, node1, label1OrUndef, node2, ...]
      for (let i = 0; i + 2 < parts.length; i += 2) {
        const from = ensure(parts[i]);
        const label = parts[i + 1] ? parts[i + 1].trim() : null;
        const to = ensure(parts[i + 2]);
        if (from && to && from.key !== to.key) {
          edges.push({ from: from.key, to: to.key, label: label || null });
        }
      }
    }

    // 计算拓扑层级（BFS）
    const inDeg = new Map(nodes.map((n) => [n.key, 0]));
    const adj = new Map(nodes.map((n) => [n.key, []]));
    for (const e of edges) {
      inDeg.set(e.to, (inDeg.get(e.to) || 0) + 1);
      adj.get(e.from)?.push(e.to);
    }
    const queue = nodes.filter((n) => (inDeg.get(n.key) || 0) === 0);
    if (queue.length === 0 && nodes.length > 0) queue.push(nodes[0]);
    const visited = new Set(queue.map((n) => n.key));
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const nextKey of adj.get(cur.key) || []) {
        const nextNode = nodes.find((n) => n.key === nextKey);
        if (!nextNode) continue;
        nextNode.depth = Math.max(nextNode.depth, cur.depth + 1);
        if (!visited.has(nextKey)) {
          visited.add(nextKey);
          queue.push(nextNode);
        }
      }
    }
    return { nodes: nodes.slice(0, 32), edges: edges.slice(0, 48), detected: '箭头关系流' };
  }

  // 解析 Markdown 标题树
  const headings = lines
    .map((l) => /^(#{1,4})\s+(.+)$/.exec(l.trim()))
    .filter(Boolean);
  if (headings.length >= 2) {
    const nodes = [];
    const edges = [];
    const stack = [];
    for (const h of headings.slice(0, 28)) {
      const depth = h[1].length - 1;
      const node = { key: `h${nodes.length + 1}`, text: h[2].trim(), depth };
      nodes.push(node);
      while (stack.length > 0 && stack[stack.length - 1].depth >= depth) stack.pop();
      if (stack.length > 0) edges.push({ from: stack[stack.length - 1].key, to: node.key, label: null });
      stack.push(node);
    }
    return { nodes, edges, detected: 'Markdown 标题树' };
  }

  // 退化为列表/按行顺序步骤链
  const steps = lines
    .map((l) => l.replace(/^\s*(?:[-*+]|\d+[.)])\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 20);
  const nodes = steps.map((text, idx) => ({ key: `s${idx + 1}`, text, depth: idx }));
  const edges = [];
  for (let i = 0; i + 1 < nodes.length; i += 1) {
    edges.push({ from: nodes[i].key, to: nodes[i + 1].key, label: null });
  }
  return { nodes, edges, detected: '顺序步骤列表' };
}

/** 将解析出的图按指定方向排版并转为 ApplyOps 请求。 */
export function buildDiagramOpsFromGraph(graph, layout = 'lr') {
  const nodes = Array.isArray(graph?.nodes) ? graph.nodes : [];
  const edges = Array.isArray(graph?.edges) ? graph.edges : [];
  if (nodes.length === 0) return { ApplyOps: { ops: [] } };

  const buckets = new Map();
  for (const n of nodes) {
    const d = Number(n.depth) || 0;
    if (!buckets.has(d)) buckets.set(d, []);
    buckets.get(d).push(n);
  }
  const depths = [...buckets.keys()].sort((a, b) => a - b);

  const ops = [];
  const W = 168;
  const H = 58;
  for (const d of depths) {
    const group = buckets.get(d);
    const tone = PALETTE[d % PALETTE.length];
    group.forEach((node, idx) => {
      let x = 60;
      let y = 60;
      if (layout === 'lr') {
        x = 60 + d * 228;
        y = 60 + idx * 96;
      } else if (layout === 'tb') {
        x = 60 + idx * 204;
        y = 60 + d * 104;
      } else {
        // tree: horizontally centered per level
        const span = group.length * 200;
        x = 420 - span / 2 + idx * 200;
        y = 50 + d * 114;
      }
      ops.push({
        AddNode: {
          key: node.key,
          text: node.text.slice(0, 60),
          rect: { x: Math.round(x), y: Math.round(y), w: W, h: H },
          shape: { rounded_rectangle: { radius: 10 } },
          fill: tone.fill,
          stroke: { color: tone.stroke, width: 1.8 },
        },
      });
    });
  }

  for (const e of edges) {
    ops.push({
      AddEdge: {
        from_key: e.from,
        to_key: e.to,
        label: e.label || null,
        arrow: 'classic',
      },
    });
  }
  return { ApplyOps: { ops } };
}

export default class TextToDiagramPanel extends View {
  init() {
    this.source = 'clipboard';
    this.layout = 'lr';
    this.status = '';
    for (const [key, reason] of [
      ['clipboard', '读取剪贴板中的流程语法或大纲一键生成画布图表'],
      ['read_markdown', '读取当前 Markdown 文档大纲一键生成画布图表'],
      ['add_nodes', '把解析出的节点添加到当前画布'],
      ['add_edges', '把解析出的关系自动连接成带标签的连线'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  readSourceText() {
    if (this.source === 'markdown') {
      const r = parse(call('getMarkdown'));
      return r.ok ? String(r.data || '') : '';
    }
    if (this.source === 'sample') return SAMPLE_FLOW;
    const r = parse(call('readClipboard'));
    return r.ok ? String(r.data || '') : '';
  }

  generate(graph, cx) {
    if (!graph || graph.nodes.length === 0) {
      this.status = '未解析到有效节点：请先复制如「A -> B -> C」的文本，或切换到「内置示例」体验。';
      cx.notify();
      return;
    }
    for (const perm of ['add_nodes', 'add_edges']) {
      try {
        if (!opmio.isGranted(perm)) opmio.requestPermission(perm, '在画布原子生成解析出的图形与连线');
      } catch (_) {}
    }
    const req = buildDiagramOpsFromGraph(graph, this.layout);
    const res = parse(call('request', JSON.stringify(req)));
    if (res.OpsApplied) {
      this.status = `已生成 ${graph.nodes.length} 个图形与 ${graph.edges.length} 条连线（支持 ⌘Z 一步撤销）！`;
      call('notify', `文本生图完成：${graph.nodes.length} 个节点`, 'info');
    } else {
      this.status = '请先切换到「图表画布」并授予建点与连线权限后重试';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const raw = this.readSourceText();
    const graph = parseTextToGraph(raw);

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

    const srcRow = h_flex()
      .gap(6)
      .flex_wrap()
      .child(btn('src-clip', '读剪贴板', (cx) => { this.source = 'clipboard'; cx.notify(); }, this.source === 'clipboard'))
      .child(btn('src-md', '读当前 Markdown', (cx) => { this.source = 'markdown'; cx.notify(); }, this.source === 'markdown'))
      .child(btn('src-sample', '内置示例', (cx) => { this.source = 'sample'; cx.notify(); }, this.source === 'sample'));

    const layoutRow = h_flex()
      .gap(6)
      .flex_wrap()
      .children(LAYOUTS.map((l) => btn(`ly-${l.id}`, l.label, (cx) => { this.layout = l.id; cx.notify(); }, this.layout === l.id)));

    const preview = v_flex()
      .gap(6)
      .p(10)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'))
      .child(
        div()
          .text_size(12)
          .font_weight(600)
          .text_color(c('muted'))
          .child(`识别模式：${graph.detected} · ${graph.nodes.length} 节点 · ${graph.edges.length} 连线`),
      )
      .child(
        div()
          .text_size(12)
          .line_height(1.5)
          .child(
            graph.nodes.length > 0
              ? graph.nodes.slice(0, 10).map((n) => `• ${n.text}`).join('\n')
              : '提示：复制任意「A -> B --标签--> C」或大纲列表后点「立即生图」。',
          ),
      );

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(div().text_size(14).font_weight(600).child('文本大纲一键生图'))
      .child(srcRow)
      .child(layoutRow)
      .child(
        h_flex()
          .gap(8)
          .child(btn('gen', '一键生成到画布', (cx) => this.generate(graph, cx), true))
          .child(btn('reparse', '重新读取', (cx) => cx.notify())),
      );
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(preview);
  }
}
