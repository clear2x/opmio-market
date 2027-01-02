// 文档排版与护眼台 — opmio API v4 插件脚本入口
// 六套阅读/写作场景预设 + 独立纸张纹路与字体风格切换 + 偏好持久化。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'md_reading_studio_preset_v1';

const FALLBACK = {
  surface: 'surface',
  surface2: 'surface',
  foreground: 'foreground',
  muted: 'muted_foreground',
  border: 'border',
  accent: 'accent',
};

export const READING_PRESETS = [
  {
    id: 'academic-paper',
    name: '学术论文精校',
    desc: '纸感主题 · 书稿纸纹 · 学术排版 · 15px，适合论文审阅与公式校对',
    theme: 'paper',
    paper: 'editorial_book',
    style: 'academic',
    fontSize: 15,
  },
  {
    id: 'midnight-write',
    name: '深夜沉浸写作',
    desc: '深色主题 · 微光纸面 · 衬线字体 · 16px，降低夜间眩光疲劳',
    theme: 'dark',
    paper: 'minimal_glow',
    style: 'serif',
    fontSize: 16,
  },
  {
    id: 'cornell-notes',
    name: '康奈尔课堂笔记',
    desc: '柔和主题 · 康奈尔纸格 · 圆润字体 · 15px，适合听课复盘与要点提炼',
    theme: 'soft',
    paper: 'cornell',
    style: 'rounded',
    fontSize: 15,
  },
  {
    id: 'tech-spec',
    name: '技术代码文档',
    desc: '午夜蓝主题 · 点阵纸面 · 等宽技术风 · 14px，代码与接口表清晰对齐',
    theme: 'navy',
    paper: 'dot_grid',
    style: 'mono',
    fontSize: 14,
  },
  {
    id: 'sage-book',
    name: '护眼杂志精读',
    desc: '护眼主题 · 鼠尾草绿纸 · 杂志排版 · 17px，长时间阅读舒缓双眼',
    theme: 'mint',
    paper: 'sage_eyecare',
    style: 'editorial',
    fontSize: 17,
  },
  {
    id: 'blueprint-review',
    name: '工程蓝图评审',
    desc: '明亮主题 · 蓝图方格 · 默认现代风 · 15px，适合架构评审与投影汇报',
    theme: 'light',
    paper: 'blueprint',
    style: 'default',
    fontSize: 15,
  },
];

export const PAPER_OPTIONS = [
  { id: 'follow_theme', label: '跟随主题' },
  { id: 'dot_grid', label: '点阵' },
  { id: 'grid', label: '方格' },
  { id: 'lined', label: '横线' },
  { id: 'warm_parchment', label: '暖羊皮' },
  { id: 'sage_eyecare', label: '护眼绿' },
  { id: 'editorial_book', label: '书稿' },
  { id: 'blueprint', label: '蓝图' },
  { id: 'cornell', label: '康奈尔' },
  { id: 'minimal_glow', label: '微光' },
];

