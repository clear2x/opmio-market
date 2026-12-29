#!/usr/bin/env node
// Stages the public store files into site/, the static-assets directory
// Cloudflare serves at https://market.opmio.app. Only files the store and its
// galleries actually fetch are copied; source manifests, scripts, docs and
// this builder itself stay in the repository.
//
//   node scripts/build-site.mjs
//
// Run `npm run build` first so index.json, icon bundles and galleries exist.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'site');

function fail(message) {
  console.error(`build-site: ${message}`);
  process.exit(1);
}

function readJson(relative) {
  try {
    return JSON.parse(fs.readFileSync(path.join(ROOT, relative), 'utf8'));
  } catch (error) {
    fail(`${relative}: ${error.message}`);
  }
}

function stage(relative) {
  const source = path.join(ROOT, relative);
  if (!fs.existsSync(source)) fail(`missing ${relative}; run \`npm run build\` first`);
  const target = path.join(SITE, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

function stageIfPresent(relative) {
  const source = path.join(ROOT, relative);
  if (!fs.existsSync(source)) return false;
  const target = path.join(SITE, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  return true;
}

const index = readJson('index.json');

fs.rmSync(SITE, { recursive: true, force: true });
fs.mkdirSync(SITE, { recursive: true });

stage('index.json');
stage('authors.json');
stage('kits.json');
stage('LICENSE');

for (const entry of index.themes ?? []) stage(`themes/${entry.id}.json`);
for (const entry of index.palettes ?? []) stage(`palettes/${entry.id}.json`);
for (const entry of index.templates ?? []) stage(`templates/${entry.kind}/${entry.id}.json`);
for (const entry of index.icons ?? []) stage(`icons/${entry.id}.json`);
for (const entry of index.shapes ?? []) stage(`shapes/${entry.id}.json`);
for (const entry of index.crews ?? []) stage(`crews/${entry.id}.json`);
for (const entry of index.markdown ?? []) stage(`markdown/${entry.id}.json`);
for (const entry of index.plugins ?? []) stage(`plugins/${entry.id}/${entry.id}.opmio-plugin`);

for (const extra of ['templates/catalog.json', 'stickers/index.json', 'icons/gallery.html', 'icons/science.html', 'shapes/gallery.html']) {
  stageIfPresent(extra);
}

const hasScience = fs.existsSync(path.join(SITE, 'icons/science.html'));
const hasAtlas = fs.existsSync(path.join(SITE, 'icons/gallery.html'));
const landing = hasScience ? '/icons/science.html' : hasAtlas ? '/icons/gallery.html' : null;

// Cloudflare static-asset headers. index.json revalidates every minute so a
// deploy reaches clients quickly; every other download URL carries `?v=<hash>`
// and can sit in caches longer. Galleries are plain HTML.
const headers = [
  '/*',
  '  Access-Control-Allow-Origin: *',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: strict-origin-when-cross-origin',
  '',
  '/index.json',
  '  Cache-Control: public, max-age=60, must-revalidate',
  '',
  '/icons/*.html',
  '  Cache-Control: public, max-age=300, must-revalidate',
  '',
  '/icons/*.json',
  '  Cache-Control: public, max-age=3600',
  '',
  '/themes/*',
  '  Cache-Control: public, max-age=3600',
  '',
  '/palettes/*',
  '  Cache-Control: public, max-age=3600',
  '',
  '/templates/*',
  '  Cache-Control: public, max-age=3600',
  '',
  '/shapes/*.json',
  '  Cache-Control: public, max-age=3600',
  '',
  '/crews/*.json',
  '  Cache-Control: public, max-age=3600',
  '',
  '/markdown/*.json',
  '  Cache-Control: public, max-age=3600',
  '',
  '/plugins/*',
  '  Cache-Control: public, max-age=3600',
  '  Content-Type: application/zip',
  ''
].join('\n');
fs.writeFileSync(path.join(SITE, '_headers'), headers);

if (landing) {
  fs.writeFileSync(path.join(SITE, '_redirects'), `/ /icons/${path.basename(landing)} 302\n`);
}

let files = 0;
let bytes = 0;
function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile() && !entry.name.startsWith('_')) {
      files += 1;
      bytes += fs.statSync(full).size;
    }
  }
}
walk(SITE);

console.log(
  `staged site/: ${files} files, ${(bytes / 1024).toFixed(1)} KiB ` +
    `(${index.themes?.length ?? 0} themes, ${index.palettes?.length ?? 0} palettes, ` +
    `${index.templates?.length ?? 0} templates, ${index.icons?.length ?? 0} icon packs, ` +
    `${index.shapes?.length ?? 0} shape packs, ${index.crews?.length ?? 0} crew packs, ${index.markdown?.length ?? 0} markdown extensions, ${index.plugins?.length ?? 0} plugins)`
);
