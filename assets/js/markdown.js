// Rendu Markdown (marked) + extras : encadrés, coloration, Mermaid, KaTeX
import { esc, loadScript, loadCss, isDark, toast } from './util.js';
import { icon } from './icons.js';

const MERMAID_SRC = 'https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js';
const KATEX_JS = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js';
const KATEX_CSS = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css';

let configured = false;
function configure() {
  if (configured || !window.marked) return;
  configured = true;
  window.marked.use({
    gfm: true,
    breaks: false,
    renderer: {
      code(code, infostring) {
        const lang = (infostring || '').trim().split(/\s+/)[0].toLowerCase();
        if (lang === 'mermaid') {
          return `<div class="mermaid" data-src="${esc(code)}">${esc(code)}</div>\n`;
        }
        const alias = { 'c#': 'csharp', cs: 'csharp', sqlite: 'sql', plsql: 'sql', lsp: 'lisp' };
        const l = alias[lang] || lang;
        let html = esc(code);
        if (window.hljs && l && window.hljs.getLanguage(l)) {
          try { html = window.hljs.highlight(code, { language: l, ignoreIllegals: true }).value; } catch (e) { /* texte brut */ }
        }
        return `<pre><code class="hljs language-${esc(l || 'text')}">${html}</code></pre>\n`;
      },
      link(href, title, text) {
        const ext = /^https?:/i.test(href || '');
        const file = /\.(pdf|cs|db|loo|lo1|png|jpg|zip|sql|txt)$/i.test(href || '');
        const t = title ? ` title="${esc(title)}"` : '';
        const target = ext || file ? ' target="_blank" rel="noopener"' : '';
        return `<a href="${esc(href)}"${t}${target}>${text}</a>`;
      },
    },
  });
}

