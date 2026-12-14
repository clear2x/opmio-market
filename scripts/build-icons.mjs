#!/usr/bin/env node
// Builds the icon-pack bundles and the gallery from the sources under
// icons/<id>/: pack.json (names, categories, keywords) and svg/<icon>.svg.
// Only Node built-ins are used.
//
//   node scripts/build-icons.mjs          write icons/<id>.json and icons/gallery.html
//   node scripts/build-icons.mjs --check  fail when either is out of date

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = path.join(ROOT, 'icons');
const TEMPLATE = path.join(ROOT, 'scripts', 'gallery.template.html');
const CHECK = process.argv.includes('--check');

function fail(message) {
  console.error(`build-icons: ${message}`);
  process.exit(1);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${path.relative(ROOT, file)}: ${error.message}`);
  }
}

function packFolders() {
  if (!fs.existsSync(ICONS)) return [];
  return fs
    .readdirSync(ICONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

// The reference architecture drawn on the gallery's cover. A row of five tiles
// with arrows between them reads as a flow; the two bus lines underneath show
// the gateway reaching the services and the services reaching their data.
const HERO_ROWS = [
  { lane: '01 · 入口', icons: ['browser', 'cdn', 'waf', 'load-balancer', 'api-gateway'], arrows: true },
  { lane: '02 · 服务', icons: ['container', 'kubernetes', 'microservice', 'service-mesh', 'function'], arrows: false },
  { lane: '03 · 数据', icons: ['redis', 'kafka', 'relational-db', 's3', 'elasticsearch'], arrows: false }
];
const HERO_COLUMNS = [58, 152, 246, 340, 434];
const HERO_LANE_Y = [92, 200, 308];
const HERO_TILE = 52;

function heroSvg(pack) {
  const byId = new Map(pack.icons.map((icon) => [icon.id, icon]));
  const category = new Map(pack.categories.map((entry) => [entry.id, entry]));
  const parts = [];
  parts.push('<svg class="hero-svg" viewBox="0 0 520 424" role="img" aria-label="参考架构：请求经过入口、服务与数据三层。">');
  parts.push('<defs>');
  parts.push('<pattern id="hero-dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#8ea1c4" fill-opacity=".18"/></pattern>');
  parts.push('<filter id="hero-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="26"/></filter>');
  parts.push('</defs>');
  parts.push('<rect width="520" height="424" fill="url(#hero-dots)"/>');
  parts.push('<ellipse cx="260" cy="38" rx="210" ry="96" fill="#2f6fed" fill-opacity=".16" filter="url(#hero-soft)"/>');
  parts.push('<text x="26" y="34" class="hero-kicker">REFERENCE ARCHITECTURE</text>');
  parts.push('<text x="26" y="55" class="hero-title">请求的一生</text>');
  parts.push('<text x="494" y="34" text-anchor="end" class="hero-kicker">FIG. 01</text>');

  // Connectors first, so tiles sit on top of them.
  for (const [rowIndex, row] of HERO_ROWS.entries()) {
    const top = HERO_LANE_Y[rowIndex];
    if (!row.arrows) continue;
    for (let column = 0; column < row.icons.length - 1; column += 1) {
      const x1 = HERO_COLUMNS[column] + HERO_TILE + 5;
      const x2 = HERO_COLUMNS[column + 1] - 5;
      const y = top + HERO_TILE / 2;
      parts.push(`<path d="M${x1} ${y}H${x2 - 4}" class="hero-link"/>`);
      parts.push(`<path d="m${x2 - 8} ${y - 3.2} 4 3.2-4 3.2" class="hero-link"/>`);
    }
  }
  // Gateway → the start of the service lane (a bus down the left edge of the lane).
  parts.push('<path d="M486 146v22H58v30" class="hero-link hero-bus"/><path d="m54.8 194.5 3.2 4 3.2-4" class="hero-link"/>');
  // The service lane reaches the data lane column by column.
  for (let column = 1; column < 5; column += 1) {
    const x = HERO_COLUMNS[column] + HERO_TILE / 2;
    parts.push(`<path d="M${x} 272v18" class="hero-link hero-bus"/><path d="m${x - 3.2} 286.5 3.2 4 3.2-4" class="hero-link"/>`);
  }

  for (const [rowIndex, row] of HERO_ROWS.entries()) {
    const top = HERO_LANE_Y[rowIndex];
    parts.push(`<text class="hero-lane" transform="translate(19 ${top + 2}) rotate(90)">${row.lane}</text>`);
    for (const [column, id] of row.icons.entries()) {
      const icon = byId.get(id);
      if (!icon) fail(`hero diagram: no icon called ${id}`);
      const accent = category.get(icon.category).color;
      const x = HERO_COLUMNS[column];
      parts.push(`<rect x="${x}" y="${top}" width="${HERO_TILE}" height="${HERO_TILE}" rx="15" fill="${accent}" fill-opacity=".19" stroke="${accent}" stroke-opacity=".4"/>`);
      parts.push(icon.svg.replace('width="24" height="24"', `x="${x + 12}" y="${top + 12}" width="28" height="28" style="color:#edf2fb"`).replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" '));
      parts.push(`<text x="${x + HERO_TILE / 2}" y="${top + HERO_TILE + 15}" text-anchor="middle" class="hero-id">${id}</text>`);
    }
  }
  parts.push('</svg>');
  return parts.join('\n');
}

const outputs = new Map();

for (const id of packFolders()) {
  const folder = path.join(ICONS, id);
  const packFile = path.join(folder, 'pack.json');
  if (!fs.existsSync(packFile)) fail(`${id}: missing icons/${id}/pack.json`);
  const pack = readJson(packFile);
  if (pack.id !== id) fail(`icons/${id}/pack.json: id must be ${id}`);

  const svgFolder = path.join(folder, 'svg');
  const icons = pack.icons.map((icon) => {
    const file = path.join(svgFolder, `${icon.id}.svg`);
    if (!fs.existsSync(file)) fail(`icons/${id}: missing svg/${icon.id}.svg`);
    return { ...icon, svg: fs.readFileSync(file, 'utf8').trim() };
  });

  const bundle = { ...pack, icons };
  outputs.set(`icons/${id}.json`, `${JSON.stringify(bundle, null, 2)}\n`);
  console.log(`${id.padEnd(12)} ${icons.length} icons · ${pack.categories.length} categories`);
}

if (packFolders().length > 0 && fs.existsSync(TEMPLATE)) {
  const template = fs.readFileSync(TEMPLATE, 'utf8');
  const atlas = readJson(path.join(ICONS, 'atlas', 'pack.json'));
  const atlasBundle = JSON.parse(outputs.get('icons/atlas.json'));
  const data = JSON.stringify(atlasBundle).replace(/<\//g, '<\\/');
  let html = template.replace('__ATLAS_PACK_JSON__', data).replace('__ATLAS_HERO_SVG__', heroSvg(atlasBundle));
  html = html.replaceAll('__ATLAS_COUNT__', String(atlas.icons.length)).replaceAll('__ATLAS_CATEGORIES__', String(atlas.categories.length));
  outputs.set('icons/gallery.html', html);
}

if (CHECK) {
  let stale = false;
  for (const [relative, text] of outputs) {
    const file = path.join(ROOT, relative);
    if (!fs.existsSync(file)) fail(`${relative}: missing; run \`npm run build\``);
    if (fs.readFileSync(file, 'utf8') !== text) {
      console.error(`build-icons: ${relative} is out of date; run \`npm run build\``);
      stale = true;
    }
  }
  if (stale) process.exit(1);
  console.log('icon bundles and gallery are up to date');
} else {
  for (const [relative, text] of outputs) fs.writeFileSync(path.join(ROOT, relative), text);
  console.log(`wrote ${outputs.size} icon output(s)`);
}
