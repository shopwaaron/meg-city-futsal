#!/usr/bin/env node
/**
 * Builds the site into dist/.
 *
 *   node scripts/build.mjs
 *
 * - Copies everything in public/ (CSS, JS, images, fonts, robots, sitemap) as-is.
 * - Renders each page in src/pages/ inside src/layout.html, filling {{tokens}}
 *   from site.config.mjs. The season page template is rendered once per season.
 * - Only dist/ is deployed, so notes and source files in the repo are never public.
 *
 * No dependencies: plain Node 18+.
 */

import { readFileSync, writeFileSync, mkdirSync, rmSync, cpSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = await import(pathToFileURL(join(root, 'site.config.mjs')).href);
const { leadSeason, links, contact, schedule, pricing, seasons, honors = [] } = cfg;

const SITE = 'https://megcityfutsal.com';
const dist = join(root, 'dist');

// ── Sanity checks so a typo in the config fails the build instead of the site ──
if (!seasons[leadSeason]) throw new Error(`leadSeason must be one of: ${Object.keys(seasons).join(', ')}`);
for (const s of Object.values(seasons)) {
  if (!['open', 'coming', 'closed'].includes(s.status)) throw new Error(`${s.key}.status must be open, coming, or closed`);
}

const lead = seasons[leadSeason];
const other = Object.values(seasons).find(s => s.key !== leadSeason);
const seasonOrder = [lead, other];
const minPrice = Math.min(...pricing.rows.map(r => r.price));
const ext = 'target="_blank" rel="noopener"';

// ── Small HTML helpers ──
const statusText = s => ({ open: 'Accepting Sign Ups', coming: 'Coming Soon', closed: 'Closed' }[s]);
const badge = s => `<span class="status-badge status-${s.status}">● ${statusText(s.status)}</span>`;
const eyebrow = s => ({
  open: `${s.label} · Now Enrolling`,
  coming: `${s.label} · Coming Soon`,
  closed: `${s.label} · Registration Closed`,
}[s.status]);

const registerHref = links.register || '/contact';
const registerAttrs = links.register ? ` ${ext}` : '';

function navLinks(current, cls) {
  const items = [
    ['/new-players', 'New Players'],
    [lead.path, cls === 'mobile-link' ? `${lead.name} Season` : lead.name],
    [other.path, cls === 'mobile-link' ? `${other.name} Season` : other.name],
    ['/off-season', 'Off-Season'],
    ['/about', 'About'],
    ['/staff', 'Staff'],
    ['/faq', 'FAQ'],
    ['/contact', 'Contact'],
  ];
  if (cls === 'mobile-link') items.unshift(['/', 'Home']);
  return items.map(([href, label]) => {
    const on = href === current;
    return `<a class="${cls}${on ? ' active' : ''}" href="${href}"${on ? ' aria-current="page"' : ''}>${label}</a>`;
  }).join('\n        ');
}

// Nav CTA: straight to registration when the club has a live link, otherwise to the sign-up steps.
const navCta = links.register
  ? { href: links.register, label: 'Register', attrs: ` ${ext}` }
  : { href: '/new-players#sign-up', label: 'Sign Up', attrs: '' };

function signupSteps(heading = true) {
  // Club's order (12/2026): register first; if no program is open, sign the general waiver for a tryout/evaluation.
  const step1 = links.register
    ? `<p>Register for the ${lead.name} season online. Registering doesn't guarantee a spot: every new player is evaluated before joining the program.</p>
          <a href="${links.register}" ${ext} class="btn btn-primary btn-sm">Register →</a>`
    : `<p>Online registration for ${lead.name} isn't open yet. Email us and the club will let you know when it opens.</p>
          <a href="mailto:${contact.email}?subject=${encodeURIComponent(lead.name + ' registration')}" class="btn btn-primary btn-sm">Email Us →</a>`;
  return `<div class="signup" id="sign-up">
    ${heading ? `<span class="coral-label">How to sign up</span>
    <h2 class="heading-lg mt-12">Three steps to the <span class="coral">court</span>.</h2>` : ''}
    <ol class="signup-steps${heading ? ' mt-32' : ''}">
      <li class="signup-step">
        <div class="signup-num" aria-hidden="true">1</div>
        <div>
          <h3>Complete the registration form</h3>
          ${step1}
        </div>
      </li>
      <li class="signup-step">
        <div class="signup-num" aria-hidden="true">2</div>
        <div>
          <h3>Sign the player waiver <span class="signup-tag">If needed</span></h3>
          <p>No program open? Complete the club's general player waiver so your player can join a tryout or evaluation. It collects no payment.</p>
          <a href="${links.waiver}" ${ext} class="btn btn-outline btn-sm">Player Waiver →</a>
        </div>
      </li>
      <li class="signup-step">
        <div class="signup-num" aria-hidden="true">3</div>
        <div>
          <h3>Book a first session <span class="signup-tag">New players</span></h3>
          <p>Every new player is evaluated at their first session, so an extra coach may need to be there. Contact us to set a time.</p>
          <a href="/contact" class="btn btn-outline btn-sm">Contact Us</a>
        </div>
      </li>
    </ol>
  </div>`;
}

function seasonCards() {
  return seasonOrder.map((s, i) => `<a href="${s.path}" class="season-card${s === lead ? ' is-lead' : ''}">
        <div class="bg-num" data-num="0${i + 1}" aria-hidden="true"></div>
        <h3>${s.name}</h3>
        <div class="season-status">
          ${badge(s)}
          <span class="caption">${s.label}</span>
        </div>
        <p>${s.card}</p>
        <div class="season-meta">
          <span>Born 2013–2019</span>
          <span>From $${minPrice}/mo</span>
          <span>View details →</span>
        </div>
      </a>`).join('\n      ');
}

function scheduleTables(s) {
  const tabs = schedule.days.map((d, i) =>
    `<button type="button" class="sched-pill${i === 0 ? ' active' : ''}" data-sched="${s.key}-${d.key}" aria-pressed="${i === 0}">${d.label}</button>`
  ).join('\n        ');
  const grids = schedule.days.map((d, i) => {
    const last = d.rows.length - 1;
    const rows = d.rows.map((r, ri) => {
      const b = ri === last ? ' sched-bottom' : '';
      const cells = r.cells.map(([group, level, invite], ci) => {
        const sex = ci === 0 ? 'boys' : 'girls';
        const lastCol = ci === r.cells.length - 1 ? ' sched-last' : '';
        const lvl = invite ? `${level} · <span class="coral">Invite Only</span>` : level;
        return `<div class="sched-cell${lastCol}${b}"><div class="sched-block sched-${sex}"><span class="sched-dot"></span>${group}</div><div class="sched-lvl">${lvl}</div></div>`;
      }).join('\n          ');
      return `<div class="sched-time${b}"><div class="sched-hour">${r.hour}</div><div class="sched-range">${r.range}</div></div>
          ${cells}`;
    }).join('\n          ');
    return `<div id="${s.key}-${d.key}-grid" class="sched-table-wrap"${i === 0 ? '' : ' hidden'}>
        <div class="sched-table">
          <div class="sched-th">Time</div>
          ${d.columns.map(c => `<div class="sched-th">${c}</div>`).join('\n          ')}
          ${rows}
        </div>
        <p class="sched-note">${d.note}</p>
      </div>`;
  }).join('\n      ');
  return `<div class="sched-component mt-32">
      <div class="sched-tabs-row" role="group" aria-label="Training day">
        ${tabs}
      </div>
      ${grids}
      <div class="sched-legend">
        <span class="sched-legend-item"><span class="sched-legend-dot boys-dot"></span>Boys sessions</span>
        <span class="sched-legend-item"><span class="sched-legend-dot girls-dot"></span>Girls sessions</span>
        <span class="sched-legend-item sched-legend-end">Each block is 1 hour · Indoor court</span>
      </div>
    </div>`;
}

function honorCards() {
  return `<ul class="honors-grid">
      ${honors.map(h => `<li class="honor-card">
        <div class="honor-top"><span class="honor-year">${h.year}</span><span class="honor-team">${h.team}</span></div>
        <div class="honor-result">${h.result}</div>
        <div class="honor-event">${h.event}</div>
        ${h.note ? `<p class="honor-note">${h.note}</p>` : ''}
      </li>`).join('\n      ')}
    </ul>`;
}

function pricingCard() {
  return `<div class="cost-card mt-24">
      ${pricing.rows.map(r => `<div class="cost-row">
        <div class="name">${r.name}<span>${r.detail}</span></div>
        <div class="price">$${r.price}<small>/mo</small></div>
      </div>`).join('\n      ')}
      <div class="cost-note">${pricing.note}</div>
    </div>`;
}

// ── Structured data ──
const org = {
  '@type': 'SportsOrganization',
  '@id': `${SITE}/#org`,
  name: 'Meg City Futsal',
  legalName: 'Meg City Futsal, LLC',
  sport: 'Futsal',
  description: 'Year-round youth futsal training in Rancho Cucamonga, Upland, and the Inland Empire for boys and girls born in late 2013 through late 2019.',
  url: `${SITE}/`,
  logo: `${SITE}/logo-mark-oncircle.png`,
  image: `${SITE}/og-image.png`,
  telephone: contact.phoneIntl,
  email: contact.email,
  address: {
    '@type': 'PostalAddress',
    streetAddress: contact.street,
    addressLocality: contact.city,
    addressRegion: contact.region,
    postalCode: contact.zip,
    addressCountry: 'US',
  },
  areaServed: ['Rancho Cucamonga', 'Upland', 'Inland Empire', 'Southern California'],
  sameAs: [links.instagram, links.facebook, links.x],
  ...(honors.length && { award: honors.map(h => `${h.year} ${h.event}: ${h.result} (${h.team})`) }),
};

function jsonLd(page) {
  const graph = [org];
  if (page.path !== '/') {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: page.crumb, item: `${SITE}${page.path}` },
      ],
    });
  }
  if (page.faq) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: page.faq.map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') },
      })),
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2);
}

