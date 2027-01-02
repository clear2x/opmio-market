// 番茄专注与工作日志 — opmio API v4 插件脚本入口
// 支持多档专注时长、任务分类标签、持久化每日统计与一键日报导出。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'pomodoro_worklog_v1';
const DURATIONS = [15, 25, 50];
const TAGS = ['架构设计', '文档写作', '导图梳理', '论文科研', '评审复盘'];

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

function todayKey(now = new Date()) {
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${m}-${d}`;
}

/** 计算当前番茄钟进度与剩余时间。 */
export function computePomodoroProgress(startedAtMs, durationMin, nowMs) {
  const totalSec = Math.max(60, (Number(durationMin) || 25) * 60);
  const elapsedSec = Math.max(0, Math.floor(((Number(nowMs) || Date.now()) - (Number(startedAtMs) || Date.now())) / 1000));
  const remainingSec = Math.max(0, totalSec - elapsedSec);
  const pct = Math.min(100, Math.round((elapsedSec / totalSec) * 100));
  const remMin = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const remSec = String(remainingSec % 60).padStart(2, '0');
  return { elapsedSec, remainingSec, pct, done: remainingSec === 0, clock: `${remMin}:${remSec}` };
}

/** 记录一条已完成的专注时段，按天归档最多保留 14 天。 */
export function recordFocusSession(logs, dateKey, minutes, tag) {
  const list = Array.isArray(logs) ? logs.map((d) => ({ ...d, tags: { ...(d.tags || {}) } })) : [];
  const mins = Math.max(1, Math.round(Number(minutes) || 0));
  const label = String(tag || '文档写作');
  const day = list.find((item) => item.date === dateKey);
  if (day) {
    day.sessions = (Number(day.sessions) || 0) + 1;
    day.minutes = (Number(day.minutes) || 0) + mins;
    day.tags[label] = (Number(day.tags[label]) || 0) + mins;
  } else {
    list.unshift({ date: dateKey, sessions: 1, minutes: mins, tags: { [label]: mins } });
  }
  return list.sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 14);
}

/** 将某日记录渲染成可直接发群/贴周报的 Markdown 日报块。 */
export function formatDailyWorklog(day) {
  if (!day) return '## 今日工作日志\n\n- 尚未完成专注番茄时段。\n';
  const entries = Object.entries(day.tags || {}).sort((a, b) => b[1] - a[1]);
  const lines = [
    `## 工作专注日志（${day.date}）`,
    '',
    `- 累计专注：**${day.sessions} 个番茄 · ${day.minutes} 分钟**`,
    ...entries.map(([tag, mins]) => `- **${tag}**：${mins} 分钟`),
    '',
  ];
  return lines.join('\n');
}

export default class PomodoroWorklogPanel extends View {
  init() {
    this.duration = 25;
    this.tag = TAGS[0];
    this.running = false;
    this.startedAt = 0;
    this.logs = [];
    this.loaded = false;
    this.status = '';

    try {
      if (!opmio.isGranted('storage')) opmio.requestPermission('storage', '保存每日番茄专注统计与工作日志');
    } catch (_) {}
    this.loadLogs();
  }

