// 网文敏感词与文风体检 — opmio API v4 插件脚本入口
// 敏感词扫描（支持本地自定义词库）、高频口癖/水词检测、手机端长段预警、对话占比与一键标点规范化。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'novel_proofread_custom_words_v1';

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

// 默认内建的基础网文发稿常见误触高危词示例（作者可自由通过 custom-words.txt 扩充）
export const DEFAULT_SENSITIVE_WORDS = [
  '血腥屠杀', '残忍肢解', '自杀轻生', '违禁药物', '非法集资', '地下赌场',
  '暴力血腥', '极端组织', '邪教仪式', '制毒贩毒',
];

// 网文常见高频口癖 / 灌水副词
export const DEFAULT_CLICHE_WORDS = [
  '竟然', '缓缓', '微微', '不禁', '淡淡', '不由得', '此时此刻', '顿时',
  '冷笑一声', '嘴角勾起', '倒吸一口凉气', '瞳孔骤缩', '恐怖如斯', '只见',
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

function countAll(text, needle) {
  if (!needle) return 0;
  let count = 0;
  let idx = text.indexOf(needle);
  while (idx !== -1) {
    count += 1;
    idx = text.indexOf(needle, idx + needle.length);
  }
  return count;
}

/** 全面分析小说章节的敏感词、口癖词频、手机端段落节奏、对话占比与标点混用。 */
export function analyzeNovelDraft(markdown, customSensitive = []) {
  const source = String(markdown || '');
  const lines = source.split(/\r?\n/);
  const sensitiveList = [...new Set([...DEFAULT_SENSITIVE_WORDS, ...(Array.isArray(customSensitive) ? customSensitive : [])])]
    .map((w) => String(w || '').trim())
    .filter(Boolean);

  const sensitiveHits = [];
  for (const word of sensitiveList) {
    let total = 0;
    const hitLines = [];
    for (let i = 0; i < lines.length; i += 1) {
      const c = countAll(lines[i], word);
      if (c > 0) {
        total += c;
        if (hitLines.length < 3) hitLines.push(i + 1);
      }
    }
    if (total > 0) sensitiveHits.push({ word, count: total, lines: hitLines });
  }

  const clicheHits = [];
  for (const word of DEFAULT_CLICHE_WORDS) {
    const total = countAll(source, word);
    if (total >= 3) clicheHits.push({ word, count: total });
  }
  clicheHits.sort((a, b) => b.count - a.count);

  let totalDense = 0;
  let dialogueChars = 0;
  let longMobileParas = 0;
  let maxPara = 0;
  let halfPunctMix = 0;
  let exclamationBurst = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^#{1,6}\s/.test(line) || /^>/.test(line) || /^```/.test(line)) continue;
    const len = Array.from(line.replace(/\s+/g, '')).length;
    totalDense += len;
    if (len > maxPara) maxPara = len;
    if (len > 140) longMobileParas += 1;

    const quoteMatches = line.match(/[“「『][^”」』]*[”」』]/g) || [];
    for (const q of quoteMatches) dialogueChars += Array.from(q).length;

    if (/[\u4e00-\u9fff][,!?;:]/.test(line) || /"[\u4e00-\u9fff]/.test(line)) halfPunctMix += 1;
    if (/[！!]{2,}/.test(line)) exclamationBurst += 1;
  }

  const dialogueRatio = totalDense > 0 ? Math.round((dialogueChars / totalDense) * 100) : 0;
  const findings = [];

  if (sensitiveHits.length > 0) {
    const detail = sensitiveHits
      .slice(0, 5)
      .map((h) => `「${h.word}」×${h.count}（第 ${h.lines.join('/')} 行）`)
      .join('、');
    findings.push({ severity: 'danger', title: `命中 ${sensitiveHits.length} 个高危敏感词`, detail });
  }
  if (clicheHits.length > 0) {
    const detail = clicheHits
      .slice(0, 5)
      .map((h) => `「${h.word}」×${h.count}`)
      .join('、');
    findings.push({ severity: 'warn', title: '高频口癖 / 重复副词', detail: `${detail}，建议替换动词或删去冗余修饰` });
  }
  if (longMobileParas > 0) {
    findings.push({
      severity: 'warn',
      title: '手机端过长段落预警',
      detail: `${longMobileParas} 段超过 140 字（最长 ${maxPara} 字），网文移动端建议拆成 2～4 行短段`,
    });
  }
  if (halfPunctMix > 0) {
    findings.push({
      severity: 'warn',
      title: '中英文标点混用',
      detail: `${halfPunctMix} 行存在中文紧接半角标点或英文双引号，可点击「规范标点」一键修复`,
    });
  }
  if (exclamationBurst > 0) {
    findings.push({ severity: 'info', title: '连续感叹号偏多', detail: `${exclamationBurst} 处出现连续感叹号（!! / ！！），建议克制情绪符号` });
  }
  if (totalDense >= 500 && dialogueRatio < 15) {
    findings.push({ severity: 'info', title: '对话占比偏低', detail: `当前对话占比 ${dialogueRatio}%，大段纯叙述容易让读者疲劳` });
  }

  return {
    stats: [
      { label: '正文字数', value: totalDense },
      { label: '对话占比', value: `${dialogueRatio}%` },
      { label: '最长段落', value: `${maxPara}字` },
      { label: '高危词', value: sensitiveHits.length },
    ],
    sensitiveHits,
    clicheHits,
    findings,
  };
}

/** 一键将敏感词替换为等长星号（或安全脱敏），不破坏原有行结构。 */
export function sanitizeSensitiveWords(markdown, customSensitive = []) {
  let out = String(markdown || '');
  const list = [...new Set([...DEFAULT_SENSITIVE_WORDS, ...(Array.isArray(customSensitive) ? customSensitive : [])])]
    .map((w) => String(w || '').trim())
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  let replaced = 0;
  for (const word of list) {
    const count = countAll(out, word);
    if (count > 0) {
      replaced += count;
      const mask = word.length > 1 ? `${word[0]}${'*'.repeat(word.length - 1)}` : '*';
      out = out.split(word).join(mask);
    }
  }
  return { text: out, replaced };
}

/** 一键规范化中文正文里的常见半角标点与成对英文双引号（跳过代码块）。 */
export function normalizeNovelPunctuation(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  let inFence = false;
  let openQuote = true;
  const fixed = lines.map((line) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence || /^#{1,6}\s/.test(line)) return line;
    let s = line
      .replace(/([\u4e00-\u9fff]),/g, '$1，')
      .replace(/([\u4e00-\u9fff])\?/g, '$1？')
      .replace(/([\u4e00-\u9fff])!/g, '$1！')
      .replace(/([\u4e00-\u9fff]);/g, '$1；')
      .replace(/([\u4e00-\u9fff]):(?!\/\/)/g, '$1：')
      .replace(/\.{3,}/g, '……');
    s = s.replace(/"/g, () => {
      const q = openQuote ? '“' : '”';
      openQuote = !openQuote;
      return q;
    });
    return s;
  });
  return fixed.join('\n');
}

