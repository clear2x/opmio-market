// 文档多格式导出器 — opmio API v4 插件脚本入口
// 支持 Markdown → 语义 HTML、邮件/IM 纯文本、锚点目录树与独立待办汇总表。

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

const TARGETS = [
  { id: 'html', label: '语义 HTML' },
  { id: 'plain', label: '邮件纯文本' },
  { id: 'toc', label: '目录树 TOC' },
  { id: 'todos', label: '待办汇总' },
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

function escapeHtml(text) {
  return String(text || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderInlineHtml(text) {
  return escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/~~([^~]+)~~/g, '<del>$1</del>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2">$1</a>');
}

function stripInline(text) {
  return String(text || '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '[$1]')
    .replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1 ($2)')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

/** 轻量化安全 Markdown → HTML 转换器（跳过原始脚本，完整转义 HTML）。 */
export function markdownToCleanHtml(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  let inCode = false;
  let codeLang = '';
  let codeBuf = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const raw of lines) {
    const fence = /^\s*```(.*)$/.exec(raw);
    if (fence) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeLang = fence[1].trim();
        codeBuf = [];
      } else {
        const cls = codeLang ? ` class="language-${escapeHtml(codeLang)}"` : '';
        out.push(`<pre><code${cls}>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        inCode = false;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(raw);
      continue;
    }

    const trimmed = raw.trim();
    if (!trimmed) {
      closeList();
      continue;
    }
    const h = /^(#{1,6})\s+(.+)$/.exec(trimmed);
    if (h) {
      closeList();
      const lvl = h[1].length;
      out.push(`<h${lvl}>${renderInlineHtml(h[2].trim())}</h${lvl}>`);
      continue;
    }
    if (/^[-*_]{3,}$/.test(trimmed)) {
      closeList();
      out.push('<hr />');
      continue;
    }
    const bq = /^>\s?(.*)$/.exec(trimmed);
    if (bq) {
      closeList();
      out.push(`<blockquote><p>${renderInlineHtml(bq[1])}</p></blockquote>`);
      continue;
    }
    const li = /^[-*+]\s+(.*)$/.exec(trimmed);
    if (li) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`  <li>${renderInlineHtml(li[1])}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${renderInlineHtml(trimmed)}</p>`);
  }
  closeList();
  return `<article class="opmio-doc">\n${out.join('\n')}\n</article>\n`;
}

/** 转为邮件 / 飞书 / 微信群可直接粘贴的清晰纯文本。 */
export function markdownToPlainEmail(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  let inCode = false;
  let sectionNo = 0;

  for (const raw of lines) {
    if (/^\s*```/.test(raw)) {
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      out.push(`    ${raw}`);
      continue;
    }
    const t = raw.trim();
    if (!t) {
      if (out.length > 0 && out[out.length - 1] !== '') out.push('');
      continue;
    }
    const h = /^(#{1,6})\s+(.+)$/.exec(t);
    if (h) {
      const lvl = h[1].length;
      const title = stripInline(h[2]);
      if (lvl === 1) out.push(`【${title}】`);
      else if (lvl === 2) {
        sectionNo += 1;
        out.push(`${sectionNo}. ${title}`);
      } else {
        out.push(`  · ${title}`);
      }
      continue;
    }
    const todo = /^[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(t);
    if (todo) {
      out.push(`${todo[1] === ' ' ? '[待办]' : '[已完成]'} ${stripInline(todo[2])}`);
      continue;
    }
    const li = /^[-*+]\s+(.*)$/.exec(t);
    if (li) {
      out.push(`• ${stripInline(li[1])}`);
      continue;
    }
    out.push(stripInline(t.replace(/^>\s?/, '')));
  }
  return `${out.join('\n').trim()}\n`;
}

/** 生成标准 Markdown 目录树（跳过代码块）。 */
export function buildMarkdownToc(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  let inCode = false;
  const items = [];
  for (const raw of lines) {
    if (/^\s*```/.test(raw)) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const h = /^(#{1,4})\s+(.+)$/.exec(raw.trim());
    if (!h) continue;
    const level = h[1].length;
    const title = stripInline(h[2]);
    const slug = title
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-');
    items.push(`${'  '.repeat(level - 1)}- [${title}](#${slug || 'section'})`);
  }
  return items.length > 0 ? `## 目录\n\n${items.join('\n')}\n` : '## 目录\n\n（当前文档尚未添加标题）\n';
}

/** 汇总所有待办与已完成任务。 */
export function extractTodoSummary(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  let inCode = false;
  const open = [];
  const done = [];
  lines.forEach((raw, idx) => {
    if (/^\s*```/.test(raw)) {
      inCode = !inCode;
      return;
    }
    if (inCode) return;
    const m = /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(raw);
    if (!m) return;
    const item = { line: idx + 1, text: m[2].trim() };
    if (m[1] === ' ') open.push(item);
    else done.push(item);
  });
  const total = open.length + done.length;
  const pct = total > 0 ? Math.round((done.length / total) * 100) : 100;
  const out = [
    '# 文档待办汇总',
    '',
    `> 完成进度：**${done.length} / ${total}**（${pct}%）`,
    '',
    `## 待完成（${open.length}）`,
    '',
    ...(open.length === 0 ? ['- 全部待办均已完成！'] : open.map((i) => `- [ ] 第 ${i.line} 行 · ${i.text}`)),
  ];
  if (done.length > 0) {
    out.push('', `## 已完成（${done.length}）`, '', ...done.map((i) => `- [x] 第 ${i.line} 行 · ${i.text}`));
  }
  return `${out.join('\n')}\n`;
}

export function exportMarkdownByTarget(markdown, target = 'html') {
  if (target === 'plain') return markdownToPlainEmail(markdown);
  if (target === 'toc') return buildMarkdownToc(markdown);
  if (target === 'todos') return extractTodoSummary(markdown);
  return markdownToCleanHtml(markdown);
}

export default class MdMultiExportPanel extends View {
  init() {
    this.target = 'html';
    this.status = '';
    for (const [key, reason] of [
      ['read_markdown', '读取当前 Markdown 正文以进行多格式转换'],
      ['clipboard', '一键复制导出结果到剪贴板'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
  }

  copyResult(text, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制转换结果到剪贴板');
      const res = parse(call('writeClipboard', text));
      this.status = res.ok ? '已复制到剪贴板！' : '请先允许剪贴板权限';
      if (res.ok) call('notify', '已复制导出内容', 'info');
    } catch (_) {}
    cx.notify();
  }

  insertToc(tocText, cx) {
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将生成的目录插入当前 Markdown 文档');
      const res = parse(call('insertMarkdown', `\n${tocText}\n`));
      this.status = res.ok ? '已将目录树追加到当前文档末尾！' : (res.error || '插入失败');
      if (res.ok) call('notify', '已插入目录树', 'info');
    } catch (_) {}
    cx.notify();
  }

  async saveToDisk(text, cx) {
    try {
      if (!opmio.isGranted('write_files')) opmio.requestPermission('write_files', '将导出的文档写入插件 data/exports/ 目录');
      await call('fsMkdir', 'exports');
      const ext = this.target === 'html' ? 'html' : this.target === 'plain' ? 'txt' : 'md';
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const file = `exports/doc-${this.target}-${stamp}.${ext}`;
      const payload = this.target === 'html'
        ? `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><style>body{max-width:780px;margin:32px auto;padding:0 20px;font:15px/1.75 system-ui,-apple-system,sans-serif;color:#1f2937}pre{background:#f3f4f6;padding:12px;border-radius:8px;overflow:auto}code{font-family:ui-monospace,monospace}blockquote{border-left:3px solid #cbd5e1;margin:12px 0;padding-left:12px;color:#475569}</style></head><body>\n${text}</body></html>\n`
        : text;
      const res = parse(await call('fsWriteText', file, payload));
      this.status = res.ok ? `已保存到插件数据目录：${file}` : (res.error || '保存失败：请允许写入文件权限');
      if (res.ok) call('notify', `已保存 ${file}`, 'info');
    } catch (_) {
      this.status = '保存文件失败';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const reply = parse(call('getMarkdown'));
    const output = reply.ok ? exportMarkdownByTarget(reply.data, this.target) : '';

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
      .child(div().text_size(14).font_weight(600).child('文档多格式导出器'))
      .child(div().text_size(12).text_color(c('muted')).child(reply.ok ? `${output.length} 字符` : '未读取文档'));

    const tabs = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        TARGETS.map((t) =>
          btn(`tgt-${t.id}`, t.label, (cx) => {
            this.target = t.id;
            cx.notify();
          }, this.target === t.id),
        ),
      );

    const actions = reply.ok
      ? h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('copy', '一键复制', (cx) => this.copyResult(output, cx), true))
          .child(btn('save', '导出本地文件', (cx) => this.saveToDisk(output, cx)))
          .children(this.target === 'toc' ? [btn('ins-toc', '插入正文', (cx) => this.insertToc(output, cx))] : [])
          .child(btn('refresh', '刷新', (cx) => cx.notify()))
      : div().text_size(12).text_color(c('muted')).child('请先打开一篇 Markdown 文档并授予「读取 Markdown 文档」权限。');

    const preview = v_flex()
      .gap(6)
      .p(10)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'))
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('导出预览（前 18 行）'))
      .child(div().text_size(12).line_height(1.55).child(output ? output.split('\n').slice(0, 18).join('\n') : '暂无内容'));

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
    return root.child(preview);
  }
}