// ── Templating: {{name}} or {{season.name}}; unknown tokens fail the build ──
function fill(tpl, ctx, file) {
  return tpl.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
    const val = key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), ctx);
    if (val === undefined) throw new Error(`${file}: unknown token {{${key}}}`);
    return typeof val === 'function' ? val() : String(val);
  });
}

/** Split "---\nkey: value\n---\n<html>" front matter from a page file. */
function readPage(file) {
  const raw = readFileSync(join(root, 'src', 'pages', file), 'utf8');
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n/.exec(raw);
  const meta = {};
  if (m) for (const line of m[1].split(/\r?\n/)) {
    const i = line.indexOf(':');
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  return { meta, body: m ? raw.slice(m[0].length) : raw };
}

/** FAQ items live in faq.html as <details data-q="Question">answer</details>; pull them out for schema. */
function faqItems(body) {
  return [...body.matchAll(/<details[^>]*>\s*<summary>([\s\S]*?)<\/summary>\s*<div class="faq-a">([\s\S]*?)<\/div>\s*<\/details>/g)]
    .map(m => [m[1].trim(), m[2].replace(/\s+/g, ' ').trim()]);
}

const pages = [
  { file: 'index.html', out: 'index.html', path: '/' },
  { file: 'new-players.html', out: 'new-players.html', path: '/new-players', crumb: 'New Players' },
  { file: 'season.html', out: 'jan-may.html', path: '/jan-may', crumb: 'Jan–May Season', season: 'jan' },
  { file: 'season.html', out: 'aug-nov.html', path: '/aug-nov', crumb: 'Aug–Nov Season', season: 'aug' },
  { file: 'off-season.html', out: 'off-season.html', path: '/off-season', crumb: 'Off-Season Camps' },
  { file: 'about.html', out: 'about.html', path: '/about', crumb: 'About' },
  { file: 'staff.html', out: 'staff.html', path: '/staff', crumb: 'Staff' },
  { file: 'faq.html', out: 'faq.html', path: '/faq', crumb: 'FAQ' },
  { file: 'contact.html', out: 'contact.html', path: '/contact', crumb: 'Contact' },
  { file: '404.html', out: '404.html', path: '/404', crumb: 'Page Not Found', noindex: true },
];

// ── Build ──
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });
cpSync(join(root, 'public'), dist, { recursive: true });

