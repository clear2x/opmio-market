#!/usr/bin/env node
// Uploads the staged site/ to a Cloudflare R2 bucket, one object per file.
// This is the R2 publishing path; Workers Static Assets (scripts/deploy-cf.mjs)
// already serves the same site at https://market.opmio.app.
//
// R2 has to be enabled once in the Cloudflare Dashboard (Storage & databases →
// R2 → Overview → complete the checkout; code 10042 means it is not enabled).
// After that:
//
//   npx wrangler r2 bucket create opmio-market --location apac
//   npm run deploy:r2
//
// R2 does not read _headers/_redirects. Cache-Control and Content-Type are
// written onto every object here, matching scripts/build-site.mjs.
// R2_BUCKET overrides the bucket name (default: opmio-market).

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, runWrangler } from './wrangler.mjs';

const SITE = path.join(ROOT, 'site');
const BUCKET = process.env.R2_BUCKET || 'opmio-market';
const DRY_RUN = process.argv.includes('--dry-run');

if (!fs.existsSync(path.join(SITE, 'index.json'))) {
  console.error('publish-r2: site/ is missing; run `npm run build && npm run site` first');
  process.exit(1);
}

const SKIP = new Set(['_headers', '_redirects']);

function contentType(relative) {
  if (relative === 'index.json' || relative.endsWith('.json')) return 'application/json; charset=utf-8';
  if (relative.endsWith('.html')) return 'text/html; charset=utf-8';
  if (relative.endsWith('.opmio-plugin')) return 'application/zip';
  return 'application/octet-stream';
}

function cacheControl(relative) {
  if (relative === 'index.json') return 'public, max-age=60, must-revalidate';
  if (relative.startsWith('icons/') && relative.endsWith('.html')) return 'public, max-age=300, must-revalidate';
  if (relative.startsWith('icons/') && relative.endsWith('.json')) return 'public, max-age=3600';
  if (/^(themes|palettes|templates|plugins)\//.test(relative)) return 'public, max-age=3600';
  if (/^shapes\/[a-z0-9-]+\.json$/.test(relative)) return 'public, max-age=3600';
  return 'public, max-age=300';
}

const files = [];
function walk(folder) {
  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.isFile()) {
      const relative = path.relative(SITE, full).split(path.sep).join('/');
      if (!SKIP.has(relative)) files.push(relative);
    }
  }
}
walk(SITE);
files.sort();

console.log(`publish-r2: ${DRY_RUN ? 'would upload' : 'uploading'} ${files.length} objects to r2://${BUCKET}/`);
if (DRY_RUN) {
  for (const relative of files) console.log(`  ${relative}  ${contentType(relative)}  ${cacheControl(relative)}`);
  process.exit(0);
}
let uploaded = 0;
for (const relative of files) {
  const result = runWrangler(
    [
      'r2',
      'object',
      'put',
      `${BUCKET}/${relative}`,
      '--file',
      path.join(SITE, relative),
      '--remote',
      '--content-type',
      contentType(relative),
      '--cache-control',
      cacheControl(relative)
    ],
    { capture: true }
  );
  if (result.status !== 0) {
    console.error(`publish-r2: ${relative} failed`);
    if (result.stderr) console.error(String(result.stderr).trim().split('\n').slice(-12).join('\n'));
    process.exit(result.status ?? 1);
  }
  uploaded += 1;
  if (uploaded % 10 === 0 || uploaded === files.length) console.log(`  ${uploaded}/${files.length}`);
}
console.log('publish-r2: done');
