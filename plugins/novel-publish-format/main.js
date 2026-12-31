// 网文排版与多平台发稿 — opmio API v4 插件脚本入口
// 支持起点/番茄、晋江、纯文本排版清洗、按章节拆分导出本地 TXT、剪贴板一键复制与可选 Webhook 推送。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'novel_publish_prefs_v1';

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

const PLATFORMS = [
  { id: 'qidian', label: '起点 / 番茄', desc: '段首双全角空格 + 段间空行 + 自动剔除草稿备注' },
  { id: 'jjwxc', label: '晋江 / 紧凑', desc: '段首双全角空格 + 紧凑单换行 + 保留章节标题' },
  { id: 'plain', label: '无缩进纯文本', desc: '清除全部 Markdown 标记 + 段间单空行（适合公众号/豆瓣）' },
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

function stripInlineMarkdown(line) {
  return String(line || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .trim();
}

/** 将 Markdown 小说稿按目标网文平台规则清洗并重排，返回 { title, body, netChars, paragraphs }。 */
export function formatForPlatform(markdown, platformId = 'qidian') {
  const lines = String(markdown || '').split(/\r?\n/);
  let inFence = false;
  let chapterTitle = '';
  const paragraphs = [];

  for (const raw of lines) {
    if (/^\s*```/.test(raw)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;

    // 剔除草稿期 HTML 注释、伏笔待办、设定批注引用块与水平线
    if (/^<!--[\s\S]*-->$/.test(trimmed)) continue;
    if (/^[-*+]\s+\[[ xX]\]\s*/.test(trimmed)) continue;
    if (/^>\s*\*\*(?:时间|地点|主视角|本章冲突)/.test(trimmed)) continue;
    if (/^[-*_]{3,}$/.test(trimmed)) continue;

    const h = /^#{1,3}\s+(.+)$/.exec(trimmed);
    if (h) {
      const cleanTitle = stripInlineMarkdown(h[1]);
      if (!chapterTitle) chapterTitle = cleanTitle;
      else paragraphs.push({ isHeading: true, text: cleanTitle });
      continue;
    }

    const clean = stripInlineMarkdown(trimmed.replace(/^>\s*/, '').replace(/^[\u3000\s]+/, ''));
    if (clean) paragraphs.push({ isHeading: false, text: clean });
  }

  const indent = platformId === 'plain' ? '' : '\u3000\u3000';
  const sep = platformId === 'jjwxc' ? '\n' : '\n\n';
  const rendered = paragraphs.map((p) => (p.isHeading ? p.text : `${indent}${p.text}`));
  const body = (chapterTitle ? [chapterTitle, ...rendered] : rendered).join(sep);
  const netChars = Array.from(body.replace(/[\s\u3000]+/g, '')).length;

  return { title: chapterTitle || '未命名章节', body, netChars, paragraphCount: paragraphs.length };
}

/** 按二级/一级标题把长篇 Markdown 拆分成多章，便于批量导出本地章节 TXT。 */
export function splitChapters(markdown, platformId = 'qidian') {
  const lines = String(markdown || '').split(/\r?\n/);
  const chunks = [];
  let current = [];

  for (const line of lines) {
    if (/^#{1,2}\s+/.test(line.trim()) && current.some((l) => l.trim() !== '')) {
      chunks.push(current.join('\n'));
      current = [line];
    } else {
      current.push(line);
    }
  }
  if (current.some((l) => l.trim() !== '')) chunks.push(current.join('\n'));

  return chunks.map((chunk, idx) => {
    const formatted = formatForPlatform(chunk, platformId);
    const safeTitle = formatted.title.replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 36) || `chapter_${idx + 1}`;
    const filename = `${String(idx + 1).padStart(3, '0')}_${safeTitle}.txt`;
    return { index: idx + 1, filename, ...formatted };
  });
}

export default class NovelPublishPanel extends View {
  init() {
    this.platform = 'qidian';
    this.webhookUrl = '';
    this.status = '';
    this.loaded = false;

    for (const [key, reason] of [
      ['read_markdown', '读取当前章节正文用于网文平台排版与字数统计'],
      ['clipboard', '将排版清洗后的净稿一键复制到剪贴板'],
      ['storage', '记住你偏好的网文平台排版预设'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
    this.loadPrefs();
  }

  async loadPrefs() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && res.data && typeof res.data === 'object') {
        if (PLATFORMS.some((p) => p.id === res.data.platform)) this.platform = res.data.platform;
        if (typeof res.data.webhookUrl === 'string') this.webhookUrl = res.data.webhookUrl;
      }
    } catch (_) {}
  }

  async savePrefs() {
    try {
      await call('storageSet', STORAGE_KEY, JSON.stringify({ platform: this.platform, webhookUrl: this.webhookUrl }));
    } catch (_) {}
  }

  copyFormatted(formatted, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制排版后的章节净稿到剪贴板');
      const res = parse(call('writeClipboard', formatted.body));
      if (res.ok) {
        this.status = `已复制「${formatted.title}」（净字数 ${formatted.netChars} 字），可直接去平台粘贴发稿！`;
        call('notify', `已复制 ${formatted.netChars} 字净稿`, 'info');
      } else {
        this.status = '复制失败：请先授予剪贴板权限';
      }
    } catch (_) {
      this.status = '复制失败';
    }
    cx.notify();
  }

  async exportChapters(markdown, cx) {
    try {
      if (!opmio.isGranted('write_files')) {
        opmio.requestPermission('write_files', '将排版后的章节 TXT 写入本插件 data/exports/ 目录');
      }
      const chapters = splitChapters(markdown, this.platform);
      await call('fsMkdir', 'exports');
      let written = 0;
      for (const ch of chapters) {
        const res = parse(await call('fsWriteText', `exports/${ch.filename}`, `${ch.body}\n`));
        if (res.ok) written += 1;
      }
      this.status = written > 0
        ? `已导出 ${written} 个章节 TXT 到插件 data/exports/ 目录`
        : '导出未成功：请确认已授予「写入本地文件」权限';
      if (written > 0) call('notify', `已导出 ${written} 章 TXT`, 'info');
    } catch (_) {
      this.status = '导出章节文件失败';
    }
    cx.notify();
  }

  async pushWebhook(formatted, cx) {
    if (!this.webhookUrl) {
      this.status = '尚未配置远程草稿箱 Webhook（可在插件 data/storage.json 中写入 webhookUrl 字段后启用）';
      cx.notify();
      return;
    }
    try {
      if (!opmio.isGranted('network')) {
        opmio.requestPermission('network', `将排版后的章节推送到你配置的草稿箱接口：${this.webhookUrl}`);
      }
      const res = parse(
        await call(
          'netFetch',
          JSON.stringify({
            url: this.webhookUrl,
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              platform: this.platform,
              title: formatted.title,
              netChars: formatted.netChars,
              content: formatted.body,
            }),
            timeout_ms: 10000,
          }),
        ),
      );
      this.status = res.ok && res.data?.ok
        ? `已成功推送「${formatted.title}」到远程草稿箱（HTTP ${res.data.status}）`
        : `推送未成功：${res.error || res.data?.status_text || '请检查网络权限与接口地址'}`;
    } catch (_) {
      this.status = '网络推送异常';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const mdReply = parse(call('getMarkdown'));
    const rawMd = mdReply.ok ? String(mdReply.data || '') : '';
    const formatted = mdReply.ok ? formatForPlatform(rawMd, this.platform) : null;
    const chapterCount = mdReply.ok ? splitChapters(rawMd, this.platform).length : 0;
    const currentPlat = PLATFORMS.find((p) => p.id === this.platform) || PLATFORMS[0];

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
      .child(div().text_size(14).font_weight(600).child('网文排版与多平台发稿'))
      .child(div().text_size(12).text_color(c('muted')).child(formatted ? `净字数 ${formatted.netChars} · ${chapterCount} 章` : '未读取正文'));

    const platTabs = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        PLATFORMS.map((p) =>
          btn(
            `plat-${p.id}`,
            p.label,
            (cx) => {
              this.platform = p.id;
              this.savePrefs();
              cx.notify();
            },
            this.platform === p.id,
          ),
        ),
      );

    const actionRow = formatted
      ? h_flex()
          .gap(6)
          .flex_wrap()
          .child(btn('copy-pub', '一键复制发稿净稿', (cx) => this.copyFormatted(formatted, cx), true))
          .child(btn('export-txt', `分章导出 TXT（${chapterCount}）`, (cx) => this.exportChapters(rawMd, cx)))
          .child(btn('push-hook', '推送草稿箱 Webhook', (cx) => this.pushWebhook(formatted, cx)))
      : div().text_size(12).text_color(c('muted')).child('请先打开一篇 Markdown 小说稿并允许读取权限。');

    const previewLines = formatted ? formatted.body.split('\n').slice(0, 12).join('\n') : '';
    const previewCard = v_flex()
      .gap(6)
      .p(10)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'))
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child(`排版规则：${currentPlat.desc}`))
      .child(
        div()
          .text_size(12)
          .line_height(1.6)
          .child(previewLines || '（当前文档暂无正文内容）'),
      );

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(platTabs)
      .child(actionRow);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(previewCard);
  }
}
