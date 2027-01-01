#!/usr/bin/env node
/* Costruisce il sito in dist/ (nessuna dipendenza).
   - copia i file statici;
   - genera una pagina per ogni storia in content/storie/*.json  →  /storie/<slug>
   - genera l'archivio  →  /storie
   - inserisce le ultime tre storie nella home, tra <!-- STORIE:START --> e <!-- STORIE:END -->
   - scrive sitemap.xml, robots.txt e il feed RSS /storie/feed.xml, con i dati strutturati per Google
   Indicizzazione: aperta di default. Con la variabile ANTEPRIMA=1 il sito resta nascosto ai motori.
   Le storie si scrivono dal pannello /admin (Sveltia CMS): ogni salvataggio è un commit su GitHub
   e Vercel rilancia questo script. In locale:  node build.mjs  */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(fileURLToPath(import.meta.url));
const OUT = join(ROOT, 'dist');
const STORIE_DIR = join(ROOT, 'content', 'storie');
const SKIP = new Set(['dist', 'node_modules', '.git', '.github', '.vercel', 'content', 'api', 'build.mjs', 'LEGGIMI.md', '.gitignore', '.DS_Store', 'package.json', 'package-lock.json', 'vercel.json']);
const SITE = (process.env.SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL : '')).replace(/\/$/, '');
const WA = '393473622388';
const PARTNER = { delpapa: 'https://www.delpapa.com/', dami: 'https://dami.it/' };
const warn = m => console.warn('⚠︎  ' + m);
const ANTEPRIMA = /^(1|true|si|sì|yes)$/i.test(process.env.ANTEPRIMA || '');
const ROBOTS = ANTEPRIMA ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1';
const AUTORE = 'Mauro Testatonda';
/* dati del titolare (P.IVA, indirizzo): si compilano dal pannello, voce «Dati del sito» */
const SITO = (() => { try { return JSON.parse(readFileSync(join(ROOT, 'content', 'sito.json'), 'utf8')); } catch (e) { return {}; } })();
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const xml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/* ——— copia ——— */
function copyDir(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    if (SKIP.has(name) && src === ROOT) continue;
    if (name === '.DS_Store') continue;
    const s = join(src, name), d = join(dst, name);
    if (statSync(s).isDirectory()) copyDir(s, d); else copyFileSync(s, d);
  }
}

/* ——— utilità ——— */
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const parseDate = v => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? { y: +m[1], m: +m[2], d: +m[3], iso: `${m[1]}-${m[2]}-${m[3]}` } : null; };
const dataLunga = p => p ? `${p.d} ${MESI[p.m - 1]} ${p.y}` : '';
const dataBreve = p => p ? `${p.d} ${MESI[p.m - 1].slice(0, 3)} ${p.y}` : '';
const abs = u => (!u || /^https?:/i.test(u) || !SITE) ? u : SITE + (u.startsWith('/') ? u : '/' + u);
const img = u => { if (!u) return ''; if (/^https?:/i.test(u)) return u; return u.startsWith('/') ? u : '/' + u; };
/* schede: una copertina verticale si vede intera, senza ritaglio */
const phIntera = s => s.copertina_verticale ? ' intera' : '';
const safeUrl = u => { u = String(u || '').trim(); if (/^[a-z][a-z0-9+.-]*:/i.test(u) && !/^(https?|mailto|tel):/i.test(u)) return '#'; return u; };

