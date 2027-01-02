// 会议纪要与行动项提取 — opmio API v4 插件脚本入口
// 自动解析决议、@负责人行动项、风险阻塞，生成群发摘要与画布任务看板。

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

/** 从 Markdown 会议纪要中提取结论、行动项（含 @负责人）、风险以及负责人负载统计。 */
export function extractMeetingMinutes(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const decisions = [];
  const actions = [];
  const risks = [];
  const owners = new Map();
  let title = '会议纪要';

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (!line) continue;
    const h = /^#{1,2}\s+(.+)$/.exec(line);
    if (h && title === '会议纪要') title = h[1].trim();

    const todo = /^[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    if (todo) {
      const done = todo[1] !== ' ';
      const text = todo[2].trim();
      const ownerMatch = /@([\p{L}\p{N}_-]+)/u.exec(text);
      const owner = ownerMatch ? ownerMatch[1] : '待认领';
      actions.push({ line: i + 1, done, owner, text });
      if (!done) owners.set(owner, (owners.get(owner) || 0) + 1);
      continue;
    }

    if (/^[-*+]\s*(?:\[(?:结论|决定|决议)\]|(?:结论|决定|决议)[：:])/.test(line)) {
      decisions.push(line.replace(/^[-*+]\s*/, '').replace(/^\[(?:结论|决定|决议)\]\s*/, '').trim());
      continue;
    }

    if (/^[-*+]\s*(?:\[(?:风险|阻塞|问题)\]|(?:风险|阻塞)[：:])/.test(line)) {
      risks.push(line.replace(/^[-*+]\s*/, '').replace(/^\[(?:风险|阻塞|问题)\]\s*/, '').trim());
    }
  }

  const ownerStats = [...owners.entries()]
    .map(([owner, count]) => ({ owner, count }))
    .sort((a, b) => b.count - a.count || a.owner.localeCompare(b.owner));

  return { title, decisions, actions, risks, ownerStats };
}

/** 格式化为适合粘贴到飞书 / 钉钉 / 企业微信 / 邮件的跟进摘要。 */
export function formatMeetingBroadcast(parsed) {
  const open = parsed.actions.filter((a) => !a.done);
  const done = parsed.actions.filter((a) => a.done);
  const lines = [`【${parsed.title} · 会后速报】`, ''];
  if (parsed.decisions.length > 0) {
    lines.push('一、核心结论');
    parsed.decisions.forEach((d, idx) => lines.push(`${idx + 1}. ${d}`));
    lines.push('');
  }
  lines.push(`二、待跟进行动项（${open.length} 项未完成，${done.length} 项已完成）`);
  if (open.length === 0) lines.push('- 当前暂无未完成行动项');
  else open.forEach((a, idx) => lines.push(`${idx + 1}. [${a.owner}] ${a.text}`));
  if (parsed.risks.length > 0) {
    lines.push('', '三、风险与阻塞');
    parsed.risks.forEach((r, idx) => lines.push(`${idx + 1}. ${r}`));
  }
  return `${lines.join('\n')}\n`;
}

/** 将待办行动项转为画布 ApplyOps 看板。 */
export function buildActionBoardOps(parsed) {
  const open = parsed.actions.filter((a) => !a.done).slice(0, 9);
  const ops = [
    {
      AddNode: {
        key: 'hub',
        text: `${parsed.title}\n待跟进 ${open.length} 项 · 风险 ${parsed.risks.length} 项`,
        rect: { x: 260, y: 20, w: 280, h: 68 },
        shape: { rounded_rectangle: { radius: 12 } },
        fill: { r: 0.92, g: 0.97, b: 0.99, a: 1 },
        stroke: { color: { r: 0.03, g: 0.57, b: 0.7, a: 1 }, width: 2 },
      },
    },
  ];
  const cols = Math.min(3, Math.max(1, open.length));
  open.forEach((item, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const key = `act-${idx}`;
    ops.push({
      AddNode: {
        key,
        text: `@${item.owner}\n${item.text.slice(0, 48)}`,
        rect: { x: 40 + col * 245, y: 140 + row * 104, w: 220, h: 78 },
        shape: { rounded_rectangle: { radius: 10 } },
        fill: { r: 0.98, g: 0.98, b: 0.99, a: 1 },
        stroke: { color: { r: 0.28, g: 0.36, b: 0.48, a: 1 }, width: 1.5 },
      },
    });
    if (row === 0) {
      ops.push({ AddEdge: { from_key: 'hub', to_key: key, label: null, arrow: null } });
    }
  });
  return { ApplyOps: { ops } };
}

