// 文档组件与图示速插 — opmio API v4 插件脚本入口
// 分类提供提示卡、结构化表格、LaTeX 公式与 opmio 原生可视化代码块，一键插入或复制。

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

export const SNIPPET_GROUPS = [
  {
    id: 'callouts',
    label: '提示卡片',
    items: [
      { id: 'note', title: 'NOTE 背景说明卡', body: '\n> [!NOTE]\n> 补充背景信息、设计上下文或名词解释。\n' },
      { id: 'tip', title: 'TIP 最佳实践卡', body: '\n> [!TIP]\n> 推荐做法或能显著提升效率的技巧。\n' },
      { id: 'important', title: 'IMPORTANT 关键约束', body: '\n> [!IMPORTANT]\n> 必须满足的前置条件、权限要求或核心原则。\n' },
      { id: 'warning', title: 'WARNING 风险警告', body: '\n> [!WARNING]\n> 潜在兼容性问题、性能瓶颈或易踩坑提示。\n' },
      { id: 'caution', title: 'CAUTION 高危警示', body: '\n> [!CAUTION]\n> 不可逆操作、数据清理或安全红线警告。\n' },
    ],
  },
  {
    id: 'tables',
    label: '工程表格',
    items: [
      {
        id: 'compare',
        title: '方案多维对比矩阵',
        body: '\n| 评估维度 | 方案 A（推荐） | 方案 B | 方案 C |\n| --- | --- | --- | --- |\n| 研发成本 | 低（2 人日） | 中（5 人日） | 高（10 人日） |\n| 性能表现 | P99 < 30ms | P99 < 80ms | P99 < 15ms |\n| 可维护性 | 高 | 中 | 较低 |\n| 风险等级 | 低 | 中 | 高 |\n',
      },
      {
        id: 'api',
        title: 'REST API 接口规格表',
        body: '\n### `POST /api/v1/resource`\n\n| 参数名 | 位置 | 类型 | 必填 | 说明 |\n| --- | --- | --- | --- | --- |\n| `id` | body | `string` | 是 | 唯一业务标识 |\n| `limit` | query | `integer` | 否 | 分页条数，默认 20 |\n',
      },
      {
        id: 'adr',
        title: 'ADR 架构决策记录头',
        body: '\n## ADR-001：核心技术选型决策\n\n- **状态**：已采纳\n- **决策日期**：2027-01-02\n- **背景问题**：需要解决的核心痛点\n- **最终决定**：采用方案 A 并保留演进接口\n- **权衡代价**：短期增加一次迁移成本，长期降低维护复杂度\n',
      },
      {
        id: 'milestone',
        title: '项目里程碑排期表',
        body: '\n| 阶段 | 核心交付物 | 负责人 | 计划日期 | 状态 |\n| --- | --- | --- | --- | --- |\n| M1 方案冻结 | PRD + 架构评审通过 | @产品 | W1 | 已完成 |\n| M2 核心开发 | 主链路联调与单测 | @研发 | W3 | 进行中 |\n| M3 灰度上线 | 10% 流量验证与监控 | @运维 | W4 | 待开始 |\n',
      },
    ],
  },
  {
    id: 'math',
    label: 'LaTeX 公式',
    items: [
      { id: 'piecewise', title: '分段函数模板', body: '\n$$\nf(x) = \\begin{cases}\n0, & x < 0 \\\\\nx^2, & 0 \\le x < 1 \\\\\n2x - 1, & x \\ge 1\n\\end{cases}\n$$\n' },
      { id: 'matrix', title: '线性变换矩阵', body: '\n$$\n\\mathbf{y} = \\mathbf{A}\\mathbf{x} + \\mathbf{b} = \\begin{bmatrix} a_{11} & a_{12} \\\\ a_{21} & a_{22} \\end{bmatrix} \\begin{bmatrix} x_1 \\\\ x_2 \\end{bmatrix} + \\begin{bmatrix} b_1 \\\\ b_2 \\end{bmatrix}\n$$\n' },
      { id: 'gaussian', title: '正态分布概率密度', body: '\n$$\nf(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} \\exp\\!\\left(-\\frac{(x - \\mu)^2}{2\\sigma^2}\\right)\n$$\n' },
      { id: 'attention', title: 'Scaled Dot-Product Attention', body: '\n$$\n\\mathrm{Attention}(Q, K, V) = \\mathrm{softmax}\\!\\left(\\frac{QK^\\top}{\\sqrt{d_k}}\\right) V\n$$\n' },
    ],
  },
  {
    id: 'visuals',
    label: '原生图示',
    items: [
      {
        id: 'plot',
        title: 'opmio-plot 交互函数曲线',
        body: '\n```opmio-plot\ntitle: 阻尼衰减正弦波\nx: [0..10]\nparams:\n  decay: 0.35 [0.05..1.2]\n  freq: 2.0 [0.5..5.0]\ncurves:\n  - expr: exp(-decay * x) * sin(freq * x)\n    label: y(x)\n```\n',
      },
      {
        id: 'stage',
        title: 'opmio-stage 动态请求流演示',
        body: '\n```opmio-stage\ntitle: 请求经网关到服务演示\nbadge: 交互图示\nloop: 3.2\nparams:\n  speed: 1.0 [0.5..2.0]\ndraw:\n  - rect(40, 100, 120, 56, accent, 10, Client)\n  - rect(260, 100, 120, 56, violet, 10, Gateway)\n  - rect(480, 100, 120, 56, emerald, 10, Service)\n  - arrow(164, 128, 256, 128, accent, 2, HTTP)\n  - arrow(384, 128, 476, 128, emerald, 2, RPC)\n  - circle(164 + 312 * mod(t * speed, 1), 128, 6, amber, 0.95)\n```\n',
      },
    ],
  },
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

export function findSnippet(groupId, itemId) {
  const group = SNIPPET_GROUPS.find((g) => g.id === groupId);
  return group ? group.items.find((i) => i.id === itemId) || null : null;
}

export default class MarkdownSnipsPanel extends View {
  init() {
    this.groupId = SNIPPET_GROUPS[0].id;
    this.status = '';
    for (const [key, reason] of [
      ['write_markdown', '一键把选中的文档组件、表格、公式或图示插入当前 Markdown'],
      ['clipboard', '一键复制组件片段到剪贴板'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  insertSnippet(item, cx) {
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', `将「${item.title}」插入当前 Markdown`);
      const res = parse(call('insertMarkdown', item.body));
      this.status = res.ok ? `已插入「${item.title}」` : (res.error || '请先打开 Markdown 文档并允许写入权限');
      if (res.ok) call('notify', `已插入 ${item.title}`, 'info');
    } catch (_) {}
    cx.notify();
  }

  copySnippet(item, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', `复制「${item.title}」到剪贴板`);
      const res = parse(call('writeClipboard', item.body.trim()));
      this.status = res.ok ? `已复制「${item.title}」` : '请先允许剪贴板权限';
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const group = SNIPPET_GROUPS.find((g) => g.id === this.groupId) || SNIPPET_GROUPS[0];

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

    const tabs = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        SNIPPET_GROUPS.map((g) =>
          btn(`grp-${g.id}`, g.label, (cx) => {
            this.groupId = g.id;
            cx.notify();
          }, g.id === group.id),
        ),
      );

    const list = v_flex()
      .gap(8)
      .children(
        group.items.map((item) =>
          v_flex()
            .gap(6)
            .p(10)
            .rounded(8)
            .bg(c('surface2'))
            .border_1()
            .border_color(c('border'))
            .child(
              h_flex()
                .justify_between()
                .items_center()
                .child(div().text_size(13).font_weight(600).child(item.title))
                .child(
                  h_flex()
                    .gap(6)
                    .child(btn(`ins-${item.id}`, '插正文', (cx) => this.insertSnippet(item, cx), true))
                    .child(btn(`cp-${item.id}`, '复制', (cx) => this.copySnippet(item, cx))),
                ),
            )
            .child(div().text_size(11).text_color(c('muted')).child(item.body.trim().split('\n').slice(0, 4).join('\n'))),
        ),
      );

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(div().text_size(14).font_weight(600).child('文档组件与图示速插'))
      .child(tabs);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(list);
  }
}
