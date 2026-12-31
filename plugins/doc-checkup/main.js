// 文档体检 — opmio API v4 插件脚本入口
//
// 只读体检：分析在本脚本里完成，结果画在本面板；画布左上角的「文档体检」胶囊一键打开它。
// 三个 analyze* 是纯函数并单独导出，便于在 Node 里直接测试；宿主只读 default。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

// ---------- 小工具 ----------

const SEVERITY_RANK = { danger: 0, warn: 1, info: 2 };

/**
 * 宿主给的文字可能是字符串，也可能是 TextBlock（`{ text, align, style, runs }`）；
 * 一律读成纯字符串，绝不让对象落进 `.trim()` 变成 "[object Object]"。
 */
const textOf = (value) => {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') return textOf(value.text ?? value.plain ?? value.value ?? '');
  return String(value);
};

/** 按严重程度排序：danger → warn → info。 */
function sorted(findings) {
  return findings.slice().sort((a, b) => (SEVERITY_RANK[a.severity] ?? 9) - (SEVERITY_RANK[b.severity] ?? 9));
}

/** 字数按码点计，emoji 也算一个字。 */
function chars(text) {
  return Array.from(String(text ?? '')).length;
}

/** 去掉所有空白后的字数。 */
function dense(text) {
  return chars(String(text ?? '').replace(/\s/g, ''));
}

/** 例子里只留前 max 个字。 */
function brief(text, max = 12) {
  const points = Array.from(String(text ?? '').replace(/\s+/g, ' ').trim());
  return points.length > max ? `${points.slice(0, max).join('')}…` : points.join('');
}

function quote(text) {
  return `「${text || '无文字'}」`;
}

/** 宿主回答都是 JSON 字符串；读不懂就当空的，不让面板白屏。 */
function parse(json) {
  try {
    return JSON.parse(json || '{}') || {};
  } catch (error) {
    return {};
  }
}

/** 调一个宿主函数，失败时退成 fallback。 */
function call(name, fallback) {
  try {
    const fn = opmio[name];
    return typeof fn === 'function' ? fn() : fallback;
  } catch (error) {
    return fallback;
  }
}

// ---------- 画布 ----------

function contains(outer, inner) {
  return outer.x <= inner.x && outer.y <= inner.y
    && outer.x + outer.w >= inner.x + inner.w && outer.y + outer.h >= inner.y + inner.h;
}

/** 两个矩形相交、互不包含，且交叠面积不小于较小矩形的 10%。 */
function overlaps(a, b) {
  const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (ix <= 0 || iy <= 0) return false;
  const smaller = Math.min(a.w * a.h, b.w * b.h);
  if (smaller <= 0) return false;
  if (contains(a, b) || contains(b, a)) return false;
  return (ix * iy) / smaller >= 0.1;
}

export function analyzeDiagram(nodes, edges, selectionCount = 0) {
  const list = Array.isArray(nodes) ? nodes : [];
  const wires = Array.isArray(edges) ? edges : [];
  const rects = list.map((node) => ({
    text: textOf(node?.text).trim(),
    x: Number(node?.x) || 0,
    y: Number(node?.y) || 0,
    w: Number(node?.w) || 0,
    h: Number(node?.h) || 0,
  }));
  const findings = [];

  const empty = rects.filter((rect) => rect.text === '').length;
  if (empty > 0) {
    findings.push({ severity: 'danger', title: '空文字节点', detail: `${empty} 个图形没有文字` });
  }

  const pairs = [];
  for (let i = 0; i < rects.length; i += 1) {
    for (let j = i + 1; j < rects.length; j += 1) {
      if (overlaps(rects[i], rects[j])) pairs.push([rects[i], rects[j]]);
    }
  }
  if (pairs.length > 0) {
    const examples = pairs.slice(0, 2).map(([a, b]) => `${quote(a.text)}与${quote(b.text)}`).join('、');
    findings.push({ severity: 'danger', title: '图形重叠', detail: `${pairs.length} 对图形叠在一起，例如${examples}` });
  }

  const seen = new Map();
  for (const rect of rects) {
    const key = rect.text.replace(/\s+/g, ' ').toLowerCase();
    if (!key) continue;
    const group = seen.get(key);
    if (group) group.count += 1;
    else seen.set(key, { text: rect.text, count: 1 });
  }
  const duplicates = [...seen.values()].filter((group) => group.count >= 2);
  if (duplicates.length > 0) {
    const examples = duplicates.slice(0, 2).map((group) => `「${brief(group.text)}」`).join('、');
    findings.push({ severity: 'warn', title: '重复文字', detail: `${duplicates.length} 组文字重复出现，例如${examples}` });
  }

  const huge = rects.filter((rect) => rect.w > 600 || rect.h > 400).length;
  if (huge > 0) {
    findings.push({ severity: 'info', title: '特大图形', detail: `${huge} 个图形超过 600×400，考虑拆分` });
  }

  const stats = [
    { label: '图形', value: rects.length },
    { label: '连线', value: wires.length },
    { label: '选中', value: Number(selectionCount) || 0 },
  ];
  if (rects.length > 0) stats.push({ label: '每图形连线', value: (wires.length / rects.length).toFixed(1) });

  return { stats, findings: sorted(findings) };
}