export const STYLE_OPTIONS = [
  { id: 'default', label: '默认现代' },
  { id: 'editorial', label: '杂志编辑' },
  { id: 'serif', label: '宋体衬线' },
  { id: 'kaiti', label: '楷体人文' },
  { id: 'academic', label: '学术论文' },
  { id: 'mono', label: '等宽代码' },
  { id: 'rounded', label: '圆润手账' },
  { id: 'eyecare', label: '护眼舒读' },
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

/** 根据预设构造一键联动的 Batch PluginAction。 */
export function buildPresetBatchAction(preset) {
  return {
    type: 'batch',
    actions: [
      { type: 'set_theme', theme: preset.theme },
      { type: 'set_markdown_paper', paper: preset.paper },
      { type: 'set_markdown_style', style: preset.style },
      { type: 'set_markdown_font_size', size: preset.fontSize },
    ],
  };
}

export default class ReadingStudioPanel extends View {
  init() {
    this.activePreset = '';
    this.status = '';
    this.loaded = false;
    for (const [key, reason] of [
      ['write_markdown', '切换 Markdown 背景纸张纹路与排版字体风格'],
      ['ui_control', '套用场景预设时联动切换应用主题'],
      ['storage', '记住你偏好的阅读与写作排版预设'],
    ]) {
      try {
        if (!opmio.isGranted(key)) opmio.requestPermission(key, reason);
      } catch (_) {}
    }
    this.loadSaved();
  }

  async loadSaved() {
    if (this.loaded) return;
    this.loaded = true;
    try {
      const res = parse(await call('storageGet', STORAGE_KEY));
      if (res.ok && typeof res.data === 'string') this.activePreset = res.data;
    } catch (_) {}
  }

  async applyPreset(preset, cx) {
    call('dispatchAction', JSON.stringify(buildPresetBatchAction(preset)));
    this.activePreset = preset.id;
    this.status = `已切换至「${preset.name}」（${preset.fontSize}px）`;
    call('notify', `已应用排版方案：${preset.name}`, 'info');
    try {
      await call('storageSet', STORAGE_KEY, JSON.stringify(preset.id));
    } catch (_) {}
    cx.notify();
  }

  dispatchOne(action, label, cx) {
    call('dispatchAction', JSON.stringify(action));
    this.status = `已切换：${label}`;
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const host = parse(call('getHostState'));

    const chip = (id, label, active, onClick) =>
      div()
        .id(id)
        .px(8)
        .py(4)
        .rounded(6)
        .cursor_pointer()
        .bg(active ? c('accent') : c('surface2'))
        .border_1()
        .border_color(active ? c('accent') : c('border'))
        .text_size(12)
        .font_weight(active ? 600 : 400)
        .text_color(active ? c('surface') : c('foreground'))
        .on_click((_, cx) => onClick(cx))
        .child(label);

    const header = h_flex()
      .items_center()
      .justify_between()
      .child(div().text_size(14).font_weight(600).child('文档排版与护眼台'))
      .child(div().text_size(12).text_color(c('muted')).child(`当前字号 ${Math.round(Number(host.markdownFontSize) || 15)}px`));

    const presetGrid = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('一键场景排版预设'))
      .children(
        READING_PRESETS.map((p) => {
          const active = this.activePreset === p.id;
          return div()
            .id(`preset-${p.id}`)
            .p(9)
            .rounded(8)
            .cursor_pointer()
            .bg(c('surface2'))
            .border_1()
            .border_color(active ? c('accent') : c('border'))
            .on_click((_, cx) => this.applyPreset(p, cx))
            .child(
              v_flex()
                .gap(2)
                .child(
                  h_flex()
                    .justify_between()
                    .items_center()
                    .child(div().text_size(13).font_weight(600).text_color(active ? c('accent') : c('foreground')).child(p.name))
                    .child(div().text_size(11).text_color(c('muted')).child(`${p.fontSize}px`)),
                )
                .child(div().text_size(12).text_color(c('muted')).child(p.desc)),
            );
        }),
      );

    const paperSection = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('单独切换背景纸张'))
      .child(
        h_flex()
          .gap(6)
          .flex_wrap()
          .children(
            PAPER_OPTIONS.map((p) =>
              chip(`pp-${p.id}`, p.label, false, (cx) => this.dispatchOne({ type: 'set_markdown_paper', paper: p.id }, `纸张 · ${p.label}`, cx)),
            ),
          ),
      );

    const styleSection = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child('单独切换字体排版'))
      .child(
        h_flex()
          .gap(6)
          .flex_wrap()
          .children(
            STYLE_OPTIONS.map((s) =>
              chip(`st-${s.id}`, s.label, false, (cx) => this.dispatchOne({ type: 'set_markdown_style', style: s.id }, `字体 · ${s.label}`, cx)),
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
      .child(header);
    if (this.status) root.child(div().text_size(12).text_color(c('accent')).child(this.status));
    return root.child(presetGrid).child(paperSection).child(styleSection);
  }
}
