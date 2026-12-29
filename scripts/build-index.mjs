#!/usr/bin/env node
// Rebuilds index.json from the folders a store page reads: plugins, themes,
// palettes, templates and icon packs. Only Node built-ins are used.
//
//   node scripts/build-index.mjs          write index.json
//   node scripts/build-index.mjs --check  fail when index.json is out of date
//
// Each package's SHA-256 and size are measured here; never copy them from a
// previous index by hand.

import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARKET_BASE_URL, assetUrl } from './market-url.mjs';
import { checkPlugin } from './plugin-rules.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLUGINS = path.join(ROOT, 'plugins');
const INDEX = path.join(ROOT, 'index.json');
const DEFAULT_SOURCE = 'opmio-market 公共市场';
const DEFAULT_AUTHOR = 'opmio-market';
const authorOf = (source) => (typeof source?.author === 'string' && source.author.trim() ? source.author.trim() : DEFAULT_AUTHOR);
const CHECK = process.argv.includes('--check');

function fail(message) {
  console.error(`build-index: ${message}`);
  process.exit(1);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${path.relative(ROOT, file)}: ${error.message}`);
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

function pluginFolders() {
  if (!fs.existsSync(PLUGINS)) return [];
  return fs
    .readdirSync(PLUGINS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
}

function digest(relative) {
  const bytes = fs.readFileSync(path.join(ROOT, relative));
  return { sha256: createHash('sha256').update(bytes).digest('hex'), size: bytes.length };
}

function entryFor(id) {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(id)) fail(`${id}: folder name is not a safe id`);
  const folder = path.join(PLUGINS, id);
  const manifestFile = path.join(folder, 'manifest.json');
  const marketFile = path.join(folder, 'market.json');
  const packageFile = path.join(folder, `${id}.opmio-plugin`);

  for (const file of [manifestFile, marketFile, packageFile]) {
    if (!fs.existsSync(file)) fail(`${id}: missing ${path.relative(ROOT, file)}`);
  }

  const manifest = readJson(manifestFile);
  const market = readJson(marketFile);
  const problems = checkPlugin(id, manifest, market);
  if (problems.length > 0) fail(`${id}: ${problems[0]}`);
  if (manifest.permissions === undefined) manifest.permissions = [];

  const bytes = fs.readFileSync(packageFile);
  const relative = `plugins/${id}/${id}.opmio-plugin`;
  const sha256 = createHash('sha256').update(bytes).digest('hex');

  return {
    id,
    name: market.name,
    author: market.author,
    version: manifest.version,
    category: market.category,
    categoryKey: market.categoryKey,
    icon: market.icon,
    color: market.color,
    license: market.license,
    description: market.description,
    permissions: market.permissions,
    download: assetUrl(relative, sha256),
    sha256,
    size: bytes.length
  };
}

function themeEntries() {
  return filesIn('themes', '.json').map((file) => {
    const id = file.slice(0, -5);
    const relative = `themes/${file}`;
    const theme = readJson(path.join(ROOT, relative));
    if (theme.id !== id) fail(`${relative}: id must match the file name`);
    for (const key of ['name', 'summary']) {
      if (typeof theme[key] !== 'string' || theme[key].trim() === '') fail(`${relative}: ${key} is missing`);
    }
    const digestInfo = digest(relative);
    return {
      id,
      name: theme.name,
      summary: theme.summary,
      author: authorOf(theme),
      version: '1.0.0',
      dark: Boolean(theme.dark),
      tint: theme.tint,
      interface: theme.interface,
      canvas: theme.canvas,
      shape: theme.shape,
      font: theme.font ?? null,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
}

function paletteEntries() {
  const entries = filesIn('palettes', '.json').map((file) => {
    const id = file.slice(0, -5);
    const relative = `palettes/${file}`;
    const palette = readJson(path.join(ROOT, relative));
    if (palette.id !== id) fail(`${relative}: id must match the file name`);
    if (!Array.isArray(palette.fills) || palette.fills.length !== 8) fail(`${relative}: fills must be 8 colours`);
    const digestInfo = digest(relative);
    return {
      id,
      name: palette.name,
      summary: palette.summary ?? '',
      author: authorOf(palette),
      version: '1.0.0',
      fills: palette.fills,
      lines: palette.lines ?? null,
      order: Number.isInteger(palette.order) ? palette.order : 0,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
  entries.sort((one, two) => one.order - two.order || one.id.localeCompare(two.id));
  return entries.map(({ order, ...entry }) => entry);
}

function topicCount(topic) {
  return 1 + (topic.children ?? []).reduce((sum, child) => sum + topicCount(child), 0);
}

function templateEntries() {
  const metaFile = 'templates/catalog.json';
  const metadata = readJson(path.join(ROOT, metaFile));
  if (!Array.isArray(metadata) || metadata.length === 0) fail(`${metaFile}: must list at least one template`);
  const seen = new Set();
  return metadata.map((template) => {
    if (!/^[a-z0-9][a-z0-9-]*$/.test(template.id)) fail(`${metaFile}: unsafe template id ${template.id}`);
    if (seen.has(template.id)) fail(`${metaFile}: duplicate template id ${template.id}`);
    seen.add(template.id);
    if (!['diagram', 'mind'].includes(template.kind)) fail(`${metaFile}: ${template.id} has an unknown kind`);
    for (const key of ['name', 'summary', 'icon', 'color']) {
      if (typeof template[key] !== 'string' || template[key].trim() === '') fail(`${metaFile}: ${template.id}.${key} is missing`);
    }
    const relative = `templates/${template.kind}/${template.id}.json`;
    if (!fs.existsSync(path.join(ROOT, relative))) fail(`${metaFile}: ${template.id} has no ${relative}`);
    const content = readJson(path.join(ROOT, relative));
    const nodes = template.kind === 'mind' ? topicCount(content.root) : (content.nodes ?? []).length;
    if (nodes === 0) fail(`${relative}: template is empty`);
    const digestInfo = digest(relative);
    return {
      id: template.id,
      name: template.name,
      kind: template.kind,
      summary: template.summary,
      author: authorOf(template),
      version: '1.0.0',
      icon: template.icon,
      color: template.color,
      nodes,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
}


function iconEntries() {
  const folder = path.join(ROOT, 'icons');
  if (!fs.existsSync(folder)) return [];
  const packs = fs.readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name.slice(0, -5))
    .sort();
  return packs.map((id) => {
    const relative = `icons/${id}.json`;
    const bundle = readJson(path.join(ROOT, relative));
    if (bundle.id !== id) fail(`${relative}: id must match the file name`);
    if (!fs.existsSync(path.join(folder, id, 'pack.json'))) fail(`${relative}: missing icons/${id}/pack.json`);
    for (const key of ['name', 'en', 'summary', 'author', 'version', 'license', 'icon', 'color']) {
      if (typeof bundle[key] !== 'string' || bundle[key].trim() === '') fail(`${relative}: ${key} is missing`);
    }
    if (!Array.isArray(bundle.icons) || bundle.icons.length === 0) fail(`${relative}: no icons`);
    if (!Array.isArray(bundle.categories) || bundle.categories.length === 0) fail(`${relative}: no categories`);
    const digestInfo = digest(relative);
    return {
      id,
      name: bundle.name,
      english: bundle.en,
      summary: bundle.summary,
      author: bundle.author,
      version: bundle.version,
      license: bundle.license,
      icon: bundle.icon,
      color: bundle.color,
      count: bundle.icons.length,
      categories: bundle.categories.length,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
}

function shapeEntries() {
  const folder = path.join(ROOT, 'shapes');
  if (!fs.existsSync(folder)) return [];
  const packs = fs.readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
    .map((entry) => entry.name.slice(0, -5))
    .sort();
  return packs.map((id) => {
    const relative = `shapes/${id}.json`;
    const bundle = readJson(path.join(ROOT, relative));
    if (bundle.id !== id) fail(`${relative}: id must match the file name`);
    if (!fs.existsSync(path.join(folder, id, 'pack.json'))) fail(`${relative}: missing shapes/${id}/pack.json`);
    for (const key of ['name', 'en', 'summary', 'author', 'version', 'license', 'icon', 'color']) {
      if (typeof bundle[key] !== 'string' || bundle[key].trim() === '') fail(`${relative}: ${key} is missing`);
    }
    if (!Array.isArray(bundle.shapes) || bundle.shapes.length === 0) fail(`${relative}: no shapes`);
    if (!Array.isArray(bundle.categories) || bundle.categories.length === 0) fail(`${relative}: no categories`);
    const digestInfo = digest(relative);
    return {
      id,
      name: bundle.name,
      english: bundle.en,
      summary: bundle.summary,
      author: bundle.author,
      version: bundle.version,
      license: bundle.license,
      icon: bundle.icon,
      color: bundle.color,
      count: bundle.shapes.length,
      categories: bundle.categories.length,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
}

function crewEntries() {
  return filesIn('crews', '.json').map((file) => {
    const id = file.slice(0, -5);
    const relative = `crews/${file}`;
    const pack = readJson(path.join(ROOT, relative));
    if (pack.id !== id) fail(`${relative}: id must match the file name`);
    for (const key of ['name', 'en', 'summary', 'author', 'version', 'license', 'archetype']) {
      if (typeof pack[key] !== 'string' || pack[key].trim() === '') fail(`${relative}: ${key} is missing`);
    }
    const color = typeof pack.colors?.body === 'string' && pack.colors.body.trim() ? pack.colors.body.trim() : '#f5f5f5';
    const digestInfo = digest(relative);
    return {
      id,
      name: pack.name,
      english: pack.en,
      summary: pack.summary,
      author: pack.author,
      version: pack.version,
      license: pack.license,
      archetype: pack.archetype,
      color,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
}

function markdownEntries() {
  return filesIn('markdown', '.json').map((file) => {
    const id = file.slice(0, -5);
    const relative = `markdown/${file}`;
    const pack = readJson(path.join(ROOT, relative));
    if (pack.id !== id) fail(`${relative}: id must match the file name`);
    for (const key of ['name', 'en', 'summary', 'category', 'badge', 'language', 'icon', 'color', 'author', 'version', 'license', 'template']) {
      if (typeof pack[key] !== 'string' || pack[key].trim() === '') fail(`${relative}: ${key} is missing`);
    }
    const digestInfo = digest(relative);
    return {
      id,
      name: pack.name,
      english: pack.en,
      summary: pack.summary,
      category: pack.category,
      badge: pack.badge,
      language: pack.language,
      icon: pack.icon,
      color: pack.color,
      author: pack.author,
      version: pack.version,
      license: pack.license,
      download: assetUrl(relative, digestInfo.sha256),
      ...digestInfo
    };
  });
}

let source = DEFAULT_SOURCE;
if (fs.existsSync(INDEX)) {
  try {
    const previous = JSON.parse(fs.readFileSync(INDEX, 'utf8'));
    if (typeof previous.source === 'string' && previous.source.trim() !== '') source = previous.source;
  } catch {
    // A broken index is replaced; validate.mjs reports the old one if asked.
  }
}

const ids = pluginFolders();
if (ids.length === 0) fail('no plugins found');
const plugins = ids.map(entryFor);
const themes = themeEntries();
const palettes = paletteEntries();
const templates = templateEntries();
const icons = iconEntries();
const shapes = shapeEntries();
const crews = crewEntries();
const markdown = markdownEntries();
if (themes.length === 0) fail('no themes found');
if (palettes.length === 0) fail('no palettes found');
if (templates.length === 0) fail('no templates found');
if (icons.length === 0) fail('no icon packs found');
const catalog = { version: 1, source, plugins, themes, palettes, templates, icons, shapes, crews, markdown };
const text = `${JSON.stringify(catalog, null, 2)}\n`;

for (const plugin of plugins) {
  console.log(`${plugin.id.padEnd(22)} ${plugin.sha256}  ${plugin.size} bytes`);
}
for (const asset of [...themes, ...palettes, ...templates, ...icons, ...shapes, ...crews, ...markdown]) {
  console.log(`${asset.id.padEnd(22)} ${asset.sha256}  ${asset.size} bytes`);
}

if (CHECK) {
  if (!fs.existsSync(INDEX)) fail('index.json is missing; run `npm run build`');
  const current = fs.readFileSync(INDEX, 'utf8');
  if (current !== text) {
    fail('index.json is out of date; run `npm run build` and commit the result');
  }
  console.log('index.json is up to date');
} else {
  fs.writeFileSync(INDEX, text);
  console.log(`wrote index.json with ${plugins.length} plugins, ${themes.length} themes, ${palettes.length} palettes, ${templates.length} templates, ${icons.length} icon pack(s), ${shapes.length} shape pack(s), ${crews.length} crew pack(s), ${markdown.length} markdown extension(s) for ${MARKET_BASE_URL}`);
}