// ---------- Markdown ----------

const FENCE = /^\s{0,3}(`{3,}|~{3,})(.*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:\s|$)/;
const TODO = /^\s*[-*+]\s+\[ \]/;
const DONE = /^\s*[-*+]\s+\[[xX]\]/;
const EMPTY_LINK = /!?\[[^\]]*\]\(\s*\)/;

export function analyzeMarkdown(text) {
  const source = textOf(text);
  const lines = source.split(/\r?\n/);
  const findings = [];
  let inFence = false;
  let fenceChar = '';
  let fenceLength = 0;
  let previousLevel = 0;
  let headings = 0;
  let fences = 0;
  let skips = 0;
  let firstSkip = null;
  let noLanguage = 0;
  let firstNoLanguage = 0;
  let todo = 0;
  let done = 0;
  let emptyLinks = 0;
  let firstEmptyLink = 0;
  let paragraph = 0;
  let longParagraphs = 0;
  let longest = 0;

  const closeParagraph = () => {
    if (paragraph > 0) {
      if (paragraph > longest) longest = paragraph;
      if (paragraph >= 300) longParagraphs += 1;
    }
    paragraph = 0;
  };

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const number = index + 1;

    // 围栏先行：围栏里的标题、任务、链接与 ``` 都只是示例文本，什么也不查。
    const fence = FENCE.exec(line);
    if (inFence) {
      if (fence && fence[1][0] === fenceChar && fence[1].length >= fenceLength && fence[2].trim() === '') {
        inFence = false;
      }
      continue;
    }
    if (fence) {
      inFence = true;
      fenceChar = fence[1][0];
      fenceLength = fence[1].length;
      fences += 1;
      if (fence[2].trim() === '') {
        noLanguage += 1;
        if (firstNoLanguage === 0) firstNoLanguage = number;
      }
      closeParagraph();
      continue;
    }

    if (TODO.test(line)) todo += 1;
    else if (DONE.test(line)) done += 1;
    if (EMPTY_LINK.test(line)) {
      emptyLinks += 1;
      if (firstEmptyLink === 0) firstEmptyLink = number;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const level = heading[1].length;
      headings += 1;
      if (previousLevel > 0 && level > previousLevel + 1) {
        skips += 1;
        if (!firstSkip) firstSkip = { number, from: previousLevel, to: level };
      }
      previousLevel = level;
      closeParagraph();
      continue;
    }
    if (line.trim() === '') {
      closeParagraph();
      continue;
    }
    paragraph += dense(line);
  }
  closeParagraph();

  if (skips > 0) {
    findings.push({
      severity: 'warn',
      title: '标题跳级',
      detail: `第 ${firstSkip.number} 行从 H${firstSkip.from} 跳到 H${firstSkip.to}${skips > 1 ? `，共 ${skips} 处` : ''}`,
    });
  }
  if (todo > 0) {
    findings.push({ severity: 'warn', title: '未完成任务', detail: `${todo} 项待办还没做完（已完成 ${done} 项）` });
  }
  if (emptyLinks > 0) {
    findings.push({ severity: 'warn', title: '空链接', detail: `${emptyLinks} 个空链接，首次在第 ${firstEmptyLink} 行` });
  }
  if (noLanguage > 0) {
    findings.push({ severity: 'info', title: '代码块无语言', detail: `${noLanguage} 个代码块没有标语言，例如第 ${firstNoLanguage} 行` });
  }
  if (longParagraphs > 0) {
    findings.push({ severity: 'info', title: '过长段落', detail: `${longParagraphs} 段超过 300 字，最长 ${longest} 字` });
  }

  const count = dense(source);
  const stats = [
    { label: '字数', value: count },
    { label: '预计阅读', value: `${Math.max(1, Math.ceil(count / 400))} 分钟` },
    { label: '标题', value: headings },
    { label: '代码块', value: fences },
  ];
  return { stats, findings: sorted(findings) };
}

