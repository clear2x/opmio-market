// 文档大纲与待办看板 — opmio API v4 插件脚本入口
// 分节字数统计、交互式待办勾选改写、标题自动多级编号 / 去编号与目录树生成。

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

function denseLen(text) {
  return Array.from(String(text || '').replace(/\s+/g, '')).length;
}

/** 解析 Markdown 文档的章节树（带每节字数）和所有待办项（带行号）。 */
export function parseOutlineAndTodos(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const sections = [];
  const todos = [];
  let inFence = false;
  let current = null;
  let totalWords = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const h = /^(#{1,4})\s+(.+)$/.exec(line.trim());
    if (h) {
      current = { level: h[1].length, title: h[2].trim(), line: i + 1, words: 0 };
      sections.push(current);
      continue;
    }
    const todo = /^(\s*[-*+]\s+)\[([ xX])\]\s+(.*)$/.exec(line);
    if (todo) {
      todos.push({ lineIndex: i, line: i + 1, done: todo[2] !== ' ', text: todo[3].trim() });
    }
    const w = denseLen(line);
    totalWords += w;
    if (current) current.words += w;
  }

  return { sections, todos, totalWords };
}

/** 切换 Markdown 指定行的待办勾选状态（纯函数）。 */
export function toggleTodoAtLine(markdown, lineIndex) {
  const lines = String(markdown || '').split(/\r?\n/);
  if (lineIndex < 0 || lineIndex >= lines.length) return markdown;
  const line = lines[lineIndex];
  if (/^\s*[-*+]\s+\[ \]/.test(line)) {
    lines[lineIndex] = line.replace(/^(\s*[-*+]\s+)\[ \]/, '$1[x]');
  } else if (/^\s*[-*+]\s+\[[xX]\]/.test(line)) {
    lines[lineIndex] = line.replace(/^(\s*[-*+]\s+)\[[xX]\]/, '$1[ ]');
  }
  return lines.join('\n');
}

/** 给 H2–H4 标题自动添加多级编号（1. / 1.1 / 1.1.1），跳过 H1 与代码块。 */
export function numberHeadings(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  let inFence = false;
  const counters = [0, 0, 0];
  return lines
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      const m = /^(#{2,4})\s+(.*)$/.exec(line);
      if (!m) return line;
      const depth = m[1].length - 2; // 0 for H2, 1 for H3, 2 for H4
      const stripped = m[2].replace(/^\d+(?:\.\d+)*\.?\s+/, '').trim();
      counters[depth] += 1;
      for (let d = depth + 1; d < counters.length; d += 1) counters[d] = 0;
      const num = counters.slice(0, depth + 1).map((n) => Math.max(1, n)).join('.');
      const suffix = depth === 0 ? '.' : '';
      return `${m[1]} ${num}${suffix} ${stripped}`;
    })
    .join('\n');
}

/** 移除 H2–H4 标题开头的数字编号（跳过代码块）。 */
export function stripHeadingNumbers(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  let inFence = false;
  return lines
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      const m = /^(#{2,4})\s+\d+(?:\.\d+)*\.?\s+(.*)$/.exec(line);
      return m ? `${m[1]} ${m[2].trim()}` : line;
    })
    .join('\n');
}

