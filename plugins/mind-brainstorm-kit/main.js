// 导图思维模型速展 — opmio API v4 插件脚本入口
// 一键向思维导图选中主题批量添加 8 套经典结构化思维模型子分支。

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

export const THINKING_MODELS = [
  {
    id: '5w2h',
    name: '5W2H 问题拆解',
    desc: '七个维度全面审视需求、故障或策划方案，避免关键遗漏',
    branches: ['What · 做什么 / 核心目标', 'Why · 为什么做 / 价值依据', 'Who · 谁负责 / 干系人', 'When · 时间节点与排期', 'Where · 落地场景与渠道', 'How · 实施路径与方法', 'How Much · 成本预算与预期收益'],
  },
  {
    id: 'scqa',
    name: 'SCQA 麦肯锡表达',
    desc: '高管汇报、方案开篇与技术提案最经典的金字塔叙事结构',
    branches: ['S · 情境（共同认可的背景事实）', 'C · 冲突（打破现状的痛点或变化）', 'Q · 疑问（由此引出的核心问题）', 'A · 答案（我们的建议与行动方案）'],
  },
  {
    id: 'swot',
    name: 'SWOT 优劣势分析',
    desc: '从内外部双视角评估产品竞争力与战略选择',
    branches: ['S · 内部优势（Strengths）', 'W · 内部劣势（Weaknesses）', 'O · 外部机会（Opportunities）', 'T · 外部威胁（Threats）'],
  },
  {
    id: 'kpt',
    name: 'KPT 敏捷复盘',
    desc: '迭代结束或项目收尾 15 分钟高效复盘框架',
    branches: ['Keep · 做得好、值得保持的做法', 'Problem · 暴露的问题与卡点', 'Try · 下轮要验证的新改进项'],
  },
  {
    id: 'smart',
    name: 'SMART 目标校准',
    desc: '把模糊愿景拆解成可追踪、可验收的具体目标',
    branches: ['S · Specific 具体明确', 'M · Measurable 可量化指标', 'A · Achievable 资源可达成', 'R · Relevant 与核心目标强相关', 'T · Time-bound 明确截止期限'],
  },
  {
    id: 'six-hats',
    name: '六顶思考帽',
    desc: '多视角平行思考，跳出单一立场偏见激发创意',
    branches: ['白帽 · 客观事实与数据', '红帽 · 直觉感受与情绪', '黑帽 · 风险质疑与最坏情况', '黄帽 · 价值亮点与乐观收益', '绿帽 · 创新替代与破局点子', '蓝帽 · 议程控制与最终结论'],
  },
  {
    id: 'pest',
    name: 'PEST 宏观环境分析',
    desc: '行业研究、商业计划与出海评估的宏观框架',
    branches: ['P · 政策与法规合规', 'E · 经济周期与消费力', 'S · 社会文化与人口趋势', 'T · 技术演进与基础设施'],
  },
  {
    id: 'star',
    name: 'STAR 项目与面试复盘',
    desc: '清晰讲清个人贡献与业务结果，适合晋升答辩与简历梳理',
    branches: ['S · Situation 项目背景与难点', 'T · Task 承担的目标与指标', 'A · Action 关键决策与具体行动', 'R · Result 量化成果与经验沉淀'],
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

export function buildExpandModelAction(model) {
  return {
    type: 'batch',
    actions: model.branches.map((text) => ({ type: 'add_mind_child', text })),
  };
}

export default class MindBrainstormPanel extends View {
  init() {
    this.status = '';
    for (const [key, reason] of [
      ['write_mindmap', '在当前选中的导图节点下批量插入思维模型分支'],
      ['read_mindmap', '查看当前导图主题总数与大纲'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  applyModel(model, cx) {
    try {
      if (!opmio.isGranted('write_mindmap')) opmio.requestPermission('write_mindmap', `展开「${model.name}」分支`);
      call('dispatchAction', JSON.stringify(buildExpandModelAction(model)));
      this.status = `已向当前选中主题展开「${model.name}」（+${model.branches.length} 个子主题）`;
      call('notify', `已展开 ${model.name}`, 'info');
    } catch (_) {
      this.status = '展开分支失败，请确认当前在思维导图视图并已授予修改导图权限';
    }
    cx.notify();
  }

  copyModelMarkdown(model, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制思维模型分支清单');
      const md = `## ${model.name}\n\n${model.branches.map((b) => `- ${b}`).join('\n')}\n`;
      const res = parse(call('writeClipboard', md));
      this.status = res.ok ? `已复制「${model.name}」大纲模板` : '请先允许剪贴板权限';
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const mind = parse(call('getMindmap'));
    const topicCount = mind.ok && mind.data ? Number(mind.data.topicCount) || 0 : 0;

    const btn = (id, label, onClick, primary = false) =>
      div()
        .id(id)
        .px(8)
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

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(
        h_flex()
          .justify_between()
          .items_center()
          .child(div().text_size(14).font_weight(600).child('导图思维模型速展'))
          .child(div().text_size(12).text_color(c('muted')).child(topicCount > 0 ? `当前 ${topicCount} 主题` : '请选中导图节点')),
      );

    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));

    root.children(
      THINKING_MODELS.map((m) =>
        v_flex()
          .gap(4)
          .p(10)
          .rounded(8)
          .bg(c('surface2'))
          .border_1()
          .border_color(c('border'))
          .child(
            h_flex()
              .justify_between()
              .items_center()
              .child(div().text_size(13).font_weight(600).child(m.name))
              .child(
                h_flex()
                  .gap(6)
                  .child(btn(`exp-${m.id}`, `展开 ${m.branches.length} 枝`, (cx) => this.applyModel(m, cx), true))
                  .child(btn(`cp-${m.id}`, '复制', (cx) => this.copyModelMarkdown(m, cx))),
              ),
          )
          .child(div().text_size(12).text_color(c('muted')).child(m.desc)),
      ),
    );

    return root;
  }
}