// ---------- 思维导图 ----------

const TOPIC = /^( *)- (.*)$/;

export function analyzeMind(outline, topicCount = 0) {
  const topics = [];
  for (const line of textOf(outline).split(/\r?\n/)) {
    const match = TOPIC.exec(line);
    if (!match) continue;
    topics.push({ depth: Math.floor(match[1].length / 2) + 1, text: match[2].trim() });
  }
  const findings = [];
  const maxDepth = topics.reduce((depth, topic) => Math.max(depth, topic.depth), 1);
  const branches = topics.filter((topic) => topic.depth === 1).length;
  const total = Number(topicCount) || topics.length + 1;

  if (maxDepth >= 6) {
    findings.push({ severity: 'warn', title: '分支过深', detail: `最深 ${maxDepth} 层，超过 5 层读起来吃力` });
  }
  const empty = topics.filter((topic) => topic.text === '').length;
  if (empty > 0) {
    findings.push({ severity: 'danger', title: '空主题', detail: `${empty} 个主题没有文字` });
  }
  const long = topics.filter((topic) => topic.text !== '' && chars(topic.text) > 24);
  if (long.length > 0) {
    const examples = long.slice(0, 2).map((topic) => `「${brief(topic.text)}」`).join('、');
    findings.push({ severity: 'warn', title: '过长主题', detail: `${long.length} 个主题超过 24 字，例如${examples}` });
  }
  if (branches === 1 && total > 2) {
    findings.push({
      severity: 'info',
      title: '只有一个一级分支',
      detail: `整张导图靠一条一级分支撑着 ${total} 个主题，考虑拆成几条并列分支`,
    });
  }

  const stats = [
    { label: '主题', value: total },
    { label: '一级分支', value: branches },
    { label: '最深层数', value: maxDepth },
  ];
  return { stats, findings: sorted(findings) };
}

// ---------- 面板 ----------

const EDITOR_NAMES = { diagram: '画布', mind: '思维导图', markdown: 'Markdown' };
const NO_DOCUMENT = '先打开一张图表、导图或 Markdown 文档';
const READ_FAILED = '读不到文档内容';

const PERMISSIONS = [
  { key: 'read_diagram', title: '读取文档内容', reason: '读取画布图形的位置与文字，用于查重叠、空文字与重复文字' },
  { key: 'read_markdown', title: '读取 Markdown 文档', reason: '读取正文，用于查标题跳级、代码块、链接与段落长度' },
  { key: 'read_mindmap', title: '读取思维导图', reason: '读取导图大纲，用于查分支深度与过长主题' },
];

// getTheme() 缺字段时退回宿主自己的主题 token，仍然跟随主题，不写死黑白。
const FALLBACK = {
  surface: 'surface',
  foreground: 'foreground',
  muted: 'muted_foreground',
  accent: 'accent',
  danger: 'destructive',
  warn: 'muted',
  success: 'muted',
};

// 发现的严重程度 → 主题颜色键；info 用 muted（面板保持安静，只有三级发现不刺眼）。
const SEVERITY_COLOR = { danger: 'danger', warn: 'warn', info: 'muted' };

function permissionHint(reply) {
  const permission = PERMISSIONS.find((entry) => entry.key === reply.permission_needed);
  return permission ? `需要「${permission.title}」权限：允许后重新打开本面板` : READ_FAILED;
}

