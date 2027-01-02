#!/usr/bin/env node
// Builds the shape-pack bundles and the shape gallery from shapes/<id>/pack.json.
// The bundle shapes/<id>.json is what the app installs: `id`, `name`, `shapes[]`
// and the market's metadata around them (unknown fields are ignored by the app).
//
//   node scripts/build-shapes.mjs          write shapes/<id>.json and shapes/gallery.html
//   node scripts/build-shapes.mjs --check  fail when any output is out of date

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkShapePack } from './shape-format.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHAPES = path.join(ROOT, 'shapes');
const TEMPLATE = path.join(ROOT, 'scripts', 'shapes-gallery.template.html');
const CHECK = process.argv.includes('--check');

function fail(message) {
  console.error(`build-shapes: ${message}`);
  process.exit(1);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    fail(`${path.relative(ROOT, file)}: ${error.message}`);
  }
}

// Curated gallery order; packs outside this list follow alphabetically.
const PACK_ORDER = [
  'cloud-basic', 'flowchart', 'network-topology', 'devops-data', 'bpmn-core', 'science-figures',
  'ai-architecture', 'aws-k8s-infra', 'uml-software', 'physics-mechanics',
  'circuit-symbols', 'home-plan', 'chemistry-lab', 'industry-scenes', 'ui-wireframe',
];

function packFolders() {
  if (!fs.existsSync(SHAPES)) return [];
  const rank = (id) => {
    const index = PACK_ORDER.indexOf(id);
    return index === -1 ? PACK_ORDER.length : index;
  };
  return fs
    .readdirSync(SHAPES, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort((left, right) => rank(left) - rank(right) || left.localeCompare(right));
}

const outputs = new Map();
const packs = [];
const seenShapeIds = new Map();

for (const id of packFolders()) {
  const source = path.join(SHAPES, id, 'pack.json');
  if (!fs.existsSync(source)) fail(`${id}: missing shapes/${id}/pack.json`);
  const pack = readJson(source);
  if (pack.id !== id) fail(`shapes/${id}/pack.json: id must be ${id}`);
  const problems = checkShapePack(pack);
  if (problems.length > 0) fail(`shapes/${id}/pack.json: ${problems.slice(0, 6).join('; ')}`);
  for (const shape of pack.shapes) {
    if (seenShapeIds.has(shape.id)) fail(`shapes/${id}: shape ${shape.id} already belongs to ${seenShapeIds.get(shape.id)}`);
    seenShapeIds.set(shape.id, id);
  }
  outputs.set(`shapes/${id}.json`, `${JSON.stringify(pack, null, 2)}\n`);
  packs.push(pack);
  console.log(`${id.padEnd(18)} ${pack.shapes.length} shapes · ${pack.categories.length} categories`);
}

if (packs.length > 0 && fs.existsSync(TEMPLATE)) {
  const shapeCount = packs.reduce((sum, pack) => sum + pack.shapes.length, 0);
  const categoryCount = packs.reduce((sum, pack) => sum + pack.categories.length, 0);
  const data = JSON.stringify(packs).replace(/<\//g, '<\\/');
  let html = fs.readFileSync(TEMPLATE, 'utf8');
  html = html
    .replace('__SHAPES_PACKS_JSON__', data)
    .replaceAll('__SHAPES_COUNT__', String(shapeCount))
    .replaceAll('__SHAPES_PACK_COUNT__', String(packs.length))
    .replaceAll('__SHAPES_CATEGORY_COUNT__', String(categoryCount));
  outputs.set('shapes/gallery.html', html);
}

if (CHECK) {
  let stale = false;
  for (const [relative, text] of outputs) {
    const file = path.join(ROOT, relative);
    if (!fs.existsSync(file)) fail(`${relative}: missing; run \`npm run build\``);
    if (fs.readFileSync(file, 'utf8') !== text) {
      console.error(`build-shapes: ${relative} is out of date; run \`npm run build\``);
      stale = true;
    }
  }
  if (stale) process.exit(1);
  console.log(`shape bundles and gallery are up to date (${packs.length} packs)`);
} else {
  for (const [relative, text] of outputs) fs.writeFileSync(path.join(ROOT, relative), text);
  console.log(`wrote ${outputs.size} shape output(s)`);
}
