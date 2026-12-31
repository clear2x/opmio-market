// 小说起名工坊 — opmio API v4 插件脚本入口
// 六大精选词库 + 可重复测试的伪随机生成 + 一键插入/复制/收藏本持久化。

import { View, div } from 'gpui-kit';
import { v_flex, h_flex } from 'gpui-base';
import * as opmio from 'opmio';

const STORAGE_KEY = 'novel_name_forge_saved_v1';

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

const CATEGORIES = [
  { id: 'xianxia_m', label: '古风男名' },
  { id: 'xianxia_f', label: '古风女名' },
  { id: 'modern', label: '现代都市' },
  { id: 'fantasy', label: '西幻科幻' },
  { id: 'sect', label: '宗门势力' },
  { id: 'place', label: '秘境地名' },
  { id: 'art', label: '功法法宝' },
];

const POOLS = {
  surnames_cn: ['沈', '顾', '陆', '萧', '谢', '裴', '苏', '林', '江', '周', '宋', '温', '傅', '程', '楚', '叶', '季', '燕', '慕容', '上官', '南宫', '司徒', '晏', '岑', '秦', '魏', '贺', '许'],
  xianxia_m_a: ['清', '景', '墨', '云', '寒', '渊', '玄', '澜', '辞', '珩', '昭', '尘', '凛', '淮', '苍', '衡', '明', '舟', '寂', '修'],
  xianxia_m_b: ['舟', '渊', '辞', '寒', '尘', '珩', '霄', '泽', '岚', '烬', '安', '止', '川', '晏', '书', '衍', '风', '行', '霜', '远'],
  xianxia_f_a: ['清', '晚', '疏', '云', '月', '知', '扶', '青', '昭', '南', '素', '若', '芷', '初', '栖', '泠', '霜', '念', '锦', '洛'],
  xianxia_f_b: ['歌', '宁', '霜', '瑶', '蘅', '意', '辞', '月', '微', '棠', '音', '雪', '禾', '汐', '澜', '筝', '书', '栀', '岚', '影'],
  modern_a: ['知', '明', '嘉', '星', '予', '安', '然', '川', '言', '夏', '迟', '颂', '叙', '闻', '野', '舟', '溪', '漫', '致', '澄'],
  modern_b: ['远', '行', '禾', '语', '辰', '洲', '宁', '乔', '越', '安', '白', '林', '初', '泽', '扬', '晴', '衡', '舒', '清', '眠'],
  fantasy_first: ['艾琳', '塞巴斯', '卡莱尔', '伊芙琳', '罗兰', '阿斯特拉', '西奥多', '莉莉安', '维克托', '诺瓦', '莱昂', '芙蕾雅', '格雷', '赛琳娜', '赫克托', '奥利安'],
  fantasy_last: ['·银冠', '·灰烬', '·星坠', '·夜幕', '·霜语', '·霍恩', '·维斯帕', '·卡斯兰', '·黎明', '·铁誓', '·云穹', '·白塔', '·奥古斯', '·洛克威尔'],
  sect_a: ['太虚', '青莲', '玄天', '紫霄', '听雪', '归元', '星河', '苍梧', '九幽', '明镜', '白玉', '长生', '天机', '无妄', '焚天', '问道'],
  sect_b: ['剑宗', '书院', '道宫', '阁', '殿', '盟', '山庄', '仙府', '楼', '司', '庭', '观'],
  place_a: ['落星', '寒潭', '云梦', '青冥', '忘川', '扶桑', '长风', '玉京', '苍岚', '镜湖', '幽篁', '朔雪', '南诏', '昆仑', '沧溟', '归墟'],
  place_b: ['古道', '城', '谷', '海', '秘境', '原', '关', '渡', '峰', '洲', '泽', '渊'],
  art_a: ['太初', '九霄', '碎星', '青冥', '浮生', '惊鸿', '焚天', '寒月', '无相', '斩龙', '沧浪', '归寂', '破晓', '流光', '天衍', '镇狱'],
  art_b: ['剑诀', '心经', '神通', '步法', '枪谱', '印', '镜', '匣', '琴', '幡', '尺', '剑'],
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

function nextRand(seedRef) {
  seedRef.v = (seedRef.v * 1664525 + 1013904223) >>> 0;
  return seedRef.v / 0x100000000;
}

function pick(list, seedRef) {
  return list[Math.floor(nextRand(seedRef) * list.length)];
}

/** 按题材生成 count 个不重复名称（纯函数，支持传入 seed 便于确定性单测）。 */
export function generateNames(categoryId, count = 8, seed = Date.now()) {
  const seedRef = { v: (Number(seed) || 1) >>> 0 };
  const result = [];
  const seen = new Set();
  let guard = 0;

  while (result.length < count && guard < count * 12) {
    guard += 1;
    let candidate = '';
    if (categoryId === 'xianxia_m') {
      const s = pick(POOLS.surnames_cn, seedRef);
      const a = pick(POOLS.xianxia_m_a, seedRef);
      const b = pick(POOLS.xianxia_m_b, seedRef);
      candidate = a === b ? `${s}${a}` : `${s}${a}${b}`;
    } else if (categoryId === 'xianxia_f') {
      const s = pick(POOLS.surnames_cn, seedRef);
      const a = pick(POOLS.xianxia_f_a, seedRef);
      const b = pick(POOLS.xianxia_f_b, seedRef);
      candidate = a === b ? `${s}${a}` : `${s}${a}${b}`;
    } else if (categoryId === 'modern') {
      const s = pick(POOLS.surnames_cn.slice(0, 18), seedRef);
      const a = pick(POOLS.modern_a, seedRef);
      const b = pick(POOLS.modern_b, seedRef);
      candidate = nextRand(seedRef) < 0.28 || a === b ? `${s}${a}` : `${s}${a}${b}`;
    } else if (categoryId === 'fantasy') {
      candidate = `${pick(POOLS.fantasy_first, seedRef)}${pick(POOLS.fantasy_last, seedRef)}`;
    } else if (categoryId === 'sect') {
      candidate = `${pick(POOLS.sect_a, seedRef)}${pick(POOLS.sect_b, seedRef)}`;
    } else if (categoryId === 'place') {
      candidate = `${pick(POOLS.place_a, seedRef)}${pick(POOLS.place_b, seedRef)}`;
    } else {
      candidate = `${pick(POOLS.art_a, seedRef)}${pick(POOLS.art_b, seedRef)}`;
    }
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      result.push(candidate);
    }
  }
  return result;
}

