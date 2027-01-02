#!/usr/bin/env node
// Validates every file in the market. Only Node built-ins are used.
//
// Checks, in order: JSON syntax, the seven schemas, what a theme's data names,
// ids and cross-references, palette contrast, sticker names, icon pack SVGs,
// plugin manifests/wasm/WAT, the contents and hashes of each .opmio-plugin zip,
// and that index.json agrees with the folders.
// Any error exits non-zero; warnings do not.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';
import { assetUrl } from './market-url.mjs';
import { checkPlugin } from './plugin-rules.mjs';
import { checkShapePack } from './shape-format.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const warnings = [];
const error = (message) => errors.push(message);
const warn = (message) => warnings.push(message);

function readText(relative) {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

function readJson(relative) {
  try {
    return JSON.parse(readText(relative));
  } catch (failure) {
    error(`${relative}: ${failure.message}`);
    return undefined;
  }
}

function filesIn(relative, extension) {
  const folder = path.join(ROOT, relative);
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.') && entry.name.endsWith(extension))
    .map((entry) => entry.name)
    .sort();
}

function canonical(value) {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`;
  }
  return JSON.stringify(value);
}

function same(a, b) {
  return canonical(a) === canonical(b);
}

// ---- A small JSON Schema validator -----------------------------------------

function resolveRef(reference, root) {
  if (!reference.startsWith('#/')) throw new Error(`unsupported $ref ${reference}`);
  return reference
    .slice(2)
    .split('/')
    .reduce((node, key) => node?.[key.replaceAll('~1', '/').replaceAll('~0', '~')], root);
}

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  if (typeof value === 'number' && Number.isFinite(value)) return 'number';
  return typeof value;
}

function passes(value, type) {
  if (type === 'number') return typeof value === 'number' && Number.isFinite(value);
  return typeOf(value) === type;
}

function validate(value, schema, at, root) {
  const found = [];
  if (!schema || typeof schema !== 'object') return found;

  if (schema.$ref) return validate(value, resolveRef(schema.$ref, root), at, root);

  if (schema.oneOf) {
    const outcomes = schema.oneOf.map((branch) => validate(value, branch, at, root));
    const passing = outcomes.filter((outcome) => outcome.length === 0).length;
    if (passing !== 1) {
      const hint = outcomes.flat()[0] ? ` (${outcomes.flat()[0]})` : '';
      found.push(`${at}: must match exactly one allowed form, matched ${passing}${hint}`);
    }
    return found;
  }

  if (schema.allOf) {
    for (const branch of schema.allOf) found.push(...validate(value, branch, at, root));
  }

  if (schema.type) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((type) => passes(value, type))) {
      found.push(`${at}: expected ${types.join(' or ')}, got ${typeOf(value)}`);
      return found;
    }
  }

  if (Object.hasOwn(schema, 'const') && !same(value, schema.const)) {
    found.push(`${at}: must be ${JSON.stringify(schema.const)}`);
  }
  if (schema.enum && !schema.enum.some((option) => same(value, option))) {
    found.push(`${at}: ${JSON.stringify(value)} is not one of ${schema.enum.map((option) => JSON.stringify(option)).join(', ')}`);
  }

  if (typeof value === 'string') {
    if (schema.minLength !== undefined && value.length < schema.minLength) found.push(`${at}: shorter than ${schema.minLength}`);
    if (schema.maxLength !== undefined && value.length > schema.maxLength) found.push(`${at}: longer than ${schema.maxLength}`);
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) found.push(`${at}: does not match ${schema.pattern}`);
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    if (schema.minimum !== undefined && value < schema.minimum) found.push(`${at}: below ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum) found.push(`${at}: above ${schema.maximum}`);
    if (schema.exclusiveMinimum !== undefined && value <= schema.exclusiveMinimum) found.push(`${at}: must be above ${schema.exclusiveMinimum}`);
    if (schema.exclusiveMaximum !== undefined && value >= schema.exclusiveMaximum) found.push(`${at}: must be below ${schema.exclusiveMaximum}`);
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems) found.push(`${at}: needs at least ${schema.minItems} items`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems) found.push(`${at}: allows at most ${schema.maxItems} items`);
    if (schema.uniqueItems === true) {
      const seen = new Set();
      for (const item of value) {
        const key = canonical(item);
        if (seen.has(key)) found.push(`${at}: has a duplicate item`);
        seen.add(key);
      }
    }
    if (schema.items) value.forEach((item, index) => found.push(...validate(item, schema.items, `${at}[${index}]`, root)));
  }

  if (value && typeof value === 'object' && !Array.isArray(value)) {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) found.push(`${at}: missing required key ${JSON.stringify(key)}`);
    }
    for (const [key, child] of Object.entries(schema.properties ?? {})) {
      if (Object.hasOwn(value, key)) found.push(...validate(value[key], child, `${at}.${key}`, root));
    }
    if (schema.additionalProperties === false) {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(schema.properties ?? {}, key)) found.push(`${at}: unexpected key ${JSON.stringify(key)}`);
      }
    } else if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
      for (const key of Object.keys(value)) {
        if (!Object.hasOwn(schema.properties ?? {}, key)) {
          found.push(...validate(value[key], schema.additionalProperties, `${at}.${key}`, root));
        }
      }
    }
  }

  return found;
}

const schemas = {};
for (const name of ['catalog', 'theme', 'palette', 'diagram-template', 'mind-template', 'sticker-index', 'icon-pack', 'shape-pack', 'crew-pack', 'markdown-pack']) {
  const relative = `schema/${name}.schema.json`;
  const schema = readJson(relative);
  if (!schema) continue;
  if (typeof schema.$schema !== 'string') error(`${relative}: missing $schema`);
  schemas[name] = schema;
}

function checkSchema(relative, value, schemaName) {
  if (!value || !schemas[schemaName]) return;
  for (const message of validate(value, schemas[schemaName], relative, schemas[schemaName])) error(message);
}

// A theme's data is everything it is painted with. Its shape is the schema's; that every paint a state names is in the
// file's own table, and that each layer is one of the interface materials, is said here. Whether the app takes the file
// is said by the app: CONTRIBUTING.md, 主题. A number under `paint`, and each of a layer's six levels, is a place in the
// file's own table of paints; a shape says `paint` too, but with a colour or a gradient's name.
const INTERFACE_MATERIALS = ['matte', 'glass', 'liquid', 'fluent', 'skeuo', 'brushed', 'linen'];

