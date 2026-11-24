#!/usr/bin/env node
/**
 * Tells IndexNow-participating search engines (Bing, Yandex, Seznam, Naver —
 * note: NOT Google) that pages changed, so they recrawl in minutes rather
 * than whenever they next get around to it.
 *
 * Usage:
 *   node scripts/indexnow.mjs                 # submit every page in sitemap.xml
 *   node scripts/indexnow.mjs --changed A B   # submit only pages affected by changed files
 *   node scripts/indexnow.mjs --dry-run       # print what would be sent, send nothing
 *
 * The key is public on purpose: IndexNow proves ownership by fetching
 * https://megcityfutsal.com/<key>.txt and checking it contains the same key.
 */

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HOST = 'megcityfutsal.com';
const KEY = '9bfa185a5302e4ed82d9ecfde20283fa';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const changedFiles = args.includes('--changed')
  ? args.slice(args.indexOf('--changed') + 1).filter(a => !a.startsWith('--'))
  : null;

/** Every public URL, read from the sitemap so there's one source of truth. */
function sitemapUrls() {
  const xml = readFileSync(join(root, 'public', 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
}

/** Map a changed file to the URL(s) it affects. */
function urlsForChangedFiles(files) {
  const all = sitemapUrls();
  // Shared files change how every page looks or behaves -> resubmit everything.
  const sitewide = /^(site\.config\.mjs|src\/layout\.html|public\/(styles\.css|script\.js|sitemap\.xml)|vercel\.json|scripts\/build\.mjs)$/;
  if (files.some(f => sitewide.test(f))) return all;

  const urls = new Set();
  for (const file of files) {
    // One template renders both season pages.
    if (file === 'src/pages/season.html') {
      for (const p of ['/jan-may', '/aug-nov']) urls.add(`https://${HOST}${p}`);
      continue;
    }
    const m = /^src\/pages\/([a-z0-9-]+)\.html$/.exec(file);
    if (!m) continue;
    const name = m[1];
    if (name === '404') continue; // not indexable
    const path = name === 'index' ? '/' : `/${name}`;
    const url = `https://${HOST}${path}`;
    if (all.includes(url)) urls.add(url);
  }
  return [...urls];
}

const urlList = changedFiles ? urlsForChangedFiles(changedFiles) : sitemapUrls();

if (urlList.length === 0) {
  console.log('IndexNow: no public pages affected by this change, nothing to submit.');
  process.exit(0);
}

console.log(`IndexNow: submitting ${urlList.length} URL(s):`);
urlList.forEach(u => console.log('  ' + u));

if (dryRun) {
  console.log('IndexNow: --dry-run, nothing sent.');
  process.exit(0);
}

const body = {
  host: HOST,
  key: KEY,
  keyLocation: `https://${HOST}/${KEY}.txt`,
  urlList,
};

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body),
});

const text = await res.text().catch(() => '');

// 200 = accepted, 202 = accepted but key still being validated. Both are fine.
if (res.status === 200 || res.status === 202) {
  console.log(`IndexNow: accepted (HTTP ${res.status}).`);
  process.exit(0);
}

const reasons = {
  400: 'Bad request — malformed payload.',
  403: 'Key not valid — the key file may not be reachable at keyLocation.',
  422: 'URLs do not belong to the host, or the key does not match.',
  429: 'Too many requests — slow down.',
};
console.error(`IndexNow: FAILED (HTTP ${res.status}). ${reasons[res.status] || ''} ${text}`.trim());
process.exit(1);
