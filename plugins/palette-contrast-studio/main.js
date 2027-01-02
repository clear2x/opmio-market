// 配色方案与对比度工坊 — opmio API v4 插件脚本入口
// 专业场景配色库 + WCAG 2.1 对比度测算 + 一键复制 CSS 变量 / 插入画布色条图例 / 写入 Markdown 规范表。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'palette_contrast_studio_v1';

const FALLBACK = {
  surface: 'surface',
  surface2: 'surface',
  foreground: 'foreground',
  muted: 'muted_foreground',
  border: 'border',
  accent: 'accent',
  success: 'accent',
  warn: 'accent',
};

export const STUDIO_PALETTES = [
  {
    id: 'cloud-tiers',
    name: '云架构分层',
    swatches: [
      { label: '接入网关', fill: '#dbeafe', stroke: '#1d4ed8' },
      { label: '业务服务', fill: '#dcfce7', stroke: '#15803d' },
      { label: '异步消息', fill: '#fef3c7', stroke: '#b45309' },
      { label: '缓存存储', fill: '#f3e8ff', stroke: '#7e22ce' },
      { label: '安全告警', fill: '#fee2e2', stroke: '#b91c1c' },
    ],
  },
  {
    id: 'okabe-ito',
    name: 'Okabe-Ito 色觉友好',
    swatches: [
      { label: '橙黄', fill: '#ffe6bf', stroke: '#b36b00' },
      { label: '天蓝', fill: '#d4eefb', stroke: '#2a7fa8' },
      { label: '青绿', fill: '#cdeee3', stroke: '#0b7a5c' },
      { label: '明黄', fill: '#fff7c2', stroke: '#9a8a00' },
      { label: '朱红', fill: '#ffddcc', stroke: '#b3471a' },
    ],
  },
  {
    id: 'academic',
    name: '学术顶刊',
    swatches: [
      { label: '基线组', fill: '#e2e8f0', stroke: '#475569' },
      { label: '本文方法', fill: '#dbeafe', stroke: '#1e40af' },
      { label: '消融对照', fill: '#ccfbf1', stroke: '#0f766e' },
      { label: '显著提升', fill: '#fae8ff', stroke: '#86198f' },
      { label: '异常区间', fill: '#ffedd5', stroke: '#9a3412' },
    ],
  },
  {
    id: 'morandi',
    name: '莫兰迪柔雾',
    swatches: [
      { label: '雾蓝', fill: '#dde6ed', stroke: '#526d82' },
      { label: '豆绿', fill: '#e1eae2', stroke: '#5c7c63' },
      { label: '燕麦', fill: '#efe7da', stroke: '#8c7456' },
      { label: '烟粉', fill: '#efe0e2', stroke: '#94616b' },
      { label: '灰紫', fill: '#e6e1ec', stroke: '#6c5c80' },
    ],
  },
  {
    id: 'kanban-status',
    name: '看板状态语义',
    swatches: [
      { label: '待启动', fill: '#f1f5f9', stroke: '#475569' },
      { label: '进行中', fill: '#e0f2fe', stroke: '#0369a1' },
      { label: '待评审', fill: '#fef9c3', stroke: '#a16207' },
      { label: '已完成', fill: '#dcfce7', stroke: '#15803d' },
      { label: '已阻塞', fill: '#fee2e2', stroke: '#b91c1c' },
    ],
  },
  {
    id: 'shanshui',
    name: '青绿国风',
    swatches: [
      { label: '石青', fill: '#cfdfec', stroke: '#2d5c80' },
      { label: '石绿', fill: '#d2e7e0', stroke: '#2e7064' },
      { label: '缃黄', fill: '#f2e4c4', stroke: '#97743a' },
      { label: '赭石', fill: '#eddfcd', stroke: '#8a6244' },
      { label: '月白', fill: '#e8eef2', stroke: '#5a7588' },
    ],
  },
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

export function hexToRgb(hex) {
  const s = String(hex || '#ffffff').replace('#', '');
  const r = parseInt(s.slice(0, 2), 16) || 0;
  const g = parseInt(s.slice(2, 4), 16) || 0;
  const b = parseInt(s.slice(4, 6), 16) || 0;
  return { r: r / 255, g: g / 255, b: b / 255, a: 1 };
}

function luminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** 计算两个 Hex 颜色的 WCAG 2.1 对比度比值（1..21）。 */
export function wcagContrast(hexA, hexB) {
  const l1 = luminance(hexA) + 0.05;
  const l2 = luminance(hexB) + 0.05;
  return Math.max(l1, l2) / Math.min(l1, l2);
}

/** 返回对指定底色最清晰的前景字色建议与 AA/AAA 等级。 */
export function evaluateSwatchContrast(fillHex) {
  const vsDark = wcagContrast(fillHex, '#1f2937');
  const vsLight = wcagContrast(fillHex, '#ffffff');
  const best = Math.max(vsDark, vsLight);
  const bestInk = vsDark >= vsLight ? '深色字' : '浅色字';
  const grade = best >= 7 ? 'AAA' : best >= 4.5 ? 'AA' : '偏低';
  return { ratio: Number(best.toFixed(2)), bestInk, grade };
}

export function buildCssVariables(palette) {
  const lines = [`:root { /* ${palette.name} */`];
  palette.swatches.forEach((s, i) => {
    lines.push(`  --color-${palette.id}-${i + 1}-fill: ${s.fill}; /* ${s.label} */`);
    lines.push(`  --color-${palette.id}-${i + 1}-stroke: ${s.stroke};`);
  });
  lines.push('}');
  return `${lines.join('\n')}\n`;
}

export function buildCanvasLegendOps(palette) {
  const ops = palette.swatches.map((s, idx) => ({
    AddNode: {
      key: `sw-${idx}`,
      text: `${s.label}\n${s.fill}`,
      rect: { x: 40 + idx * 148, y: 40, w: 132, h: 56 },
      shape: { rounded_rectangle: { radius: 8 } },
      fill: hexToRgb(s.fill),
      stroke: { color: hexToRgb(s.stroke), width: 2 },
    },
  }));
  return { ApplyOps: { ops } };
}

export function buildPaletteMarkdownTable(palette) {
  const lines = [
    `### 配色规范：${palette.name}`,
    '',
    '| 语义用途 | 填充色 | 描边色 | 对比度 | 推荐字色 |',
    '| --- | --- | --- | --- | --- |',
  ];
  for (const s of palette.swatches) {
    const ev = evaluateSwatchContrast(s.fill);
    lines.push(`| ${s.label} | \`${s.fill}\` | \`${s.stroke}\` | ${ev.ratio}:1 (${ev.grade}) | ${ev.bestInk} |`);
  }
  return `${lines.join('\n')}\n`;
}

export default class PaletteContrastPanel extends View {
  init() {
    this.paletteId = STUDIO_PALETTES[0].id;
    this.status = '';
    this.loaded = false;
    for (const [key, reason] of [
      ['clipboard', '一键复制颜色 Hex 值与 CSS 变量'],
      ['storage', '记住你最近使用的配色方案'],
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
      if (res.ok && STUDIO_PALETTES.some((p) => p.id === res.data)) this.paletteId = res.data;
    } catch (_) {}
  }

  copyText(text, label, cx) {
    try {
      if (!opmio.isGranted('clipboard')) opmio.requestPermission('clipboard', `复制${label}到剪贴板`);
      const res = parse(call('writeClipboard', text));
      this.status = res.ok ? `已复制：${label}` : '请先允许剪贴板权限';
      if (res.ok) call('notify', `已复制${label}`, 'info');
    } catch (_) {}
    cx.notify();
  }

  insertLegendToCanvas(palette, cx) {
    try {
      if (!opmio.isGranted('add_nodes')) opmio.requestPermission('add_nodes', '在画布插入配色方案图例条');
      const res = parse(call('request', JSON.stringify(buildCanvasLegendOps(palette))));
      this.status = res.OpsApplied
        ? `已在画布插入「${palette.name}」图例色条（支持 ⌘Z 撤销）`
        : '请切换到「图表画布」并授予「新建图形」权限后重试';
      if (res.OpsApplied) call('notify', `已插入「${palette.name}」图例`, 'info');
    } catch (_) {}
    cx.notify();
  }

  insertTableToMd(palette, cx) {
    try {
      if (!opmio.isGranted('write_markdown')) opmio.requestPermission('write_markdown', '将配色规范表插入当前 Markdown 文档');
      const res = parse(call('insertMarkdown', `\n${buildPaletteMarkdownTable(palette)}\n`));
      this.status = res.ok ? '已将配色规范表追加到当前 Markdown！' : (res.error || '请先打开 Markdown 文档并授予写入权限');
    } catch (_) {}
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;
    const palette = STUDIO_PALETTES.find((p) => p.id === this.paletteId) || STUDIO_PALETTES[0];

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
      .child(div().text_size(14).font_weight(600).child('配色方案与对比度工坊'))
      .child(div().text_size(12).text_color(c('muted')).child('WCAG 2.1'));

    const tabs = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        STUDIO_PALETTES.map((p) =>
          btn(`pal-${p.id}`, p.name, (cx) => {
            this.paletteId = p.id;
            call('storageSet', STORAGE_KEY, JSON.stringify(p.id));
            cx.notify();
          }, p.id === palette.id),
        ),
      );

    const actions = h_flex()
      .gap(6)
      .flex_wrap()
      .child(btn('ins-legend', '插入画布图例条', (cx) => this.insertLegendToCanvas(palette, cx), true))
      .child(btn('cp-css', '复制 CSS 变量', (cx) => this.copyText(buildCssVariables(palette), `${palette.name} CSS 变量`, cx)))
      .child(btn('ins-md', '插入 Markdown 色表', (cx) => this.insertTableToMd(palette, cx)));

    const list = v_flex()
      .gap(6)
      .children(
        palette.swatches.map((s, idx) => {
          const ev = evaluateSwatchContrast(s.fill);
          return h_flex()
            .items_center()
            .justify_between()
            .px(10)
            .py(7)
            .rounded(8)
            .bg(c('surface2'))
            .border_1()
            .border_color(c('border'))
            .child(
              h_flex()
                .items_center()
                .gap(8)
                .child(div().w(24).h(24).rounded(6).bg(s.fill).border_2().border_color(s.stroke))
                .child(
                  v_flex()
                    .gap(1)
                    .child(div().text_size(12).font_weight(600).child(`${s.label}  ${s.fill}`))
                    .child(div().text_size(11).text_color(c('muted')).child(`描边 ${s.stroke} · ${ev.ratio}:1 (${ev.grade} · ${ev.bestInk})`)),
                ),
            )
            .child(btn(`cp-sw-${idx}`, '复制', (cx) => this.copyText(s.fill, `${s.label} ${s.fill}`, cx)));
        }),
      );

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
    return root.child(list);
  }
}