export default class NovelNameForgePanel extends View {
  init() {
    this.category = 'xianxia_m';
    this.seed = Date.now() & 0xffffffff;
    this.candidates = generateNames(this.category, 8, this.seed);
    this.saved = [];
    this.feedback = '';
    this.loaded = false;

    for (const [key, reason] of [
      ['write_markdown', '一键把选中的角色名或地名插入当前 Markdown 正文'],
      ['clipboard', '一键复制选中的名称到剪贴板'],
      ['storage', '保存你收藏的作品命名本'],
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
      if (res.ok && Array.isArray(res.data)) this.saved = res.data;
    } catch (_) {}
  }

  async persistSaved() {
    try {
      await call('storageSet', STORAGE_KEY, JSON.stringify(this.saved));
    } catch (_) {}
  }

  reroll(cx) {
    this.seed = ((this.seed + 7919) * 1103515245 + 12345) >>> 0;
    this.candidates = generateNames(this.category, 8, this.seed);
    this.feedback = '';
    cx.notify();
  }

  insertName(name, cx) {
    const res = parse(call('insertMarkdown', name));
    if (res.ok) {
      this.feedback = `已插入正文：「${name}」`;
      call('notify', `已插入「${name}」`, 'info');
    } else {
      call('writeClipboard', name);
      this.feedback = `已复制到剪贴板：「${name}」`;
    }
    cx.notify();
  }

  copyName(name, cx) {
    const res = parse(call('writeClipboard', name));
    this.feedback = res.ok ? `已复制：「${name}」` : '请先授予剪贴板权限';
    if (res.ok) call('notify', `已复制「${name}」`, 'info');
    cx.notify();
  }

  toggleSave(name, cx) {
    const exists = this.saved.find((item) => item.name === name);
    if (exists) {
      this.saved = this.saved.filter((item) => item.name !== name);
      this.feedback = `已从命名本移除：「${name}」`;
    } else {
      const catLabel = (CATEGORIES.find((x) => x.id === this.category) || {}).label || '备选';
      this.saved = [{ name, tag: catLabel }, ...this.saved].slice(0, 40);
      this.feedback = `已收藏进命名本：「${name}」`;
    }
    this.persistSaved();
    cx.notify();
  }

  render() {
    const colors = parse(call('getTheme')).colors || {};
    const c = (k) => colors[k] || FALLBACK[k] || FALLBACK.muted;

    const chip = (id, label, active, onClick) =>
      div()
        .id(id)
        .px(9)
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
      .child(div().text_size(14).font_weight(600).child('小说起名工坊'))
      .child(chip('reroll', '换一批', true, (cx) => this.reroll(cx)));

    const tabs = h_flex()
      .gap(6)
      .flex_wrap()
      .children(
        CATEGORIES.map((cat) =>
          chip(`cat-${cat.id}`, cat.label, this.category === cat.id, (cx) => {
            this.category = cat.id;
            this.reroll(cx);
          }),
        ),
      );

    const list = v_flex()
      .gap(6)
      .children(
        this.candidates.map((name, idx) => {
          const isSaved = this.saved.some((s) => s.name === name);
          return h_flex()
            .items_center()
            .justify_between()
            .px(10)
            .py(7)
            .rounded(8)
            .bg(c('surface2'))
            .border_1()
            .border_color(c('border'))
            .child(div().text_size(13).font_weight(600).child(name))
            .child(
              h_flex()
                .gap(6)
                .child(chip(`ins-${idx}`, '插正文', false, (cx) => this.insertName(name, cx)))
                .child(chip(`cp-${idx}`, '复制', false, (cx) => this.copyName(name, cx)))
                .child(chip(`sv-${idx}`, isSaved ? '已藏' : '收藏', isSaved, (cx) => this.toggleSave(name, cx))),
            );
        }),
      );

    const savedBox = v_flex()
      .gap(6)
      .child(div().text_size(12).font_weight(600).text_color(c('muted')).child(`作品命名收藏本（${this.saved.length}）`))
      .children(
        this.saved.length === 0
          ? [div().text_size(12).text_color(c('muted')).child('点击「收藏」把满意的人名/地名留在这里，跨章节随时复用。')]
          : [
              h_flex()
                .gap(6)
                .flex_wrap()
                .children(
                  this.saved.map((item, i) =>
                    chip(`saved-${i}`, `${item.name} · ${item.tag}`, false, (cx) => this.copyName(item.name, cx)),
                  ),
                ),
            ],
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
      .child(list);
    if (this.feedback) {
      root.child(div().text_size(12).text_color(c('accent')).child(this.feedback));
    }
    return root.child(savedBox);
  }
}
