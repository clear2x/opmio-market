#!/usr/bin/env node
// Rebuilds index.json from the plugin folders. Only Node built-ins are used.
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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PLUGINS = path.join(ROOT, 'plugins');
const INDEX = path.join(ROOT, 'index.json');
const DEFAULT_SOURCE = 'opmio-market 公共市场';
const DOWNLOAD = (id) => `https://raw.githubusercontent.com/clear2x/opmio-market/main/plugins/${id}/${id}.opmio-plugin`;
const REQUIRED = ['read_diagram', 'place_nodes'];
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

function pluginFolders() {
  if (!fs.existsSync(PLUGINS)) return [];
  return fs
    .readdirSync(PLUGINS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();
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
  if (manifest.name !== id) fail(`${id}: manifest.name is ${JSON.stringify(manifest.name)}, must be the folder name`);
  if (manifest.version !== '0.1.0') fail(`${id}: manifest.version must be 0.1.0`);
  if (manifest.api !== 1) fail(`${id}: manifest.api must be 1`);
  if (JSON.stringify(manifest.permissions) !== JSON.stringify(REQUIRED)) {
    fail(`${id}: manifest.permissions must be ["read_diagram", "place_nodes"]`);
  }
  for (const key of ['name', 'author', 'category', 'categoryKey', 'icon', 'color', 'license', 'description']) {
    if (typeof market[key] !== 'string' || market[key].trim() === '') fail(`${id}: market.${key} is missing`);
  }
  if (market.category !== '演示' || market.categoryKey !== 'demo') {
    fail(`${id}: layout plugins belong to 演示 / demo`);
  }
  if (!Array.isArray(market.permissions) || market.permissions.length !== 2) {
    fail(`${id}: market.permissions must describe read_diagram and place_nodes`);
  }
  const keys = market.permissions.map((permission) => permission.key);
  if (JSON.stringify(keys) !== JSON.stringify(REQUIRED)) {
    fail(`${id}: market.permissions keys must be ["read_diagram", "place_nodes"]`);
  }

  const bytes = fs.readFileSync(packageFile);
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
    download: DOWNLOAD(id),
    sha256,
    size: bytes.length
  };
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
const catalog = { version: 1, source, plugins };
const text = `${JSON.stringify(catalog, null, 2)}\n`;

for (const plugin of plugins) {
  console.log(`${plugin.id.padEnd(22)} ${plugin.sha256}  ${plugin.size} bytes`);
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
  console.log(`wrote index.json with ${plugins.length} plugins`);
}