export default class NovelProofreadPanel extends View {
  init() {
    this.customWords = [];
    this.message = '';
    this.loaded = false;

    for (const [key, reason] of [
      ['read_markdown', '读取当前章节正文进行敏感词、口癖与节奏体检'],
      ['storage', '读取与保存自定义敏感词库'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
    this.loadCustomWords();
  }

  async loadCustomWords() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && Array.isArray(res.data)) this.customWords = res.data;
    } catch (_) {}
  }

  async importCustomWordFile(cx) {
    try {
      if (!opmio.isGranted('read_files')) {
        opmio.requestPermission('read_files', '从插件数据目录读取 custom-words.txt 自定义敏感词表');
      }
      const res = parse(await call('fsReadText', 'custom-words.txt'));
      if (!res.ok) {
        this.message = '未找到 custom-words.txt（可放在本插件 data/ 目录下，每行一个词）';
      } else {
        const words = String(res.data || '')
          .split(/\r?\n/)
          .map((w) => w.trim())
          .filter((w) => w && !w.startsWith('#'));
        this.customWords = [...new Set(words)];
        await call('storageSet', STORAGE_KEY, JSON.stringify(this.customWords));
        this.message = `已导入 ${this.customWords.length} 个自定义词条！`;
        call('notify', `已导入 ${this.customWords.length} 个自定义敏感词`, 'info');
      }
    } catch (_) {
      this.message = '读取自定义词库失败';
    }
    cx.notify();
  }