// --- protection des formules mathématiques avant le passage de marked ---
function protectMath(src, store) {
  // Découpe : blocs de code (```/~~~) et code en ligne restent intacts
  const parts = src.split(/(^(?:```|~~~)[^\n]*\n[\s\S]*?^(?:```|~~~)[ \t]*$)/m);
  return parts.map((part, i) => {
    if (i % 2 === 1) return part; // bloc de code
    const sub = part.split(/((`+)[\s\S]*?[^`]\2(?!`))/);
    let out = '';
    for (let j = 0; j < sub.length; j++) {
      const seg = sub[j];
      if (seg === undefined) continue;
      // les groupes capturants produisent [texte, codeEntier, backticks, texte, ...]
      if (j % 3 === 1) { out += seg; continue; }
      if (j % 3 === 2) continue;
      out += seg
        .replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => ph(store, tex, true))
        .replace(/\\\[([\s\S]+?)\\\]/g, (_, tex) => ph(store, tex, true))
        .replace(/\\\(([\s\S]+?)\\\)/g, (_, tex) => ph(store, tex, false));
    }
    return out;
  }).join('');
}
function ph(store, tex, display) {
  store.push({ tex: tex.trim(), display });
  return `@@MATH${store.length - 1}@@`;
}
function restoreMath(html, store) {
  return html.replace(/@@MATH(\d+)@@/g, (_, n) => {
    const m = store[+n];
    if (!m) return '';
    if (window.katex) {
      try {
        return window.katex.renderToString(m.tex, { displayMode: m.display, throwOnError: false, output: 'html' });
      } catch (e) { /* on tombe sur la version brute */ }
    }
    return `<span class="math-pending" data-display="${m.display ? 1 : 0}" data-tex="${esc(m.tex)}">${esc(m.tex)}</span>`;
  });
}

// Rendu synchrone : renvoie du HTML
export function md(src) {
  configure();
  if (!src) return '';
  const store = [];
  const protectedSrc = protectMath(String(src), store);
  let html = window.marked ? window.marked.parse(protectedSrc) : `<p>${esc(protectedSrc)}</p>`;
  if (store.length) html = restoreMath(html, store);
  return html;
}

const CALLOUTS = {
  retenir: { label: 'À retenir', icon: 'bookmark' },
  definition: { label: 'Définition', icon: 'book' },
  astuce: { label: 'Astuce', icon: 'bulb' },
  attention: { label: 'Attention', icon: 'alert' },
  exemple: { label: 'Exemple', icon: 'eye' },
  prof: { label: 'Dit en cours', icon: 'cap' },
  note: { label: 'Note', icon: 'info' },
  tip: { label: 'Astuce', icon: 'bulb' },
  important: { label: 'À retenir', icon: 'bookmark' },
  warning: { label: 'Attention', icon: 'alert' },
  caution: { label: 'Attention', icon: 'alert' },
};
const CALLOUT_CLASS = { tip: 'astuce', important: 'retenir', warning: 'attention', caution: 'attention', note: 'definition' };

function slugify(s) {
  return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'section';
}

// Post-traitement DOM : encadrés, ancres, boutons copier, maths, diagrammes
export async function enhance(root, { headings = false } = {}) {
  // Encadrés  > [!TYPE] Titre
  root.querySelectorAll('blockquote').forEach((bq) => {
    const first = bq.firstElementChild;
    if (!first || first.tagName !== 'P') return;
    const m = first.innerHTML.match(/^\s*\[!([A-Za-zÀ-ÿ]+)\][ \t]*([^\n]*)\n?/);
    if (!m) return;
    const raw = m[1].normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const def = CALLOUTS[raw] || CALLOUTS.note;
    const cls = CALLOUT_CLASS[raw] || (CALLOUTS[raw] ? raw : 'definition');
    first.innerHTML = first.innerHTML.slice(m[0].length);
    if (!first.innerHTML.trim()) first.remove();
    const div = document.createElement('div');
    div.className = `callout callout-${cls}`;
    const title = m[2].trim();
    div.innerHTML = `<div class="callout-title">${icon(def.icon)}<span class="lbl">${def.label}</span>${title ? `<span class="ttl">${title}</span>` : ''}</div>`;
    while (bq.firstChild) div.appendChild(bq.firstChild);
    bq.replaceWith(div);
  });

  // Ancres sur les titres
  const toc = [];
  if (headings) {
    const used = new Set();
    root.querySelectorAll('h2, h3').forEach((h) => {
      let id = slugify(h.textContent);
      let k = 2;
      while (used.has(id)) id = `${slugify(h.textContent)}-${k++}`;
      used.add(id);
      h.id = id;
      toc.push({ id, text: h.textContent, level: h.tagName === 'H2' ? 2 : 3 });
    });
  }

  // Bouton « copier » sur les blocs de code
  root.querySelectorAll('pre > code').forEach((code) => {
    const pre = code.parentElement;
    if (pre.querySelector('.copy-btn')) return;
    const b = document.createElement('button');
    b.className = 'copy-btn';
    b.type = 'button';
    b.textContent = 'Copier';
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      navigator.clipboard?.writeText(code.textContent).then(() => toast('Code copié'));
    });
    pre.appendChild(b);
  });

  // Maths en attente (KaTeX chargé à la demande)
  const pending = root.querySelectorAll('.math-pending');
  if (pending.length) {
    try {
      loadCss(KATEX_CSS);
      await loadScript(KATEX_JS);
      pending.forEach((el) => {
        try {
          el.outerHTML = window.katex.renderToString(el.dataset.tex, { displayMode: el.dataset.display === '1', throwOnError: false, output: 'html' });
        } catch (e) { /* laissé brut */ }
      });
    } catch (e) { /* hors ligne : formule brute */ }
  }

  // Diagrammes Mermaid (chargé à la demande)
  const diagrams = Array.from(root.querySelectorAll('.mermaid'));
  if (diagrams.length) renderMermaid(diagrams);

  return toc;
}

let mermaidTheme = null;
async function renderMermaid(nodes) {
  try {
    await loadScript(MERMAID_SRC);
  } catch (e) {
    nodes.forEach((n) => { n.innerHTML = `<pre>${esc(n.dataset.src)}</pre>`; n.setAttribute('data-processed', '1'); });
    return;
  }
  const theme = isDark() ? 'dark' : 'default';
  if (mermaidTheme !== theme) {
    window.mermaid.initialize({
      startOnLoad: false,
      theme,
      securityLevel: 'loose',
      fontFamily: 'Inter, system-ui, sans-serif',
      flowchart: { htmlLabels: true, useMaxWidth: true },
      er: { useMaxWidth: true },
      class: { useMaxWidth: true },
    });
    mermaidTheme = theme;
  }
  for (const n of nodes) {
    if (!n.isConnected) continue;
    n.removeAttribute('data-processed');
    n.textContent = n.dataset.src;
    try {
      await window.mermaid.run({ nodes: [n] });
    } catch (e) {
      n.innerHTML = `<pre style="text-align:left">${esc(n.dataset.src)}</pre><small class="muted">Diagramme non affichable</small>`;
      n.setAttribute('data-processed', '1');
    }
  }
}

// Re-rendu des diagrammes après un changement de thème
export function rerenderDiagrams() {
  const nodes = Array.from(document.querySelectorAll('.mermaid[data-src]'));
  if (nodes.length) renderMermaid(nodes);
}