  async loadLogs() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && res.data && Array.isArray(res.data.logs)) this.logs = res.data.logs;
    } catch (_) {}
  }

  async saveLogs() {
    try {
      await call('storageSet', STORAGE_KEY, JSON.stringify({ logs: this.logs }));
    } catch (_) {}
  }

  startSession(cx) {
    this.running = true;
    this.startedAt = Date.now();
    this.status = `已开启 ${this.duration} 分钟专注（${this.tag}），心无旁骛推进中！`;
    call('notify', `番茄专注开始：${this.tag} ${this.duration} 分钟`, 'info');
    cx.notify();
  }

  async finishSession(cx) {
    const prog = computePomodoroProgress(this.startedAt, this.duration, Date.now());
    const mins = Math.max(1, Math.round(prog.elapsedSec / 60) || this.duration);
    this.running = false;
    this.logs = recordFocusSession(this.logs, todayKey(), mins, this.tag);
    await this.saveLogs();
    this.status = `已完成一轮「${this.tag}」（记录 ${mins} 分钟），已写入今日工作日志。`;
    call('notify', `专注打卡 +${mins} 分钟`, 'info');
    cx.notify();
  }

  exportToday(toMarkdown, cx) {
    const today = this.logs.find((d) => d.date === todayKey()) || this.logs[0];
    const md = formatDailyWorklog(today);
    try {
      if (toMarkdown) {
        if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将今日番茄工作日志追加到当前 Markdown');
        const res = parse(call('insertMarkdown', `\n${md}`));
        this.status = res.ok ? '已将今日工作日志追加到当前 Markdown！' : (res.error || '请先打开 Markdown 文档并允许写入权限');
      } else {
        if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '复制今日工作日志到剪贴板');
        const res = parse(call('writeClipboard', md));
        this.status = res.ok ? '已复制今日工作日志到剪贴板！' : '请先允许剪贴板权限';
      }
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const today = this.logs.find((d) => d.date === todayKey());
    const prog = this.running ? computePomodoroProgress(this.startedAt, this.duration, Date.now()) : null;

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
      .child(div().text_size(14).font_weight(600).child('番茄专注与工作日志'))
      .child(div().text_size(12).text_color(c('muted')).child(today ? `今日 ${today.sessions} 轮 · ${today.minutes} 分钟` : '今日尚未打卡'));

    const durRow = h_flex()
      .gap(6)
      .items_center()
      .child(div().text_size(12).text_color(c('muted')).child('时长'))
      .children(DURATIONS.map((m) => btn(`dur-${m}`, `${m} 分钟`, (cx) => { this.duration = m; cx.notify(); }, this.duration === m)));

    const tagRow = h_flex()
      .gap(6)
      .flex_wrap()
      .children(TAGS.map((t, i) => btn(`tag-${i}`, t, (cx) => { this.tag = t; cx.notify(); }, this.tag === t)));

    const timerCard = v_flex()
      .gap(8)
      .p(12)
      .rounded(8)
      .bg(c('surface2'))
      .border_1()
      .border_color(c('border'));

    if (this.running && prog) {
      const fillW = Math.max(4, Math.round((prog.pct / 100) * 240));
      timerCard
        .child(
          h_flex()
            .justify_between()
            .items_center()
            .child(div().text_size(18).font_weight(700).text_color(prog.done ? c('success') : c('accent')).child(prog.done ? '00:00 · 已完成' : prog.clock))
            .child(div().text_size(12).text_color(c('muted')).child(`${this.tag} · ${prog.pct}%`)),
        )
        .child(div().w(240).h(6).rounded(3).bg(c('surface')).child(div().w(fillW).h(6).rounded(3).bg(prog.done ? c('success') : c('accent'))))
        .child(
          h_flex()
            .gap(8)
            .child(btn('tick', '刷新倒计时', (cx) => cx.notify()))
            .child(btn('finish', '结束并计入日志', (cx) => this.finishSession(cx), true)),
        );
    } else {
      timerCard
        .child(div().text_size(12).text_color(c('muted')).child(`准备开启一轮 ${this.duration} 分钟「${this.tag}」深度专注。`))
        .child(
          h_flex()
            .gap(8)
            .child(btn('start', `开始 ${this.duration} 分钟专注`, (cx) => this.startSession(cx), true))
            .child(btn('copy-log', '复制日报', (cx) => this.exportToday(false, cx)))
            .child(btn('ins-log', '插入 Markdown', (cx) => this.exportToday(true, cx))),
        );
    }

    const history = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('最近专注记录'))
      .children(
        this.logs.length === 0
          ? [div().text_size(12).text_color(c('muted')).child('暂无记录，完成首个番茄段后会自动沉淀每日统计。')]
          : this.logs.slice(0, 7).map((d) =>
              h_flex()
                .justify_between()
                .items_center()
                .px(9)
                .py(6)
                .rounded(6)
                .bg(c('surface2'))
                .child(div().text_size(12).child(`${d.date}（${d.sessions} 轮）`))
                .child(div().text_size(12).font_weight(600).child(`${d.minutes} 分钟`)),
            ),
      );

    const root = v_flex()
      .size_full()
      .gap(10)
      .p(14)
      .overflow_y_scroll()
      .bg(c('surface'))
      .text_color(c('foreground'))
      .child(header)
      .child(durRow)
      .child(tagRow)
      .child(timerCard);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(history);
  }
}
