// Where the built market lives and how one downloadable asset is addressed.
//
// The primary store is Cloudflare at https://market.opmio.app. Every download
// URL carries `?v=<first 12 hex of its sha256>` so an updated file is a new URL
// for browsers, the Cloudflare edge cache and the app's HTTP cache. Use
// OPMIO_MARKET_BASE_URL to build against another mirror (for example
// https://raw.githubusercontent.com/clear2x/opmio-market/main); validate.mjs
// reads the same variable, so both halves always agree.

export const DEFAULT_MARKET_BASE_URL = 'https://market.opmio.app';
export const RAW_GITHUB_BASE_URL = 'https://raw.githubusercontent.com/clear2x/opmio-market/main';
export const MARKET_BASE_URL = (process.env.OPMIO_MARKET_BASE_URL || DEFAULT_MARKET_BASE_URL).replace(/\/+$/, '');

export function assetUrl(relative, sha256) {
  if (!/^[a-f0-9]{64}$/.test(sha256 ?? '')) throw new Error(`assetUrl: bad sha256 for ${relative}`);
  return `${MARKET_BASE_URL}/${relative}?v=${sha256.slice(0, 12)}`;
}

// Kept for the harness and scripts that want to check a URL built by an older
// version of the market (no version query, GitHub raw origin).
export function legacyRawUrl(relative) {
  return `${RAW_GITHUB_BASE_URL}/${relative}`;
}
