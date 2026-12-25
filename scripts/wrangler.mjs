// Finds a wrangler binary for the deploy scripts:
//   1. $WRANGLER_BIN
//   2. ./node_modules/.bin/wrangler
//   3. a sibling opmio-website's wrangler (the local dev setup)
//   4. npx --yes wrangler@<pinned version>
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const WRANGLER_VERSION = '4.176.2';

export function wranglerCommand() {
  if (process.env.WRANGLER_BIN) return { command: process.env.WRANGLER_BIN, prefix: [] };
  const local = path.join(ROOT, 'node_modules', '.bin', 'wrangler');
  if (fs.existsSync(local)) return { command: local, prefix: [] };
  const sibling = path.resolve(ROOT, '..', 'opmio-website', 'node_modules', '.bin', 'wrangler');
  if (fs.existsSync(sibling)) return { command: sibling, prefix: [] };
  return {
    command: process.platform === 'win32' ? 'npx.cmd' : 'npx',
    prefix: ['--yes', `wrangler@${WRANGLER_VERSION}`]
  };
}

export function runWrangler(args, options = {}) {
  const { command, prefix } = wranglerCommand();
  const result = spawnSync(command, [...prefix, ...args], {
    cwd: ROOT,
    stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    encoding: options.capture ? 'utf8' : undefined,
    env: process.env
  });
  if (result.error) throw new Error(`could not start wrangler: ${result.error.message}`);
  return result;
}