export default class DocCheckupPanel extends View {
  init() {
    // 字段只在这里赋值：View 在 super() 里就调用 init，类字段声明会在之后覆盖掉它们。
    this.stats = [];
    this.findings = [];
    this.hint = '';
    this.editorName = '';

    // 缺哪个权限就在这里请求一次；render 里绝不弹窗。
    for (const permission of PERMISSIONS) {
      let granted = false;
      try {
        granted = opmio.isGranted(permission.key) === true;
      } catch (error) {
        granted = false;
      }
      if (!granted) {
        try {
          opmio.requestPermission(permission.key, permission.reason);
        } catch (error) {
          // 宿主没挂弹窗通道时，原因记在它自己的日志里。
        }
      }
    }
  }

  /** 读当前编辑器并体检；任何一步失败都退成一句提示。 */
  check(state) {
    const editor = EDITOR_NAMES[state.editor] ? state.editor : 'diagram';
    this.editorName = EDITOR_NAMES[editor];
    this.stats = [];
    this.findings = [];
    this.hint = '';
    let result = null;
    try {
      if (editor === 'diagram') {
        const reply = parse(call('getDiagram', '{}'));
        if (!reply.ok) {
          this.hint = permissionHint(reply);
          return;
        }
        const nodes = Array.isArray(reply.data?.nodes) ? reply.data.nodes : [];
        const edges = Array.isArray(reply.data?.edges) ? reply.data.edges : [];
        if (nodes.length === 0 && edges.length === 0) {
          this.hint = NO_DOCUMENT;
          return;
        }
        result = analyzeDiagram(nodes, edges, state.selectionCount);
      } else if (editor === 'mind') {
        const reply = parse(call('getMindmap', '{}'));
        if (!reply.ok) {
          this.hint = permissionHint(reply);
          return;
        }
        if (!reply.data) {
          this.hint = NO_DOCUMENT;
          return;
        }
        result = analyzeMind(reply.data.outline, reply.data.topicCount);
      } else {
        const reply = parse(call('getMarkdown', '{}'));
        if (!reply.ok) {
          this.hint = permissionHint(reply);
          return;
        }
        result = analyzeMarkdown(reply.data);
      }
    } catch (error) {
      this.hint = READ_FAILED;
      return;
    }
    this.stats = result.stats;
    this.findings = result.findings;
  }

  render() {
    const colors = parse(call('getTheme', '{}')).colors || {};
    const color = (key) => colors[key] || FALLBACK[key] || FALLBACK.muted;
    this.check(parse(call('getHostState', '{}')));

    const muted = (text) => div().text_size(12).text_color(color('muted')).child(text);
    const dot = (fill, size) => div().w(size).min_w(size).h(size).rounded(size / 2).bg(fill).flex_shrink(0);
    const title = (text) => div().text_size(13).line_height(1.4).font_weight(600).child(text);

    const header = h_flex()
      .items_center()
      .justify_between()
      .gap(8)
      .child(
        h_flex()
          .items_center()
          .gap(6)
          .child(dot(color('accent'), 10))
          .child(div().text_size(14).font_weight(600).child('文档体检')),
      )
      .child(div().text_size(12).text_color(color('muted')).child(this.editorName));

    const stats = this.stats.length > 0
      ? h_flex()
          .gap(12)
          .flex_wrap()
          .items_center()
          .children(
            this.stats.map((stat) =>
              h_flex()
                .items_center()
                .gap(4)
                .flex_shrink(0)
                .child(muted(stat.label))
                .child(div().text_size(12).font_weight(600).child(String(stat.value))),
            ),
          )
      : null;

    // 一条发现：左侧色点对齐标题行的视觉中心，右侧标题 + 说明。
    const row = (fill, heading, detail) =>
      h_flex()
        .items_start()
        .gap(8)
        .child(dot(fill, 8).mt(5))
        .child(
          v_flex()
            .gap(2)
            .min_w(0)
            .child(title(heading))
            .child(muted(detail)),
        );

    let body;
    if (this.hint) {
      body = muted(this.hint);
    } else if (this.findings.length === 0) {
      body = row(color('success'), '没有发现问题', '当前文档很整洁');
    } else {
      body = v_flex()
        .gap(10)
        .children(
          this.findings.map((finding) => row(color(SEVERITY_COLOR[finding.severity] || 'muted'), finding.title, finding.detail)),
        );
    }

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .bg(color('surface'))
      .text_color(color('foreground'))
      .child(header);
    if (stats) root.child(stats);
    return root.child(body);
  }
}
