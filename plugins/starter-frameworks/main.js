// 商业与架构起步库 — opmio API v4 插件脚本入口
// 8 套高频商业策略与系统架构原子起步框架，一键插入画布。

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

const TONES = {
  blue: { fill: { r: 0.91, g: 0.95, b: 1.0, a: 1 }, stroke: { r: 0.15, g: 0.39, b: 0.92, a: 1 } },
  green: { fill: { r: 0.91, g: 0.98, b: 0.94, a: 1 }, stroke: { r: 0.06, g: 0.58, b: 0.38, a: 1 } },
  amber: { fill: { r: 1.0, g: 0.96, b: 0.88, a: 1 }, stroke: { r: 0.85, g: 0.47, b: 0.02, a: 1 } },
  red: { fill: { r: 1.0, g: 0.93, b: 0.93, a: 1 }, stroke: { r: 0.86, g: 0.15, b: 0.15, a: 1 } },
  violet: { fill: { r: 0.95, g: 0.92, b: 1.0, a: 1 }, stroke: { r: 0.49, g: 0.23, b: 0.93, a: 1 } },
  slate: { fill: { r: 0.95, g: 0.96, b: 0.98, a: 1 }, stroke: { r: 0.39, g: 0.45, b: 0.55, a: 1 } },
};

function node(key, text, x, y, w, h, tone = 'blue', shape = { rounded_rectangle: { radius: 10 } }) {
  const t = TONES[tone] || TONES.blue;
  return { AddNode: { key, text, rect: { x, y, w, h }, shape, fill: t.fill, stroke: { color: t.stroke, width: 1.8 } } };
}

function edge(from, to, label = null) {
  return { AddEdge: { from_key: from, to_key: to, label, arrow: 'classic' } };
}

