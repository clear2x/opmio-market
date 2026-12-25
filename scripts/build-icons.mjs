#!/usr/bin/env node
// Builds the icon-pack bundles and the galleries from the sources under
// icons/<id>/: pack.json (names, categories, keywords) and svg/<icon>.svg.
// Only Node built-ins are used.
//
//   node scripts/build-icons.mjs          write icons/<id>.json, gallery.html and science.html
//   node scripts/build-icons.mjs --check  fail when any of them is out of date

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = path.join(ROOT, 'icons');
const TEMPLATE = path.join(ROOT, 'scripts', 'gallery.template.html');
const SCIENCE_TEMPLATE = path.join(ROOT, 'scripts', 'science-gallery.template.html');
const SCIENCE_PACK_IDS = ['circuit', 'water', 'research', 'biology', 'chemistry'];
const SCIENCE_HERO_ICONS = {
  circuit: ['resistor', 'npn-transistor', 'op-amp', 'logic-gate'],
  water: ['dam', 'sluice-gate', 'hydropower-station', 'watershed'],
  research: ['microscope', 'error-bar', 'atom', 'planet'],
  biology: ['dna', 'animal-cell', 'neuron', 'leaf'],
  chemistry: ['erlenmeyer-flask', 'benzene', 'titration', 'crystal-lattice']
};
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

// The cover plate of icons/science.html: one specimen row per field, four
// representative icons in each, over a deep ink ground with soft field glows.
function scienceHeroSvg(packs) {
  const escapeXml = (value) => String(value).replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[character]));
  const total = packs.reduce((sum, pack) => sum + pack.icons.length, 0);
  const parts = [];
  parts.push('<svg class="hero-svg" viewBox="0 0 560 566" role="img" aria-label="五门学科的样本图版：电路、水利、科研、生物与化学图符各占一行。">');
  parts.push('<defs>');
  parts.push('<linearGradient id="sh-base" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#131d2f"/><stop offset=".55" stop-color="#0a101b"/><stop offset="1" stop-color="#070b12"/></linearGradient>');
  parts.push('<pattern id="sh-dots" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="#9fb2d6" fill-opacity=".2"/></pattern>');
  parts.push('<filter id="sh-soft" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="42"/></filter>');
  parts.push('</defs>');
  parts.push('<rect width="560" height="566" fill="url(#sh-base)"/>');
  parts.push('<ellipse cx="488" cy="36" rx="200" ry="120" fill="#6d5bd0" fill-opacity=".26" filter="url(#sh-soft)"/>');
  parts.push('<ellipse cx="52" cy="542" rx="190" ry="112" fill="#0e8fa8" fill-opacity=".22" filter="url(#sh-soft)"/>');
  parts.push('<ellipse cx="300" cy="300" rx="220" ry="150" fill="#c2478f" fill-opacity=".08" filter="url(#sh-soft)"/>');
  parts.push('<rect width="560" height="566" fill="url(#sh-dots)"/>');
  parts.push('<text x="24" y="33" class="h-kicker">ATLAS · FIELD SERIES</text>');
  parts.push(`<text x="536" y="33" text-anchor="end" class="h-kicker">${packs.length} PACKS · ${total} ICONS</text>`);
  parts.push('<text x="24" y="60" class="h-title">五门学科，一张图版</text>');
  parts.push('<text x="536" y="59" text-anchor="end" class="h-sub">PLATE 01 / 0' + packs.length + '</text>');

  packs.forEach((pack, rowIndex) => {
    const y = 82 + rowIndex * 93;
    const byId = new Map(pack.icons.map((icon) => [icon.id, icon]));
    parts.push(`<rect x="20" y="${y}" width="520" height="86" rx="18" fill="${pack.color}" fill-opacity=".13" stroke="${pack.color}" stroke-opacity=".44"/>`);
    parts.push(`<rect x="32" y="${y + 17}" width="3.5" height="52" rx="1.75" fill="${pack.color}"/>`);
    parts.push(`<text x="47" y="${y + 27}" class="h-num" fill="${pack.color}">0${rowIndex + 1} / ${escapeXml(pack.id.toUpperCase())}</text>`);
    parts.push(`<text x="47" y="${y + 49}" class="h-name">${escapeXml(pack.name)}</text>`);
    parts.push(`<text x="47" y="${y + 65}" class="h-en">${escapeXml(pack.en)}</text>`);
    const samples = SCIENCE_HERO_ICONS[pack.id] ?? pack.icons.slice(0, 4).map((icon) => icon.id);
    samples.forEach((id, column) => {
      const icon = byId.get(id);
      if (!icon) fail(`science plate: ${pack.id} has no icon called ${id}`);
      const x = 238 + column * 72;
      parts.push(`<rect x="${x}" y="${y + 13}" width="60" height="60" rx="15" fill="${pack.color}" fill-opacity=".2" stroke="${pack.color}" stroke-opacity=".58"/>`);
      parts.push(icon.svg.replace('width="24" height="24"', `x="${x + 12}" y="${y + 25}" width="36" height="36" style="color:#f1f5fc"`).replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" '));
    });
  });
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

if (fs.existsSync(SCIENCE_TEMPLATE)) {
  const sciencePacks = SCIENCE_PACK_IDS.map((id) => {
    const bundleText = outputs.get(`icons/${id}.json`);
    if (!bundleText) fail(`science gallery: missing icon pack ${id}`);
    const bundle = JSON.parse(bundleText);
    return {
      id: bundle.id,
      name: bundle.name,
      en: bundle.en,
      tagline: bundle.tagline,
      summary: bundle.summary,
      color: bundle.color,
      icon: bundle.icon,
      categories: bundle.categories,
      icons: bundle.icons
    };
  });
  const iconCount = sciencePacks.reduce((sum, pack) => sum + pack.icons.length, 0);
  const categoryCount = sciencePacks.reduce((sum, pack) => sum + pack.categories.length, 0);
  const template = fs.readFileSync(SCIENCE_TEMPLATE, 'utf8');
  const data = JSON.stringify(sciencePacks).replace(/<\//g, '<\\/');
  let html = template
    .replace('__SCIENCE_HERO_SVG__', scienceHeroSvg(sciencePacks))
    .replace('__SCIENCE_PACKS_JSON__', data)
    .replaceAll('__SCIENCE_ICON_COUNT__', String(iconCount))
    .replaceAll('__SCIENCE_CATEGORY_COUNT__', String(categoryCount));
  outputs.set('icons/science.html', html);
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