function checkThemeData(relative, theme) {
  const data = theme.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return;
  const count = Array.isArray(data.paints) ? data.paints.length : 0;
  if (count === 0) return;
  let named = 0;
  const walk = (node, at) => {
    if (Array.isArray(node)) {
      node.forEach((child, index) => walk(child, `${at}[${index}]`));
    } else if (node && typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) {
        const places = key === 'levels' ? Object.values(value ?? {}) : key === 'paint' ? [value] : null;
        if (places) {
          for (const place of places) {
            if (!Number.isInteger(place)) continue;
            named += 1;
            if (place < 0 || place >= count) {
              error(`${relative}: ${at}.${key} names paint ${place}, and the file brings ${count}`);
            }
          }
        } else {
          walk(value, `${at}.${key}`);
        }
      }
    }
  };
  walk(data, 'data');
  if (named === 0) error(`${relative}: data names no paint`);
  if (data.layers && typeof data.layers === 'object' && !Array.isArray(data.layers)) {
    for (const material of Object.keys(data.layers)) {
      if (!INTERFACE_MATERIALS.includes(material)) {
        error(`${relative}: data.layers has ${JSON.stringify(material)}, which is not an interface material`);
      }
    }
  }
}

// ---- Themes ----------------------------------------------------------------

const themeIds = new Set();
let lightThemes = 0;
let darkThemes = 0;
for (const file of filesIn('themes', '.json')) {
  const relative = `themes/${file}`;
  const theme = readJson(relative);
  if (!theme) continue;
  checkSchema(relative, theme, 'theme');
  checkThemeData(relative, theme);
  if (readText(relative).length > 2_000_000) warn(`${relative}: larger than 2 MB; a complete theme is near a megabyte`);
  const id = file.slice(0, -5);
  if (theme.id !== id) error(`${relative}: id ${JSON.stringify(theme.id)} must match the file name`);
  if (themeIds.has(theme.id)) error(`${relative}: duplicate theme id ${JSON.stringify(theme.id)}`);
  themeIds.add(theme.id);
  if (theme.dark) darkThemes += 1;
  else lightThemes += 1;
}
if (themeIds.size < 8) error(`themes: need at least 8, found ${themeIds.size}`);
if (lightThemes < 5 || darkThemes < 3) warn(`themes: expected at least 5 light and 3 dark, found ${lightThemes} light and ${darkThemes} dark`);

const BUILT_IN_THEMES = ['light', 'fluent', 'fluent-dark', 'skeuo', 'skeuo-dark', 'soft', 'mint', 'clear', 'liquid', 'steel', 'paper', 'dark', 'navy', 'github', 'github-dark'];
for (const id of themeIds) {
  if (BUILT_IN_THEMES.includes(id)) error(`themes: ${id} collides with a built-in theme`);
}

// ---- Palettes --------------------------------------------------------------

function relativeLuminance(hex) {
  const channels = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255);
  const linear = channels.map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(a, b) {
  const x = relativeLuminance(a) + 0.05;
  const y = relativeLuminance(b) + 0.05;
  return Math.max(x, y) / Math.min(x, y);
}

const paletteIds = new Set();
for (const file of filesIn('palettes', '.json')) {
  const relative = `palettes/${file}`;
  const palette = readJson(relative);
  if (!palette) continue;
  checkSchema(relative, palette, 'palette');
  const id = file.slice(0, -5);
  if (palette.id !== id) error(`${relative}: id ${JSON.stringify(palette.id)} must match the file name`);
  if (paletteIds.has(palette.id)) error(`${relative}: duplicate palette id ${JSON.stringify(palette.id)}`);
  paletteIds.add(palette.id);
  for (const [index, fill] of (palette.fills ?? []).entries()) {
    if (typeof fill !== 'string') continue;
    const best = Math.max(contrast(fill, '#1f2933'), contrast(fill, '#ffffff'));
    if (best < 4.5) error(`${relative}: fills[${index}] ${fill} has only ${best.toFixed(2)}:1 text contrast`);
    if (palette.lines?.[index] && palette.lines[index].toLowerCase() === fill.toLowerCase()) {
      error(`${relative}: fills[${index}] and lines[${index}] are the same colour`);
    }
  }
}
if (paletteIds.size < 5) error(`palettes: need at least 5, found ${paletteIds.size}`);
const BUILT_IN_PALETTES = ['classic', 'office', 'business', 'vivid', 'fresh', 'deepblue', 'greys'];
for (const id of paletteIds) {
  if (BUILT_IN_PALETTES.includes(id)) error(`palettes: ${id} collides with a built-in palette`);
}

// ---- Diagram templates -----------------------------------------------------

for (const file of filesIn('templates/diagram', '.json')) {
  const relative = `templates/diagram/${file}`;
  const diagram = readJson(relative);
  if (!diagram) continue;
  checkSchema(relative, diagram, 'diagram-template');
  if (!Array.isArray(diagram.nodes) || !Array.isArray(diagram.edges)) continue;
  const ids = new Set();
  const nodes = new Set();
  for (const node of diagram.nodes) {
    if (ids.has(node.id)) error(`${relative}: id ${node.id} is used twice`);
    ids.add(node.id);
    nodes.add(node.id);
    if (!node.text?.text?.trim()) error(`${relative}: node ${node.id} has no text`);
    if (node.rect && (node.rect.w <= 0 || node.rect.h <= 0)) error(`${relative}: node ${node.id} has an empty rect`);
  }
  for (const edge of diagram.edges) {
    if (ids.has(edge.id)) error(`${relative}: id ${edge.id} is used twice`);
    ids.add(edge.id);
    for (const [side, end] of [
      ['from', edge.from],
      ['to', edge.to]
    ]) {
      if (end && Object.hasOwn(end, 'node') && !nodes.has(end.node)) {
        error(`${relative}: edge ${edge.id} ${side} names missing node ${end.node}`);
      }
      if (end && Object.hasOwn(end, 'node') && end.node === (side === 'from' ? edge.to?.node : edge.from?.node)) {
        warn(`${relative}: edge ${edge.id} joins a node to itself`);
      }
    }
  }
  if (diagram.nodes.length < 3) warn(`${relative}: fewer than three nodes`);
  if (diagram.edges.length < 1) warn(`${relative}: no edges`);
}

// ---- Mind templates --------------------------------------------------------

