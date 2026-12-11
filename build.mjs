#!/usr/bin/env node
// Zero-dependency static site generator. Usage: node build.mjs  → writes ./public
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import C from './site.config.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'public');
const BUILD_DATE = new Date().toISOString().slice(0, 10);
const ASSET_V = crypto.createHash('md5').update(['style.css', 'main.js', 'scenes.js'].map(f => fs.readFileSync(path.join(ROOT, 'static/assets', f))).join('')).digest('hex').slice(0, 8);

// ---------- helpers ----------
const u = p => C.basePath + p;                     // internal URL
const abs = p => C.siteUrl + C.basePath + p;       // absolute URL
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ARR = '<span class="arr" aria-hidden="true">→</span>';
const ph = label => `<span class="ph" title="Placeholder — set in site.config.mjs">${esc(label)}</span>`;
const F = C.firms;
const firmLink = k => `<a href="${F[k].url}" target="_blank" rel="noopener">${F[k].name}</a>`;
const bookHref = C.bookingUrl || u('/global-finance/#book');
const write = (rel, html) => {
  const f = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, html);
};
const copyDir = (src, dst) => {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
};


// ---------- non-portrait visuals: line glyphs + "dossier" panels ----------
const DOSSIER = {
  lit: { code: '01 / LIT', label: 'Litigation &amp; ADR', rows: [['CPC', 'Code of Civil Procedure, 1908'], ['CrPC', 'Code of Criminal Procedure, 1898'], ['FIO', 'Financial Institutions (Recovery of Finances) Ord., 2001'], ['INS', 'Insurance Ordinance, 2000'], ['ARB', 'Arbitration Act, 1940']], firm: 'lv' },
  tax: { code: '02 / TAX', label: 'Tax &amp; Corporate', rows: [['ITO', 'Income Tax Ordinance, 2001'], ['STA', 'Sales Tax Act, 1990'], ['SST', 'Sindh Sales Tax on Services Act, 2011'], ['CA', 'Companies Act, 2017'], ['TMO', 'Trade Marks Ordinance, 2001']], firm: 'ssm', firm2: 'dt' },
  fin: { code: '03 / FIN', label: 'Global Accounting', rows: [['GL', 'QuickBooks Online · Xero'], ['PAY', 'Gusto · ADP · Xero Payroll'], ['PSP', 'Stripe · Square · PayPal · Shopify'], ['CLOSE', 'Fixed monthly close calendar'], ['RPT', 'P&amp;L · balance sheet · cash · KPIs']], firm: 'ssm' },
  ai: { code: '04 / SYS', label: 'AI &amp; Systems', rows: [['CRM', 'Pipelines, intake &amp; matter records'], ['LLM', 'Agents on Claude · GPT'], ['DOC', 'Document extraction pipelines'], ['FLOW', 'Low-code workflow automation'], ['BI', 'Live dashboards &amp; reporting']], firm: 'dt' },
};
const scene3d = (k, cls = '') => `<div class="scene3d ${cls}" data-scene="${k}" role="img" aria-label="Animated 3D illustration: ${DOSSIER[k].label}"></div>`;
const dossier = (k, big = true) => { const d = DOSSIER[k]; return big ? `<aside class="dossier" aria-label="${d.label}">
  <div class="dossier-top"><span class="code">${d.code}</span><span class="code">${d.label}</span></div>
  ${scene3d(k)}
  <div class="dossier-firm"><span class="code">Handled by</span>${firmLink(d.firm)}${d.firm2 ? ` · ${firmLink(d.firm2)}` : ''}</div>
</aside>` : `<div class="firm-tag"><span class="code">Handled by</span>${firmLink(d.firm)}${d.firm2 ? `<br>${firmLink(d.firm2)}` : ''}</div>`; };

const PERSON = {
  '@type': 'Person', '@id': abs('/#person'), name: C.fullName, alternateName: 'Muhammad Sarosh Sultan',
  jobTitle: 'Advocate & Tax Attorney', url: abs('/'), image: abs('/img/hero.webp'),
  address: { '@type': 'PostalAddress', addressLocality: 'Karachi', addressCountry: 'PK' },
  worksFor: Object.values(F).map(f => ({ '@type': 'Organization', name: f.name, url: f.url })),
  knowsAbout: ['Taxation', 'FBR', 'SRB', 'Banking Court litigation', 'Alternative Dispute Resolution', 'SECP compliance', 'Bookkeeping', 'AI workflow automation'],
  ...(C.linkedin ? { sameAs: [C.linkedin] } : {}),
};

// ---------- layout ----------
const NAV = [
  ['/litigation/', 'Litigation & ADR'],
  ['/tax-corporate/', 'Tax & Corporate'],
  ['/accounting/', 'Global Accounting'],
  ['/ai-automation/', 'AI & Systems'],
  ['/insights/', 'Insights'],
  ['/about/', 'About'],
];

