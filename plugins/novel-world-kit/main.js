// 小说设定工坊 — opmio API v4 插件脚本入口
// 跨三大编辑器协作：自动扫描 Markdown 角色出场 & 伏笔回收 + 原子生成画布人物关系网/势力图 + 导出设定集。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'novel_world_kit_v1';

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

/** 从 Markdown 正文中自动提取「### 角色档案：XXX」与「[伏笔]」条目，并统计角色出现频次与首次行号。 */
export function scanStoryBible(markdown, extraNames = []) {
  const text = String(markdown || '');
  const lines = text.split(/\r?\n/);

  const discovered = new Set(
    (Array.isArray(extraNames) ? extraNames : [])
      .map((s) => String(s || '').trim())
      .filter(Boolean),
  );

  // 自动识别文档中写过的角色档案标题
  const charHeadingRe = /^#{2,4}\s*角色(?:档案|设定|卡片)?[：:]\s*([^\s（(【\[]+)/;
  const openClues = [];
  const closedClues = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const lineNo = i + 1;
    const ch = charHeadingRe.exec(line);
    if (ch && ch[1] && ch[1] !== '姓名') discovered.add(ch[1].trim());

    if (/^\s*[-*+]\s+\[ \]\s*.*伏笔/.test(line)) {
      openClues.push({ line: lineNo, text: line.replace(/^\s*[-*+]\s+\[ \]\s*/, '').trim() });
    } else if (/^\s*[-*+]\s+\[[xX]\]\s*.*伏笔/.test(line)) {
      closedClues.push({ line: lineNo, text: line.replace(/^\s*[-*+]\s+\[[xX]\]\s*/, '').trim() });
    }
  }

  const characters = [];
  for (const name of discovered) {
    let count = 0;
    let firstLine = 0;
    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];
      let idx = line.indexOf(name);
      while (idx !== -1) {
        count += 1;
        if (firstLine === 0) firstLine = i + 1;
        idx = line.indexOf(name, idx + name.length);
      }
    }
    characters.push({ name, count, firstLine });
  }
  characters.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  return { characters, openClues, closedClues };
}

/** 构造画布原子批处理 ApplyOps：五人核心人物关系网。 */
export function buildRelationshipOps(names = []) {
  const n = (idx, fallback) => (names[idx] && String(names[idx]).trim()) || fallback;
  return {
    ApplyOps: {
      ops: [
        { AddNode: { key: 'hero', text: `主角 · ${n(0, '沈清舟')}`, rect: { x: 340, y: 220, w: 180, h: 72 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 0.93, g: 0.96, b: 1.0, a: 1 }, stroke: { color: { r: 0.15, g: 0.39, b: 0.92, a: 1 }, width: 2 } } },
        { AddNode: { key: 'mentor', text: `引路人 · ${n(1, '顾长明')}`, rect: { x: 340, y: 40, w: 180, h: 66 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 0.93, g: 0.99, b: 0.96, a: 1 }, stroke: { color: { r: 0.02, g: 0.59, b: 0.41, a: 1 }, width: 2 } } },
        { AddNode: { key: 'ally', text: `挚友 / 搭档 · ${n(2, '苏晚宁')}`, rect: { x: 60, y: 220, w: 190, h: 68 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 0.96, g: 0.95, b: 1.0, a: 1 }, stroke: { color: { r: 0.49, g: 0.23, b: 0.93, a: 1 }, width: 2 } } },
        { AddNode: { key: 'rival', text: `宿敌 · ${n(3, '萧烬寒')}`, rect: { x: 620, y: 220, w: 180, h: 68 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 1.0, g: 0.95, b: 0.95, a: 1 }, stroke: { color: { r: 0.86, g: 0.15, b: 0.15, a: 1 }, width: 2 } } },
        { AddNode: { key: 'boss', text: `幕后执棋者 · ${n(4, '裴渊')}`, rect: { x: 340, y: 400, w: 190, h: 68 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 1.0, g: 0.97, b: 0.92, a: 1 }, stroke: { color: { r: 0.85, g: 0.47, b: 0.02, a: 1 }, width: 2 } } },
        { AddEdge: { from_key: 'mentor', to_key: 'hero', label: '传道与隐瞒的真相', arrow: null } },
        { AddEdge: { from_key: 'ally', to_key: 'hero', label: '生死同盟', arrow: null } },
        { AddEdge: { from_key: 'hero', to_key: 'rival', label: '立场对立 / 镜像竞争', arrow: null } },
        { AddEdge: { from_key: 'boss', to_key: 'rival', label: '暗中扶持利用', arrow: null } },
        { AddEdge: { from_key: 'boss', to_key: 'hero', label: '灭门旧案因果', arrow: null } },
      ],
    },
  };
}

