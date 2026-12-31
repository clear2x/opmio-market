// 码字专注条 — opmio API v4 插件脚本入口
// 提供字数冲刺会话、净增字数/写速计算、软专注提醒与历史每日打卡持久化。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const GOAL_PRESETS = [1000, 2000, 3000, 4000, 6000, 10000];
const STORAGE_KEY = 'novel_focus_records_v1';

const FALLBACK = {
  surface: 'surface',
  surface2: 'surface',
  foreground: 'foreground',
  muted: 'muted_foreground',
  border: 'border',
  accent: 'accent',
  accentSoft: 'surface',
  accentText: 'accent',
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

/** 计算纯正文字数（去掉空白和常见 Markdown 标记，更贴近网文平台计费字数）。 */
export function countNovelChars(markdown) {
  const cleaned = String(markdown || '')
    .replace(/```[\s\S]*?```/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+>\d.]+\s+/gm, '')
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, '');
  return Array.from(cleaned).length;
}

/** 计算当前冲刺进度、净增字数与每小时写速。 */
export function computeSprintMetrics({ startWords, currentWords, goalWords, startedAtMs, nowMs }) {
  const delta = Math.max(0, (Number(currentWords) || 0) - (Number(startWords) || 0));
  const goal = Math.max(100, Number(goalWords) || 3000);
  const elapsedSec = Math.max(1, Math.floor(((Number(nowMs) || Date.now()) - (Number(startedAtMs) || Date.now())) / 1000));
  const elapsedMin = Math.max(1, Math.round(elapsedSec / 60));
  const perHour = Math.round((delta / elapsedSec) * 3600);
  const pct = Math.min(100, Math.round((delta / goal) * 100));
  const remaining = Math.max(0, goal - delta);
  return { delta, goal, elapsedSec, elapsedMin, perHour, pct, remaining, reached: delta >= goal };
}

/** 合并一条今日打卡记录并按日期倒序保留最近 14 天。 */
export function upsertDailyRecord(records, dateKey, addedWords, goalWords) {
  const list = Array.isArray(records) ? records.map((r) => ({ ...r })) : [];
  const existing = list.find((r) => r.date === dateKey);
  if (existing) {
    existing.words = (Number(existing.words) || 0) + Math.max(0, Number(addedWords) || 0);
    existing.goal = Number(goalWords) || existing.goal || 3000;
    existing.sessions = (Number(existing.sessions) || 0) + 1;
  } else {
    list.unshift({
      date: dateKey,
      words: Math.max(0, Number(addedWords) || 0),
      goal: Number(goalWords) || 3000,
      sessions: 1,
    });
  }
  return list.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 14);
}