export default class MarkdownOutlinePanel extends View {
  init() {
    this.tab = 'outline';
    this.status = '';
    for (const [key, reason] of [
      ['read_markdown', '读取当前 Markdown 标题大纲、字数分布与待办清单'],
      ['write_markdown', '支持直接勾选待办与一键编号标题'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  applyTransform(fn, msg, cx) {
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '更新当前 Markdown 文档标题或待办状态');
      const md = parse(call('getMarkdown'));
      if (!md.ok) return;
      const next = fn(md.data);
      if (next === md.data) {
        this.status = '文档内容无需变更。';
      } else {
        const wr = parse(call('setMarkdown', next));
        this.status = wr.ok ? msg : (wr.error || '写回失败');
        if (wr.ok) call('notify', msg, 'info');
      }
    } catch (_) {
      this.status = '操作失败';
    }
    cx.notify();
  }

  copyToc(sections, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制文档目录大纲到剪贴板');
      const text = sections.map((s) => `${'  '.repeat(s.level - 1)}- ${s.title}`).join('\n');
      const res = parse(call('writeClipboard', text));
      this.status = res.ok ? `已复制 ${sections.length} 条目录到剪贴板` : '请先允许剪贴板权限';
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const reply = parse(call('getMarkdown'));
    const parsed = reply.ok ? parseOutlineAndTodos(reply.data) : null;
    const doneCount = parsed ? parsed.todos.filter((t) => t.done).length : 0;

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
      .child(div().text_size(14).font_weight(600).child('文档大纲与待办看板'))
      .child(
        div()
          .text_size(12)
          .text_color(c('muted'))
          .child(parsed ? `${parsed.totalWords} 字 · 约 ${Math.max(1, Math.ceil(parsed.totalWords / 400))} 分钟` : '未读取文档'),
      );

    const tabs = h_flex()
      .gap(6)
      .child(btn('tab-outline', `大纲 (${parsed ? parsed.sections.length : 0})`, (cx) => { this.tab = 'outline'; cx.notify(); }, this.tab === 'outline'))
      .child(btn('tab-todos', `待办 (${doneCount}/${parsed ? parsed.todos.length : 0})`, (cx) => { this.tab = 'todos'; cx.notify(); }, this.tab === 'todos'));

    const actions = parsed
      ? h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('num-on', '标题自动编号', (cx) => this.applyTransform(numberHeadings, '已完成多级标题编号（支持 ⌘Z 撤销）', cx)))
          .child(btn('num-off', '清除编号', (cx) => this.applyTransform(stripHeadingNumbers, '已清除标题数字编号', cx)))
          .child(btn('cp-toc', '复制目录', (cx) => this.copyToc(parsed.sections, cx)))
      : div().text_size(12).text_color(c('muted')).child('请先打开一篇 Markdown 文档并授予读取权限。');

    const body = v_flex().gap(6);
    if (parsed && this.tab === 'outline') {
      if (parsed.sections.length === 0) {
        body.child(div().text_size(12).text_color(c('muted')).child('当前文档还没有 H1–H4 标题。'));
      } else {
        for (const sec of parsed.sections.slice(0, 40)) {
          body.child(
            h_flex()
              .justify_between()
              .items_center()
              .pl((sec.level - 1) * 12 + 8)
              .pr(8)
              .py(5)
              .rounded(6)
              .bg(c('surface2'))
              .child(div().text_size(12).font_weight(sec.level <= 2 ? 600 : 400).child(sec.title))
              .child(div().text_size(11).text_color(c('muted')).child(`${sec.words} 字 · L${sec.line}`)),
          );
        }
      }
    } else if (parsed && this.tab === 'todos') {
      if (parsed.todos.length === 0) {
        body.child(div().text_size(12).text_color(c('muted')).child('文档中暂无 `- [ ]` 待办任务。'));
      } else {
        parsed.todos.slice(0, 30).forEach((todo, idx) => {
          body.child(
            div()
              .id(`todo-${idx}`)
              .px(10)
              .py(6)
              .rounded(6)
              .cursor_pointer()
              .bg(c('surface2'))
              .border_1()
              .border_color(todo.done ? c('border') : c('accent'))
              .on_click((_, cx) =>
                this.applyTransform(
                  (src) => toggleTodoAtLine(src, todo.lineIndex),
                  todo.done ? `已重新打开第 ${todo.line} 行待办` : `已完成第 ${todo.line} 行待办`,
                  cx,
                ),
              )
              .child(
                h_flex()
                  .justify_between()
                  .items_center()
                  .gap(8)
                  .child(
                    div()
                      .text_size(12)
                      .text_color(todo.done ? c('muted') : c('foreground'))
                      .child(`${todo.done ? '☑' : '☐'} ${todo.text}`),
                  )
                  .child(div().text_size(11).text_color(c('muted')).child(`L${todo.line}`)),
              ),
          );
        });
      }
    }

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(tabs)
      .child(actions);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(body);
  }
}
