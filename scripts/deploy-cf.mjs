#!/usr/bin/env node
// Deploys the staged site/ to Cloudflare Workers Static Assets at
// https://market.opmio.app.
//
//   npm run deploy:cf
//
// Authentication comes from `wrangler login` or CLOUDFLARE_API_TOKEN +
// CLOUDFLARE_ACCOUNT_ID.

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, runWrangler } from './wrangler.mjs';

if (!fs.existsSync(path.join(ROOT, 'site', 'index.json'))) {
  console.error('deploy-cf: site/ is missing; run `npm run build && npm run site` first');
  process.exit(1);
}

if (!process.env.DEPLOY_MESSAGE) {
  process.env.DEPLOY_MESSAGE = 'opmio-market deploy';
}

const result = runWrangler(['deploy', '--config', 'wrangler.jsonc', '--message', process.env.DEPLOY_MESSAGE]);
process.exit(result.status ?? 1);