function walkTopics(topic, visit) {
  visit(topic);
  for (const child of topic.children ?? []) walkTopics(child, visit);
}

for (const file of filesIn('templates/mind', '.json')) {
  const relative = `templates/mind/${file}`;
  const mind = readJson(relative);
  if (!mind) continue;
  checkSchema(relative, mind, 'mind-template');
  if (!mind.root || typeof mind.root !== 'object') continue;
  const ids = new Set();
  walkTopics(mind.root, (topic) => {
    if (!topic || typeof topic !== 'object') return;
    if (ids.has(topic.id)) error(`${relative}: topic id ${topic.id} is used twice`);
    ids.add(topic.id);
    if (typeof topic.text !== 'string' || topic.text.trim() === '') error(`${relative}: topic ${topic.id} has no text`);
  });
  for (const relation of mind.relations ?? []) {
    if (!ids.has(relation.from)) error(`${relative}: relation starts at missing topic ${relation.from}`);
    if (!ids.has(relation.to)) error(`${relative}: relation ends at missing topic ${relation.to}`);
    if (relation.from === relation.to) error(`${relative}: relation joins topic ${relation.from} to itself`);
  }
}
if (filesIn('templates/mind', '.json').length < 3) error('templates/mind: need at least 3 files');
if (filesIn('templates/diagram', '.json').length < 4) error('templates/diagram: need at least 4 files');

const templateIds = new Set();
{
  const relative = 'templates/catalog.json';
  const catalog = readJson(relative);
  if (!Array.isArray(catalog)) error(`${relative}: must be an array`);
  else {
    for (const template of catalog) {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(template.id ?? '')) error(`${relative}: unsafe id ${JSON.stringify(template.id)}`);
      if (templateIds.has(template.id)) error(`${relative}: duplicate id ${template.id}`);
      templateIds.add(template.id);
      if (!['diagram', 'mind'].includes(template.kind)) error(`${relative}: ${template.id} has an unknown kind`);
      for (const key of ['name', 'summary', 'icon', 'color']) {
        if (typeof template[key] !== 'string' || template[key].trim() === '') error(`${relative}: ${template.id}.${key} is missing`);
      }
      if (!/^#[0-9a-f]{6}$/.test(template.color ?? '')) error(`${relative}: ${template.id}.color must be #rrggbb`);
      const file = `templates/${template.kind}/${template.id}.json`;
      if (!fs.existsSync(path.join(ROOT, file))) error(`${relative}: ${template.id} has no ${file}`);
    }
    for (const file of filesIn('templates/diagram', '.json')) {
      if (!templateIds.has(file.slice(0, -5))) error(`templates/diagram/${file}: missing from templates/catalog.json`);
    }
    for (const file of filesIn('templates/mind', '.json')) {
      if (!templateIds.has(file.slice(0, -5))) error(`templates/mind/${file}: missing from templates/catalog.json`);
    }
  }
}

// ---- Stickers --------------------------------------------------------------

{
  const relative = 'stickers/index.json';
  const index = readJson(relative);
  if (index) {
    checkSchema(relative, index, 'sticker-index');
    const categories = new Set();
    const icons = new Set();
    let count = 0;
    for (const category of index.categories ?? []) {
      if (categories.has(category.id)) error(`${relative}: duplicate category ${category.id}`);
      categories.add(category.id);
      for (const sticker of category.stickers ?? []) {
        count += 1;
        if (icons.has(sticker.icon)) error(`${relative}: sticker ${sticker.icon} appears twice`);
        icons.add(sticker.icon);
      }
    }
    if (count < 40) error(`${relative}: need at least 40 stickers, found ${count}`);
    for (const category of index.categories ?? []) {
      if ((category.stickers ?? []).length < 8) warn(`${relative}: ${category.id} has fewer than 8 stickers`);
    }
  }
}

// ---- Icon packs ------------------------------------------------------------