/* ——— markdown essenziale (quello che produce l'editor del pannello) ——— */
function inline(src) {
  const re = /\\([\\`*_{}\[\]()#+\-.!~>|])|(!?)\[((?:[^\[\]]|\[[^\]]*\])*)\]\(\s*<?([^)\s>]*)>?(?:\s+"([^"]*)")?\s*\)|`([^`]+)`|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|\*([^*\s](?:[^*]*?[^*\s])?)\*|(?<![\p{L}\p{N}])_([^_\s](?:[^_]*?[^_\s])?)_(?![\p{L}\p{N}])|(\\\n| {2,}\n)/gu;
  let out = '', last = 0, m;
  while ((m = re.exec(src))) {
    out += esc(src.slice(last, m.index));
    if (m[1] !== undefined) out += esc(m[1]);
    else if (m[4] !== undefined) {
      const url = safeUrl(m[4]);
      if (m[2]) out += `<img src="${esc(img(url))}" alt="${esc(m[3])}" loading="lazy"${m[5] ? ` title="${esc(m[5])}"` : ''}>`;
      else { const ext = /^https?:/i.test(url); out += `<a href="${esc(url)}"${ext ? ' target="_blank" rel="noopener"' : ''}>${inline(m[3])}</a>`; }
    }
    else if (m[6] !== undefined) out += `<code>${esc(m[6])}</code>`;
    else if (m[7] !== undefined || m[8] !== undefined) out += `<strong>${inline(m[7] ?? m[8])}</strong>`;
    else if (m[9] !== undefined) out += `<s>${inline(m[9])}</s>`;
    else if (m[10] !== undefined || m[11] !== undefined) out += `<em>${inline(m[10] ?? m[11])}</em>`;
    else if (m[12] !== undefined) out += '<br>';
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
function markdown(md) {
  const lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
  const html = []; let i = 0;
  const isBlockStart = l => /^(#{1,6}\s|>|\s*([-*+]|\d+[.)])\s|```|(\*\s*){3,}$|(-\s*){3,}$|(_\s*){3,}$)/.test(l);
  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }
    let m;
    if (/^```/.test(l)) { const buf = []; i++; while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]); i++; html.push(`<pre><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/))) { const lv = Math.min(4, Math.max(2, m[1].length)); html.push(`<h${lv}>${inline(m[2])}</h${lv}>`); i++; continue; }
    if (/^((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/.test(l.trim())) { html.push('<hr>'); i++; continue; }
    if (/^>/.test(l)) { const buf = []; while (i < lines.length && /^>/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, '')); html.push(`<blockquote>${markdown(buf.join('\n'))}</blockquote>`); continue; }
    if ((m = l.match(/^\s*([-*+]|\d+[.)])\s+/))) {
      const ordered = /\d/.test(m[1]), items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        let it = lines[i++].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
        while (i < lines.length && lines[i].trim() && !/^\s*([-*+]|\d+[.)])\s+/.test(lines[i]) && !isBlockStart(lines[i])) it += '\n' + lines[i++].trim();
        items.push(`<li>${inline(it)}</li>`);
        if (i < lines.length && !lines[i].trim() && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i + 1] || '')) i++;
      }
      html.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    const buf = [];
    while (i < lines.length && lines[i].trim() && !(buf.length && isBlockStart(lines[i]))) buf.push(lines[i++]);
    const para = buf.join('\n').replace(/\s+$/, '');
    if ((m = para.match(/^!\[([^\]]*)\]\(\s*<?([^)\s>]*)>?(?:\s+"([^"]*)")?\s*\)$/))) {
      const cap = m[3] || '';
      html.push(`<figure class="fig"><button class="zoom" type="button" aria-label="Ingrandisci la foto${cap ? ': ' + esc(cap) : ''}"><img src="${esc(img(safeUrl(m[2])))}" alt="${esc(m[1])}" loading="lazy"></button>${cap ? `<figcaption>${inline(cap)}</figcaption>` : ''}</figure>`);
    } else html.push(`<p>${inline(para.replace(/\n(?!$)/g, ' ').replace(/(\\| {2,}) (?=\S)/g, '$1\n'))}</p>`);
  }
  return html.join('\n');
}
const plain = md => String(md || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[#>*_`~-]/g, ' ');
const minuti = md => Math.max(1, Math.round(plain(md).split(/\s+/).filter(Boolean).length / 200));

/* ——— storie ——— */
function leggiStorie() {
  if (!existsSync(STORIE_DIR)) return [];
  const out = [];
  for (const f of readdirSync(STORIE_DIR).filter(f => f.endsWith('.json'))) {
    const slug = f.replace(/\.json$/, '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
    let d; try { d = JSON.parse(readFileSync(join(STORIE_DIR, f), 'utf8')); } catch (e) { warn(`${f}: non è un JSON valido, la salto (${e.message})`); continue; }
    if (d.pubblicata === false) continue;
    if (!d.titolo || !d.copertina) { warn(`${f}: manca il titolo o la foto di copertina, la salto`); continue; }
    const data = parseDate(d.data);
    if (!data) warn(`${f}: data mancante o non valida`);
    for (const u of [d.copertina, d.firma && d.firma.foto, ...(d.galleria || []).map(g => g && g.foto)]) if (u && !/^https?:/i.test(u) && !existsSync(join(ROOT, u.replace(/^\//, '')))) warn(`${f}: la foto ${u} non c'è nel repository`);
    out.push({ slug, ...d, data, galleria: (d.galleria || []).filter(g => g && g.foto), min: minuti(d.corpo) });
  }
  return out.sort((a, b) => (b.data ? b.data.iso : '').localeCompare(a.data ? a.data.iso : '') || a.titolo.localeCompare(b.titolo, 'it'));
}

/* ——— pezzi comuni delle pagine ——— */
const THEME_BOOT = `<script>(function(){var d=document.documentElement,t=null;try{var q=new URLSearchParams(location.search).get('tema');if(q==='chiaro'||q==='scuro')t=q==='chiaro'?'light':'dark';else t=localStorage.getItem('mt-tema')}catch(e){}if(t==='light'||t==='dark')d.dataset.theme=t})();document.documentElement.classList.add('js');if(!matchMedia('(prefers-reduced-motion: reduce)').matches)document.documentElement.classList.add('motion');</script>`;
const ARR_R = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
const ARR_L = '<svg class="arr" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M14 8H3M7 4 3 8l4 4"/></svg>';
const ARR_UP = '<svg class="arr up" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4 12L12 4M5.5 4H12v6.5"/></svg>';

function head({ title, description, image, url, type = 'website', extra = '' }) {
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${ROBOTS}">
<meta name="author" content="${AUTORE}">
<meta name="theme-color" content="#0B0B0A">
<meta name="color-scheme" content="dark light">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta property="og:type" content="${type}">
<meta property="og:locale" content="it_IT">
<meta property="og:site_name" content="Mauro Testatonda">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(abs(image || '/og.jpg'))}">
${url ? `<meta property="og:url" content="${esc(SITE + url)}">\n<link rel="canonical" href="${esc(SITE + url)}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(abs(image || '/og.jpg'))}">
<link rel="alternate" type="application/rss+xml" title="Storie di Scarpe" href="/storie/feed.xml">
<link rel="preload" href="/fonts/instrument-serif-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/geist-latin.woff2" as="font" type="font/woff2" crossorigin>
${extra}${THEME_BOOT}
<link rel="stylesheet" href="/css/storie.css">
</head>`;
}
const datiFiscali = () => [SITO.partita_iva && `P.IVA ${esc(SITO.partita_iva)}`, SITO.indirizzo && esc(SITO.indirizzo)].filter(Boolean).map(x => ' · ' + x).join('');
const temaBtn = `<button class="tema" type="button" aria-pressed="false" aria-label="Luce: accendi la luce, tema chiaro"><span class="lamp" aria-hidden="true"></span><span class="lbl draw">Luce</span></button>`;
function nav(current) {
  return `<a class="skip" href="#main">Vai ai contenuti</a>
<header class="nav">
  <div class="bar">
    <div class="lt"><a class="back" href="/#blog">${ARR_L}<span class="draw">Il sito</span></a>${current !== 'index' ? `<a class="navlink" href="/storie"><span class="draw">Tutte le storie</span></a>` : ''}</div>
    <a class="wm" href="/"><span class="m">Mauro Testatonda</span><span class="s">Storie di Scarpe</span></a>
    <div class="rt"><a class="cta" href="/#contatti"><span class="draw">Parliamone</span></a></div>
  </div>
</header>`;
}
function footer() {
  return `<footer class="foot wrap">
  <div class="inner grid">
    <div>
      <a class="wm" href="/">Mauro Testatonda</a>
      <p class="small">Suole per calzature · Distretto calzaturiero Fermano‑Maceratese, Marche${datiFiscali()}.</p>
    </div>
    <nav aria-label="Link">
      <a href="/storie">Storie di Scarpe</a>
      <a href="${PARTNER.delpapa}" target="_blank" rel="noopener">Del Papa ↗</a>
      <a href="${PARTNER.dami}" target="_blank" rel="noopener">Da.Mi ↗</a>
      <a href="/#contatti">Parliamone</a>
      <a href="/privacy">Privacy</a>
      ${temaBtn}
    </nav>
  </div>
</footer>`;
}
const lightbox = `<dialog class="lightbox" id="lightbox" aria-label="Foto ingrandita">
  <figure><img alt=""><figcaption></figcaption></figure>
  <button class="lb-btn lb-close" type="button" aria-label="Chiudi"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M4 4l10 10M14 4 4 14"/></svg></button>
  <button class="lb-btn lb-prev" type="button" aria-label="Foto precedente"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M11 3 5 9l6 6"/></svg></button>
  <button class="lb-btn lb-next" type="button" aria-label="Foto successiva"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="m7 3 6 6-6 6"/></svg></button>
  <p class="lb-n label" aria-live="polite"></p>
</dialog>`;

/* ——— pagina della storia ——— */
function paginaStoria(s, prev, next) {
  const url = `/storie/${s.slug}`;
  const share = `https://wa.me/?text=${encodeURIComponent(s.titolo + (SITE ? ' — ' + SITE + url : ''))}`;
  const card = (p, dir) => p ? `<a class="vicina ${dir}" href="/storie/${p.slug}"><span class="ph hov${phIntera(p)}"><img src="${esc(img(p.copertina))}" alt="" loading="lazy"></span><span class="tx"><span class="label">${dir === 'prev' ? 'Storia precedente' : 'Storia successiva'}</span><span class="t">${esc(p.titolo)}</span></span></a>` : '<span></span>';
  const persona = { '@type': 'Person', '@id': SITE + '/#mauro', name: AUTORE, url: SITE + '/' };
  const dati = ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'BlogPosting', '@id': SITE + url + '#storia', headline: s.titolo, description: s.sommario || undefined, image: [...new Set([s.copertina, ...s.galleria.map(g => g.foto)].map(u => abs(img(u))))],
      datePublished: s.data ? s.data.iso : undefined, dateModified: (parseDate(s.aggiornata) || s.data || {}).iso, inLanguage: 'it-IT', articleSection: s.rubrica || undefined,
      wordCount: plain(s.corpo).split(/\s+/).filter(Boolean).length, timeRequired: `PT${s.min}M`, author: persona, publisher: persona,
      mainEntityOfPage: { '@type': 'WebPage', '@id': SITE + url }, isPartOf: { '@type': 'Blog', '@id': SITE + '/storie#blog', name: 'Storie di Scarpe' } },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Storie di Scarpe', item: SITE + '/storie' },
      { '@type': 'ListItem', position: 3, name: s.titolo, item: SITE + url }] }] });
  const meta = [s.data && `<meta property="article:published_time" content="${s.data.iso}">`, s.rubrica && `<meta property="article:section" content="${esc(s.rubrica)}">`, `<meta property="article:author" content="${AUTORE}">`].filter(Boolean).join('\n');
  return `${head({ title: `${s.titolo} · Storie di Scarpe`, description: s.sommario || s.titolo, image: s.copertina, url, type: 'article', extra: meta + '\n' + dati + '\n' })}
<body class="pg-storia">
${nav('storia')}
<div class="progress" aria-hidden="true"><i id="prog"></i></div>
<main id="main" tabindex="-1">
<article class="storia">
  <figure class="s-cover wrap${s.copertina_verticale ? ' cover-naturale' : ''}" data-reveal><div class="frame"><img src="${esc(img(s.copertina))}" alt="${esc(s.copertina_alt || '')}" fetchpriority="high"></div></figure>
  <header class="s-head wrap">
    <div class="col">
      <p class="kick"><a class="label hot" href="/storie"><b class="marchio">07</b>Storie di Scarpe</a>${s.rubrica ? `<span class="label">${esc(s.rubrica)}</span>` : ''}</p>
      <h1 class="display heat" data-heat>${esc(s.titolo)}</h1>
      ${s.sommario ? `<p class="lead">${esc(s.sommario)}</p>` : ''}
      <p class="meta label">${s.data ? `<time datetime="${s.data.iso}">${dataLunga(s.data)}</time><span aria-hidden="true">·</span>` : ''}<span>${s.min} min di lettura</span><span aria-hidden="true">·</span><span>Mauro Testatonda</span></p>
    </div>
  </header>
  <div class="s-body wrap"><div class="prose">
${markdown(s.corpo)}
  </div></div>
${s.firma && s.firma.nome ? `  <aside class="s-firma wrap" aria-label="Firma">
    <div class="s-firma-in">
      <p class="s-firma-nome display">${esc(s.firma.nome)}</p>
      ${s.firma.foto ? `<img src="${esc(img(s.firma.foto))}" alt="${esc(s.firma.alt || s.firma.nome)}" loading="lazy">` : ''}
    </div>
  </aside>
` : ''}${s.galleria.length ? `  <section class="s-gallery wrap" aria-label="Galleria fotografica">
    <div class="col-w"><p class="label"><b class="marchio">${String(s.galleria.length).padStart(2, '0')}</b>Dal banco di lavoro</p>
    <div class="griglia n${Math.min(s.galleria.length, 4)}">${s.galleria.map(g => `<figure data-reveal><button class="zoom hov" type="button" aria-label="Ingrandisci la foto${g.didascalia ? ': ' + esc(g.didascalia) : ''}"><img src="${esc(img(g.foto))}" alt="${esc(g.didascalia || '')}" loading="lazy"></button>${g.didascalia ? `<figcaption>${esc(g.didascalia)}</figcaption>` : ''}</figure>`).join('')}</div></div>
  </section>
` : ''}  <footer class="s-foot wrap">
    <div class="col">
      <div class="share"><span class="label">Condividi</span><a class="lnk" href="${esc(share)}" target="_blank" rel="noopener"><span class="draw">WhatsApp</span> ↗</a><button class="lnk" type="button" data-copia-link><span class="draw">Copia il link</span></button></div>
      <div class="biglietto">
        <div><span class="label hot">Hai un progetto in mente?</span><p class="display">Parliamone, <em>rispondo io.</em></p></div>
        <div class="row"><a class="btn solid" href="/#contatti"><span class="lbl">Prenota una consulenza</span>${ARR_R}</a><a class="btn" href="https://wa.me/${WA}" target="_blank" rel="noopener"><span class="lbl">WhatsApp</span>${ARR_UP}</a></div>
      </div>
    </div>
  </footer>
</article>
<nav class="briciole wrap" aria-label="Sei qui"><ol><li><a href="/">Home</a></li><li><a href="/storie">Storie di Scarpe</a></li><li aria-current="page">${esc(s.titolo)}</li></ol></nav>
<nav class="vicine wrap" aria-label="Altre storie"><div class="inner">${card(prev, 'prev')}${card(next, 'next')}</div></nav>
<p class="tutte wrap"><a class="btn" href="/storie"><span class="lbl">Tutte le storie</span>${ARR_R}</a></p>
</main>
${footer()}
${lightbox}
<script src="/js/storie.js" defer></script>
</body>
</html>
`;
}

/* ——— archivio ——— */
function paginaArchivio(storie) {
  const rubriche = [...new Set(storie.map(s => s.rubrica).filter(Boolean))];
  const scheda = (s, i) => `<li class="scheda${i === 0 ? ' prima' : ''}" data-rubrica="${esc(s.rubrica || '')}" data-reveal>
      <a href="/storie/${s.slug}">
        <span class="ph hov${phIntera(s)}"><img src="${esc(img(s.copertina))}" alt="" loading="${i < 2 ? 'eager' : 'lazy'}"></span>
        <span class="tx">
          <span class="pil">${esc(s.rubrica || 'Storia')}</span>
          <span class="t">${esc(s.titolo)}</span>
          ${s.sommario ? `<span class="som">${esc(s.sommario)}</span>` : ''}
          <span class="meta">${s.data ? `<time datetime="${s.data.iso}">${dataBreve(s.data)}</time> · ` : ''}${s.min} min</span>
          <span class="go">Leggi la storia ${ARR_R}</span>
        </span>
      </a>
    </li>`;
  const dati = ld({ '@context': 'https://schema.org', '@graph': [
    { '@type': 'Blog', '@id': SITE + '/storie#blog', name: 'Storie di Scarpe', url: SITE + '/storie', inLanguage: 'it-IT', description: 'Opinioni e analisi dal banco di lavoro di Mauro Testatonda.',
      author: { '@type': 'Person', '@id': SITE + '/#mauro', name: AUTORE },
      blogPost: storie.map(s => ({ '@type': 'BlogPosting', headline: s.titolo, url: SITE + '/storie/' + s.slug, datePublished: s.data ? s.data.iso : undefined, image: abs(img(s.copertina)) })) },
    { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' }, { '@type': 'ListItem', position: 2, name: 'Storie di Scarpe', item: SITE + '/storie' }] }] });
  return `${head({ title: 'Storie di Scarpe · Mauro Testatonda', description: 'Opinioni e analisi dal banco di lavoro: suole tecniche, suole d’archivio, le voci della filiera.', url: '/storie', extra: dati + '\n' })}
<body class="pg-archivio">
${nav('index')}
<main id="main" tabindex="-1">
  <header class="a-head wrap">
    <div class="inner">
      <p class="label">Il blog di Mauro Testatonda</p>
      <h1 class="display heat" data-heat>Storie di <em>Scarpe.</em></h1>
      <p class="sott">Trend e innovazione, tra passato e futuro.</p>
      <p class="lead">Ogni quindici giorni un’opinione o un’analisi dal banco di lavoro: una suola tecnica appena nata, una suola d’archivio di vent’anni fa, le voci della filiera.</p>
      ${rubriche.length > 1 ? `<div class="filtri" role="group" aria-label="Filtra per rubrica"><button type="button" aria-pressed="true" data-filtro="">Tutte <i>${storie.length}</i></button>${rubriche.map(r => `<button type="button" aria-pressed="false" data-filtro="${esc(r)}">${esc(r)} <i>${storie.filter(s => s.rubrica === r).length}</i></button>`).join('')}</div>` : ''}
    </div>
  </header>
  <section class="a-list wrap" aria-label="Le storie">
    <div class="inner">
      ${storie.length ? `<ul class="schede" id="schede">\n    ${storie.map(scheda).join('\n    ')}\n      </ul>
      <p class="vuoto" id="vuoto" hidden>Nessuna storia in questa rubrica, per ora.</p>` : `<p class="vuoto">Le prime storie arrivano presto.</p>`}
    </div>
  </section>
  <section class="a-cta wrap"><div class="inner biglietto">
    <div><span class="label hot">Una storia da raccontare insieme?</span><p class="display">Il prossimo progetto <em>può essere il tuo.</em></p></div>
    <div class="row"><a class="btn solid" href="/#contatti"><span class="lbl">Parliamone</span>${ARR_R}</a><a class="btn" href="https://wa.me/${WA}" target="_blank" rel="noopener"><span class="lbl">WhatsApp</span>${ARR_UP}</a></div>
  </div></section>
</main>
${footer()}
<script src="/js/storie.js" defer></script>
</body>
</html>
`;
}

/* ——— righe della home (relative alla radice: la home sta in /) ——— */
function righeHome(storie) {
  if (!storie.length) return `<li class="vuoto"><p>Le prime storie arrivano presto.</p></li>`;
  const go = '<span class="go">Leggi<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7h10M8 3l4 4-4 4"/></svg></span>';
  return storie.slice(0, 3).map(s => `<li class="card"><a href="/storie/${s.slug}"><span class="ph hov${phIntera(s)}"><img src="${esc(img(s.copertina))}" alt="" loading="lazy"></span><span class="tx"><span class="pil">${esc(s.rubrica || 'Storia')}</span><h3>${esc(s.titolo)}</h3>${s.sommario ? `<span class="som">${esc(s.sommario)}</span>` : '<span></span>'}<span class="meta"><span>${s.data ? `<time datetime="${s.data.iso}">${dataBreve(s.data)}</time> · ` : ''}${s.min} min</span>${go}</span></span></a></li>`).join('\n      ');
}

/* ——— via ——— */
rmSync(OUT, { recursive: true, force: true });
copyDir(ROOT, OUT);
const storie = leggiStorie();
mkdirSync(join(OUT, 'storie'), { recursive: true });
storie.forEach((s, i) => writeFileSync(join(OUT, 'storie', `${s.slug}.html`), paginaStoria(s, storie[i + 1], storie[i - 1])));
writeFileSync(join(OUT, 'storie.html'), paginaArchivio(storie));

const homeFile = join(OUT, 'index.html');
let home = readFileSync(homeFile, 'utf8');
const A = '<!-- STORIE:START -->', B = '<!-- STORIE:END -->';
if (home.includes(A) && home.includes(B)) home = home.slice(0, home.indexOf(A) + A.length) + '\n      ' + righeHome(storie) + '\n      ' + home.slice(home.indexOf(B));
else warn('index.html: segnaposto STORIE non trovati, la home resta com’è');
if (SITE) home = home.replace('content="/og.jpg"', `content="${SITE}/og.jpg"`);
writeFileSync(homeFile, home);

/* segnaposto nelle pagine statiche (home, privacy, 404) */
for (const f of readdirSync(OUT).filter(f => f.endsWith('.html'))) {
  const file = join(OUT, f); let h = readFileSync(file, 'utf8');
  h = h.replaceAll('__ROBOTS__', f === '404.html' ? 'noindex' : ROBOTS).replaceAll('__SITE__', SITE).replaceAll('<!--DATI-FISCALI-->', datiFiscali())
       .replaceAll('__TITOLARE__', esc(SITO.titolare || AUTORE)).replaceAll('__PIVA__', esc(SITO.partita_iva || '[P.IVA da inserire]')).replaceAll('__INDIRIZZO__', esc(SITO.indirizzo || '[indirizzo della sede da inserire]'));
  writeFileSync(file, h);
}
if (!SITO.partita_iva || !SITO.indirizzo) warn('content/sito.json: mancano P.IVA o indirizzo (obbligatori nel footer e nella privacy). Si compilano dal pannello, «Dati del sito».');

/* robots.txt, sitemap.xml, feed RSS */
writeFileSync(join(OUT, 'robots.txt'), ANTEPRIMA ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n${SITE ? `\nSitemap: ${SITE}/sitemap.xml\n` : ''}`);
if (SITE) {
  const oggi = new Date().toISOString().slice(0, 10), ultima = storie[0] && storie[0].data ? storie[0].data.iso : oggi;
  const urls = [{ loc: '/', mod: ultima, pri: '1.0' }, { loc: '/storie', mod: ultima, pri: '0.8' },
    ...storie.map(s => ({ loc: `/storie/${s.slug}`, mod: (parseDate(s.aggiornata) || s.data || {}).iso || oggi, pri: '0.7', imgs: [...new Set([s.copertina, ...s.galleria.map(g => g.foto)])] })), { loc: '/privacy', mod: oggi, pri: '0.2' }];
  writeFileSync(join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(u => `  <url><loc>${xml(SITE + u.loc)}</loc><lastmod>${u.mod}</lastmod><priority>${u.pri}</priority>${(u.imgs || []).filter(Boolean).map(i => `<image:image><image:loc>${xml(abs(img(i)))}</image:loc></image:image>`).join('')}</url>`).join('\n')}\n</urlset>\n`);
  const rfc = p => p ? new Date(Date.UTC(p.y, p.m - 1, p.d, 8)).toUTCString() : new Date().toUTCString();
  writeFileSync(join(OUT, 'storie', 'feed.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n<channel>\n  <title>Storie di Scarpe · Mauro Testatonda</title>\n  <link>${SITE}/storie</link>\n  <atom:link href="${SITE}/storie/feed.xml" rel="self" type="application/rss+xml"/>\n  <description>Opinioni e analisi dal banco di lavoro: suole tecniche, suole d’archivio, le voci della filiera.</description>\n  <language>it-it</language>\n${storie.slice(0, 20).map(s => `  <item>\n    <title>${xml(s.titolo)}</title>\n    <link>${SITE}/storie/${s.slug}</link>\n    <guid isPermaLink="true">${SITE}/storie/${s.slug}</guid>\n    <pubDate>${rfc(s.data)}</pubDate>\n    ${s.rubrica ? `<category>${xml(s.rubrica)}</category>\n    ` : ''}<description>${xml(s.sommario || '')}</description>\n  </item>`).join('\n')}\n</channel>\n</rss>\n`);
} else warn('indirizzo del sito sconosciuto (SITE_URL o VERCEL_PROJECT_PRODUCTION_URL): niente sitemap né feed, canonical relativi');

console.log(`✓ dist/ pronto · ${storie.length} ${storie.length === 1 ? 'storia pubblicata' : 'storie pubblicate'}${SITE ? ' · ' + SITE : ''} · ${ANTEPRIMA ? 'ANTEPRIMA: nascosto ai motori di ricerca' : 'indicizzabile'}`);