/** 构造画布原子批处理 ApplyOps：三方势力阵营博弈图。 */
export function buildFactionOps() {
  return {
    ApplyOps: {
      ops: [
        { AddNode: { key: 'f1', text: '正统王权 / 秩序阵营\n掌握法统与明面资源', rect: { x: 320, y: 40, w: 220, h: 78 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 0.93, g: 0.96, b: 1.0, a: 1 }, stroke: { color: { r: 0.15, g: 0.39, b: 0.92, a: 1 }, width: 2 } } },
        { AddNode: { key: 'f2', text: '隐世宗门 / 民间秘社\n握有古籍与异能传承', rect: { x: 80, y: 270, w: 220, h: 78 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 0.93, g: 0.99, b: 0.96, a: 1 }, stroke: { color: { r: 0.02, g: 0.59, b: 0.41, a: 1 }, width: 2 } } },
        { AddNode: { key: 'f3', text: '域外财阀 / 变革势力\n以新秩序重塑格局', rect: { x: 560, y: 270, w: 220, h: 78 }, shape: { rounded_rectangle: { radius: 12 } }, fill: { r: 1.0, g: 0.96, b: 0.92, a: 1 }, stroke: { color: { r: 0.85, g: 0.47, b: 0.02, a: 1 }, width: 2 } } },
        { AddEdge: { from_key: 'f1', to_key: 'f2', label: '表面怀柔 · 暗中忌惮', arrow: null } },
        { AddEdge: { from_key: 'f2', to_key: 'f3', label: '利益交换 · 理念冲突', arrow: null } },
        { AddEdge: { from_key: 'f3', to_key: 'f1', label: '渗透瓦解 · 夺权博弈', arrow: null } },
      ],
    },
  };
}

/** 将扫描结果渲染为可导出的 Markdown 设定集摘要。 */
export function buildStoryBibleMarkdown(scan) {
  const lines = ['# 小说设定集与伏笔追踪报告', '', '## 角色出场统计', ''];
  if (scan.characters.length === 0) {
    lines.push('- 暂未检测到角色档案（可在正文中使用 `### 角色档案：姓名` 自动识别）。');
  } else {
    for (const ch of scan.characters) {
      lines.push(`- **${ch.name}**：共提及 ${ch.count} 次${ch.firstLine ? `（首次出现于第 ${ch.firstLine} 行）` : '（本章未出场）'}`);
    }
  }
  lines.push('', `## 待回收伏笔（${scan.openClues.length}）`, '');
  if (scan.openClues.length === 0) {
    lines.push('- 当前没有未回收伏笔。');
  } else {
    for (const clue of scan.openClues) lines.push(`- [ ] 第 ${clue.line} 行 · ${clue.text}`);
  }
  if (scan.closedClues.length > 0) {
    lines.push('', `## 已回收伏笔（${scan.closedClues.length}）`, '');
    for (const clue of scan.closedClues) lines.push(`- [x] 第 ${clue.line} 行 · ${clue.text}`);
  }
  return `${lines.join('\n')}\n`;
}

export default class NovelWorldKitPanel extends View {
  init() {
    this.trackedNames = [];
    this.status = '';
    this.loaded = false;

    for (const [key, reason] of [
      ['read_markdown', '自动扫描正文中的角色出场频次与伏笔待办'],
      ['storage', '持久化保存角色追踪名单'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
    this.loadState();
  }

  async loadState() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && res.data && Array.isArray(res.data.trackedNames)) {
        this.trackedNames = res.data.trackedNames;
      }
    } catch (_) {}
  }

  spawnDiagram(ops, label, cx) {
    for (const perm of ['add_nodes', 'add_edges']) {
      try {
        if (!opmio.isGranted(perm)) opmio.requestPermission(perm, `在画布一键生成${label}`);
      } catch (_) {}
    }
    const res = parse(call('request', JSON.stringify(ops)));
    if (res.OpsApplied) {
      this.status = `已在画布生成「${label}」（支持 ⌘Z 一步撤销）`;
      call('notify', `已生成${label}`, 'info');
    } else {
      this.status = '请先切到「图表画布（.opmio）」并授予建点/连线权限后重试';
    }
    cx.notify();
  }