const ICON_SVG_ELEMENTS = new Set(['svg', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);
const ATLAS_ROOT = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">';

function checkIconSvg(relative, svg) {
  if (!svg.startsWith(ATLAS_ROOT)) error(`${relative}: root must be the Atlas <svg> header (24 × 24, fill none, stroke currentColor, width 1.75, round caps)`);
  if (!svg.trimEnd().endsWith('</svg>')) error(`${relative}: missing closing </svg>`);
  if (/<script|<style|<foreignObject|<image|<use\b|<a\b|<iframe|\son[a-z]+\s*=|\shref\s*=|\sxlink:href\s*=|javascript:|url\(/i.test(svg)) {
    error(`${relative}: only plain strokes are allowed (no scripts, styles, links, images or events)`);
  }
  for (const tag of new Set([...svg.matchAll(/<\/?([a-zA-Z][\w:-]*)/g)].map((match) => match[1].toLowerCase()))) {
    if (!ICON_SVG_ELEMENTS.has(tag)) error(`${relative}: <${tag}> is not an Atlas drawing element`);
  }
  if (!/<(path|circle|ellipse|rect|line|polyline|polygon)\b/.test(svg)) error(`${relative}: no drawing element`);
  for (const match of svg.matchAll(/\b(fill|stroke)="([^"]*)"/g)) {
    if (!['none', 'currentColor'].includes(match[2])) error(`${relative}: ${match[1]}="${match[2]}" — icons use none or currentColor only`);
  }
  if (/NaN|undefined|Infinity/.test(svg)) error(`${relative}: bad number in the drawing`);
}

const BUILT_IN_ICONS = new Set([
  'arrow-down', 'arrow-left', 'arrow-right', 'arrow-up', 'arrow-up-right', 'at-sign', 'bell', 'bookmark',
  'calendar', 'check', 'circle', 'circle-alert', 'circle-check', 'circle-x', 'clock', 'cloud', 'code',
  'contact', 'copy', 'cpu', 'database', 'diamond', 'download', 'face-slightly-smiling', 'file', 'file-text',
  'flag', 'folder', 'folder-open', 'git-branch', 'heart', 'hexagon', 'house', 'image', 'info', 'laptop',
  'layers', 'lightbulb', 'link', 'lock', 'mail', 'map-pin', 'message-circle', 'message-square', 'minus',
  'monitor', 'package', 'paperclip', 'pause', 'pencil', 'phone', 'play', 'plus', 'power', 'puzzle',
  'redo-2', 'refresh-cw', 'repeat', 'rocket', 'search', 'send', 'server', 'settings', 'shield',
  'smartphone', 'square', 'star', 'target', 'terminal', 'trash', 'triangle', 'triangle-alert', 'undo-2',
  'upload', 'user', 'user-check', 'user-plus', 'users', 'wifi', 'workflow', 'zap'
]);

const iconPackIds = new Set();
const iconIdsGlobal = new Map();
const iconFolder = path.join(ROOT, 'icons');
const iconPackFolders = fs.existsSync(iconFolder)
  ? fs.readdirSync(iconFolder, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.')).map((entry) => entry.name).sort()
  : [];
for (const id of iconPackFolders) {
  iconPackIds.add(id);
  const base = `icons/${id}`;
  const pack = readJson(`${base}/pack.json`);
  if (!pack) continue;
  checkSchema(`${base}/pack.json`, pack, 'icon-pack');
  if (pack.id !== id) error(`${base}/pack.json: id ${JSON.stringify(pack.id)} must match its folder name`);
  const categoryIds = new Set();
  for (const category of pack.categories ?? []) {
    if (categoryIds.has(category.id)) error(`${base}/pack.json: duplicate category ${category.id}`);
    categoryIds.add(category.id);
  }
  const iconIds = new Set();
  for (const icon of pack.icons ?? []) {
    if (iconIds.has(icon.id)) error(`${base}/pack.json: duplicate icon ${icon.id}`);
    iconIds.add(icon.id);
    if (BUILT_IN_ICONS.has(icon.id)) error(`${base}/pack.json: icon ${icon.id} collides with a built-in opmio icon`);
    if (iconIdsGlobal.has(icon.id)) error(`${base}/pack.json: icon ${icon.id} is already used by icons/${iconIdsGlobal.get(icon.id)}`);
    else iconIdsGlobal.set(icon.id, id);
    if (!categoryIds.has(icon.category)) error(`${base}/pack.json: ${icon.id} is in unknown category ${JSON.stringify(icon.category)}`);
    if (icon.keywords.length < 3) warn(`${base}/pack.json: ${icon.id} has only ${icon.keywords.length} keyword(s)`);
  }
  for (const icon of pack.icons ?? []) {
    const relative = `${base}/svg/${icon.id}.svg`;
    if (!fs.existsSync(path.join(ROOT, relative))) {
      error(`${relative}: missing; add the SVG or remove ${icon.id} from pack.json`);
      continue;
    }
    checkIconSvg(relative, readText(relative));
  }
  const svgFolder = path.join(ROOT, base, 'svg');
  for (const file of fs.existsSync(svgFolder) ? fs.readdirSync(svgFolder).filter((name) => name.endsWith('.svg')) : []) {
    if (!iconIds.has(file.slice(0, -4))) error(`${base}/svg/${file}: not listed in pack.json`);
  }
  if (iconIds.size < 16) error(`${base}: an icon pack needs at least 16 icons, found ${iconIds.size}`);
  const bundle = readJson(`icons/${id}.json`);
  if (bundle) {
    if (bundle.id !== id) error(`icons/${id}.json: id must be ${id}`);
    for (const icon of pack.icons ?? []) {
      const built = (bundle.icons ?? []).find((entry) => entry.id === icon.id);
      if (!built) { error(`icons/${id}.json: missing ${icon.id}; run npm run build`); continue; }
      const svgFile = `${base}/svg/${icon.id}.svg`;
      if (fs.existsSync(path.join(ROOT, svgFile)) && built.svg !== readText(svgFile).trim()) error(`icons/${id}.json: ${icon.id} does not match ${svgFile}; run npm run build`);
    }
    if ((bundle.icons ?? []).length !== iconIds.size) error(`icons/${id}.json: has ${(bundle.icons ?? []).length} icons, pack.json lists ${iconIds.size}; run npm run build`);
  }
}

// ---- Shape packs -----------------------------------------------------------

const BUILT_IN_SHAPE_PACKS = new Set(['builtin-uml', 'builtin-er']);
const shapePackIds = new Set();
const shapeFolder = path.join(ROOT, 'shapes');
const shapePackFolders = fs.existsSync(shapeFolder)
  ? fs.readdirSync(shapeFolder, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.')).map((entry) => entry.name).sort()
  : [];
const shapeIdsSeen = new Map();
for (const id of shapePackFolders) {
  if (BUILT_IN_SHAPE_PACKS.has(id)) error(`shapes/${id}: collides with a built-in shape pack`);
  shapePackIds.add(id);
  const base = `shapes/${id}`;
  const pack = readJson(`${base}/pack.json`);
  if (!pack) continue;
  checkSchema(`${base}/pack.json`, pack, 'shape-pack');
  if (pack.id !== id) error(`${base}/pack.json: id ${JSON.stringify(pack.id)} must match its folder name`);
  for (const problem of checkShapePack(pack)) error(`${base}/pack.json: ${problem}`);
  for (const shape of pack.shapes ?? []) {
    if (shapeIdsSeen.has(shape.id)) error(`${base}/pack.json: shape ${shape.id} is already used by shapes/${shapeIdsSeen.get(shape.id)}`);
    else shapeIdsSeen.set(shape.id, id);
  }
  const bundle = readJson(`shapes/${id}.json`);
  if (bundle) {
    if (bundle.id !== id) error(`shapes/${id}.json: id must be ${id}`);
    if (!same(bundle, pack)) error(`shapes/${id}.json: does not match shapes/${id}/pack.json; run npm run build`);
    for (const problem of checkShapePack(bundle)) error(`shapes/${id}.json: ${problem}`);
  }
}
for (const file of fs.existsSync(shapeFolder) ? fs.readdirSync(shapeFolder).filter((name) => name.endsWith('.json')) : []) {
  const id = file.slice(0, -5);
  if (!shapePackIds.has(id)) error(`shapes/${file}: has no shapes/${id}/pack.json`);
}

// ---- Crew packs ------------------------------------------------------------

const BUILT_IN_CREWS = new Set(['robot', 'cat', 'dog', 'panda', 'fox']);
const crewFolder = path.join(ROOT, 'crews');
const crewPackIds = new Set();
for (const file of fs.existsSync(crewFolder) ? fs.readdirSync(crewFolder).filter((name) => name.endsWith('.json')).sort() : []) {
  const id = file.slice(0, -5);
  if (BUILT_IN_CREWS.has(id)) error(`crews/${file}: id ${id} collides with a built-in crew avatar`);
  crewPackIds.add(id);
  const pack = readJson(`crews/${file}`);
  if (pack) {
    checkSchema(`crews/${file}`, pack, 'crew-pack');
    if (pack.id !== id) error(`crews/${file}: id must be ${id}`);
  }
}

// ---- Markdown interactive extensions ---------------------------------------

const BUILT_IN_MARKDOWN_LANGS = new Set([
  'opmio-plot', 'opmio-algo', 'opmio-sim', 'opmio-stage', 'opmio-diagram',
  'opmio-math', 'opmio-chart', 'opmio-mind', 'mermaid'
]);
const markdownFolder = path.join(ROOT, 'markdown');
const markdownPackIds = new Set();
const markdownLangsSeen = new Map();
for (const file of fs.existsSync(markdownFolder) ? fs.readdirSync(markdownFolder).filter((name) => name.endsWith('.json')).sort() : []) {
  const id = file.slice(0, -5);
  markdownPackIds.add(id);
  const pack = readJson(`markdown/${file}`);
  if (pack) {
    checkSchema(`markdown/${file}`, pack, 'markdown-pack');
    if (pack.id !== id) error(`markdown/${file}: id must be ${id}`);
    const lang = typeof pack.language === 'string' ? pack.language.trim().toLowerCase() : '';
    if (BUILT_IN_MARKDOWN_LANGS.has(lang)) error(`markdown/${file}: language ${lang} collides with a built-in Markdown language`);
    if (lang && markdownLangsSeen.has(lang)) error(`markdown/${file}: language ${lang} is already used by markdown/${markdownLangsSeen.get(lang)}.json`);
    else if (lang) markdownLangsSeen.set(lang, id);
  }
}

// ---- Authors ---------------------------------------------------------------

const authorIds = new Set();
const authorsFile = readJson('authors.json');
if (authorsFile) {
  if (authorsFile.format !== 1) error('authors.json: format must be 1');
  if (!Array.isArray(authorsFile.authors) || authorsFile.authors.length === 0) error('authors.json: authors must be a non-empty array');
  for (const author of authorsFile.authors ?? []) {
    if (!author || typeof author !== 'object') { error('authors.json: every author must be an object'); continue; }
    if (typeof author.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(author.id)) error(`authors.json: id ${JSON.stringify(author.id)} must be a lowercase slug`);
    if (authorIds.has(author.id)) error(`authors.json: duplicate author ${author.id}`);
    authorIds.add(author.id);
    if (typeof author.name !== 'string' || !author.name.trim()) error(`authors.json: ${author.id} has no name`);
    for (const key of ['url', 'avatar']) {
      if (author[key] !== undefined && (typeof author[key] !== 'string' || !/^https:\/\//.test(author[key]))) error(`authors.json: ${author.id}.${key} must be an https URL`);
    }
  }
}

// ---- Plugins ---------------------------------------------------------------

const SUPPORTED_ICONS = [
  'sliders-horizontal', 'zoom-in', 'zoom-out', 'palette', 'paintbrush', 'type', 'code', 'terminal',
  'cloud', 'workflow', 'presentation', 'layout-grid', 'layout-template', 'layers', 'shapes',
  'sparkles', 'brain', 'file-text', 'database', 'server', 'cpu', 'globe', 'wifi', 'shield', 'lock',
  'rocket', 'zap', 'lightbulb', 'target', 'git-branch', 'list-tree', 'table', 'square-function',
  'image', 'folder', 'download', 'upload', 'settings', 'clock', 'bookmark', 'tag', 'heart',
  'trophy', 'feather', 'gem', 'bug', 'package', 'message-square', 'sticker', 'eye', 'anchor',
  'play', 'copy', 'scaling', 'plug', 'puzzle',
  'dna', 'flask-conical', 'telescope', 'waves', 'waves-horizontal', 'atom', 'microscope',
  'droplets', 'circuit-board', 'house', 'home', 'building-2', 'smartphone', 'leaf', 'compass', 'flame'
];

function utf8Has(bytes, text) {
  return bytes.includes(Buffer.from(text, 'utf8'));
}

// A small ZIP reader: central directory, then each local entry, deflate or store.
function readPackage(file) {
  const bytes = fs.readFileSync(file);
  if (bytes.length < 22) throw new Error('file is too short to be a zip');
  let eocd = -1;
  for (let at = bytes.length - 22; at >= Math.max(0, bytes.length - 65557); at -= 1) {
    if (bytes.readUInt32LE(at) === 0x06054b50) {
      eocd = at;
      break;
    }
  }
  if (eocd < 0) throw new Error('no zip end-of-central-directory record');
  const count = bytes.readUInt16LE(eocd + 10);
  const start = bytes.readUInt32LE(eocd + 16);
  if (count === 0) throw new Error('zip is empty');
  if (count > 256) throw new Error(`zip has ${count} entries, more than 256`);
  let at = start;
  let total = 0;
  const entries = new Map();
  for (let index = 0; index < count; index += 1) {
    if (at + 46 > bytes.length || bytes.readUInt32LE(at) !== 0x02014b50) throw new Error('broken central directory');
    const method = bytes.readUInt16LE(at + 10);
    const compressed = bytes.readUInt32LE(at + 20);
    const plain = bytes.readUInt32LE(at + 24);
    const nameLength = bytes.readUInt16LE(at + 28);
    const extraLength = bytes.readUInt16LE(at + 30);
    const commentLength = bytes.readUInt16LE(at + 32);
    const local = bytes.readUInt32LE(at + 42);
    const name = bytes.toString('utf8', at + 46, at + 46 + nameLength);
    at += 46 + nameLength + extraLength + commentLength;
    if (name.startsWith('/') || name.includes('\\') || name.split('/').includes('..')) {
      throw new Error(`zip path escapes its folder: ${name}`);
    }
    if (name === '' || entries.has(name)) throw new Error(`zip has an empty or duplicate entry: ${name}`);
    if (local + 30 > bytes.length || bytes.readUInt32LE(local) !== 0x04034b50) throw new Error(`broken local header for ${name}`);
    const localName = bytes.readUInt16LE(local + 26);
    const localExtra = bytes.readUInt16LE(local + 28);
    const dataAt = local + 30 + localName + localExtra;
    const data = bytes.subarray(dataAt, dataAt + compressed);
    let value;
    if (method === 0) value = Buffer.from(data);
    else if (method === 8) value = zlib.inflateRawSync(data);
    else throw new Error(`unsupported zip method ${method} for ${name}`);
    if (value.length !== plain) throw new Error(`unpacked size of ${name} does not match the zip`);
    total += value.length;
    if (total > 64 * 1024 * 1024) throw new Error('unpacked package is larger than 64 MiB');
    entries.set(name, value);
  }
  return entries;
}

const pluginIds = [];
for (const id of fs.existsSync(path.join(ROOT, 'plugins'))
  ? fs
      .readdirSync(path.join(ROOT, 'plugins'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort()
  : []) {
  pluginIds.push(id);
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) error(`plugins/${id}: folder name is not a safe id`);
  const folder = `plugins/${id}`;
  const hasWasm = fs.existsSync(path.join(ROOT, folder, 'plugin.wasm'));
  const hasScript = fs.existsSync(path.join(ROOT, folder, 'main.js'));
  const requiredFiles = ['manifest.json', 'market.json', 'README.md', `${id}.opmio-plugin`];
  if (hasWasm) requiredFiles.push(`${id}.wat`, 'plugin.wasm');
  else if (hasScript) requiredFiles.push('main.js');
  else requiredFiles.push('plugin.wasm');
  for (const name of requiredFiles) {
    if (!fs.existsSync(path.join(ROOT, folder, name))) error(`${folder}: missing ${name}`);
  }

  const manifest = readJson(`${folder}/manifest.json`);
  const market = readJson(`${folder}/market.json`);
  if (manifest) {
    for (const problem of checkPlugin(id, manifest, market)) error(`${folder}: ${problem}`);
    if (market && market.icon && !SUPPORTED_ICONS.includes(market.icon)) {
      warn(`${folder}: market.icon ${market.icon} is not one the store maps; it will show a plug`);
    }
  }

  const wasmPath = path.join(ROOT, folder, 'plugin.wasm');
  if (fs.existsSync(wasmPath)) {
    const wasm = fs.readFileSync(wasmPath);
    if (wasm.length < 100) error(`${folder}: plugin.wasm is too small`);
    if (wasm.subarray(0, 4).toString('hex') !== '0061736d') error(`${folder}: plugin.wasm does not begin with the wasm magic`);
    if (!WebAssembly.validate(wasm)) error(`${folder}: plugin.wasm is not a valid WebAssembly module`);
    if (!utf8Has(wasm, 'opmio')) warn(`${folder}: plugin.wasm has no \`opmio\` import name in its bytes`);
  }
  const watPath = path.join(ROOT, folder, `${id}.wat`);
  if (fs.existsSync(watPath)) {
    const wat = fs.readFileSync(watPath, 'utf8');
    for (const marker of ['(import "opmio" "api_version"', '(export "alloc")', '(export "free")', '(export "handle")', '(export "memory")']) {
      if (!wat.includes(marker)) error(`${folder}: ${id}.wat is missing ${marker}`);
    }
    if (!wat.includes('call $api_version')) warn(`${folder}: ${id}.wat never calls opmio.api_version`);
  }

  const packagePath = path.join(ROOT, folder, `${id}.opmio-plugin`);
  if (fs.existsSync(packagePath)) {
    try {
      const entries = readPackage(packagePath);
      const expectedCode = hasWasm ? 'plugin.wasm' : 'main.js';
      for (const name of ['manifest.json', expectedCode, 'README.md']) {
        if (!entries.has(name)) error(`${folder}: package has no ${name}`);
      }
      if (entries.has('manifest.json') && manifest) {
        let inside;
        try {
          inside = JSON.parse(entries.get('manifest.json').toString('utf8'));
        } catch (failure) {
          error(`${folder}: package manifest.json is not JSON: ${failure.message}`);
        }
        if (inside && !same(inside, manifest)) error(`${folder}: package manifest.json differs from the folder's`);
      }
      if (entries.has('plugin.wasm') && fs.existsSync(wasmPath)) {
        if (!entries.get('plugin.wasm').equals(fs.readFileSync(wasmPath))) error(`${folder}: package plugin.wasm differs from the folder's`);
      }
      const readmePath = path.join(ROOT, folder, 'README.md');
      if (entries.has('README.md') && fs.existsSync(readmePath)) {
        if (!entries.get('README.md').equals(fs.readFileSync(readmePath))) error(`${folder}: package README.md differs from the folder's`);
      }
    } catch (failure) {
      error(`${folder}: package is not a readable zip: ${failure.message}`);
    }
  }
}

if (pluginIds.length < 6) error(`plugins: need at least 6, found ${pluginIds.length}`);

// ---- index.json ------------------------------------------------------------

const index = readJson('index.json');
if (index) {
  checkSchema('index.json', index, 'catalog');
  for (const key of ['plugins', 'themes', 'palettes', 'templates', 'icons', 'shapes', 'crews', 'markdown']) {
    for (const entry of Array.isArray(index[key]) ? index[key] : []) {
      if (typeof entry.author === 'string' && entry.author.trim() && !authorIds.has(entry.author)) {
        error(`index.json: ${key} ${entry.id} uses author ${JSON.stringify(entry.author)}, which is not in authors.json`);
      }
      if (typeof entry.icon === 'string' && entry.icon.trim() && !SUPPORTED_ICONS.includes(entry.icon)) {
        warn(`index.json: ${key} ${entry.id} uses icon ${JSON.stringify(entry.icon)}, which is not in SUPPORTED_ICONS`);
      }
    }
  }
  if (!Array.isArray(index.plugins)) {
    error('index.json: plugins is not an array');
  } else {
    const seen = new Set();
    const byId = new Map(index.plugins.map((entry) => [entry.id, entry]));
    for (const entry of index.plugins) {
      if (seen.has(entry.id)) error(`index.json: duplicate id ${entry.id}`);
      seen.add(entry.id);
      if (!pluginIds.includes(entry.id)) error(`index.json: ${entry.id} has no plugin folder`);
      const folder = `plugins/${entry.id}`;
      const manifest = fs.existsSync(path.join(ROOT, folder, 'manifest.json')) ? readJson(`${folder}/manifest.json`) : undefined;
      const market = fs.existsSync(path.join(ROOT, folder, 'market.json')) ? readJson(`${folder}/market.json`) : undefined;
      const packagePath = path.join(ROOT, folder, `${entry.id}.opmio-plugin`);
      if (manifest) {
        if (entry.version !== manifest.version) error(`index.json: ${entry.id} version does not match its manifest`);
        if (!same(entry.permissions?.map((permission) => permission.key), manifest.permissions)) {
          error(`index.json: ${entry.id} permissions do not match its manifest`);
        }
      }
      if (market) {
        for (const key of ['name', 'author', 'category', 'categoryKey', 'icon', 'color', 'license', 'description']) {
          if (entry[key] !== market[key]) error(`index.json: ${entry.id}.${key} does not match market.json`);
        }
        if (!same(entry.permissions, market.permissions)) error(`index.json: ${entry.id}.permissions do not match market.json`);
      }
      if (fs.existsSync(packagePath)) {
        const bytes = fs.readFileSync(packagePath);
        const sha256 = createHash('sha256').update(bytes).digest('hex');
        const expectedDownload = assetUrl(`plugins/${entry.id}/${entry.id}.opmio-plugin`, sha256);
        if (entry.download !== expectedDownload) error(`index.json: ${entry.id}.download must be ${expectedDownload}`);
        if (entry.sha256 !== sha256) error(`index.json: ${entry.id}.sha256 does not match the package (${sha256})`);
        if (entry.size !== bytes.length) error(`index.json: ${entry.id}.size is ${entry.size}, package is ${bytes.length}`);
      }
    }
    for (const id of pluginIds) {
      if (!byId.has(id)) error(`index.json: missing plugin ${id}; run \`npm run build\``);
    }
    if (index.plugins.length !== pluginIds.length) error(`index.json: has ${index.plugins.length} entries, found ${pluginIds.length} plugin folders`);
  }

  // ---- Starter kits: references into the catalog -----------------------------
  if (fs.existsSync(path.join(ROOT, 'kits.json'))) {
    const kits = readJson('kits.json');
    if (kits) {
      if (kits.format !== 1) error('kits.json: format must be 1');
      if (!Array.isArray(kits.kits) || kits.kits.length === 0) error('kits.json: kits must be a non-empty array');
      const kitIds = new Set();
      const known = {
        themes: new Set((index.themes ?? []).map((entry) => entry.id)),
        palettes: new Set((index.palettes ?? []).map((entry) => entry.id)),
        templates: new Set((index.templates ?? []).map((entry) => entry.id)),
        icons: new Set((index.icons ?? []).map((entry) => entry.id)),
        shapes: new Set((index.shapes ?? []).map((entry) => entry.id)),
        crews: new Set((index.crews ?? []).map((entry) => entry.id)),
        markdown: new Set((index.markdown ?? []).map((entry) => entry.id)),
        plugins: new Set((index.plugins ?? []).map((entry) => entry.id))
      };
      for (const kit of kits.kits ?? []) {
        if (!kit || typeof kit !== 'object') { error('kits.json: every kit must be an object'); continue; }
        if (typeof kit.id !== 'string' || !/^[a-z0-9][a-z0-9-]*$/.test(kit.id)) error(`kits.json: unsafe id ${JSON.stringify(kit.id)}`);
        if (kitIds.has(kit.id)) error(`kits.json: duplicate kit ${kit.id}`);
        kitIds.add(kit.id);
        for (const key of ['name', 'en', 'summary', 'audience']) {
          if (typeof kit[key] !== 'string' || !kit[key].trim()) error(`kits.json: ${kit.id}.${key} is missing`);
        }
        const items = kit.items ?? {};
        let count = 0;
        for (const key of Object.keys(items)) {
          if (!known[key]) { error(`kits.json: ${kit.id} has unknown items key ${key}`); continue; }
          for (const id of Array.isArray(items[key]) ? items[key] : []) {
            count += 1;
            if (!known[key].has(id)) error(`kits.json: ${kit.id} references missing ${key} ${id}`);
          }
        }
        if (count < 2) error(`kits.json: ${kit.id} needs at least two referenced items`);
      }
    }
  }

  const metadata = readJson('templates/catalog.json');
  const templateMeta = new Map((Array.isArray(metadata) ? metadata : []).map((template) => [template.id, template]));
  const assets = [
    {
      key: 'themes',
      ids: themeIds,
      relative: (id) => `themes/${id}.json`,
      compare: (entry, source) => {
        if (entry.name !== source.name || entry.summary !== source.summary) error(`index.json: ${entry.id} theme text does not match its file`);
        for (const key of ['dark', 'tint', 'interface', 'canvas', 'shape']) {
          if (!same(entry[key], source[key])) error(`index.json: ${entry.id}.${key} does not match its file`);
        }
        if (!same(entry.font ?? null, source.font ?? null)) error(`index.json: ${entry.id}.font does not match its file`);
      }
    },
    {
      key: 'palettes',
      ids: paletteIds,
      relative: (id) => `palettes/${id}.json`,
      compare: (entry, source) => {
        if (entry.name !== source.name || (entry.summary ?? '') !== (source.summary ?? '')) error(`index.json: ${entry.id} palette text does not match its file`);
        if (!same(entry.fills, source.fills) || !same(entry.lines ?? null, source.lines ?? null)) error(`index.json: ${entry.id} colours do not match its file`);
      }
    },
    {
      key: 'templates',
      ids: templateIds,
      relative: (id) => {
        const meta = templateMeta.get(id);
        return meta ? `templates/${meta.kind}/${id}.json` : '';
      },
      compare: (entry, source) => {
        const meta = templateMeta.get(entry.id);
        if (!meta) return;
        for (const key of ['kind', 'name', 'summary', 'icon', 'color']) {
          if (entry[key] !== meta[key]) error(`index.json: ${entry.id}.${key} does not match templates/catalog.json`);
        }
        let nodes = 0;
        if (meta.kind === 'mind') walkTopics(source.root, () => (nodes += 1));
        else nodes = (source.nodes ?? []).length;
        if (entry.nodes !== nodes) error(`index.json: ${entry.id}.nodes is ${entry.nodes}, ${meta.kind === 'mind' ? 'the mind file' : 'the diagram file'} has ${nodes}`);
      }
    },
    {
      key: 'icons',
      ids: iconPackIds,
      relative: (id) => `icons/${id}.json`,
      compare: (entry, source) => {
        if (entry.name !== source.name || entry.english !== source.en || entry.summary !== source.summary) error(`index.json: ${entry.id} icon pack text does not match its bundle`);
        for (const key of ['author', 'version', 'license', 'icon', 'color']) {
          if (entry[key] !== source[key]) error(`index.json: ${entry.id}.${key} does not match its bundle`);
        }
        if (entry.count !== (source.icons ?? []).length) error(`index.json: ${entry.id}.count is ${entry.count}, the bundle has ${(source.icons ?? []).length}`);
        if (entry.categories !== (source.categories ?? []).length) error(`index.json: ${entry.id}.categories is ${entry.categories}, the bundle has ${(source.categories ?? []).length}`);
      }
    },
    {
      key: 'shapes',
      ids: shapePackIds,
      relative: (id) => `shapes/${id}.json`,
      compare: (entry, source) => {
        if (entry.name !== source.name || entry.english !== source.en || entry.summary !== source.summary) error(`index.json: ${entry.id} shape pack text does not match its bundle`);
        for (const key of ['author', 'version', 'license', 'icon', 'color']) {
          if (entry[key] !== source[key]) error(`index.json: ${entry.id}.${key} does not match its bundle`);
        }
        if (entry.count !== (source.shapes ?? []).length) error(`index.json: ${entry.id}.count is ${entry.count}, the bundle has ${(source.shapes ?? []).length}`);
        if (entry.categories !== (source.categories ?? []).length) error(`index.json: ${entry.id}.categories is ${entry.categories}, the bundle has ${(source.categories ?? []).length}`);
      }
    },
    {
      key: 'crews',
      ids: crewPackIds,
      relative: (id) => `crews/${id}.json`,
      compare: (entry, source) => {
        if (entry.name !== source.name || entry.english !== source.en || entry.summary !== source.summary) error(`index.json: ${entry.id} crew pack text does not match its source`);
        for (const key of ['author', 'version', 'license', 'archetype']) {
          if (entry[key] !== source[key]) error(`index.json: ${entry.id}.${key} does not match its source`);
        }
      }
    },
    {
      key: 'markdown',
      ids: markdownPackIds,
      relative: (id) => `markdown/${id}.json`,
      compare: (entry, source) => {
        if (entry.name !== source.name || entry.english !== source.en || entry.summary !== source.summary) error(`index.json: ${entry.id} markdown pack text does not match its source`);
        for (const key of ['author', 'version', 'license', 'category', 'badge', 'language', 'icon', 'color']) {
          if (entry[key] !== source[key]) error(`index.json: ${entry.id}.${key} does not match its source`);
        }
      }
    }
  ];

  for (const asset of assets) {
    const list = index[asset.key];
    if (!Array.isArray(list)) {
      error(`index.json: ${asset.key} is not an array`);
      continue;
    }
    asset.ids ??= new Set();
    const seen = new Set();
    for (const entry of list) {
      if (seen.has(entry.id)) error(`index.json: duplicate ${asset.key} id ${entry.id}`);
      seen.add(entry.id);
      if (!asset.ids.has(entry.id)) error(`index.json: ${asset.key} ${entry.id} has no source file`);
      const relative = asset.relative(entry.id);
      if (!relative || !fs.existsSync(path.join(ROOT, relative))) continue;
      const bytes = fs.readFileSync(path.join(ROOT, relative));
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      const expectedDownload = assetUrl(relative, sha256);
      if (entry.download !== expectedDownload) error(`index.json: ${entry.id}.download must be ${expectedDownload}`);
      if (entry.sha256 !== sha256) error(`index.json: ${entry.id}.sha256 does not match ${relative}`);
      if (entry.size !== bytes.length) error(`index.json: ${entry.id}.size is ${entry.size}, ${relative} is ${bytes.length}`);
      const source = readJson(relative);
      if (source) asset.compare(entry, source);
    }
    for (const id of asset.ids) {
      if (!seen.has(id)) error(`index.json: missing ${asset.key} ${id}; run \`npm run build\``);
    }
    if (list.length !== asset.ids.size) error(`index.json: has ${list.length} ${asset.key}, found ${asset.ids.size} files`);
  }
}

// ---- Secrets and size ------------------------------------------------------

const SECRET_PATTERNS = [
  /gh[pousr]_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/
];
const textExtensions = new Set(['.md', '.json', '.mjs', '.yml', '.yaml', '.wat']);
// A complete theme is near a megabyte: it carries everything the app paints it with, by design. The rest of the market
// is held to a few megabytes, and the themes are counted on their own.
const THEMES_FOLDER = path.join(ROOT, 'themes') + path.sep;
const SKIP_FOLDERS = new Set(['.git', 'node_modules', 'site', '.wrangler', '.mimosa', '.v2c', '.video_agent']);
let totalBytes = 0;
let themeBytes = 0;
function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) {
      if (folder === ROOT && SKIP_FOLDERS.has(entry.name)) continue;
      walk(full);
      continue;
    }
    if (!entry.isFile()) continue;
    const size = fs.statSync(full).size;
    totalBytes += size;
    if (full.startsWith(THEMES_FOLDER)) themeBytes += size;
    if (textExtensions.has(path.extname(entry.name))) {
      const text = fs.readFileSync(full, 'utf8');
      for (const pattern of SECRET_PATTERNS) {
        if (pattern.test(text)) error(`${path.relative(ROOT, full)}: looks like it contains a credential`);
      }
    }
  }
}
walk(ROOT);
const otherBytes = totalBytes - themeBytes;
if (otherBytes > 5 * 1024 * 1024) warn(`repository is ${(otherBytes / 1024 / 1024).toFixed(1)} MiB without its themes; keep it small`);

// ---- Report ----------------------------------------------------------------

for (const message of warnings) console.warn(`warning: ${message}`);
const shown = errors.slice(0, 80);
for (const message of shown) console.error(`error: ${message}`);
if (errors.length > shown.length) console.error(`error: ... and ${errors.length - shown.length} more`);

if (errors.length > 0) {
  console.error(`\nvalidation failed: ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(1);
}

console.log(
  `validation passed: ${themeIds.size} themes, ${paletteIds.size} palettes, ` +
    `${filesIn('templates/diagram', '.json').length} diagram templates, ` +
    `${filesIn('templates/mind', '.json').length} mind templates, ` +
    `${pluginIds.length} plugins, ${iconPackIds.size} icon packs, ${shapePackIds.size} shape packs, ` +
    `${(otherBytes / 1024).toFixed(1)} KiB and ${(themeBytes / 1024 / 1024).toFixed(1)} MiB of themes`
);
for (const message of warnings) console.log(`  note: ${message}`);
