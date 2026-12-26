// Builds the site from content/ into dist/. No dependencies.
//   node build.mjs            build for publishing (empty metrics are left out)
//   node build.mjs --drafts   show empty metrics as boxes to fill in
//   add --serve to preview at http://localhost:4173
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const drafts = process.argv.includes('--drafts');
const read = (p) => JSON.parse(readFileSync(join(root, 'content', p), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const each = (list, fn) => (list || []).map(fn).join('');
const me = read('profile.json');
const projects = me.projectOrder.map((s) => read(`projects/${s}.json`));
const url = (p) => `/projects/${p.slug}/`;

function page({ title, description, path, body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${me.siteUrl}${path}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${me.siteUrl}${path}">
<meta property="og:image" content="${me.siteUrl}/assets/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link rel="preload" href="/assets/mona-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css">
<script type="module" src="/site.js"></script>
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${body}
</body>
</html>
`;
}

const link = (href, text, cls = 'btn') => (href ? `<a class="${cls}" href="${esc(href)}">${esc(text)}</a>` : '');
const contact = `<footer class="contact" id="contact"><div class="wrap section" style="padding-bottom:40px">
<h2>Hiring for an AI engineering role? Let's talk.</h2>
<a class="mail" href="mailto:${me.email}">${me.email}</a>
<div class="actions"><button class="btn solid" data-copy="${me.email}">Copy address</button>${link(me.github, 'GitHub')}${link(me.linkedin, 'LinkedIn')}${link(me.resumeUrl, 'Resume')}</div>
</div></footer>`;

function home() {
  const p0 = projects[0];
  return page({
    title: `${me.name}, ${me.role}`, description: me.intro, path: '/',
    body: `<header class="hero" style="--ground:${p0.color}">
<nav class="nav home-nav wrap" style="width:100%" aria-label="Main"><a href="/">${esc(me.name)}</a><ul>
<li><a href="#projects">Projects</a></li><li><a href="#experience">Experience</a></li><li><a href="#education">Education</a></li><li><a href="#contact">Contact</a></li></ul></nav>
<div class="hero-grid wrap">
<div><h1>${me.name.split(' ').map(esc).join('<br>')}</h1>
<p class="role">${esc(me.role)}</p><p class="place">${esc(me.location)}</p><p class="intro">${esc(me.intro)}</p>
<div class="actions"><a class="btn solid" href="#projects">See projects</a>${link(`mailto:${me.email}`, 'Email me')}${link(me.github, 'GitHub')}${link(me.linkedin, 'LinkedIn')}${link(me.resumeUrl, 'Resume')}</div></div>
<div class="stage"><div class="stage-canvas"><canvas aria-hidden="true"></canvas></div>
<div class="stage-info"><p><span class="stage-caption">${esc(p0.caption)}</span> <span class="stage-label"></span></p>
<div class="stage-side"><a class="stage-open" href="${url(p0)}">Open ${esc(p0.name)}</a><br><button class="stage-toggle" aria-label="Pause or play the changing shapes">Pause</button></div></div></div>
</div>
<nav class="picker" aria-label="Projects"><ul class="wrap">${each(projects, (p, i) => `<li><a${i ? '' : ' class="on"'} href="${url(p)}" data-shape="${p.shape}" data-color="${p.color}" data-name="${esc(p.name)}" data-caption="${esc(p.caption)}">${esc(p.name)}</a></li>`)}</ul></nav>
</header>
<main id="main">
<section class="section wrap" id="projects"><h2>Personal projects</h2><div class="panels">
${each(projects, (p) => `<a class="panel" href="${url(p)}" data-shape="${p.shape}" style="--ground:${p.color};view-transition-name:${p.slug}">
<div class="panel-art"><canvas aria-hidden="true"></canvas></div>
<h3>${esc(p.name)}</h3><p class="tag">${esc(p.tagline)}</p><p class="proof">${esc(p.highlight)}</p><p class="tech">${esc(p.tech)}</p><span class="more">Read the case study</span></a>`)}
</div></section>
<section class="dark" id="experience"><div class="section wrap"><h2>Experience</h2>
${each(me.experience, (j) => `<article class="job"><div class="job-head"><h3>${esc(j.company)}</h3><p class="role">${esc(j.role)}</p><p class="soft">${esc(j.dates)}<br>${esc(j.place)}</p></div>
<div>${j.summary ? `<p class="job-sum">${esc(j.summary)}</p>` : ''}${each(j.projects, (w) => `<div class="work"><h4>${esc(w.title)}</h4><p>${esc(w.text)}</p><p class="result">${esc(w.result)}</p></div>`)}</div></article>`)}
</div></section>
<section class="section wrap" id="education"><div class="cols">
<div><h2>Education</h2>${each(me.education, (e) => `<div class="entry"><h3>${esc(e.school)}</h3><p>${esc(e.degree)}</p><p class="soft">${esc(e.detail)}</p></div>`)}</div>
<div><h2>Awards</h2>${each(me.awards, (a) => `<div class="entry"><h3>${esc(a.title)}</h3><p class="soft">${esc(a.detail)}</p></div>`)}</div></div>
<div class="skills-wrap" id="skills"><h2>Skills</h2><dl class="skills">${each(me.skills, (s) => `<div><dt>${esc(s.group)}</dt><dd>${s.items.map(esc).join(', ')}</dd></div>`)}</dl></div>
</section></main>
${contact}`,
  });
}

function arch(a) {
  const first = a.stages[0].nodes[0];
  const steps = JSON.stringify(a.trace).replace(/</g, '\\u003c');
  return `<div class="arch"><div class="stages">${each(a.stages, (s) => `<div class="col"><h3>${esc(s.name)}</h3><ul>${each(s.nodes, (n) => `<li><button class="node" aria-pressed="${n === first}" data-id="${n.id}" data-name="${esc(n.name)}" data-detail="${esc(n.detail)}"><b>${esc(n.name)}</b><span>${esc(n.tech)}</span></button></li>`)}</ul></div>`)}</div>
<div class="arch-panel"><div class="arch-say" aria-live="polite"><p class="arch-title">${esc(first.name)}</p><p class="arch-text">${esc(first.detail)}</p><p class="arch-count"></p></div>
<div class="arch-ctl"><button class="arch-step" disabled>Back</button><button class="arch-step">Follow a request</button></div></div>
<script type="application/json">${steps}</script></div>`;
}

function results(r) {
  const cell = (v, i) => {
    if (!i) return `<th scope="row">${esc(v)}</th>`;
    const bar = r.table.bars && !isNaN(parseFloat(v)) ? `<span class="bar"><i style="width:${parseFloat(v) * 100}%"></i></span>` : '';
    return `<td>${esc(v)}${bar}</td>`;
  };
  const table = r.table ? `<div class="table" tabindex="0" role="region" aria-label="${esc(r.table.caption)}"><table><caption>${esc(r.table.caption)}</caption><thead><tr>${each(r.table.columns, (c) => `<th scope="col">${esc(c)}</th>`)}</tr></thead><tbody>${each(r.table.rows, (row) => `<tr>${row.map(cell).join('')}</tr>`)}</tbody></table></div>` : '';
  const quotes = r.quotes ? `<div class="quotes">${each(r.quotes, (q) => `<div><h3>${esc(q.label)}</h3><p class="q">${esc(q.question)}</p><p>${esc(q.answer)}</p></div>`)}</div>` : '';
  const shown = r.metrics.filter((m) => m.value || drafts);
  const metrics = shown.length ? `<dl class="metrics">${each(shown, (m) => `<div${m.value ? '' : ' class="draft"'}><dt>${m.value ? esc(m.value) : 'To fill in'}</dt><dd>${esc(m.label)}</dd></div>`)}</dl>` : '';
  return `<p>${esc(r.intro)}</p>${table}${quotes}${metrics}${r.note ? `<p class="note">${esc(r.note)}</p>` : ''}`;
}

function study(p, i) {
  const next = projects[(i + 1) % projects.length];
  const paras = (l) => each(l, (t) => `<p>${esc(t)}</p>`);
  const sections = [
    ['concept', 'Concept', paras(p.concept)],
    ['problem', 'Problem', paras(p.problem)],
    ['stack', 'Tech stack', `<dl class="stack">${each(p.stack, (g) => `<div><dt>${esc(g.group)}</dt><dd><ul>${each(g.items, (x) => `<li>${esc(x)}</li>`)}</ul></dd></div>`)}</dl>`],
    ['architecture', 'System architecture', `<p>${esc(p.architecture.intro)}</p>${arch(p.architecture)}`],
    ['details', 'Technical details', `<div class="details">${each(p.details, (d) => `<div><h3>${esc(d.title)}</h3><p>${esc(d.body)}</p></div>`)}</div>`],
    ['results', 'Results', results(p.results)],
  ];
  const media = p.media?.length ? `<div class="gallery">${each(p.media, (m) => `<figure${m.wide ? ' class="wide"' : ''}>${m.video ? `<video width="${m.w}" height="${m.h}" controls muted playsinline preload="none" poster="/assets/${m.poster}" src="/assets/${m.video}" aria-label="${esc(m.alt)}"></video>` : `<img width="${m.w}" height="${m.h}" loading="lazy" src="/assets/${m.src}" alt="${esc(m.alt)}">`}<figcaption>${esc(m.caption)}</figcaption></figure>`)}</div>` : '';
  return page({
    title: `${p.name}, a project by ${me.name}`, description: p.tagline, path: url(p),
    body: `<div style="--ground:${p.color}"><header class="cover" data-shape="${p.shape}" style="view-transition-name:${p.slug}">
<nav class="nav wrap" aria-label="Main"><a href="/">${esc(me.name)}</a><ul><li><a href="/#projects">All projects</a></li><li><a href="#contact">Contact</a></li></ul></nav>
<div class="cover-grid wrap"><div><h1>${esc(p.name)}</h1><p class="lede">${esc(p.tagline)}</p><p class="status">${esc(p.status)}</p>
${p.repo ? `<div class="actions">${link(p.repo, 'View the code', 'btn solid')}</div>` : ''}${p.repoNote ? `<p class="status">${esc(p.repoNote)}</p>` : ''}</div>
<div class="stage"><div class="stage-canvas"><canvas aria-hidden="true"></canvas></div><div class="stage-info"><p>${esc(p.caption)} <span class="stage-label"></span></p></div></div></div></header>
<main class="study wrap" id="main"><nav class="toc" aria-label="On this page">${each(sections, ([id, t]) => `<a href="#${id}">${t}</a>`)}</nav>
<div>${each(sections, ([id, t, html]) => `<section id="${id}"><h2>${t}</h2>${html}</section>`)}${media}</div></main></div>
<nav class="next" style="--ground:${next.color}" aria-label="Next project"><a class="wrap" href="${url(next)}"><b>${esc(next.name)}</b><span>Next project</span></a></nav>
${contact}`,
  });
}

function build() {
  const dist = join(root, 'dist');
  rmSync(dist, { recursive: true, force: true });
  mkdirSync(dist);
  cpSync(join(root, 'assets'), join(dist, 'assets'), { recursive: true });
  for (const f of ['styles.css', 'site.js', 'points.js', 'nyc.js']) cpSync(join(root, 'src', f), join(dist, f));
  writeFileSync(join(dist, 'index.html'), home());
  projects.forEach((p, i) => { mkdirSync(join(dist, url(p)), { recursive: true }); writeFileSync(join(dist, url(p), 'index.html'), study(p, i)); });
  writeFileSync(join(dist, '404.html'), page({ title: `Page not found, ${me.name}`, description: 'Page not found', path: '/404.html', body: `<main id="main" class="wrap section"><h2>This page does not exist.</h2><p><a href="/">Go to the home page</a></p></main>` }));
  writeFileSync(join(dist, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${me.siteUrl}/sitemap.xml\n`);
  writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', ...projects.map(url)].map((u) => `<url><loc>${me.siteUrl}${u}</loc></url>`).join('')}</urlset>\n`);
  const empty = projects.flatMap((p) => p.results.metrics.filter((m) => !m.value).map((m) => `  ${p.slug}: ${m.label}`));
  console.log(`Built ${projects.length + 1} pages.${empty.length ? `\nMetrics still to fill in:\n${empty.join('\n')}` : ''}`);
}
build();

if (process.argv.includes('--serve')) {
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
  createServer((q, r) => {
    let p = normalize(decodeURIComponent(q.url.split('?')[0]));
    if (p.endsWith('/')) p += 'index.html';
    try { const b = readFileSync(join(root, 'dist', p)); r.writeHead(200, { 'content-type': types[extname(p)] || 'application/octet-stream' }); r.end(b); }
    catch { r.writeHead(404, { 'content-type': 'text/html' }); r.end(readFileSync(join(root, 'dist/404.html'))); }
  }).listen(4173, '127.0.0.1', () => console.log('Preview: http://localhost:4173'));
}
