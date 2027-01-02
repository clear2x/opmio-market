// 本地快照与版本备份 — opmio API v4 插件脚本入口
// 跨三大编辑器保存时间戳版本快照、计算行级增删差异、支持一键复制与 Markdown 回滚。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const INDEX_KEY = 'doc_snapshot_index_v1';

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

const EDITOR_LABELS = { diagram: '画布', mind: '导图', markdown: 'Markdown' };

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

/** 计算两段文本之间的简化行级差异摘要（新增行数、删除行数、字节差）。 */
export function diffSnapshots(oldText, newText) {
  const aLines = String(oldText || '').split(/\r?\n/);
  const bLines = String(newText || '').split(/\r?\n/);
  const aCount = new Map();
  for (const line of aLines) aCount.set(line, (aCount.get(line) || 0) + 1);
  let added = 0;
  for (const line of bLines) {
    const n = aCount.get(line) || 0;
    if (n > 0) aCount.set(line, n - 1);
    else added += 1;
  }
  let removed = 0;
  for (const remain of aCount.values()) removed += remain;
  return {
    added,
    removed,
    oldLines: aLines.length,
    newLines: bLines.length,
    charDelta: String(newText || '').length - String(oldText || '').length,
  };
}

/** 构造快照元数据条目，最多保留最近 30 条。 */
export function appendSnapshotEntry(index, entry) {
  const list = Array.isArray(index) ? index.slice() : [];
  list.unshift(entry);
  return list.slice(0, 30);
}

export default class DocSnapshotPanel extends View {
  init() {
    this.snapshots = [];
    this.loaded = false;
    this.status = '';
    this.diffReport = '';

    try {
      if (!opmio.isGranted('storage')) opmio.requestPermission('storage', '读取与保存本地快照索引列表');
    } catch (_) {}
    this.loadIndex();
  }

