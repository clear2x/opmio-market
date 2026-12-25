#!/usr/bin/env node
// Scaffolds a new market item without touching an existing one.
//
//   npm run new -- palette <id>
//   npm run new -- shape-pack <id>
//
// It writes a valid starter file (palette JSON or shapes/<id>/pack.json) and
// prints the next steps. Replace the placeholder copy and colours before
// running `npm run build && npm run validate && npm run check`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [kind, id, ...rest] = process.argv.slice(2);
const USAGE = 'usage: npm run new -- <palette|shape-pack> <id>';

if (!kind || !id || rest.length > 0) {
  console.error(USAGE);
  process.exit(2);
}
if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) {
  console.error(`new: "${id}" is not a lowercase slug (a-z, 0-9, -)`);
  process.exit(2);
}

function writeNew(relative, content) {
  const file = path.join(ROOT, relative);
  if (fs.existsSync(file)) {
    console.error(`new: ${relative} already exists; choose another id or edit it directly`);
    process.exit(1);
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);
  console.log(`created ${relative}`);
}

if (kind === 'palette') {
  writeNew(`palettes/${id}.json`, {
    id,
    name: '新配色',
    summary: '一句话说明它适合什么场景',
    author: 'opmio-market',
    fills: ['#e3f0f5', '#d6eadf', '#f4e7d3', '#cfe3ee', '#e8dff0', '#dce8e2', '#f7ded7', '#e9ece8'],
    lines: ['#4d7f9c', '#4f8a74', '#a67c45', '#4a7895', '#7a6a94', '#607f70', '#b06a5c', '#7b837d'],
    order: 20
  });
  console.log('next: edit name/summary/fills/lines, keep fills light enough for dark text;');
  console.log('      if you are a new creator, add yourself to authors.json and set "author";');
  console.log('      then run: npm run build && npm run validate && npm run check');
} else if (kind === 'shape-pack') {
  writeNew(`shapes/${id}/pack.json`, {
    format: 1,
    id,
    name: '新图形包',
    en: 'New Shape Pack',
    tagline: '一句话说明这套图形适合画什么。',
    summary: '两个示例图形：把 name、summary 与图形换成你的内容。',
    description: '这是一份用 npm run new 生成的起点。每个图形由自己的盒子、若干条 SVG 路径和一个可选的文字区组成；填充与描边由节点样式决定。',
    note: '原创矢量轮廓；请替换示例内容后再提交。',
    author: 'opmio-market',
    version: '1.0.0',
    license: 'MIT',
    icon: 'layout-grid',
    color: '#2563eb',
    categories: [
      { id: 'basic', name: '基础', en: 'Basic', color: '#2563eb', description: '示例分类，换成你的分类。' }
    ],
    shapes: [
      {
        id: `${id}/card`,
        name: '示例卡片',
        en: 'Sample Card',
        category: 'basic',
        w: 140,
        h: 84,
        paths: ['M 14 4 H 126 Q 136 4 136 14 V 70 Q 136 80 126 80 H 14 Q 4 80 4 70 V 14 Q 4 4 14 4 Z'],
        text: { x: 0.12, y: 0.28, w: 0.76, h: 0.44 },
        keywords: ['卡片', 'card', '示例', 'sample', '基础']
      },
      {
        id: `${id}/diamond`,
        name: '示例菱形',
        en: 'Sample Diamond',
        category: 'basic',
        w: 120,
        h: 96,
        paths: ['M 60 4 L 116 48 L 60 92 L 4 48 Z'],
        text: { x: 0.24, y: 0.34, w: 0.52, h: 0.3 },
        keywords: ['菱形', 'diamond', '判断', 'decision', '示例']
      }
    ]
  });
  console.log('next: edit shapes/' + id + '/pack.json (names, copy, paths, text zones);');
  console.log('      preview: node scripts/build-shapes.mjs && open shapes/gallery.html');
  console.log('      if you are a new creator, add yourself to authors.json and set "author";');
  console.log('      then run: npm run build && npm run validate && npm run check');
} else {
  console.error(`new: unknown kind "${kind}". ${USAGE}`);
  process.exit(2);
}
