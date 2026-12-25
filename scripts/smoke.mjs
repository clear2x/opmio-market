#!/usr/bin/env node
// Post-deploy smoke check for the live market (default https://market.opmio.app).
//
//   npm run smoke                 # every asset: status, Content-Length, SHA-256
//   npm run smoke -- --quick      # one asset of each kind
//
// Behind a proxy, run with: node --use-env-proxy scripts/smoke.mjs
// OPMIO_MARKET_BASE_URL selects another catalog origin (defaults to Cloudflare).

import { createHash } from 'node:crypto';

const BASE = (process.env.OPMIO_MARKET_BASE_URL || 'https://market.opmio.app').replace(/\/+$/, '');
const QUICK = process.argv.includes('--quick');
let failures = 0;
let checked = 0;

function fail(message) {
  failures += 1;
  console.error(`  ✗ ${message}`);
}

async function fetchOrFail(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response;
}

async function checkAsset(entry, kind) {
  checked += 1;
  try {
    const response = await fetchOrFail(entry.download);
    const bytes = Buffer.from(await response.arrayBuffer());
    const sha = createHash('sha256').update(bytes).digest('hex');
    if (bytes.length !== entry.size) fail(`${kind}/${entry.id}: size ${bytes.length} != ${entry.size}`);
    if (sha !== entry.sha256) fail(`${kind}/${entry.id}: sha256 ${sha.slice(0, 12)}… != ${entry.sha256.slice(0, 12)}…`);
    else console.log(`  ✓ ${kind}/${entry.id}  ${bytes.length} B  ${sha.slice(0, 12)}`);
  } catch (error) {
    fail(`${kind}/${entry.id}: ${error.message}`);
  }
}

console.log(`smoke: ${BASE}`);
let index;
try {
  index = await (await fetchOrFail(`${BASE}/index.json`)).json();
} catch (error) {
  console.error(`smoke: cannot read index.json: ${error.message}`);
  process.exit(1);
}

const expected = ['plugins', 'themes', 'palettes', 'templates', 'icons', 'shapes'];
const counts = {};
for (const kind of expected) {
  const list = Array.isArray(index[kind]) ? index[kind] : [];
  counts[kind] = list.length;
  if (list.length === 0) fail(`index.${kind} is empty`);
  if (new Set(list.map((entry) => entry.id)).size !== list.length) fail(`index.${kind} has duplicate ids`);
}
console.log(`counts: ${expected.map((kind) => `${kind}=${counts[kind]}`).join(' ')}`);

for (const key of ['author', 'version', 'download', 'sha256', 'size']) {
  for (const kind of expected) {
    for (const entry of index[kind] ?? []) if (entry[key] === undefined || entry[key] === '') fail(`${kind}/${entry.id}: missing ${key}`);
  }
}

try {
  const authors = await (await fetchOrFail(`${BASE}/authors.json`)).json();
  const ids = new Set((authors.authors ?? []).map((author) => author.id));
  for (const kind of expected) {
    for (const entry of index[kind] ?? []) {
      if (!ids.has(entry.author)) fail(`${kind}/${entry.id}: author ${entry.author} is not in authors.json`);
    }
  }
  console.log(`authors: ${ids.size} registered`);
} catch (error) {
  fail(`authors.json: ${error.message}`);
}

try {
  const kits = await (await fetchOrFail(`${BASE}/kits.json`)).json();
  if (!Array.isArray(kits.kits) || kits.kits.length === 0) fail('kits.json has no kits');
  else console.log(`kits: ${kits.kits.length} starter kits`);
} catch (error) {
  fail(`kits.json: ${error.message}`);
}

for (const kind of expected) {
  const list = QUICK ? (index[kind] ?? []).slice(0, 1) : index[kind] ?? [];
  for (const entry of list) await checkAsset(entry, kind);
}

for (const page of ['icons/science.html', 'icons/gallery.html', 'shapes/gallery.html']) {
  try {
    const response = await fetchOrFail(`${BASE}/${page}`);
    const html = await response.text();
    if (!html.toLowerCase().includes('<!doctype html>')) fail(`${page}: not an HTML page`);
    else console.log(`  ✓ ${page}  ${Buffer.byteLength(html)} B`);
  } catch (error) {
    fail(`${page}: ${error.message}`);
  }
}

if (failures > 0) {
  console.error(`\nsmoke FAILED: ${failures} problem(s)`);
  process.exit(1);
}
console.log(`\nsmoke passed: ${checked} asset${checked === 1 ? '' : 's'} verified on ${BASE}`);