  async loadIndex() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', INDEX_KEY));
      if (res.ok && Array.isArray(res.data)) this.snapshots = res.data;
    } catch (_) {}
  }

  captureActiveDocument() {
    const state = parse(call('getHostState'));
    const editor = EDITOR_LABELS[state.editor] ? state.editor : 'markdown';
    if (editor === 'diagram') {
      if (!opmio.isGranted('read_diagram')) opmio.requestPermission('read_diagram', '读取当前画布内容以保存快照');
      const r = parse(call('getDiagram'));
      if (!r.ok) return { ok: false, error: '无法读取当前画布，请先授予读取权限' };
      const nodes = Array.isArray(r.data?.nodes) ? r.data.nodes.length : 0;
      const edges = Array.isArray(r.data?.edges) ? r.data.edges.length : 0;
      return {
        ok: true,
        editor,
        ext: 'json',
        summary: `${nodes} 图形 · ${edges} 连线`,
        content: JSON.stringify(r.data, null, 2),
      };
    }
    if (editor === 'mind') {
      if (!opmio.isGranted('read_mindmap')) opmio.requestPermission('read_mindmap', '读取当前导图大纲以保存快照');
      const r = parse(call('getMindmap'));
      if (!r.ok || !r.data) return { ok: false, error: '无法读取当前思维导图' };
      return {
        ok: true,
        editor,
        ext: 'md',
        summary: `${r.data.topicCount || 0} 主题`,
        content: String(r.data.outline || ''),
      };
    }
    if (!opmio.isGranted('read_markdown')) opmio.requestPermission('read_markdown', '读取当前 Markdown 正文以保存快照');
    const r = parse(call('getMarkdown'));
    if (!r.ok) return { ok: false, error: '无法读取当前 Markdown 正文' };
    const text = String(r.data || '');
    const chars = Array.from(text.replace(/\s+/g, '')).length;
    return {
      ok: true,
      editor: 'markdown',
      ext: 'md',
      summary: `${chars} 字`,
      content: text,
    };
  }

  async createSnapshot(cx) {
    try {
      const snap = this.captureActiveDocument();
      if (!snap.ok) {
        this.status = snap.error;
        cx.notify();
        return;
      }
      if (!opmio.isGranted('write_files')) opmio.requestPermission('write_files', '将文档快照写入本插件 data/snapshots/ 目录');
      await call('fsMkdir', 'snapshots');
      const now = new Date();
      const stamp = now.toISOString().slice(0, 19).replace(/[:T]/g, '-');
      const file = `snapshots/${snap.editor}-${stamp}.${snap.ext}`;
      const wr = parse(await call('fsWriteText', file, snap.content));
      if (!wr.ok) {
        this.status = wr.error || '快照写入失败：请允许写入本地文件权限';
        cx.notify();
        return;
      }
      const entry = {
        id: `${snap.editor}-${Date.now()}`,
        editor: snap.editor,
        file,
        summary: snap.summary,
        time: `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 8)}`,
      };
      this.snapshots = appendSnapshotEntry(this.snapshots, entry);
      await call('storageSet', INDEX_KEY, JSON.stringify(this.snapshots));
      this.status = `已保存${EDITOR_LABELS[snap.editor]}快照（${snap.summary}）`;
      call('notify', `已保存快照：${snap.summary}`, 'info');
    } catch (_) {
      this.status = '保存快照时发生异常';
    }
    cx.notify();
  }

  async compareWithCurrent(entry, cx) {
    try {
      if (!opmio.isGranted('read_files')) opmio.requestPermission('read_files', '读取历史快照文件以对比差异');
      const oldRes = parse(await call('fsReadText', entry.file));
      if (!oldRes.ok) {
        this.status = '读取历史快照失败（文件可能已被清理）';
        cx.notify();
        return;
      }
      const cur = this.captureActiveDocument();
      if (!cur.ok) {
        this.status = cur.error;
        cx.notify();
        return;
      }
      const diff = diffSnapshots(oldRes.data, cur.content);
      const sign = diff.charDelta >= 0 ? `+${diff.charDelta}` : `${diff.charDelta}`;
      this.diffReport = `对比「${entry.time}」→ 当前：新增 ${diff.added} 行，删改 ${diff.removed} 行，字符变化 ${sign}。`;
      this.status = '';
    } catch (_) {
      this.status = '对比快照失败';
    }
    cx.notify();
  }

  async copySnapshot(entry, cx) {
    try {
      if (!opmio.isGranted('read_files')) opmio.requestPermission('read_files', '读取历史快照内容');
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', '将历史快照复制到剪贴板');
      const oldRes = parse(await call('fsReadText', entry.file));
      if (!oldRes.ok) {
        this.status = '无法读取该快照文件';
      } else {
        const cp = parse(call('writeClipboard', oldRes.data));
        this.status = cp.ok ? `已复制快照「${entry.time}」到剪贴板` : '请授予剪贴板权限';
        if (cp.ok) call('notify', '已复制历史快照', 'info');
      }
    } catch (_) {}
    cx.notify();
  }

  async restoreMarkdown(entry, cx) {
    if (entry.editor !== 'markdown') {
      this.status = '画布与导图快照请点击「复制」后再导入或粘贴使用';
      cx.notify();
      return;
    }
    try {
      if (!opmio.isGranted('read_files')) opmio.requestPermission('read_files', '读取历史 Markdown 快照');
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将历史快照恢复到当前 Markdown 文档');
      const oldRes = parse(await call('fsReadText', entry.file));
      if (!oldRes.ok) {
        this.status = '读取历史快照失败';
      } else {
        const wr = parse(call('setMarkdown', oldRes.data));
        this.status = wr.ok ? `已回滚到「${entry.time}」（支持 ⌘Z 撤销）` : (wr.error || '回滚失败');
        if (wr.ok) call('notify', '已恢复历史快照', 'info');
      }
    } catch (_) {
      this.status = '回滚失败';
    }
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const state = parse(call('getHostState'));
    const curEditor = EDITOR_LABELS[state.editor] || 'Markdown';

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
      .child(div().text_size(14).font_weight(600).child('本地快照与版本备份'))
      .child(div().text_size(12).text_color(c('muted')).child(`当前：${curEditor}`));

    const topBar = h_flex()
      .gap(8)
      .child(btn('snap-now', `立即保存${curEditor}快照`, (cx) => this.createSnapshot(cx), true))
      .child(btn('snap-refresh', '刷新列表', (cx) => cx.notify()));

    const list = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child(`已存快照（${this.snapshots.length}）`))
      .children(
        this.snapshots.length === 0
          ? [div().text_size(12).text_color(c('muted')).child('大改前点一下「立即保存快照」，文件安全存在本插件专属目录里，随时对比与回滚。')]
          : this.snapshots.slice(0, 12).map((item, idx) =>
              v_flex()
                .gap(6)
                .p(9)
                .rounded(8)
                .bg(c('surface2'))
                .border_1()
                .border_color(c('border'))
                .child(
                  h_flex()
                    .justify_between()
                    .items_center()
                    .child(div().text_size(12).font_weight(600).child(`${EDITOR_LABELS[item.editor] || item.editor} · ${item.summary}`))
                    .child(div().text_size(11).text_color(c('muted')).child(item.time)),
                )
                .child(
                  h_flex()
                    .gap(6)
                    .child(btn(`diff-${idx}`, '对比差异', (cx) => this.compareWithCurrent(item, cx)))
                    .child(btn(`cp-${idx}`, '复制', (cx) => this.copySnapshot(item, cx)))
                    .children(
                      item.editor === 'markdown'
                        ? [btn(`rst-${idx}`, '恢复正文', (cx) => this.restoreMarkdown(item, cx))]
                        : [],
                    ),
                ),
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
      .child(topBar);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    if (this.diffReport) {
      root.child(
        div()
          .p(9)
          .rounded(8)
          .bg(c('surface2'))
          .border_1()
          .border_color(c('border'))
          .text_size(12)
          .child(this.diffReport),
      );
    }
    return root.child(list);
  }
}