  async exportBible(scan, cx) {
    try {
      if (!opmio.isGranted('write_files')) {
        opmio.requestPermission('write_files', '将角色出场与伏笔追踪表导出为插件数据目录下的 story-bible.md');
      }
      const md = buildStoryBibleMarkdown(scan);
      const res = parse(await call('fsWriteText', 'story-bible.md', md));
      if (res.ok) {
        this.status = '已导出设定集到插件数据目录：story-bible.md';
        call('notify', '已导出 story-bible.md', 'info');
      } else {
        this.status = res.error || '导出失败：请允许「写入本地文件」权限';
      }
    } catch (_) {
      this.status = '导出设定集失败';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const mdReply = parse(call('getMarkdown'));
    const scan = mdReply.ok ? scanStoryBible(mdReply.data, this.trackedNames) : { characters: [], openClues: [], closedClues: [] };

    const btn = (id, label, onClick, primary = false) =>
      div()
        .id(id)
        .px(10)
        .py(5)
        .rounded(6)
        .cursor_pointer()
        .bg(primary ? c('accent') : c('surface2'))
        .border_1()
        .border_color(primary ? c('accent') : c('border'))
        .text_size(12)
        .font_weight(600)
        .text_color(primary ? c('surface') : c('foreground'))
        .on_click((_, cx) => onClick(cx))
        .child(label);

    const header = h_flex()
      .items_center()
      .justify_between()
      .child(div().text_size(14).font_weight(600).child('小说设定与伏笔追踪'))
      .child(btn('refresh-bible', '重新扫描', (cx) => cx.notify()));

    const actions = h_flex()
      .gap(6)
      .flex_wrap()
      .child(
        btn(
          'gen-rel',
          '画布生成人物关系网',
          (cx) => this.spawnDiagram(buildRelationshipOps(scan.characters.map((x) => x.name)), '五人人物关系网', cx),
          true,
        ),
      )
      .child(btn('gen-fac', '画布生成三方势力图', (cx) => this.spawnDiagram(buildFactionOps(), '三方势力阵营图', cx)))
      .child(btn('export-bible', '导出设定集 .md', (cx) => this.exportBible(scan, cx)));

    const charSection = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child(`角色出场追踪（${scan.characters.length} 位）`))
      .children(
        scan.characters.length === 0
          ? [div().text_size(12).text_color(c('muted')).child('在正文用「### 角色档案：姓名」建档后，这里会自动统计每位角色全篇出场次数与首次出现行号。')]
          : scan.characters.slice(0, 12).map((ch) =>
              h_flex()
                .justify_between()
                .items_center()
                .px(10)
                .py(6)
                .rounded(6)
                .bg(c('surface2'))
                .child(div().text_size(12).font_weight(600).child(ch.name))
                .child(
                  div()
                    .text_size(12)
                    .text_color(ch.count === 0 ? c('warn') : c('muted'))
                    .child(ch.firstLine ? `出场 ${ch.count} 次 · 始于第 ${ch.firstLine} 行` : '本章未出场'),
                ),
            ),
      );

    const clueSection = v_flex()
      .gap(6)
      .child(
        div()
          .text_size(12)
          .font_weight(600)
          .text_color(c('muted'))
          .child(`伏笔追踪（待回收 ${scan.openClues.length} · 已回收 ${scan.closedClues.length}）`),
      )
      .children(
        scan.openClues.length === 0
          ? [div().text_size(12).text_color(c('muted')).child('未检测到待回收伏笔（可用左侧「伏笔记录」按钮快速埋设 `- [ ] [伏笔] ...`）。')]
          : scan.openClues.slice(0, 10).map((clue) =>
              v_flex()
                .gap(2)
                .px(10)
                .py(6)
                .rounded(6)
                .bg(c('surface2'))
                .border_1()
                .border_color(c('border'))
                .child(div().text_size(12).font_weight(600).text_color(c('warn')).child(`第 ${clue.line} 行 · 待回收`))
                .child(div().text_size(12).child(clue.text)),
            ),
      );

    const root = v_flex()
      .size_full()
      .gap(12)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(actions);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(charSection).child(clueSection);
  }
}