function head({ title, desc, pathname, schema = [], ogType = 'website', noindex = false }) {
  const ld = [{ '@context': 'https://schema.org', ...PERSON }, ...schema.map(s => ({ '@context': 'https://schema.org', ...s }))];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${abs(pathname)}">
${noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="${ogType}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(pathname)}">
<meta property="og:image" content="${abs('/img/og.jpg')}">
<meta property="og:site_name" content="${esc(C.fullName)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b0b0c">
<link rel="icon" type="image/png" href="${u('/favicon.png')}">
<link rel="apple-touch-icon" href="${u('/apple-touch-icon.png')}">
<link rel="alternate" type="application/rss+xml" title="Insights" href="${u('/feed.xml')}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@500&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${u('/assets/style.css')}?v=${ASSET_V}">
<script type="application/ld+json">${JSON.stringify(ld.length === 1 ? ld[0] : ld)}</script>
</head>`;
}

function header(pathname) {
  return `<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="wrap">
  <a class="brand" href="${u('/')}" aria-label="${esc(C.fullName)} — home"><span class="brand-mark">S</span><span class="brand-name">Sarosh Sultan<small>Advocate · Karachi</small></span></a>
  <button class="nav-toggle" aria-expanded="false" aria-controls="nav">Menu</button>
  <nav class="nav" id="nav" aria-label="Primary">
    ${NAV.map(([h, l]) => `<a href="${u(h)}"${pathname.startsWith(h) ? ' aria-current="page"' : ''}>${l}</a>`).join('\n    ')}
    <a class="btn btn-brass" href="${u('/contact/')}">Start a conversation</a>
  </nav>
</div></header>`;
}

function footer() {
  return `<footer class="ftr"><div class="wrap">
  <div class="ftr-grid">
    <div>
      <p class="ftr-big">One principal.<br>Three firms. <em>Four disciplines.</em></p>
      <p class="muted small">${esc(C.city)} · Serving clients across Pakistan, the USA, the UK and Canada.</p>
    </div>
    <div><h4>Disciplines</h4><ul>
      <li><a href="${u('/litigation/')}">Litigation &amp; ADR</a></li>
      <li><a href="${u('/tax-corporate/')}">Tax &amp; Corporate</a></li>
      <li><a href="${u('/accounting/')}">Global Accounting &amp; vCFO</a></li>
      <li><a href="${u('/ai-automation/')}">AI &amp; Systems</a></li>
    </ul></div>
    <div><h4>Firms</h4><ul>
      ${Object.values(F).map(f => `<li><a href="${f.url}" target="_blank" rel="noopener">${f.name}</a></li>`).join('')}
    </ul></div>
    <div><h4>Explore</h4><ul>
      <li><a href="${u('/insights/')}">Insights</a></li>
      <li><a href="${u('/global-finance/')}">For US / UK / CA businesses</a></li>
      <li><a href="${u('/about/')}">About</a></li>
      <li><a href="${u('/contact/')}">Contact</a></li>
      <li><a href="${u('/legal/')}">Disclaimer &amp; privacy</a></li>
    </ul></div>
  </div>
  <div class="ftr-base">
    <span>© <span id="yr">${new Date().getFullYear()}</span> ${esc(C.fullName)}. All rights reserved.</span>
    <span>Information on this site about Pakistani law is educational and is not legal advice or a solicitation. <a href="${u('/legal/')}">Read the disclaimer</a>.</span>
  </div>
</div></footer>
<script src="${u('/assets/main.js')}?v=${ASSET_V}" defer></script>
</body></html>`;
}

const page = (meta, body) => `${head(meta)}\n<body>\n${header(meta.pathname)}\n<main id="main">\n${body}\n</main>\n${footer()}`.replace('</body>', body.includes('scene3d') ? `<script type="module" src="${u('/assets/scenes.js')}?v=${ASSET_V}"></script>\n</body>` : '</body>');

const crumbSchema = items => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(p) })),
});
const faqSchema = faqs => ({ '@type': 'FAQPage', mainEntity: faqs.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
const faqBlock = faqs => `<div class="faq">${faqs.map(f => `<details><summary>${esc(f.q)}</summary><div class="ans">${esc(f.a)}</div></details>`).join('')}</div>`;

const EDU = `<div class="disclaimer"><strong>Educational information only.</strong> In keeping with the Pakistan Bar Council's rules on professional conduct, content on this page describes the law and the legal process in general terms. It is not legal advice, does not create an advocate–client relationship, and is not an advertisement or solicitation for work. Results in any matter depend on its own facts.</div>`;

const ctaBand = (h, p, acts) => `<section class="sec-tight"><div class="wrap"><div class="cta-band rv"><div><h2>${h}</h2><p class="lede" style="margin-top:16px">${p}</p></div><div class="acts">${acts}</div></div></div></section>`;

// ---------- insights ----------
const posts = fs.readdirSync(path.join(ROOT, 'content/insights'))
  .filter(f => f.endsWith('.json'))
  .map(f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content/insights', f), 'utf8')))
  .filter(p => !p.draft)
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
const CAT = { litigation: 'Litigation & ADR', tax: 'Tax & Compliance', finance: 'Global Bookkeeping', ai: 'AI & Systems' };
const fmtDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const postCard = p => `<a class="post rv" data-cat="${p.cat}" href="${u(`/insights/${p.slug}/`)}"><div class="meta"><span class="tag">${esc(p.category)}</span><span class="code">${p.readMins} min read</span></div><h3>${esc(p.title)}</h3><p>${esc(p.excerpt)}</p><span class="link-arrow">Read the guide ${ARR}</span></a>`;
const postsBy = cat => posts.filter(p => p.cat === cat);

// ============================================================
// PAGE: HOME
// ============================================================
const ROUTES = [
  { id: 'r-lit', key: 'lit', code: '01', name: 'A dispute or case', sub: 'Civil, criminal, banking court, insurance, ADR', title: 'Litigation &amp; <em>dispute resolution</em>', text: 'Understand the forum, the procedure and the timelines before you make your next move. Educational guides and firm details for disputes in Pakistan.', items: ['Civil, property &amp; commercial disputes', 'Criminal law and procedure', 'Banking Court (FIO 2001) matters', 'Insurance claims litigation', 'Arbitration &amp; mediation', 'Appeals'], firm: 'lv', img: 'litigation', href: '/litigation/', cta: 'Explore litigation &amp; ADR' },
  { id: 'r-tax', key: 'tax', code: '02', name: 'A tax or compliance issue', sub: 'FBR, SRB, SECP, trademarks, licensing', title: 'Tax &amp; <em>corporate compliance</em>', text: 'Notices, audits and appeals before the FBR and SRB. Company incorporation, secretarial compliance, IP and licensing through SECP and IPO-Pakistan.', items: ['Income tax &amp; sales tax filings', 'FBR / SRB notices &amp; audits', 'Appeals before CIR(A) &amp; ATIR', 'SECP incorporation &amp; restructuring', 'Trademark &amp; IP registration', 'Regulatory licensing'], firm: 'ssm', firm2: 'dt', img: 'tax', href: '/tax-corporate/', cta: 'Explore tax &amp; corporate' },
  { id: 'r-fin', key: 'fin', code: '03', name: 'Books, payroll or a vCFO', sub: 'For US, UK, Canada &amp; Pakistan SMEs', title: 'Global accounting &amp; <em>virtual CFO</em>', text: 'A dedicated, Karachi-based finance team working inside your QuickBooks or Xero. Clean, tax-ready books on a fixed monthly close calendar.', items: ['Bookkeeping in QuickBooks &amp; Xero', 'Bank &amp; card reconciliations', 'Payroll processing', 'AP / AR management', 'Monthly management reporting', 'Audit &amp; year-end support'], firm: 'ssm', img: 'finance', href: '/global-finance/', cta: 'See the offer for SMEs', color: true },
  { id: 'r-ai', key: 'ai', code: '04', name: 'Systems, CRM or AI agents', sub: 'Legal-tech, tax-tech, workflow automation', title: 'IT consulting &amp; <em>AI automation</em>', text: 'Zero-bloat operating systems for service businesses: CRM architecture, document automation and AI agents that remove repetitive work.', items: ['Custom CRM architecture', 'Legal-tech &amp; tax-tech automation', 'AI agent design &amp; integration', 'Document processing pipelines', 'Reporting dashboards', 'Process audits'], firm: 'dt', img: 'ai', href: '/ai-automation/', cta: 'Explore AI &amp; systems', color: true },
];

function home() {
  const panels = ROUTES.map((r, i) => `<div class="panel${i === 0 ? ' on' : ''}" id="${r.id}" role="tabpanel" aria-labelledby="${r.id}-t">
    <div><span class="code">Route ${r.code}</span><h3>${r.title}</h3><p class="muted">${r.text}</p><ul>${r.items.map(x => `<li>${x}</li>`).join('')}</ul>
    <div class="panel-actions"><a class="btn btn-brass" href="${u(r.href)}">${r.cta} ${ARR}</a></div></div>
    <div class="firm">${dossier(r.key, false)}</div>
  </div>`).join('\n');

  const body = `
<section class="hero"><div class="wrap">
  <div class="hero-grid">
    <div>
      <span class="eyebrow"><b>●</b> Executive Command Center · Karachi → Global</span>
      <h1><span class="ln">Law, tax, finance</span><span class="ln"><em>and systems,</em></span><span class="ln">under one principal.</span></h1>
      <p class="lede">I'm Advocate Muhammad Sarosh Sultan. For over a decade I've worked where courtroom advocacy, tax and corporate compliance, cross-border finance and AI-built operations meet. This site routes you to the right discipline and the right firm, fast.</p>
      <div class="hero-ctas"><a class="btn btn-brass" href="#route">Route my matter ${ARR}</a><a class="btn btn-ghost" href="${u('/global-finance/')}">US · UK · Canada businesses</a></div>
    </div>
    <figure class="hero-photo"><img src="${u('/img/hero.webp')}" alt="Advocate Muhammad Sarosh Sultan in a dark suit" width="896" height="1116" fetchpriority="high"><figcaption><span class="status"><span class="dot"></span>Available for new matters</span><span>PKT · UTC+5</span></figcaption></figure>
  </div>
  <div class="stats rv">
    <div class="stat"><b>10+</b><span>years in tax, audit &amp; advocacy</span></div>
    <div class="stat"><b>3</b><span>specialised firms, one point of contact</span></div>
    <div class="stat"><b>4</b><span>disciplines: law, tax, finance, systems</span></div>
    <div class="stat"><b>4</b><span>markets: Pakistan, USA, UK, Canada</span></div>
  </div>
</div></section>

<section class="sec" id="route"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">The router</span><h2>What do you <em>need</em> today?</h2></div><p>Choose the situation closest to yours. You'll see what's involved, which firm handles it, and where to go next. No phone tag, no being bounced between offices.</p></div>
  <div class="console rv">
    <div class="console-bar"><span><i></i><i></i><i></i></span><span>sultan://command-center</span><span>4 routes</span></div>
    <div class="console-body">
      <div class="routes" role="tablist" aria-label="Choose a discipline" aria-orientation="vertical">
        ${ROUTES.map((r, i) => `<button class="route" role="tab" id="${r.id}-t" aria-controls="${r.id}" aria-selected="${i === 0}"><span class="code">${r.code}</span><strong>${r.name}</strong><small>${r.sub}</small></button>`).join('\n        ')}
      </div>
      <div>${panels}</div>
    </div>
  </div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">The ecosystem</span><h2>Three firms. <em>One standard.</em></h2></div><p>Each firm is built for a specific kind of work, with its own team and process. I sit across all three, so a tax problem that turns into a dispute, or a company that needs both incorporation and bookkeeping, never falls between the cracks.</p></div>
  <div class="firms rv">
    <article class="firm-card"><span class="code">Est. 2016 · Tax &amp; Finance</span><h3>SS Moosa Associates</h3><p>The foundational practice. Income tax and sales tax portfolios before the FBR and SRB, audits and audit defence, appeals, wealth statements, and financial advisory, including outsourced accounting for clients abroad.</p><a class="domain" href="${F.ssm.url}" target="_blank" rel="noopener">${F.ssm.domain} ↗</a></article>
    <article class="firm-card"><span class="code">Litigation &amp; ADR</span><h3>Law Vista LLP</h3><p>Litigation and dispute resolution: civil, criminal, Banking Court and insurance matters, together with arbitration and mediation, plus corporate legal advisory and tax litigation.</p><a class="domain" href="${F.lv.url}" target="_blank" rel="noopener">${F.lv.domain} ↗</a></article>
    <article class="firm-card"><span class="code">Corporate · IP · Systems</span><h3>DeTax Pvt. Ltd.</h3><p>SECP company structuring and secretarial compliance, trademark and IP registration, regulatory licensing, and business systems and IT consulting, from CRM builds to AI agents.</p><a class="domain" href="${F.dt.url}" target="_blank" rel="noopener">${F.dt.domain} ↗</a></article>
  </div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Disciplines</span><h2>Four verticals, <em>one operating system.</em></h2></div><p>Every vertical runs on documented workflows and automation. That's how a Karachi-based team delivers the turnaround and consistency international clients expect.</p></div>
  <div class="verticals">
    <a class="v-card rv" href="${u('/litigation/')}"><div class="txt"><span class="mode">01 · Pakistan · Educational</span><h3>Litigation &amp; ADR</h3><p>Civil, property, criminal, Banking Court and insurance disputes, arbitration and mediation. Guides to how each forum works.</p><span class="link-arrow">Explore ${ARR}</span></div>${scene3d('lit', 'v-scene')}</a>
    <a class="v-card rv" href="${u('/tax-corporate/')}"><div class="txt"><span class="mode">02 · Pakistan</span><h3>Tax &amp; Corporate</h3><p>FBR and SRB filings, notices, audits and appeals. SECP incorporation, secretarial work, trademarks and licensing.</p><span class="link-arrow">Explore ${ARR}</span></div>${scene3d('tax', 'v-scene')}</a>
    <a class="v-card rv" href="${u('/accounting/')}"><div class="txt"><span class="mode">03 · USA · UK · Canada · Pakistan</span><h3>Global Accounting &amp; vCFO</h3><p>QuickBooks and Xero bookkeeping, payroll, AP/AR and reporting for SMEs, clinics and startups.</p><span class="link-arrow">Explore ${ARR}</span></div>${scene3d('fin', 'v-scene')}</a>
    <a class="v-card rv" href="${u('/ai-automation/')}"><div class="txt"><span class="mode">04 · Global</span><h3>AI &amp; Systems</h3><p>CRM architecture, legal-tech and tax-tech automation, and AI agents for service businesses.</p><span class="link-arrow">Explore ${ARR}</span></div>${scene3d('ai', 'v-scene')}</a>
  </div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="split">
    <blockquote class="pull rv"><p>“Professional services should be <em>faster and clearer</em> than they usually are. Systems make that possible.”</p><footer><span class="code">Muhammad Sarosh Sultan · Principal</span></footer></blockquote>
    <div class="prose rv">
      <span class="eyebrow">The principal</span>
      <h2 style="margin:16px 0 26px">A managing partner who <em>builds the systems</em> himself.</h2>
      <p>My practice began in tax: FBR compliance, audit defence and appeals before the Appellate Tribunal. Over time the work widened into litigation, corporate structuring and, for clients abroad, full outsourced accounting.</p>
      <p>What changed the practice was automation. I design and build AI agents and workflows myself, for document processing, legal research support and reporting, using tools such as Claude, GPT and low-code platforms. The result is <strong>less waiting, fewer errors and clearer reporting</strong> for every client, whichever firm they come through.</p>
      <p><a class="link-arrow" href="${u('/about/')}">Read the full profile ${ARR}</a></p>
    </div>
  </div>
</div></section>

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Insights</span><h2>The <em>knowledge base.</em></h2></div><p>Plain-English guides on Banking Court procedure, ADR, FBR and SRB notices, and bookkeeping for US, UK and Canadian businesses. New guides are added regularly.</p></div>
  <div class="posts">${posts.slice(0, 4).map(postCard).join('')}</div>
  <p style="margin-top:32px"><a class="btn btn-ghost" href="${u('/insights/')}">All insights ${ARR}</a></p>
</div></section>

${ctaBand('Not sure where your matter <em>fits?</em>', 'Send a short note describing the situation. It will be routed to the right firm and you\'ll get a clear next step, not a sales pitch.', `<a class="btn btn-brass" href="${u('/contact/')}">Start a conversation ${ARR}</a><a class="btn btn-ghost" href="${u('/global-finance/')}">Outsourced accounting for SMEs</a>`)}
`;
  return page({
    title: 'Advocate Muhammad Sarosh Sultan | Law, Tax, Global Finance & AI Systems',
    desc: 'Karachi-based advocate and tax attorney unifying SS Moosa Associates, Law Vista LLP and DeTax: litigation & ADR, FBR/SRB tax, global bookkeeping for US/UK/Canada SMEs, and AI automation.',
    pathname: '/',
    schema: [{ '@type': 'WebSite', name: C.fullName, url: abs('/') }],
  }, body);
}

// ============================================================
// Vertical page template
// ============================================================
function vertical({ dkey, pathname, metaTitle, metaDesc, eyebrow, h1, lede, img, imgAlt, imgColor, blocks, process, faqs, cat, firmNote, cta, edu }) {
  const related = postsBy(cat);
  const body = `
<section class="hero"><div class="wrap">
  <p class="crumbs"><a href="${u('/')}">Home</a> / ${esc(eyebrow)}</p>
  <div class="hero-grid" style="margin-top:20px">
    <div><span class="eyebrow">${esc(eyebrow)}</span><h1>${h1}</h1><p class="lede">${lede}</p>
      <div class="hero-ctas">${cta.hero}</div></div>
    ${dossier(dkey)}
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Scope</span><h2>${blocks.h2}</h2></div><p>${blocks.p}</p></div>
  <div class="grid3">${blocks.items.map((b, i) => `<div class="card rv"><span class="code">${String(i + 1).padStart(2, '0')}</span><h3>${b[0]}</h3><p>${b[1]}</p></div>`).join('')}</div>
</div></section>

${process ? `<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">${process.eyebrow}</span><h2>${process.h2}</h2></div><p>${process.p}</p></div>
  <div class="grid4">${process.steps.map((s, i) => `<div class="card rv"><span class="code">Step ${i + 1}</span><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</div>
</div></section>` : ''}

${related.length ? `<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Guides</span><h2>Read <em>before you act.</em></h2></div><p>Related articles from the knowledge base.</p></div>
  <div class="posts">${related.map(postCard).join('')}</div>
</div></section>` : ''}

<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">FAQ</span><h2>Common <em>questions.</em></h2></div><p></p></div>
  ${faqBlock(faqs)}
  ${edu ? `<div style="margin-top:40px">${EDU}</div>` : ''}
</div></section>

${ctaBand(cta.h, cta.p, cta.acts)}
`;
  return page({ title: metaTitle, desc: metaDesc, pathname, schema: [faqSchema(faqs), crumbSchema([['Home', '/'], [eyebrow, pathname]])] }, body);
}

const litigation = () => vertical({
  pathname: '/litigation/', cat: 'litigation', edu: true,
  metaTitle: 'Litigation & ADR in Pakistan: Civil, Criminal, Banking Court | Sarosh Sultan',
  metaDesc: 'Educational guide to litigation and dispute resolution in Pakistan: civil and property disputes, criminal procedure, Banking Court (FIO 2001), insurance claims, arbitration and mediation.',
  eyebrow: 'Litigation & ADR', dkey: 'lit',
  h1: 'How disputes <em>actually move</em> through Pakistan\'s courts.',
  lede: 'A practical, educational overview of the main forums and procedures: which court hears what, the steps that matter most, and where alternative dispute resolution fits in. Litigation matters are handled through Law Vista LLP.',
  firmNote: 'Law Vista LLP · law-vista.com',
  cta: {
    hero: `<a class="btn btn-brass" href="${u('/insights/')}">Read the guides ${ARR}</a><a class="btn btn-ghost" href="${F.lv.url}" target="_blank" rel="noopener">Visit Law Vista LLP ↗</a>`,
    h: 'Want to understand <em>your</em> options?', p: 'General information is a starting point. For a matter of your own, contact Law Vista LLP to arrange a consultation.',
    acts: `<a class="btn btn-brass" href="${F.lv.url}" target="_blank" rel="noopener">Law Vista LLP ↗</a><a class="btn btn-ghost" href="${u('/contact/')}">General enquiries</a>`,
  },
  blocks: {
    h2: 'The forums, <em>in brief.</em>', p: 'Each area below has its own court or tribunal, its own procedure and its own deadlines. Knowing which applies is the first step.',
    items: [
      ['Civil, property &amp; commercial', 'Suits for recovery, specific performance, declarations and injunctions, partition and possession, generally governed by the Code of Civil Procedure, 1908 and filed in civil courts or the High Court\'s original side depending on value and location.'],
      ['Criminal law &amp; procedure', 'Bail, trial and appeals under the Pakistan Penal Code and the Code of Criminal Procedure, 1898, along with special laws such as those on cheque dishonour (section 489-F PPC) and financial crimes.'],
      ['Banking Court (FIO 2001)', 'Recovery and related disputes between banks and customers follow a special summary procedure, where the leave-to-defend stage often decides the case.'],
      ['Insurance claims', 'Claims and disputes under insurance policies, including matters before the Insurance Tribunals under the Insurance Ordinance, 2000 and related litigation.'],
      ['Arbitration &amp; mediation', 'Private, often faster resolution under the Arbitration Act, 1940, court-referred ADR under section 89-A CPC, and enforcement of foreign awards under the 2011 Act.'],
      ['Appeals &amp; revisions', 'Appellate and revisional remedies before the District, High and Supreme Courts, each with strict limitation periods.'],
    ],
  },
  process: {
    eyebrow: 'Lifecycle', h2: 'The typical life of a <em>civil case.</em>', p: 'Timelines vary widely by court and case. This is the general sequence under the Code of Civil Procedure.',
    steps: [['Pleadings', 'Plaint, service of summons, written statement and any interim applications.'], ['Issues', 'The court frames the points in dispute that need to be decided.'], ['Evidence', 'Documents are exhibited and witnesses examined and cross-examined.'], ['Judgment &amp; beyond', 'Arguments, judgment and decree, followed by execution or appeal.']],
  },
  faqs: [
    { q: 'Which court hears a commercial dispute in Karachi?', a: 'It depends on the value and nature of the claim. In Karachi, the Sindh High Court exercises original civil jurisdiction above a pecuniary threshold, while lower-value suits go to the district civil courts. Special laws, such as the Financial Institutions (Recovery of Finances) Ordinance 2001, route certain disputes to dedicated courts.' },
    { q: 'What is a Banking Court?', a: 'A Banking Court is a special court established under the Financial Institutions (Recovery of Finances) Ordinance 2001 to hear disputes between financial institutions and their customers arising from a finance, using a summary procedure.' },
    { q: 'Can a dispute be resolved without going to court?', a: 'Often, yes. Parties can negotiate, mediate, or arbitrate if their contract contains an arbitration clause. Courts may also refer civil cases to mediation with the parties\' consent under section 89-A of the Code of Civil Procedure.' },
    { q: 'Is the information on this page legal advice?', a: 'No. It is general, educational information about the law and procedure in Pakistan. Advice on a particular matter requires a consultation in which the specific facts are reviewed.' },
  ],
});

const taxCorporate = () => vertical({
  pathname: '/tax-corporate/', cat: 'tax', edu: true,
  metaTitle: 'FBR & SRB Tax, Audits, Appeals & SECP Compliance in Pakistan | Sarosh Sultan',
  metaDesc: 'Income tax and sales tax filings, FBR and SRB notices, audits and appeals, SECP incorporation and secretarial compliance, trademarks and regulatory licensing, via SS Moosa Associates and DeTax.',
  eyebrow: 'Tax & Corporate', dkey: 'tax',
  h1: 'Tax and compliance, <em>handled before</em> it becomes a dispute.',
  lede: 'From routine filings to notices, audits and appeals before the FBR and SRB, plus company formation and corporate housekeeping with the SECP. Tax work runs through SS Moosa Associates; corporate, IP and licensing through DeTax Pvt. Ltd.',
  firmNote: 'SS Moosa Associates · DeTax Pvt. Ltd.',
  cta: {
    hero: `<a class="btn btn-brass" href="${u('/contact/')}">Discuss a tax or compliance matter ${ARR}</a><a class="btn btn-ghost" href="${u('/insights/fbr-srb-notice-response-playbook/')}">Got a notice? Read the playbook</a>`,
    h: 'Received a notice, or planning a <em>new entity?</em>', p: 'Share the basics and the matter will be routed to the right team at SS Moosa Associates or DeTax.',
    acts: `<a class="btn btn-brass" href="${u('/contact/')}">Start a conversation ${ARR}</a><a class="btn btn-ghost" href="${F.ssm.url}" target="_blank" rel="noopener">SS Moosa Associates ↗</a><a class="btn btn-ghost" href="${F.dt.url}" target="_blank" rel="noopener">DeTax Pvt. Ltd. ↗</a>`,
  },
  blocks: {
    h2: 'What\'s <em>covered.</em>', p: 'Recurring compliance and the moments where real money is at stake: notices, audits, assessments and appeals.',
    items: [
      ['Income tax', 'Returns, wealth statements, withholding statements and tax planning for individuals, AOPs and companies under the Income Tax Ordinance, 2001.'],
      ['Sales tax · FBR &amp; SRB', 'Registration, monthly returns, input tax reconciliation and refunds under the Sales Tax Act, 1990 and the Sindh Sales Tax on Services Act, 2011.'],
      ['Notices, audits &amp; appeals', 'Structured replies to notices, audit representation, and appeals before the Commissioner (Appeals) and the Appellate Tribunal Inland Revenue.'],
      ['SECP incorporation', 'Private limited, SMC, LLP and other structures: name reservation, incorporation, and post-incorporation registrations.'],
      ['Corporate &amp; secretarial', 'Statutory registers, annual returns, board and shareholder resolutions, share transfers, restructuring and changes in capital.'],
      ['Trademarks, IP &amp; licensing', 'Trademark searches, filings and oppositions with IPO-Pakistan, plus sector licences and regulatory registrations.'],
    ],
  },
  process: {
    eyebrow: 'Notice response', h2: 'A disciplined approach to <em>every notice.</em>', p: 'The same four steps apply whether it\'s a request for information or a proposed amendment of assessment.',
    steps: [['Classify', 'Identify the section, the tax year and what the department is actually doing.'], ['Diarise', 'Record service and compliance dates, and seek an adjournment in writing if needed.'], ['Build the record', 'Reconcile and assemble documents as if a tribunal will read them.'], ['Respond &amp; protect', 'File a point-by-point reply and preserve appeal rights and deadlines.']],
  },
  faqs: [
    { q: 'What is the difference between the FBR and the SRB?', a: 'The Federal Board of Revenue administers federal taxes, including income tax and sales tax on goods. The Sindh Revenue Board administers sales tax on services provided in Sindh under the Sindh Sales Tax on Services Act, 2011.' },
    { q: 'Do I need a lawyer or an accountant for an FBR audit?', a: 'Audits involve both accounting records and legal questions such as jurisdiction, limitation and interpretation of the law. Representation by someone who understands both is generally advisable for significant amounts.' },
    { q: 'How long does SECP company incorporation take?', a: 'With complete documents, SECP\'s online process is often completed within a few working days, though timing depends on name availability, the type of company and any sector-specific approvals.' },
    { q: 'Can a trademark be registered online in Pakistan?', a: 'Trademark applications are filed with the Intellectual Property Organization of Pakistan (IPO-Pakistan), which offers online filing. The application then goes through examination, publication and possible opposition before registration.' },
  ],
});

const accounting = () => vertical({
  pathname: '/accounting/', cat: 'finance',
  metaTitle: 'Outsourced Bookkeeping, Payroll & Virtual CFO for US, UK & Canada SMEs | Sarosh Sultan',
  metaDesc: 'QuickBooks and Xero bookkeeping, reconciliations, payroll, AP/AR and monthly reporting for SMEs, clinics and startups in the USA, UK, Canada and Pakistan. Dedicated team, fixed monthly close.',
  eyebrow: 'Global Accounting & vCFO', dkey: 'fin',
  h1: 'Clean, tax-ready books. <em>Every month.</em>',
  lede: 'A dedicated finance team for SMEs, clinics and startups in the USA, UK, Canada and Pakistan, working inside your QuickBooks or Xero on a fixed close calendar, with an owner-level point of contact.',
  firmNote: 'Delivered by SS Moosa Associates',
  cta: {
    hero: `<a class="btn btn-brass" href="${u('/global-finance/')}">See plans &amp; book a call ${ARR}</a><a class="btn btn-ghost" href="${u('/insights/month-end-close-checklist-us-uk-canada-smes/')}">Month-end checklist</a>`,
    h: 'Ready for books you can <em>actually use?</em>', p: 'A 30-minute discovery call covers your current setup, volume and goals. You get a fixed-fee proposal afterwards.',
    acts: `<a class="btn btn-brass" href="${u('/global-finance/#book')}">Book a discovery call ${ARR}</a>`,
  },
  blocks: {
    h2: 'Finance operations, <em>end to end.</em>', p: 'Pick a single service or the whole stack. Everything is documented, reviewed and delivered on a calendar.',
    items: [
      ['Bookkeeping', 'Daily or weekly categorisation in QuickBooks Online or Xero, with receipts matched and payment processors reconciled.'],
      ['Reconciliations', 'Bank, credit card, loan and merchant accounts reconciled to statements every month, with differences investigated rather than forced.'],
      ['Payroll processing', 'Payroll runs, journals and accruals coordinated with your payroll provider, plus contractor tracking for year-end forms.'],
      ['AP &amp; AR', 'Bill entry and payment scheduling, invoicing, collections follow-up and aging reports.'],
      ['Reporting &amp; vCFO', 'Monthly management pack, cash-flow forecasting, KPI dashboards and budget-versus-actual reviews.'],
      ['Audit &amp; tax support', 'Year-end schedules and clean records handed to your CPA, chartered accountant or auditor.'],
    ],
  },
  process: {
    eyebrow: 'Onboarding', h2: 'From first call to <em>first close.</em>', p: 'A predictable path, so you know exactly what happens and when.',
    steps: [['Discovery call', '30 minutes to understand your entity, software, volume and pain points.'], ['Proposal', 'A fixed monthly fee and a written scope. No hourly surprises.'], ['Clean-up &amp; setup', 'Chart of accounts, bank feeds, rules and any catch-up work.'], ['Monthly close', 'Books closed and reported on a fixed calendar, every month.']],
  },
  faqs: [
    { q: 'Which countries do you support?', a: 'Bookkeeping and reporting support is provided for businesses in the USA, the UK, Canada and Pakistan. Local tax filings in the US, UK and Canada remain with your licensed local CPA or accountant, who receives clean, reconciled books.' },
    { q: 'Which software do you work in?', a: 'Primarily QuickBooks Online and Xero, along with common add-ons such as receipt capture, payroll and payment processor integrations.' },
    { q: 'How is my data kept secure?', a: 'Access is granted through user roles inside your accounting software rather than shared passwords, under a written confidentiality agreement, and can be revoked by you at any time.' },
    { q: 'What does it cost?', a: 'Pricing is a fixed monthly fee based on transaction volume, number of accounts and services required. You receive a written proposal after the discovery call.' },
  ],
});

const aiAutomation = () => vertical({
  pathname: '/ai-automation/', cat: 'ai',
  metaTitle: 'AI Agents, CRM & Workflow Automation for Service Businesses | Sarosh Sultan',
  metaDesc: 'Custom CRM architecture, legal-tech and tax-tech automation, and AI agent integration for law firms, accounting practices and service businesses. Zero-bloat systems that remove repetitive work.',
  eyebrow: 'AI & Systems', dkey: 'ai',
  h1: 'Zero-bloat systems. <em>AI that does real work.</em>',
  lede: 'Built by a practitioner, not a vendor. I design the workflows, CRMs and AI agents my own firms run on, and build the same for law firms, accounting practices, clinics and other service businesses. Delivered through DeTax Pvt. Ltd.',
  firmNote: 'DeTax Pvt. Ltd. · detac.pk',
  cta: {
    hero: `<a class="btn btn-brass" href="${u('/contact/')}">Scope an automation ${ARR}</a><a class="btn btn-ghost" href="${F.dt.url}" target="_blank" rel="noopener">Visit DeTax ↗</a>`,
    h: 'What would you <em>stop doing</em> by hand?', p: 'Describe one repetitive process. You\'ll get a short assessment of what can be automated, what it would take, and what it would save.',
    acts: `<a class="btn btn-brass" href="${u('/contact/')}">Start a conversation ${ARR}</a>`,
  },
  blocks: {
    h2: 'What gets <em>built.</em>', p: 'Practical systems with measurable outcomes: hours saved, errors avoided, faster turnaround.',
    items: [
      ['CRM architecture', 'Pipelines, intake forms, matter and client records designed around how your team actually works, not a vendor\'s template.'],
      ['Legal-tech automation', 'Matter intake, document assembly, hearing-date tracking and client update workflows.'],
      ['Tax-tech automation', 'Notice tracking, deadline diaries, document checklists and reconciliation helpers for tax practices.'],
      ['AI agents', 'Agents built on models such as Claude and GPT for document review, data extraction, drafting support and internal Q&amp;A, with a human kept in the loop.'],
      ['Document pipelines', 'Turn PDFs, statements and scans into structured, searchable data that flows into your systems.'],
      ['Dashboards', 'Live operational and financial reporting so decisions are based on numbers, not guesswork.'],
    ],
  },
  process: {
    eyebrow: 'Method', h2: 'Audit. Design. Build. <em>Hand over.</em>', p: 'Small, shippable increments. You own everything that gets built.',
    steps: [['Process audit', 'Map the current workflow and quantify where time and errors go.'], ['Design', 'Specify the target system, data flows and controls.'], ['Build', 'Ship in short increments, tested against real cases.'], ['Hand-over', 'Documentation, training and optional ongoing support.']],
  },
  faqs: [
    { q: 'What kind of businesses do you build systems for?', a: 'Primarily service businesses: law firms, tax and accounting practices, clinics, consultancies and agencies, where repetitive document and data work consumes skilled people\'s time.' },
    { q: 'Do I need to change all my software?', a: 'Rarely. Most projects connect and automate the tools you already use, adding a CRM or AI layer only where it clearly pays off.' },
    { q: 'Is client data safe with AI tools?', a: 'Systems are designed with data minimisation, access controls and human review, and model and vendor choices take your confidentiality obligations into account.' },
    { q: 'Who owns what gets built?', a: 'You do. Workflows, configurations and documentation are handed over at the end of the engagement.' },
  ],
});

// ============================================================
// PAGE: ABOUT
// ============================================================
function about() {
  const body = `
<section class="hero"><div class="wrap">
  <p class="crumbs"><a href="${u('/')}">Home</a> / About</p>
  <div class="hero-grid" style="margin-top:20px">
    <div><span class="eyebrow">About</span><h1>Advocate. Tax attorney. <em>Systems builder.</em></h1>
    <p class="lede">Muhammad Sarosh Sultan is a Karachi-based advocate whose practice spans tax, litigation, corporate compliance, cross-border accounting and AI-driven operations, delivered through three specialised firms.</p></div>
    <figure class="hero-photo"><img src="${u('/img/portrait.webp')}" alt="Muhammad Sarosh Sultan seated in a brown suit" width="896" height="1112" style="filter:none"><figcaption><span>Karachi, Pakistan</span></figcaption></figure>
  </div>
</div></section>
<section class="sec"><div class="wrap">
  <div class="split rev">
    <div class="prose rv">
      <span class="eyebrow">The story</span>
      <h2 style="margin:16px 0 26px">From tax practice to a <em>multi-disciplinary hub.</em></h2>
      <p>For more than a decade, Sarosh has helped corporations, SMEs and individuals navigate Pakistan's tax system, from strategic FBR compliance to appeals before the Appellate Tribunal Inland Revenue. <strong>SS Moosa Associates</strong>, the foundational practice, has handled tax portfolios, wealth statements and FBR audit defence since 2016.</p>
      <p>As clients' needs grew, so did the practice. <strong>Law Vista LLP</strong> brought litigation, ADR and corporate legal advisory under one roof. <strong>DeTax Pvt. Ltd.</strong> took on SECP structuring, IP, licensing and business systems.</p>
      <p>The thread running through all of it is a belief that professional services should be faster and clearer than they usually are. Sarosh completed advanced AI master classes in automation and AI agents, and now designs and builds the agents and workflows his own firms run on.</p>
      <p>${C.linkedin ? `<a class="link-arrow" href="${C.linkedin}" target="_blank" rel="noopener">Connect on LinkedIn ${ARR}</a>` : `LinkedIn: ${ph('add LinkedIn URL')}`}</p>
    </div>
    <aside class="facts rv"><span class="code">At a glance</span><dl>
      <div><dt>Base</dt><dd>Karachi, Pakistan (PKT, UTC+5)</dd></div>
      <div><dt>In practice</dt><dd>10+ years in tax, audit &amp; advocacy</dd></div>
      <div><dt>Founded</dt><dd>SS Moosa Associates, 2016</dd></div>
      <div><dt>Firms</dt><dd>SS Moosa Associates · Law Vista LLP · DeTax Pvt. Ltd.</dd></div>
      <div><dt>Markets</dt><dd>Pakistan · USA · UK · Canada</dd></div>
      <div><dt>Builds with</dt><dd>Claude · GPT · low-code automation · CRMs</dd></div>
    </dl></aside>
  </div>
</div></section>
<section class="sec" style="padding-top:0"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Principles</span><h2>How the work <em>gets done.</em></h2></div><p>The operating principles shared across all three firms.</p></div>
  <div class="grid4">
    <div class="card rv"><span class="code">01</span><h3>Systems over heroics</h3><p>Documented workflows and checklists, so quality doesn't depend on who happens to be in the office.</p></div>
    <div class="card rv"><span class="code">02</span><h3>Clarity first</h3><p>Plain-English explanations of where a matter stands, what happens next, and what it will cost.</p></div>
    <div class="card rv"><span class="code">03</span><h3>One point of contact</h3><p>Cross-disciplinary matters are coordinated across firms, without bouncing the client between offices.</p></div>
    <div class="card rv"><span class="code">04</span><h3>Automation with judgment</h3><p>AI handles the repetitive work. Professionals stay accountable for every decision.</p></div>
  </div>
</div></section>
${ctaBand('Let\'s <em>talk.</em>', 'Whether it\'s a tax dispute, a new company, outsourced books or an automation project, start with a short note.', `<a class="btn btn-brass" href="${u('/contact/')}">Start a conversation ${ARR}</a>`)}
`;
  return page({ title: 'About Advocate Muhammad Sarosh Sultan | Tax Attorney & AI Systems Builder', desc: 'Profile of Advocate Muhammad Sarosh Sultan: over a decade in Pakistani tax and advocacy, principal across SS Moosa Associates, Law Vista LLP and DeTax, and builder of AI-driven workflows.', pathname: '/about/', schema: [{ '@type': 'ProfilePage', mainEntity: { '@id': abs('/#person') } }, crumbSchema([['Home', '/'], ['About', '/about/']])] }, body);
}

// ============================================================
// PAGE: CONTACT
// ============================================================
function contact() {
  const row = (label, val, href) => `<p><span class="code">${label}</span><br>${val ? (href ? `<a href="${href}">${esc(val)}</a>` : esc(val)) : ph('to be added')}</p>`;
  const body = `
<section class="hero"><div class="wrap">
  <p class="crumbs"><a href="${u('/')}">Home</a> / Contact</p>
  <div class="split" style="margin-top:28px;align-items:start">
    <div>
      <span class="eyebrow">Contact</span><h1 style="font-size:clamp(44px,6vw,84px);margin:18px 0 24px">Start a <em>conversation.</em></h1>
      <p class="lede" style="margin-bottom:36px">Tell me briefly what you need. Your note will be routed to the right firm and you'll get a clear next step.</p>
      <div class="prose" style="display:grid;gap:6px">
        ${row('Email', C.email, C.email && `mailto:${C.email}`)}
        ${row('Phone', C.phone, C.phone && `tel:${C.phone.replace(/\s/g, '')}`)}
        ${row('WhatsApp', C.whatsapp && `+${C.whatsapp}`, C.whatsapp && `https://wa.me/${C.whatsapp}`)}
        <p><span class="code">Office</span><br>${C.officeAddress ? esc(C.officeAddress) : `Karachi, Pakistan · ${ph('street address to be added')}`}</p>
        <p><span class="code">Firms</span><br>${firmLink('ssm')} · ${firmLink('lv')} · ${firmLink('dt')}</p>
      </div>
    </div>
    <div class="card" style="padding:36px">
      <form class="form" data-lead ${C.formEndpoint ? `data-endpoint="${C.formEndpoint}"` : ''}>
        <label>Name<input name="name" required autocomplete="name"></label>
        <label>Email<input name="email" type="email" required autocomplete="email"></label>
        <label>Country<select name="country"><option>Pakistan</option><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Other</option></select></label>
        <label>Area<select name="area"><option>Litigation &amp; ADR</option><option>Tax &amp; Corporate</option><option>Accounting &amp; vCFO</option><option>AI &amp; Systems</option><option>Not sure</option></select></label>
        <label class="full">Briefly, what do you need?<textarea name="message" required></textarea></label>
        <p class="form-note full">Please don't include confidential case details in this form. Sending a message does not create an advocate–client relationship.</p>
        <div class="full"><button class="btn btn-brass" type="submit">Send ${ARR}</button></div>
      </form>
      <p class="form-msg" role="status" aria-live="polite" style="margin-top:16px"></p>
    </div>
  </div>
</div></section>
<section class="sec-tight"><div class="wrap">${EDU}</div></section>
`;
  return page({ title: 'Contact | Advocate Muhammad Sarosh Sultan, Karachi', desc: 'Contact Advocate Muhammad Sarosh Sultan in Karachi for tax and corporate matters, litigation enquiries, outsourced accounting for US/UK/Canada SMEs, or AI automation projects.', pathname: '/contact/', schema: [crumbSchema([['Home', '/'], ['Contact', '/contact/']])] }, body);
}

// ============================================================
// PAGE: LEGAL
// ============================================================
function legal() {
  const body = `
<section class="article-hero"><div class="wrap"><p class="crumbs"><a href="${u('/')}">Home</a> / Disclaimer &amp; privacy</p><h1>Disclaimer &amp; privacy</h1></div></section>
<div class="wrap"><div class="article-layout" style="grid-template-columns:minmax(0,720px)"><article class="article">
<h2 id="disclaimer">Disclaimer</h2>
<p>This website is the personal professional website of ${esc(C.fullName)}, an advocate based in Karachi, Pakistan. It is intended to provide general information about the law, legal processes, taxation and related subjects.</p>
<p><strong>Compliance with Pakistan Bar Council rules.</strong> Content relating to Pakistani law and litigation is educational. It is not intended as advertising, solicitation of work, or a comparison with other advocates, and makes no promise or forecast of results in any matter.</p>
<p><strong>No legal advice.</strong> Nothing on this website is legal, tax or financial advice. You should not act on any information here without obtaining advice on your particular circumstances. Visiting this website, reading its content, or sending a message through it does not create an advocate–client or other professional relationship.</p>
<p><strong>Accuracy.</strong> Laws, rules and procedures change frequently, including through annual Finance Acts. While care is taken, no warranty is given that the content is complete or current.</p>
<p><strong>Accounting and consulting services</strong> for clients in the USA, UK and Canada are bookkeeping, reporting and business-systems services. They do not replace a licensed local CPA, chartered accountant or attorney for filings or advice that require local licensure.</p>
<p><strong>External links.</strong> Links to the websites of SS Moosa Associates, Law Vista LLP, DeTax Pvt. Ltd. and third parties are provided for convenience.</p>
<h2 id="privacy">Privacy</h2>
<p>This site does not use advertising cookies. Information you submit through a form (such as your name, email and message) is used only to respond to your enquiry and route it to the relevant firm, and is not sold or shared for marketing purposes.</p>
<p>Fonts are loaded from Google Fonts, which may receive your IP address as part of serving them. To request access to or deletion of information you have submitted, contact us using the details on the <a href="${u('/contact/')}">contact page</a>.</p>
<p class="muted small">Last updated ${fmtDate(BUILD_DATE)}.</p>
</article></div></div>`;
  return page({ title: 'Disclaimer & Privacy | Advocate Muhammad Sarosh Sultan', desc: 'Legal disclaimer, Pakistan Bar Council compliance statement and privacy notice for the website of Advocate Muhammad Sarosh Sultan.', pathname: '/legal/' }, body);
}

// ============================================================
// INSIGHTS
// ============================================================
function insightsIndex() {
  const cats = [...new Set(posts.map(p => p.cat))];
  const body = `
<section class="hero"><div class="wrap">
  <p class="crumbs"><a href="${u('/')}">Home</a> / Insights</p>
  <div style="margin-top:20px;max-width:900px"><span class="eyebrow">Knowledge base</span><h1>Insights &amp; <em>practical guides.</em></h1>
  <p class="lede">Clear, structured explainers on Banking Court litigation, ADR, FBR and SRB tax, and bookkeeping for US, UK and Canadian businesses. Pakistani legal content is educational and is not legal advice.</p></div>
</div></section>
<section class="sec" style="padding-top:20px"><div class="wrap">
  <div class="filters" role="group" aria-label="Filter by topic"><button data-cat="all" aria-pressed="true">All</button>${cats.map(c => `<button data-cat="${c}" aria-pressed="false">${CAT[c] || c}</button>`).join('')}</div>
  <div class="posts">${posts.map(postCard).join('')}</div>
</div></section>
${ctaBand('Running a business in the <em>US, UK or Canada?</em>', 'See how a dedicated offshore finance team keeps your books clean and tax-ready every month.', `<a class="btn btn-brass" href="${u('/global-finance/')}">See the offer ${ARR}</a>`)}
`;
  return page({
    title: 'Insights: Banking Court, ADR, FBR/SRB Tax & SME Bookkeeping Guides | Sarosh Sultan',
    desc: 'Practical guides on Banking Court litigation, arbitration and mediation in Pakistan, FBR and SRB tax notices, and month-end bookkeeping for US, UK and Canadian SMEs.',
    pathname: '/insights/',
    schema: [{ '@type': 'CollectionPage', name: 'Insights', url: abs('/insights/'), hasPart: posts.map(p => ({ '@type': 'Article', headline: p.title, url: abs(`/insights/${p.slug}/`) })) }, crumbSchema([['Home', '/'], ['Insights', '/insights/']])],
  }, body);
}

const ARTICLE_CTA = {
  litigation: () => ({ h: 'Have a matter of <em>your own?</em>', p: 'This guide is general information. For advice on specific facts, contact Law Vista LLP to arrange a consultation.', acts: `<a class="btn btn-brass" href="${F.lv.url}" target="_blank" rel="noopener">Law Vista LLP ↗</a><a class="btn btn-ghost" href="${u('/litigation/')}">More on litigation &amp; ADR</a>` }),
  tax: () => ({ h: 'Facing a notice or <em>audit?</em>', p: 'Share the basics and your matter will be routed to the tax team at SS Moosa Associates.', acts: `<a class="btn btn-brass" href="${u('/contact/')}">Start a conversation ${ARR}</a><a class="btn btn-ghost" href="${u('/tax-corporate/')}">Tax &amp; corporate services</a>` }),
  finance: () => ({ h: 'Want this done <em>for you</em> every month?', p: 'A dedicated team closes your books on a fixed calendar, in your QuickBooks or Xero.', acts: `<a class="btn btn-brass" href="${u('/global-finance/#book')}">Book a discovery call ${ARR}</a><a class="btn btn-ghost" href="${u('/global-finance/')}">See how it works</a>` }),
  ai: () => ({ h: 'Want to automate <em>this?</em>', p: 'Describe the process and get a short assessment of what can be automated.', acts: `<a class="btn btn-brass" href="${u('/contact/')}">Start a conversation ${ARR}</a>` }),
};

function article(p) {
  const pathname = `/insights/${p.slug}/`;
  const ids = p.sections.map(s => s.h2.toLowerCase().replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
  const cta = (ARTICLE_CTA[p.cat] || ARTICLE_CTA.tax)();
  const related = posts.filter(x => x.slug !== p.slug).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 2);
  const body = `
<section class="article-hero"><div class="wrap">
  <p class="crumbs"><a href="${u('/')}">Home</a> / <a href="${u('/insights/')}">Insights</a> / ${esc(p.category)}</p>
  <h1>${esc(p.title)}</h1>
  <div class="post meta" style="border:0;padding:0;background:none;flex-direction:row"><span class="tag">${esc(p.category)}</span><span class="code">${fmtDate(p.date)}</span><span class="code">${p.readMins} min read</span><span class="code">By ${esc(C.fullName)}</span></div>
</div></section>
<div class="wrap"><div class="article-layout">
  <aside class="toc" aria-label="On this page"><p class="code" style="margin-bottom:12px">On this page</p><ol>${p.sections.map((s, i) => `<li><a href="#${ids[i]}">${s.h2}</a></li>`).join('')}<li><a href="#faq">FAQs</a></li></ol></aside>
  <article class="article">
    ${p.takeaways?.length ? `<div class="keytakeaways"><p class="code" style="margin-bottom:12px">Key takeaways</p><ul>${p.takeaways.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}
    ${p.sections.map((s, i) => `<h2 id="${ids[i]}">${s.h2}</h2>\n${s.html}`).join('\n')}
    <h2 id="faq">Frequently asked questions</h2>
    ${faqBlock(p.faqs)}
    <div style="margin-top:40px">${p.cat === 'litigation' || p.cat === 'tax' ? EDU : '<div class="disclaimer">General information only, not tax or accounting advice for your specific situation.</div>'}</div>
  </article>
</div></div>
${ctaBand(cta.h, cta.p, cta.acts)}
<section class="sec-tight"><div class="wrap"><p class="eyebrow" style="margin-bottom:22px">Keep reading</p><div class="posts">${related.map(postCard).join('')}</div></div></section>
`;
  return page({
    title: p.metaTitle, desc: p.metaDescription, pathname, ogType: 'article',
    schema: [
      { '@type': 'Article', headline: p.title, description: p.metaDescription, datePublished: p.date, dateModified: p.updated || p.date, author: { '@id': abs('/#person') }, publisher: { '@id': abs('/#person') }, image: abs('/img/og.jpg'), mainEntityOfPage: abs(pathname), articleSection: p.category },
      faqSchema(p.faqs),
      crumbSchema([['Home', '/'], ['Insights', '/insights/'], [p.title, pathname]]),
    ],
  }, body);
}

// ============================================================
// PAGE: /global-finance  (standalone, distraction-free)
// ============================================================
function globalFinance() {
  const faqs = [
    { q: 'Who is this for?', a: 'Owner-led SMEs, medical and dental clinics, agencies and venture-backed startups in the USA, UK and Canada that use (or want to move to) QuickBooks Online or Xero and want reliable monthly books without hiring in-house.' },
    { q: 'Will you replace my CPA or accountant?', a: 'No. We handle the day-to-day bookkeeping, reconciliations, payroll coordination and reporting. Your licensed local CPA or chartered accountant keeps handling tax filings and sign-offs, with cleaner books and less billable clean-up.' },
    { q: 'How do you access my books securely?', a: 'Through user roles inside QuickBooks or Xero and read-only bank feeds, never shared passwords. Engagements are covered by a written confidentiality agreement, and you can revoke access at any time.' },
    { q: 'What about time zones?', a: 'Karachi is UTC+5. For UK clients the working day overlaps directly. For North American clients, work sent at the end of your day is typically processed overnight, and calls are scheduled in your morning.' },
    { q: 'How is pricing set?', a: 'A fixed monthly fee based on transaction volume, number of bank and card accounts, and the services you choose. No hourly billing. You get a written proposal after a 30-minute discovery call.' },
    { q: 'My books are behind. Can you help?', a: 'Yes. Catch-up and clean-up work is scoped separately as a one-time project before regular monthly bookkeeping begins.' },
  ];
  const body = `
<section class="gf-hero"><div class="wrap"><div class="gf-hero-grid">
  <div>
    <span class="eyebrow"><b>●</b> For SMEs, clinics &amp; startups in the US · UK · Canada</span>
    <h1>Clean, tax-ready books <em>without</em> the in-house hire.</h1>
    <p class="lede">A dedicated bookkeeping and finance team working inside your QuickBooks or Xero. Reconciled accounts, payroll handled, and a management pack in your inbox every month, at a fixed fee.</p>
    <div class="hero-ctas" style="margin-top:32px"><a class="btn btn-navy" href="${bookHref}">Book a 30-min discovery call ${ARR}</a><a class="btn btn-line" href="#calc-sec">Calculate your in-house cost</a></div>
    <div class="chips"><span class="chip">QuickBooks Online</span><span class="chip">Xero</span><span class="chip">Fixed monthly fee</span><span class="chip">Dedicated account manager</span><span class="chip">NDA on day one</span></div>
  </div>
  <figure class="photo"><img src="${u('/img/finance.webp')}" alt="Muhammad Sarosh Sultan, founder, smiling in a suit" width="900" height="1200" fetchpriority="high"><div class="badge"><span class="dot"></span><span><b>Muhammad Sarosh Sultan</b>Principal · 10+ years in tax, audit &amp; finance</span></div></figure>
</div></div></section>

<section class="sec band"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Sound familiar?</span><h2>The books are <em>always</em> a month behind.</h2></div><p>Most growing businesses don't have a bookkeeping problem. They have a capacity problem. The owner, office manager or an overstretched in-house hire is doing it between other priorities.</p></div>
  <div class="pain rv">
    <div><span class="code">01</span><strong>You can't trust the numbers</strong><p>Uncategorised transactions and unreconciled accounts make every P&amp;L a guess.</p></div>
    <div><span class="code">02</span><strong>Tax season is a fire drill</strong><p>Your CPA bills hours cleaning up before they can even start the return.</p></div>
    <div><span class="code">03</span><strong>Hiring in-house is expensive</strong><p>Salary, benefits, payroll taxes, software, training, and starting over when they leave.</p></div>
    <div><span class="code">04</span><strong>No one owns the close</strong><p>Without a calendar and a checklist, month-end slips into next month, then next quarter.</p></div>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">What you get</span><h2>A finance function, <em>not a freelancer.</em></h2></div><p>One team, one fixed fee, one point of contact, with documented workflows, a reviewer on every close, and reporting you can act on.</p></div>
  <div class="grid3">
    <div class="card rv"><span class="code">Books</span><h3>Bookkeeping &amp; reconciliations</h3><p>Every bank, card, loan and merchant account (Stripe, Square, PayPal, Shopify) categorised and reconciled monthly.</p></div>
    <div class="card rv"><span class="code">People</span><h3>Payroll coordination</h3><p>Payroll runs, journals and accruals with your provider (Gusto, ADP, Xero Payroll and others), plus contractor tracking for year-end forms.</p></div>
    <div class="card rv"><span class="code">Cash</span><h3>AP &amp; AR</h3><p>Bills entered and scheduled, invoices issued, collections followed up, and aging reports kept current.</p></div>
    <div class="card rv"><span class="code">Insight</span><h3>Monthly management pack</h3><p>P&amp;L, balance sheet, cash position and KPIs, with a short commentary on what changed and why.</p></div>
    <div class="card rv"><span class="code">Tax-ready</span><h3>CPA &amp; audit support</h3><p>Year-end schedules, sales tax / VAT / GST-HST reconciliations and clean files handed to your CPA or auditor.</p></div>
    <div class="card rv"><span class="code">Systems</span><h3>Automation built in</h3><p>Bank rules, receipt capture and AI-assisted workflows that cut manual entry and errors.</p></div>
  </div>
</div></section>

<section class="sec band"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">Compare</span><h2>Three ways to get <em>clean books.</em></h2></div><p>An honest comparison of the usual options for a business with one to five bank and card accounts and a few hundred transactions a month.</p></div>
  <div class="cmp-wrap rv"><table class="cmp">
    <thead><tr><th></th><th>In-house bookkeeper</th><th>Local firm (hourly)</th><th class="us">Dedicated offshore team</th></tr></thead>
    <tbody>
      <tr><td>Cost model</td><td>Salary + benefits + payroll taxes + software</td><td>Hourly, often unpredictable</td><td class="us">Fixed monthly fee</td></tr>
      <tr><td>Coverage when someone is away</td><td><span class="n">✕</span> Single point of failure</td><td>Varies</td><td class="us"><span class="y">✓</span> Team-based with a reviewer</td></tr>
      <tr><td>Fixed monthly close calendar</td><td>Depends on the person</td><td>Often quarterly</td><td class="us"><span class="y">✓</span> Every month</td></tr>
      <tr><td>Management reporting</td><td>Extra effort</td><td>Billed extra</td><td class="us"><span class="y">✓</span> Included</td></tr>
      <tr><td>Hiring, training &amp; turnover risk</td><td><span class="n">✕</span> Yours</td><td><span class="y">✓</span> Theirs</td><td class="us"><span class="y">✓</span> Ours</td></tr>
      <tr><td>Overnight turnaround (North America)</td><td><span class="n">✕</span></td><td><span class="n">✕</span></td><td class="us"><span class="y">✓</span> Time-zone advantage</td></tr>
    </tbody>
  </table></div>
</div></section>

<section class="sec" id="calc-sec"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">ROI calculator</span><h2>What does an in-house hire <em>really</em> cost?</h2></div><p>Adjust the sliders to match your situation. The figure on the right is the fully loaded annual cost to compare against a fixed-fee proposal.</p></div>
  <div class="calc rv" id="calc">
    <div class="calc-in">
      <label>Currency<select id="c-cur"><option value="USD">USD ($)</option><option value="GBP">GBP (£)</option><option value="CAD">CAD (C$)</option></select></label>
      <label><span class="row">Base salary (annual)<output id="o-sal"></output></span><input id="c-sal" type="range" min="30000" max="90000" step="1000" value="50000"></label>
      <label><span class="row">Benefits, payroll taxes &amp; overhead<output id="o-oh"></output></span><input id="c-oh" type="range" min="10" max="45" step="1" value="25"></label>
      <label><span class="row">Software, equipment &amp; training<output id="o-sw"></output></span><input id="c-sw" type="range" min="0" max="800" step="25" value="250"></label>
      <label><span class="row">Your time supervising &amp; reviewing<output id="o-mgr"></output></span><input id="c-mgr" type="range" min="0" max="30" step="1" value="6"></label>
    </div>
    <div class="calc-out" aria-live="polite">
      <div><span class="eyebrow" style="color:#a9b4c6">Fully loaded annual cost</span><div class="big" id="r-total">—</div><p style="color:#c9d1de;margin-top:6px">≈ <span id="r-month"></span> per month</p></div>
      <dl><dt>Salary</dt><dd id="r-sal"></dd><dt>Benefits &amp; overhead</dt><dd id="r-oh"></dd><dt>Software &amp; training</dt><dd id="r-sw"></dd><dt>Supervision time*</dt><dd id="r-mgr"></dd></dl>
      <div><a class="btn btn-brass" href="${bookHref}">Get a fixed-fee quote to compare ${ARR}</a><p style="font-size:12.5px;color:#a9b4c6;margin-top:12px">*Valued at 1.6× the bookkeeper's hourly rate as a proxy for owner/manager time. Illustrative estimate only; your figures will vary.</p></div>
    </div>
  </div>
</div></section>

<section class="sec dark"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">The time-zone advantage</span><h2>Your books move <em>while you sleep.</em></h2></div><p style="color:#c9d1de">Karachi runs on Pakistan Standard Time (UTC+5), with no daylight saving. That gives UK clients same-day overlap and North American clients overnight turnaround.</p></div>
  <div class="tz rv" style="background:#24344f;border-color:#24344f">
    <div style="background:var(--navy)"><span class="code" style="color:#a9b4c6">Karachi</span><b style="color:#fff">UTC+5</b><span style="color:#c9d1de">Team working day</span></div>
    <div style="background:var(--navy)"><span class="code" style="color:#a9b4c6">London</span><b style="color:#fff">4–5 hrs</b><span style="color:#c9d1de">behind Karachi: shared working hours</span></div>
    <div style="background:var(--navy)"><span class="code" style="color:#a9b4c6">Toronto · New York</span><b style="color:#fff">9–10 hrs</b><span style="color:#c9d1de">behind: send at close, reviewed by morning</span></div>
    <div style="background:var(--navy)"><span class="code" style="color:#a9b4c6">Vancouver · LA</span><b style="color:#fff">12–13 hrs</b><span style="color:#c9d1de">behind: true overnight cycle</span></div>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">How it works</span><h2>Live in <em>four steps.</em></h2></div><p>No long contracts to start. A clear scope, a fixed fee and a calendar you can hold us to.</p></div>
  <div class="grid4">
    <div class="card rv"><span class="code">Step 1</span><h3>Discovery call</h3><p>30 minutes on your entity, software, volume and what's not working today.</p></div>
    <div class="card rv"><span class="code">Step 2</span><h3>Fixed-fee proposal</h3><p>A written scope and monthly fee, plus a separate quote for any catch-up work.</p></div>
    <div class="card rv"><span class="code">Step 3</span><h3>Onboarding</h3><p>NDA, role-based access, chart of accounts review, bank rules and close calendar.</p></div>
    <div class="card rv"><span class="code">Step 4</span><h3>Monthly close</h3><p>Books reconciled and your management pack delivered on the agreed date every month.</p></div>
  </div>
</div></section>

<section class="sec band"><div class="wrap">
  <div class="split">
    <aside class="facts light rv"><span class="code">Engagement at a glance</span><dl>
      <div><dt>Principal</dt><dd>Muhammad Sarosh Sultan, advocate &amp; tax attorney</dd></div>
      <div><dt>Delivered by</dt><dd>SS Moosa Associates, Karachi (est. 2016)</dd></div>
      <div><dt>Software</dt><dd>QuickBooks Online · Xero</dd></div>
      <div><dt>Pricing</dt><dd>Fixed monthly fee, written scope</dd></div>
      <div><dt>Access</dt><dd>Role-based, revocable, under NDA</dd></div>
      <div><dt>Cadence</dt><dd>Fixed monthly close + management pack</dd></div>
    </dl></aside>
    <div class="rv">
      <span class="eyebrow">Who's behind it</span>
      <h2 style="margin:16px 0 22px">Led by a tax attorney, <em>not a call centre.</em></h2>
      <p class="lede" style="margin-bottom:18px">Muhammad Sarosh Sultan has spent more than a decade in tax, audit and financial advisory. His firm, SS Moosa Associates, has run tax and accounting portfolios since 2016.</p>
      <ul class="checks">
        <li>Engagement overseen by a principal, not handed to a junior and forgotten</li>
        <li>Documented, checklist-driven monthly close with a second-person review</li>
        <li>Automation and AI-assisted workflows built in-house to reduce manual errors</li>
        <li>Part of a wider group covering tax, corporate law and business systems</li>
      </ul>
      <a class="btn btn-navy" href="${bookHref}">Book a discovery call ${ARR}</a>
    </div>
  </div>
</div></section>

<section class="sec"><div class="wrap">
  <div class="sec-head rv"><div><span class="eyebrow">FAQ</span><h2>Questions, <em>answered.</em></h2></div><p></p></div>
  ${faqBlock(faqs)}
</div></section>

<section class="sec band" id="book"><div class="wrap"><div class="book">
  <div class="rv">
    <span class="eyebrow">Book a call</span>
    <h2 style="margin:16px 0 22px">Let's look at <em>your books.</em></h2>
    <p class="lede">30 minutes, no obligation. You'll leave with a clear view of what's needed and a fixed-fee proposal within two business days.</p>
    <ul class="checks"><li>Review of your current setup and pain points</li><li>Recommendation on scope and software</li><li>Written fixed-fee proposal</li></ul>
    ${C.bookingUrl ? `<a class="btn btn-navy" href="${C.bookingUrl}" target="_blank" rel="noopener">Pick a time on the calendar ${ARR}</a>` : `<p class="small" style="color:var(--slate)">Calendar booking link: ${ph('add Calendly / Cal.com URL')}</p>`}
  </div>
  <div class="panel-card rv">
    <form class="form" data-lead ${C.formEndpoint ? `data-endpoint="${C.formEndpoint}"` : ''} data-fallback="Thank you. Online booking is being connected. In the meantime, please reach the team via &lt;a href='${F.ssm.url}' target='_blank' rel='noopener'&gt;${F.ssm.domain}&lt;/a&gt;.">
      <input type="hidden" name="source" value="global-finance">
      <label>Full name<input name="name" required autocomplete="name"></label>
      <label>Work email<input name="email" type="email" required autocomplete="email"></label>
      <label>Company<input name="company" required autocomplete="organization"></label>
      <label>Country<select name="country"><option>United States</option><option>United Kingdom</option><option>Canada</option><option>Other</option></select></label>
      <label>Accounting software<select name="software"><option>QuickBooks Online</option><option>Xero</option><option>Other / none yet</option></select></label>
      <label>Monthly transactions<select name="volume"><option>Under 100</option><option>100–300</option><option>300–1,000</option><option>1,000+</option></select></label>
      <label class="full">What would you like help with?<textarea name="message" placeholder="e.g. monthly bookkeeping and payroll, catch-up for last year, management reporting"></textarea></label>
      <div class="full"><button class="btn btn-navy" type="submit">Request my discovery call ${ARR}</button></div>
      <p class="form-note full">We'll reply within one business day. Your details are used only to respond to this request.</p>
    </form>
    <p class="form-msg" role="status" aria-live="polite" style="margin-top:16px;color:var(--navy)"></p>
  </div>
</div></div></section>
<div class="sticky-cta"><a class="btn btn-navy" href="${bookHref}">Book a discovery call ${ARR}</a></div>
`;
  // standalone shell: minimal header, minimal footer, no site nav
  const meta = {
    title: 'Outsourced Bookkeeping for US, UK & Canada SMEs | Fixed-Fee, QuickBooks & Xero',
    desc: 'Dedicated offshore bookkeeping, payroll and monthly reporting for SMEs, clinics and startups in the USA, UK and Canada. QuickBooks & Xero, fixed monthly fee, overnight turnaround. Book a 30-min call.',
    pathname: '/global-finance/',
    schema: [faqSchema(faqs), { '@type': 'Service', name: 'Outsourced bookkeeping and virtual CFO services', provider: { '@id': abs('/#person') }, areaServed: ['US', 'GB', 'CA'], serviceType: 'Bookkeeping' }],
  };
  return `${head(meta).replace('<meta name="theme-color" content="#0b0b0c">', '<meta name="theme-color" content="#f6f3ee">')}
<body class="gf">
<a class="skip" href="#main">Skip to content</a>
<header class="hdr"><div class="wrap">
  <a class="brand" href="${u('/global-finance/')}"><span class="brand-mark">S</span><span class="brand-name">Sarosh Sultan<small>Global Finance Desk</small></span></a>
  <a class="btn btn-navy" href="${bookHref}" style="padding:11px 18px;font-size:14px">Book a call</a>
</div></header>
<main id="main">${body}</main>
<footer class="ftr"><div class="wrap" style="display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;font-size:13px">
  <span>© ${new Date().getFullYear()} ${esc(C.fullName)} · Services delivered through ${F.ssm.name}, Karachi, Pakistan.</span>
  <span><a href="${u('/legal/')}">Disclaimer &amp; privacy</a> · <a href="${u('/')}">Main site</a></span>
</div></footer>
<script src="${u('/assets/main.js')}?v=${ASSET_V}" defer></script>
</body></html>`;
}

function notFound() {
  return page({ title: 'Page not found | Sarosh Sultan', desc: 'The page you are looking for does not exist.', pathname: '/404.html', noindex: true }, `
<section class="hero" style="min-height:60vh"><div class="wrap"><span class="eyebrow">404 · route not found</span><h1 style="margin:20px 0">This page <em>doesn't exist.</em></h1><p class="lede" style="margin-bottom:32px">It may have moved. Try the command center instead.</p><a class="btn btn-brass" href="${u('/')}">Back to home ${ARR}</a></div></section>`);
}

// ============================================================
// BUILD
// ============================================================
fs.rmSync(OUT, { recursive: true, force: true });
copyDir(path.join(ROOT, 'static'), OUT);

const pages = {
  '/': home, '/about/': about, '/litigation/': litigation, '/tax-corporate/': taxCorporate,
  '/accounting/': accounting, '/ai-automation/': aiAutomation, '/global-finance/': globalFinance,
  '/insights/': insightsIndex, '/contact/': contact, '/legal/': legal,
};
for (const [p, fn] of Object.entries(pages)) write(p + 'index.html', fn());
for (const p of posts) write(`/insights/${p.slug}/index.html`, article(p));
write('404.html', notFound());

// redirect aliases from the brief
for (const [from, to] of [['/partner/', '/global-finance/'], ['/knowledge-base/', '/insights/']])
  write(from + 'index.html', `<!doctype html><meta charset="utf-8"><title>Redirecting…</title><link rel="canonical" href="${abs(to)}"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${u(to)}"><a href="${u(to)}">Continue</a>`);

// sitemap, robots, feed
const urls = [...Object.keys(pages), ...posts.map(p => `/insights/${p.slug}/`)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(p => `  <url><loc>${abs(p)}</loc><lastmod>${(posts.find(x => `/insights/${x.slug}/` === p)?.updated || posts.find(x => `/insights/${x.slug}/` === p)?.date) || BUILD_DATE}</lastmod></url>`).join('\n')}\n</urlset>\n`);
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`);
write('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>Insights — ${esc(C.fullName)}</title><link>${abs('/insights/')}</link><description>Guides on Pakistani tax, litigation, ADR and global bookkeeping.</description>\n${posts.map(p => `<item><title>${esc(p.title)}</title><link>${abs(`/insights/${p.slug}/`)}</link><guid>${abs(`/insights/${p.slug}/`)}</guid><pubDate>${new Date(p.date + 'T00:00:00Z').toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`).join('\n')}\n</channel></rss>\n`);
write('.nojekyll', '');

console.log(`Built ${urls.length} pages + ${posts.length} articles → ${path.relative(process.cwd(), OUT) || OUT}`);