export default class MeetingExtractorPanel extends View {
  init() {
    this.status = '';
    for (const [key, reason] of [
      ['read_markdown', '读取当前会议纪要以自动提取结论、行动项与风险'],
      ['clipboard', '一键复制整理好的会后群发摘要'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  copySummary(parsed, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制会后群发摘要到剪贴板');
      const res = parse(call('writeClipboard', formatMeetingBroadcast(parsed)));
      this.status = res.ok ? '已复制会后群发摘要，可直接贴到飞书/钉钉/微信群！' : '请先允许剪贴板权限';
      if (res.ok) call('notify', '已复制会后速报', 'info');
    } catch (_) {}
    cx.notify();
  }

  spawnBoard(parsed, cx) {
    for (const perm of ['add_nodes', 'add_edges']) {
      try {
        if (!opmio.isGranted(perm)) opmio.requestPermission(perm, '在画布一键生成会议行动项看板');
      } catch (_) {}
    }
    const res = parse(call('request', JSON.stringify(buildActionBoardOps(parsed))));
    this.status = res.OpsApplied
      ? '已在画布生成行动项看板（支持 ⌘Z 一步撤销）'
      : '请切换到「图表画布」并授予建点与连线权限后重试';
    if (res.OpsApplied) call('notify', '已生成行动项看板', 'info');
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const reply = parse(call('getMarkdown'));
    const parsed = reply.ok ? extractMeetingMinutes(reply.data) : null;
    const openCount = parsed ? parsed.actions.filter((a) => !a.done).length : 0;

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
      .child(div().text_size(14).font_weight(600).child('会议纪要与行动项'))
      .child(btn('refresh', '重新扫描', (cx) => cx.notify()));

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header);

    if (!parsed) {
      return root.child(div().text_size(12).text_color(c('muted')).child('请先打开一篇 Markdown 会议纪要并允许读取权限。'));
    }

    root.child(
      h_flex()
        .gap(6)
        .flex_wrap()
        .child(btn('copy-sum', '复制群发速报', (cx) => this.copySummary(parsed, cx), true))
        .child(btn('spawn-board', '画布生成行动看板', (cx) => this.spawnBoard(parsed, cx))),
    );
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));

    root.child(
      h_flex()
        .gap(8)
        .flex_wrap()
        .child(div().px(8).py(4).rounded(6).bg(c('surface2')).text_size(12).child(`结论 ${parsed.decisions.length}`))
        .child(div().px(8).py(4).rounded(6).bg(c('surface2')).text_size(12).child(`待办 ${openCount}`))
        .child(div().px(8).py(4).rounded(6).bg(c('surface2')).text_size(12).child(`风险 ${parsed.risks.length}`)),
    );

    if (parsed.ownerStats.length > 0) {
      root.child(
        v_flex()
          .gap(4)
          .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('负责人待办分布'))
          .child(
            h_flex()
              .gap(6)
              .flex_wrap()
              .children(
                parsed.ownerStats.map((o) =>
                  div().px(8).py(4).rounded(6).bg(c('surface2')).border_1().border_color(c('border')).text_size(12).child(`@${o.owner} · ${o.count} 项`),
                ),
              ),
          ),
      );
    }

    root.child(
      v_flex()
        .gap(6)
        .child(div().text_size(12).font_weight(600).text_color(c('muted')).child(`待跟进行动项（${openCount}）`))
        .children(
          openCount === 0
            ? [div().text_size(12).text_color(c('muted')).child('未识别到未完成待办（可用左侧模板按钮插入 `- [ ] @负责人 ...`）。')]
            : parsed.actions
                .filter((a) => !a.done)
                .slice(0, 12)
                .map((a) =>
                  v_flex()
                    .gap(2)
                    .px(9)
                    .py(6)
                    .rounded(6)
                    .bg(c('surface2'))
                    .border_1()
                    .border_color(c('border'))
                    .child(div().text_size(12).font_weight(600).text_color(c('accent')).child(`@${a.owner} · L${a.line}`))
                    .child(div().text_size(12).child(a.text)),
                ),
        ),
    );

    if (parsed.risks.length > 0) {
      root.child(
        v_flex()
          .gap(4)
          .child(div().text_size(12).font_weight(600).text_color(c('danger')).child(`风险与阻塞（${parsed.risks.length}）`))
          .children(
            parsed.risks.slice(0, 6).map((r) =>
              div().px(9).py(6).rounded(6).bg(c('surface2')).text_size(12).child(r),
            ),
          ),
      );
    }

    return root;
  }
}