const layout = readFileSync(join(root, 'src', 'layout.html'), 'utf8');

for (const page of pages) {
  const { meta, body } = readPage(page.file);
  const season = page.season ? seasons[page.season] : null;
  const ctx = {
    lead, other, links, contact, minPrice,
    registerHref, registerAttrs, ext,
    season: season && {
      ...season,
      eyebrow: eyebrow(season),
      statusText: statusText(season.status),
      schedule: () => scheduleTables(season),
    },
    scheduleIntro: schedule.intro,
    scheduleLocation: schedule.locationNote,
    leadEyebrow: lead.status === 'open' ? `Now enrolling · ${lead.name} Season` : 'Year-round youth futsal',
    seasonCards, pricingCard, honorCards,
    signupSteps: () => signupSteps(true),
    signupStepsCompact: () => signupSteps(false),
  };

  const content = fill(body, ctx, page.file);
  if (page.file === 'faq.html') page.faq = faqItems(content);

  const title = season ? season.title : meta.title;
  const description = season ? season.description : meta.description;
  const url = page.path === '/' ? `${SITE}/` : `${SITE}${page.path}`;

  const html = fill(layout, {
    title, description, url,
    robots: page.noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url}">`,
    jsonLd: page.noindex ? '' : `<script type="application/ld+json">\n${jsonLd(page)}\n</script>`,
    nav: () => navLinks(page.path, 'nav-link'),
    mobileNav: () => navLinks(page.path, 'mobile-link'),
    navCta, links, contact, ext,
    seasonFooter: () => seasonOrder.map(s => `<li><a href="${s.path}">${s.name} Season</a></li>`).join('\n          '),
    content,
  }, 'layout.html');

  writeFileSync(join(dist, page.out), html);
}

// Fail loudly if anything still points at the old closed form or the removed admin page.
for (const page of pages) {
  const html = readFileSync(join(dist, page.out), 'utf8');
  if (html.includes('218301052')) throw new Error(`${page.out} still links to the closed registration form`);
  if (/\{\{/.test(html)) throw new Error(`${page.out} has an unfilled {{token}}`);
}
if (!existsSync(join(dist, 'sitemap.xml'))) throw new Error('public/sitemap.xml is missing');

console.log(`Built ${pages.length} pages into dist/ (leading season: ${lead.name}).`);