export const FRAMEWORKS = [
  {
    id: 'swot',
    name: 'SWOT 战略分析矩阵',
    desc: '优势 / 劣势 / 机会 / 威胁四象限 + 核心议题，适合产品立项与竞品复盘',
    build: () => ({
      ApplyOps: {
        ops: [
          node('title', 'SWOT 战略分析 · 核心议题', 180, 20, 340, 48, 'slate'),
          node('s', 'S · 内部优势\n• 核心壁垒与差异化\n• 团队与资源积累', 40, 92, 300, 140, 'green'),
          node('w', 'W · 内部劣势\n• 能力短板与瓶颈\n• 成本或效率约束', 360, 92, 300, 140, 'amber'),
          node('o', 'O · 外部机会\n• 市场增量与技术红利\n• 合作与新场景切入', 40, 252, 300, 140, 'blue'),
          node('t', 'T · 外部威胁\n• 竞品跟进与价格战\n• 合规与环境波动', 360, 252, 300, 140, 'red'),
        ],
      },
    }),
  },
  {
    id: 'c4-context',
    name: 'C4 系统上下文图',
    desc: '角色用户、核心软件系统与外部依赖边界，架构评审第一页必备',
    build: () => ({
      ApplyOps: {
        ops: [
          node('u1', '终端用户\n使用 Web / 移动端', 60, 40, 160, 64, 'blue'),
          node('u2', '运维 / 管理员\n配置与监控审计', 460, 40, 160, 64, 'violet'),
          node('sys', '核心业务系统\n提供核心领域能力与 API', 220, 170, 240, 84, 'green'),
          node('ext1', '身份认证 IdP\nSSO / OAuth2', 40, 320, 168, 64, 'slate'),
          node('ext2', '支付与清结算\n第三方支付通道', 256, 320, 168, 64, 'amber'),
          node('ext3', '消息与通知\n邮件 / 短信 / Webhook', 472, 320, 168, 64, 'slate'),
          edge('u1', 'sys', 'HTTPS / JSON'),
          edge('u2', 'sys', '管理控制台'),
          edge('sys', 'ext1', '令牌校验'),
          edge('sys', 'ext2', '扣款与回调'),
          edge('sys', 'ext3', '异步通知'),
        ],
      },
    }),
  },
  {
    id: 'microservices',
    name: '微服务三层架构',
    desc: '网关鉴权 → 订单/库存/用户服务 → 缓存、消息队列与关系数据库',
    build: () => ({
      ApplyOps: {
        ops: [
          node('gw', 'API 网关\n限流 · 鉴权 · 路由', 240, 30, 240, 56, 'violet'),
          node('s1', '用户服务', 60, 140, 160, 60, 'blue'),
          node('s2', '订单服务', 280, 140, 160, 60, 'blue'),
          node('s3', '库存服务', 500, 140, 160, 60, 'blue'),
          node('cache', 'Redis 缓存', 60, 265, 160, 58, 'amber', 'cylinder'),
          node('mq', 'Kafka 消息总线', 280, 265, 160, 58, 'green'),
          node('db', 'PostgreSQL 主从', 500, 265, 160, 58, 'slate', 'cylinder'),
          edge('gw', 's1'),
          edge('gw', 's2'),
          edge('gw', 's3'),
          edge('s1', 'cache', '读缓存'),
          edge('s2', 'mq', '订单事件'),
          edge('s2', 'db', '事务写入'),
          edge('s3', 'db', '扣减库存'),
          edge('mq', 's3', '异步消费'),
        ],
      },
    }),
  },
  {
    id: 'swimlane',
    name: '四泳道跨角色流程',
    desc: '用户 → 前端 → 后端 → 数据存储四条横向泳道，清晰界定职责边界',
    build: () => ({
      ApplyOps: {
        ops: [
          node('r1', '用户', 20, 40, 90, 56, 'violet'),
          node('r2', '前端', 20, 130, 90, 56, 'blue'),
          node('r3', '后端', 20, 220, 90, 56, 'green'),
          node('r4', '数据库', 20, 310, 90, 56, 'amber'),
          node('p1', '发起提交动作', 150, 40, 148, 56, 'violet'),
          node('p2', '表单校验与防重', 150, 130, 148, 56, 'blue'),
          node('p3', '鉴权与业务处理', 350, 220, 156, 56, 'green'),
          node('p4', '落库持久化事务', 350, 310, 156, 56, 'amber', 'cylinder'),
          node('p5', '渲染成功反馈', 560, 130, 148, 56, 'blue'),
          edge('p1', 'p2', '点击'),
          edge('p2', 'p3', 'POST API'),
          edge('p3', 'p4', 'SQL 写入'),
          edge('p4', 'p5', '返回结果'),
        ],
      },
    }),
  },
  {
    id: 'sprint-board',
    name: '敏捷五列 Sprint 看板',
    desc: '需求池 / 本周待办 / 开发中 / 提测验收 / 已上线五列完整迭代看板',
    build: () => ({
      ApplyOps: {
        ops: [
          node('c1', 'Backlog 需求池', 20, 30, 148, 44, 'slate'),
          node('c2', '本周待办', 184, 30, 148, 44, 'blue'),
          node('c3', '开发中', 348, 30, 148, 44, 'violet'),
          node('c4', '提测 / 评审', 512, 30, 148, 44, 'amber'),
          node('c5', '已上线', 676, 30, 148, 44, 'green'),
          node('t1', '待排期故事卡 #1', 20, 92, 148, 72, 'slate'),
          node('t2', '高优先级需求 #2', 184, 92, 148, 72, 'blue'),
          node('t3', '核心功能开发 #3', 348, 92, 148, 72, 'violet'),
          node('t4', '边界用例回归 #4', 512, 92, 148, 72, 'amber'),
          node('t5', '灰度完成归档 #5', 676, 92, 148, 72, 'green'),
        ],
      },
    }),
  },
  {
    id: 'pdca',
    name: 'PDCA 质量改进闭环',
    desc: 'Plan → Do → Check → Act 四步环形持续改进闭环图',
    build: () => ({
      ApplyOps: {
        ops: [
          node('p', 'P · Plan 计划\n明确目标、指标与方案', 220, 30, 220, 74, 'blue'),
          node('d', 'D · Do 执行\n按计划试点推进落地', 460, 160, 220, 74, 'green'),
          node('c', 'C · Check 检查\n对比数据与预期偏差', 220, 290, 220, 74, 'amber'),
          node('a', 'A · Act 改进\n沉淀标准并纠偏迭代', 0, 160, 220, 74, 'violet'),
          edge('p', 'd', '落地执行'),
          edge('d', 'c', '度量验证'),
          edge('c', 'a', '复盘提炼'),
          edge('a', 'p', '下一轮迭代'),
        ],
      },
    }),
  },
  {
    id: 'bmc',
    name: '商业模式画布（BMC）',
    desc: '覆盖伙伴、业务、资源、价值主张、渠道、客户、成本与收入 9 大模块',
    build: () => ({
      ApplyOps: {
        ops: [
          node('kp', '重要伙伴\n供应链与生态合作', 20, 30, 148, 196, 'slate'),
          node('ka', '关键业务\n核心研发与运营', 180, 30, 148, 92, 'blue'),
          node('kr', '核心资源\n技术、数据与品牌', 180, 134, 148, 92, 'blue'),
          node('vp', '价值主张\n解决什么痛点', 340, 30, 160, 196, 'violet'),
          node('cr', '客户关系\n自助 / 社区 / 顾问', 512, 30, 148, 92, 'green'),
          node('ch', '触达渠道\n官网 / 商店 / 口碑', 512, 134, 148, 92, 'green'),
          node('cs', '客户细分\n核心目标人群', 672, 30, 148, 196, 'blue'),
          node('cost', '成本结构\n研发、算力与获客成本', 20, 240, 392, 80, 'amber'),
          node('rev', '收入来源\n订阅、授权与增值服务', 428, 240, 392, 80, 'green'),
        ],
      },
    }),
  },
  {
    id: 'five-whys',
    name: '5-Why 故障根因链',
    desc: '从线上表象逐层下钻 5 个为什么，直至根本原因与永久预防举措',
    build: () => ({
      ApplyOps: {
        ops: [
          node('w0', '故障现象\n核心接口 P99 飙升超时', 40, 30, 260, 56, 'red'),
          node('w1', 'Why 1 · 直接原因\n数据库连接池耗尽', 40, 114, 260, 54, 'amber'),
          node('w2', 'Why 2 · 触发条件\n慢查询全表扫描阻塞', 40, 196, 260, 54, 'amber'),
          node('w3', 'Why 3 · 变更来源\n新报表上线未加联合索引', 40, 278, 260, 54, 'blue'),
          node('w4', 'Why 4 · 流程漏洞\n上线前缺少大表压测与 SQL 审核', 40, 360, 260, 54, 'violet'),
          node('fix', '永久改进措施\nCI 强制慢 SQL 检查 + 连接池隔离', 360, 360, 260, 54, 'green'),
          edge('w0', 'w1'),
          edge('w1', 'w2'),
          edge('w2', 'w3'),
          edge('w3', 'w4'),
          edge('w4', 'fix', '防复发闭环'),
        ],
      },
    }),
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

export default class StarterFrameworksPanel extends View {
  init() {
    this.status = '';
    for (const [key, reason] of [
      ['add_nodes', '在画布一键生成商业与架构框架节点'],
      ['add_edges', '在画布自动连接框架内的流程与依赖连线'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  insertFramework(fw, cx) {
    for (const perm of ['add_nodes', 'add_edges']) {
      try {
        if (!opmio.isGranted(perm)) opmio.requestPermission(perm, `生成「${fw.name}」`);
      } catch (_) {}
    }
    const req = fw.build();
    const res = parse(call('request', JSON.stringify(req)));
    if (res.OpsApplied) {
      this.status = `已插入「${fw.name}」（共 ${res.OpsApplied.count} 项元素，支持 ⌘Z 一次撤销）`;
      call('notify', `已生成 ${fw.name}`, 'info');
    } else {
      this.status = '请先切换到「图表画布」并授予建点与连线权限';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;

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
          .child(div().text_size(14).font_weight(600).child('商业与架构起步库'))
          .child(div().text_size(12).text_color(c('muted')).child(`${FRAMEWORKS.length} 套框架`)),
      );

    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));

    root.children(
      FRAMEWORKS.map((fw) =>
        div()
          .id(`fw-${fw.id}`)
          .p(10)
          .rounded(8)
          .cursor_pointer()
          .bg(c('surface2'))
          .border_1()
          .border_color(c('border'))
          .on_click((_, cx) => this.insertFramework(fw, cx))
          .child(
            v_flex()
              .gap(3)
              .child(
                h_flex()
                  .justify_between()
                  .items_center()
                  .child(div().text_size(13).font_weight(600).child(fw.name))
                  .child(div().text_size(11).font_weight(600).text_color(c('accent')).child('一键插入')),
              )
              .child(div().text_size(12).text_color(c('muted')).child(fw.desc)),
          ),
      ),
    );

    return root;
  }
}