function todayKey() {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

export default class NovelFocusPanel extends View {
  init() {
    this.goal = 3000;
    this.sprintActive = false;
    this.startWords = 0;
    this.startedAt = 0;
    this.records = [];
    this.statusMsg = '';
    this.loaded = false;

    for (const [key, reason] of [
      ['read_markdown', '读取正文以计算真实净增字数与写速'],
      ['storage', '在插件私有存储中保存每日码字打卡记录'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
    this.loadHistory();
  }

  readCurrentWords() {
    const md = parse(call('getMarkdown'));
    if (md.ok && typeof md.data === 'string') return countNovelChars(md.data);
    const st = parse(call('getHostState'));
    return Number(st.wordCount) || 0;
  }

  async loadHistory() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && res.data && typeof res.data === 'object') {
        if (Array.isArray(res.data.records)) this.records = res.data.records;
        if (Number(res.data.goal) >= 500) this.goal = Number(res.data.goal);
      }
    } catch (_) {}
  }

  async persistHistory() {
    try {
      await call('storageSet', STORAGE_KEY, JSON.stringify({ goal: this.goal, records: this.records }));
    } catch (_) {}
  }

  startSprint(cx) {
    this.startWords = this.readCurrentWords();
    this.startedAt = Date.now();
    this.sprintActive = true;
    this.statusMsg = `冲刺已开始！起点 ${this.startWords} 字，目标 +${this.goal} 字，保持专注不要切窗。`;
    call('notify', `码字冲刺开始：目标 +${this.goal} 字`, 'info');
    cx.notify();
  }

  async finishSprint(cx) {
    const cur = this.readCurrentWords();
    const metrics = computeSprintMetrics({
      startWords: this.startWords,
      currentWords: cur,
      goalWords: this.goal,
      startedAtMs: this.startedAt,
      nowMs: Date.now(),
    });
    this.sprintActive = false;
    if (metrics.delta > 0) {
      this.records = upsertDailyRecord(this.records, todayKey(), metrics.delta, this.goal);
      await this.persistHistory();
      this.statusMsg = metrics.reached
        ? `目标达成！本轮净增 ${metrics.delta} 字（约 ${metrics.perHour} 字/时），已记入今日打卡。`
        : `本轮提前结算：净增 ${metrics.delta} 字，已累加到今日打卡。`;
      call('notify', `已打卡 +${metrics.delta} 字`, 'info');
    } else {
      this.statusMsg = '本轮暂无新增字数，继续加油！';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const curWords = this.readCurrentWords();
    const metrics = this.sprintActive
      ? computeSprintMetrics({
          startWords: this.startWords,
          currentWords: curWords,
          goalWords: this.goal,
          startedAtMs: this.startedAt,
          nowMs: Date.now(),
        })
      : null;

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
      .child(div().text_size(14).font_weight(600).child('码字冲刺与每日打卡'))
      .child(div().text_size(12).text_color(c('muted')).child(`当前正文 ${curWords} 字`));

    const goalRow = h_flex()
      .gap(6)
      .flex_wrap()
      .items_center()
      .child(div().text_size(12).text_color(c('muted')).child('冲刺目标'))
      .children(
        GOAL_PRESETS.map((g) =>
          btn(
            `goal-${g}`,
            `${g}字`,
            (cx) => {
              this.goal = g;
              this.persistHistory();
              cx.notify();
            },
            this.goal === g,
          ),
        ),
      );

    const sprintBox = v_flex()
      .gap(8)
      .p(12)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'));

    if (this.sprintActive && metrics) {
      const barWidth = Math.max(4, Math.round((metrics.pct / 100) * 260));
      sprintBox
        .child(
          h_flex()
            .justify_between()
            .items_center()
            .child(div().text_size(13).font_weight(600).text_color(metrics.reached ? c('success') : c('accent')).child(
              metrics.reached ? `目标达成！+${metrics.delta} 字` : `冲刺中：+${metrics.delta} / ${metrics.goal} 字（${metrics.pct}%）`,
            ))
            .child(div().text_size(12).text_color(c('muted')).child(`约 ${metrics.perHour} 字/时`)),
        )
        .child(
          div()
            .w(260)
            .h(7)
            .rounded(4)
            .bg(c('surface'))
            .child(div().w(barWidth).h(7).rounded(4).bg(metrics.reached ? c('success') : c('accent'))),
        )
        .child(
          div()
            .text_size(12)
            .text_color(c('muted'))
            .child(
              metrics.reached
                ? '已达本轮字数目标，可以点击「结算打卡」保存战绩！'
                : `距离目标还差 ${metrics.remaining} 字 · 已专注 ${metrics.elapsedMin} 分钟（点击「刷新进度」读取最新字数）`,
            ),
        )
        .child(
          h_flex()
            .gap(8)
            .child(btn('sprint-refresh', '刷新进度', (cx) => cx.notify(), false))
            .child(btn('sprint-finish', metrics.reached ? '结算并打卡' : '提前结算打卡', (cx) => this.finishSprint(cx), true)),
        );
    } else {
      sprintBox
        .child(div().text_size(12).text_color(c('muted')).child('开启一轮字数冲刺：锁定起点字数，写满目标前提醒保持专注，并自动累计到每日码字打卡表。'))
        .child(
          h_flex()
            .gap(8)
            .child(btn('sprint-start', `开始 +${this.goal} 字冲刺`, (cx) => this.startSprint(cx), true))
            .child(
              btn('zen-toggle', '切换无干扰侧栏', (cx) => {
                call('dispatchAction', JSON.stringify({ type: 'toggle_dock' }));
                cx.notify();
              }),
            ),
        );
    }

    const history = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('最近每日码字打卡'))
      .children(
        this.records.length === 0
          ? [div().text_size(12).text_color(c('muted')).child('还没有打卡记录，完成第一轮冲刺后会自动记在这里。')]
          : this.records.slice(0, 7).map((r) =>
              h_flex()
                .justify_between()
                .items_center()
                .px(10)
                .py(6)
                .rounded(6)
                .bg(c('surface2'))
                .child(div().text_size(12).child(`${r.date}（${r.sessions || 1} 轮）`))
                .child(
                  div()
                    .text_size(12)
                    .font_weight(600)
                    .text_color(r.words >= (r.goal || 3000) ? c('success') : c('foreground'))
                    .child(`+${r.words} 字`),
                ),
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
      .child(goalRow)
      .child(sprintBox);
    if (this.statusMsg) {
      root.child(div().text_size(12).text_color(c('accent')).child(this.statusMsg));
    }
    return root.child(history);
  }
}
