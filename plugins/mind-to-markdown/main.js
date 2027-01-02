// 导图转结构化文稿 — opmio API v4 插件脚本入口
// 解析思维导图大纲树，支持转为文章标题大纲、待办任务清单、PPT 演示提纲与 CSV 路径表。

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
  danger: 'destructive',
};

const MODES = [
  { id: 'article', label: '文章大纲' },
  { id: 'tasks', label: '待办任务' },
  { id: 'slides', label: 'PPT 提纲' },
  { id: 'csv', label: 'CSV 路径表' },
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

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

/** 将 opmio 导图大纲字符串解析为 { root, tree } 节点树。 */
export function parseMindOutline(outline) {
  const lines = String(outline || '').split(/\r?\n/).filter((l) => l.trim() !== '');
  let rootText = '思维导图';
  const root = { text: rootText, depth: 0, children: [] };
  const stack = [root];

  for (const raw of lines) {
    const h = /^#\s+(.+)$/.exec(raw.trim());
    if (h && stack.length === 1 && root.children.length === 0) {
      root.text = h[1].trim();
      continue;
    }
    const bullet = /^( *)[-*+]\s+(.*)$/.exec(raw);
    if (!bullet) {
      if (root.children.length === 0 && raw.trim()) root.text = raw.trim();
      continue;
    }
    const depth = Math.floor(bullet[1].length / 2) + 1;
    const node = { text: bullet[2].trim() || '（空主题）', depth, children: [] };
    while (stack.length > 1 && stack[stack.length - 1].depth >= depth) stack.pop();
    stack[stack.length - 1].children.push(node);
    stack.push(node);
  }
  return root;
}

/** 按指定模式转换思维导图大纲（纯函数，便于单测）。 */
export function convertMindOutline(outline, mode = 'article') {
  const root = parseMindOutline(outline);

  if (mode === 'csv') {
    const rows = ['主题,一级分支,二级分支,三级分支,完整路径'];
    const walk = (node, trail) => {
      const next = [...trail, node.text];
      if (node.children.length === 0) {
        rows.push([
          csvCell(next[0] || ''),
          csvCell(next[1] || ''),
          csvCell(next[2] || ''),
          csvCell(next[3] || ''),
          csvCell(next.join(' / ')),
        ].join(','));
      } else {
        for (const ch of node.children) walk(ch, next);
      }
    };
    walk(root, []);
    return `${rows.join('\n')}\n`;
  }

  if (mode === 'tasks') {
    const lines = [`# ${root.text} · 行动清单`, ''];
    const emit = (node, level) => {
      if (level === 1) {
        lines.push(`## ${node.text}`, '');
        if (node.children.length === 0) lines.push(`- [ ] ${node.text}`);
        else for (const ch of node.children) emit(ch, 2);
        lines.push('');
      } else {
        const pad = '  '.repeat(Math.max(0, level - 2));
        lines.push(`${pad}- [ ] ${node.text}`);
        for (const ch of node.children) emit(ch, level + 1);
      }
    };
    for (const branch of root.children) emit(branch, 1);
    return `${lines.join('\n').trimEnd()}\n`;
  }

  if (mode === 'slides') {
    const slides = [
      `# ${root.text}\n\n> 演示提纲 · 共 ${root.children.length} 个核心章节`,
    ];
    root.children.forEach((branch, idx) => {
      const block = [`## ${idx + 1}. ${branch.text}`, ''];
      const emit = (node, indent) => {
        block.push(`${'  '.repeat(indent)}- ${node.text}`);
        for (const ch of node.children) emit(ch, indent + 1);
      };
      if (branch.children.length === 0) block.push(`- 核心观点：${branch.text}`);
      else for (const ch of branch.children) emit(ch, 0);
      slides.push(block.join('\n'));
    });
    return `${slides.join('\n\n---\n\n')}\n`;
  }

  // article (default)
  const lines = [`# ${root.text}`, ''];
  const emit = (node, level) => {
    if (level <= 3) {
      lines.push(`${'#'.repeat(level + 1)} ${node.text}`, '');
      for (const ch of node.children) emit(ch, level + 1);
    } else {
      const pad = '  '.repeat(level - 4);
      lines.push(`${pad}- ${node.text}`);
      for (const ch of node.children) emit(ch, level + 1);
      if (level === 4 && node.children.length === 0) {
        // compact list
      }
    }
  };
  for (const branch of root.children) {
    emit(branch, 1);
    if (lines[lines.length - 1] !== '') lines.push('');
  }
  return `${lines.join('\n').replace(/\n{3,}/g, '\n\n').trimEnd()}\n`;
}

export default class MindToMarkdownPanel extends View {
  init() {
    this.mode = 'article';
    this.status = '';
    for (const [key, reason] of [
      ['read_mindmap', '读取当前思维导图的大纲层级用于转换导出'],
      ['clipboard', '一键复制转换后的文稿到剪贴板'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  copyText(text, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制导图转换结果到剪贴板');
      const res = parse(call('writeClipboard', text));
      this.status = res.ok ? '已复制到剪贴板！' : '请先授予剪贴板权限';
      if (res.ok) call('notify', '已复制导图文稿', 'info');
    } catch (_) {}
    cx.notify();
  }

  insertMd(text, cx) {
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将导图大纲追加到当前 Markdown 文档');
      const res = parse(call('insertMarkdown', `\n${text}\n`));
      this.status = res.ok ? '已追加到当前 Markdown 文档！' : (res.error || '请先打开一篇 Markdown 文档并授予写入权限');
      if (res.ok) call('notify', '已插入 Markdown', 'info');
    } catch (_) {}
    cx.notify();
  }

  async saveFile(text, cx) {
    try {
      if (!opmio.isGranted('write_files')) opmio.requestPermission('write_files', '将导图转换结果保存到插件 data/exports/ 目录');
      await call('fsMkdir', 'exports');
      const ext = this.mode === 'csv' ? 'csv' : 'md';
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const path = `exports/mind-${this.mode}-${stamp}.${ext}`;
      const res = parse(await call('fsWriteText', path, text));
      this.status = res.ok ? `已导出到：${path}` : (res.error || '导出失败：请允许写入本地文件权限');
      if (res.ok) call('notify', `已导出 ${path}`, 'info');
    } catch (_) {
      this.status = '本地导出失败';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const reply = parse(call('getMindmap'));
    const hasMind = reply.ok && reply.data && typeof reply.data.outline === 'string';
    const output = hasMind ? convertMindOutline(reply.data.outline, this.mode) : '';
    const count = hasMind ? Number(reply.data.topicCount) || 0 : 0;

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
      .child(div().text_size(14).font_weight(600).child('导图转结构化文稿'))
      .child(div().text_size(12).text_color(c('muted')).child(hasMind ? `${count} 个主题` : '未读取导图'));

    const modeTabs = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        MODES.map((m) =>
          btn(`mode-${m.id}`, m.label, (cx) => {
            this.mode = m.id;
            cx.notify();
          }, this.mode === m.id),
        ),
      );

    const actions = hasMind
      ? h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('copy', '复制文稿', (cx) => this.copyText(output, cx), true))
          .child(btn('insert-md', '追加到 Markdown', (cx) => this.insertMd(output, cx)))
          .child(btn('save', '导出本地文件', (cx) => this.saveFile(output, cx)))
          .child(btn('refresh', '刷新', (cx) => cx.notify()))
      : div().text_size(12).text_color(c('muted')).child('请先打开一张思维导图并授予「读取思维导图」权限。');

    const preview = v_flex()
      .gap(6)
      .p(10)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'))
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('转换预览（前 18 行）'))
      .child(div().text_size(12).line_height(1.55).child(output ? output.split('\n').slice(0, 18).join('\n') : '暂无内容'));

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(modeTabs)
      .child(actions);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(preview);
  }
}