  applySanitize(cx) {
    try {
      if (!opmio.isGranted('write_markdown')) {
        opmio.requestPermission('write_markdown', '将命中的敏感词替换为脱敏星号写回文档');
      }
      const md = parse(call('getMarkdown'));
      if (!md.ok) {
        this.message = '无法读取当前 Markdown 正文';
        cx.notify();
        return;
      }
      const { text, replaced } = sanitizeSensitiveWords(md.data, this.customWords);
      if (replaced === 0) {
        this.message = '当前正文未命中任何高危敏感词，无需脱敏。';
      } else {
        const wr = parse(call('setMarkdown', text));
        this.message = wr.ok ? `已自动脱敏 ${replaced} 处敏感词（支持 ⌘Z 撤销）。` : (wr.error || '写回失败');
      }
    } catch (_) {
      this.message = '脱敏执行失败';
    }
    cx.notify();
  }

  applyPunctuation(cx) {
    try {
      if (!opmio.isGranted('write_markdown')) {
        opmio.requestPermission('write_markdown', '一键修复中英文标点与引号混用');
      }
      const md = parse(call('getMarkdown'));
      if (!md.ok) return;
      const fixed = normalizeNovelPunctuation(md.data);
      if (fixed === md.data) {
        this.message = '当前正文标点已很规范，无需改动。';
      } else {
        const wr = parse(call('setMarkdown', fixed));
        this.message = wr.ok ? '已完成中文全角标点与成对引号规范化！' : (wr.error || '写回失败');
      }
    } catch (_) {
      this.message = '标点规范化失败';
    }
    cx.notify();
  }

  copyReport(report, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制体检报告到剪贴板');
      const lines = [
        '【网文敏感词与文风体检报告】',
        report.stats.map((s) => `${s.label}：${s.value}`).join(' ｜ '),
        ...(report.findings.length === 0
          ? ['结论：未发现明显敏感词、口癖或排版问题。']
          : report.findings.map((f) => `- [${f.severity.toUpperCase()}] ${f.title}：${f.detail}`)),
      ];
      const res = parse(call('writeClipboard', lines.join('\n')));
      this.message = res.ok ? '已复制体检报告到剪贴板' : '请先授予剪贴板权限';
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const md = parse(call('getMarkdown'));
    const report = md.ok ? analyzeNovelDraft(md.data, this.customWords) : null;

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
      .child(div().text_size(14).font_weight(600).child('网文敏感词与文风体检'))
      .child(div().text_size(12).text_color(c('muted')).child(`词库 ${DEFAULT_SENSITIVE_WORDS.length + this.customWords.length} 词`));

    const actions = h_flex()
      .gap(6)
      .flex_wrap()
      .child(btn('recheck', '重新体检', (cx) => cx.notify(), true))
      .child(btn('sanitize', '一键脱敏', (cx) => this.applySanitize(cx)))
      .child(btn('punct', '规范标点', (cx) => this.applyPunctuation(cx)))
      .child(btn('import-words', '导入本地词库', (cx) => this.importCustomWordFile(cx)))
      .child(btn('copy-rep', '复制报告', (cx) => report && this.copyReport(report, cx)));

    const statsRow = report
      ? h_flex()
          .gap(12)
          .flex_wrap()
          .children(
            report.stats.map((s) =>
              h_flex()
                .gap(4)
                .px(8)
                .py(4)
                .rounded(6)
                .bg(c('surface2'))
                .child(div().text_size(12).text_color(c('muted')).child(s.label))
                .child(div().text_size(12).font_weight(600).child(String(s.value))),
            ),
          )
      : div().text_size(12).text_color(c('muted')).child('请先打开一篇 Markdown 小说章节并授予读取权限。');

    const body = v_flex().gap(8);
    if (report) {
      if (report.findings.length === 0) {
        body.child(
          div()
            .p(10)
            .rounded(8)
            .bg(c('surface2'))
            .text_size(12)
            .text_color(c('success'))
            .child('体检通过：未检出敏感词、高频口癖或手机端长段问题，可直接发稿！'),
        );
      } else {
        for (const f of report.findings) {
          const tone = f.severity === 'danger' ? c('danger') : f.severity === 'warn' ? c('warn') : c('muted');
          body.child(
            v_flex()
              .gap(3)
              .p(10)
              .rounded(8)
              .bg(c('surface2'))
              .border_1()
              .border_color(c('border'))
              .child(div().text_size(13).font_weight(600).text_color(tone).child(f.title))
              .child(div().text_size(12).text_color(c('muted')).child(f.detail)),
          );
        }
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
      .child(actions)
      .child(statsRow);
    if (this.message) root.child(div().text_size(12).text_color(c('accent')).child(this.message));
    return root.child(body);
  }
}
