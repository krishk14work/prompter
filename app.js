/* Prompter — TheHowBr's private teleprompter.
   Offline PWA. Scripts, settings and recordings never leave the phone. */
'use strict';
const APP_VERSION = '1.1.0';

/* ================================================================ utilities */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const smooth = x => x * x * (3 - 2 * x);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
function fmtTime(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0');
}
const fmtSize = b => b >= 1e9 ? (b / 1e9).toFixed(2) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const stamp = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
const safeName = s => (s || 'Untitled').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const firstLine = t => ((t || '').slice(0, 4000).split('\n').map(l => l.replace(/^#+\s*/, '').trim()).find(Boolean) || '').slice(0, 70);
const cleanText = t => (t || '').replace(/\r\n?/g, '\n').replace(/ /g, ' ').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
const normTitle = t => (t || '').toLowerCase().replace(/\s+/g, ' ').trim();
const isTouch = matchMedia('(pointer: coarse)').matches;

/* ------------------------------------------------------------------ icons */
const ICONS = {
  back: '<path d="M15 5l-7 7 7 7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  play: '<path class="fill" d="M8 5.6v12.8a1 1 0 0 0 1.53.85l10.1-6.4a1 1 0 0 0 0-1.7L9.53 4.75A1 1 0 0 0 8 5.6z"/>',
  pause: '<rect class="fill" x="6.5" y="5" width="4" height="14" rx="1.2"/><rect class="fill" x="13.5" y="5" width="4" height="14" rx="1.2"/>',
  prev: '<path class="fill" d="M17.5 6.6v10.8a.9.9 0 0 1-1.4.74L8.6 12.74a.9.9 0 0 1 0-1.48l7.5-5.4a.9.9 0 0 1 1.4.74z"/><path d="M6.5 6v12"/>',
  next: '<path class="fill" d="M6.5 6.6v10.8a.9.9 0 0 0 1.4.74l7.5-5.4a.9.9 0 0 0 0-1.48l-7.5-5.4a.9.9 0 0 0-1.4.74z"/><path d="M17.5 6v12"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
  mirror: '<path d="M12 3.5v17" stroke-dasharray="2 2.6"/><path d="M9 7.5L4.5 12 9 16.5zM15 7.5l4.5 4.5-4.5 4.5z"/>',
  camera: '<path d="M3 8.6A2.6 2.6 0 0 1 5.6 6h1.6l1.5-2h6.6l1.5 2h1.6A2.6 2.6 0 0 1 21 8.6v8A2.4 2.4 0 0 1 18.6 19H5.4A2.4 2.4 0 0 1 3 16.6z"/><circle cx="12" cy="12.4" r="3.6"/>',
  mic: '<rect x="9" y="3" width="6" height="11.5" rx="3"/><path d="M5.5 11.2a6.5 6.5 0 0 0 13 0M12 17.8V21"/>',
  rec: '<circle cx="12" cy="12" r="8.6"/><circle class="rec-c" cx="12" cy="12" r="5.2"/>',
  stop: '<circle cx="12" cy="12" r="8.6"/><rect class="rec-c" x="8.4" y="8.4" width="7.2" height="7.2" rx="1.4"/>',
  textsm: '<path d="M3.5 18.5L8 7l4.5 11.5M5.3 14.4h5.4M15.5 12.5h5"/>',
  textlg: '<path d="M3 19.5L8.2 5.5l5.2 14M5 15h6.4M15 12h6M18 9v6"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7.5 5v14M16.5 5v14M3 9.7h4.5M3 14.3h4.5M16.5 9.7H21M16.5 14.3H21"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  upload: '<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
  download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
  share: '<path d="M12 3v12M8 7l4-4 4 4M7 10H6a1.5 1.5 0 0 0-1.5 1.5v7A2.5 2.5 0 0 0 7 21h10a2.5 2.5 0 0 0 2.5-2.5v-7A1.5 1.5 0 0 0 18 10h-1"/>',
  more: '<circle class="fill" cx="12" cy="5.5" r="1.7"/><circle class="fill" cx="12" cy="12" r="1.7"/><circle class="fill" cx="12" cy="18.5" r="1.7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  cursor: '<path d="M9 4h1.5A1.5 1.5 0 0 1 12 5.5v13a1.5 1.5 0 0 1-1.5 1.5H9M15 4h-1.5A1.5 1.5 0 0 0 12 5.5M15 20h-1.5a1.5 1.5 0 0 1-1.5-1.5M10 12h4"/>',
  restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4.5H9"/>',
  paste: '<rect x="5.5" y="4.5" width="13" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 17.5h3"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  backup: '<path d="M4.5 8.5h15V19a2 2 0 0 1-2 2h-11a2 2 0 0 1-2-2zM3 4h18v4.5H3zM10 12.5h4"/>',
  audio: '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.8M12 17.2v.1"/>',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
function hydrateIcons(root = document) {
  for (const el of root.querySelectorAll('[data-icon]')) {
    if (el.dataset.iconDone) continue;
    el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));
    el.dataset.iconDone = '1';
  }
}
function setIcon(el, name) {
  if (!el) return;
  const old = el.querySelector('svg.ic');
  if (old) old.outerHTML = icon(name); else el.insertAdjacentHTML('afterbegin', icon(name));
  el.dataset.icon = name; el.dataset.iconDone = '1';
}

/* ------------------------------------------------------------------ storage */
const DB = (() => {
  let dbp = null, broken = false;
  const mem = { scripts: new Map(), takes: new Map() };
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no indexedDB'));
      const r = indexedDB.open('prompter', 1);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('scripts')) d.createObjectStore('scripts', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('takes')) d.createObjectStore('takes', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('blocked'));
    }).catch(e => { broken = true; console.warn('IndexedDB unavailable, using memory', e); return null; });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const d = await open();
    if (!d) return fn(null, mem[store]);
    return new Promise((res, rej) => {
      const t = d.transaction(store, mode), st = t.objectStore(store);
      const req = fn(st);
      t.oncomplete = () => res(req && typeof req === 'object' && 'result' in req ? req.result : undefined);
      t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  }
  return {
    get broken() { return broken; },
    all: s => tx(s, 'readonly', (st, m) => st ? st.getAll() : [...m.values()]),
    put: (s, v) => tx(s, 'readwrite', (st, m) => { st ? st.put(v) : m.set(v.id, v); }),
    putMany: (s, vs) => tx(s, 'readwrite', (st, m) => { for (const v of vs) st ? st.put(v) : m.set(v.id, v); }),
    del: (s, k) => tx(s, 'readwrite', (st, m) => { st ? st.delete(k) : m.delete(k); }),
  };
})();

/* ------------------------------------------------------------------ settings */
const DEFAULTS = {
  fontSize: 40, lineHeight: 1.45, paraGap: 0.5, margin: 6, letterSpacing: 0,
  fontFamily: 'sans', fontWeight: 600, align: 'left', uppercase: false,
  theme: 'night', fg: '#ffffff', bg: '#000000', accent: '#ffac4f', cue: '#76d7e6',
  wpm: 140, countdown: 3, rampUp: true, pauseAtCues: true, resume: true,
  voiceMode: 'off', voiceSens: 55, voiceLang: 'hi-IN',
  guideStyle: 'band', guidePos: 28, focusFade: true, fadeStrength: 60,
  mirrorX: false, mirrorY: false, windowHeight: 100, windowPos: 'top',
  tapAction: 'toggle', speedPill: true, hideControlsAfter: 2.5, showProgress: true,
  keepAwake: true, autoFullscreen: true, orientation: 'any',
  camMode: 'off', camFacing: 'user', camRes: '1080', camMirror: true, backdrop: 55,
  recKind: 'video', audioProcessing: false,
  editorFont: 18, libSort: 'recent',
};
const S = Object.assign({}, DEFAULTS, (() => { try { return JSON.parse(localStorage.getItem('tp.settings') || '{}'); } catch { return {}; } })());
for (const k of Object.keys(S)) if (!(k in DEFAULTS)) delete S[k];
const saveSettings = debounce(() => { try { localStorage.setItem('tp.settings', JSON.stringify(S)); } catch { /* private mode */ } }, 250);

const THEMES = [
  { id: 'night', name: 'Night', sub: 'White on black', fg: '#ffffff', bg: '#000000', accent: '#ffac4f', cue: '#76d7e6' },
  { id: 'studio', name: 'Studio', sub: 'Warm on black', fg: '#ffe6c2', bg: '#060606', accent: '#ffac4f', cue: '#cebae6' },
  { id: 'yellow', name: 'Yellow', sub: 'Yellow on black', fg: '#ffd84d', bg: '#000000', accent: '#ffffff', cue: '#76d7e6' },
  { id: 'navy', name: 'Navy', sub: 'Paper on navy', fg: '#f4eee4', bg: '#1f2942', accent: '#eea95b', cue: '#76d7e6' },
  { id: 'paper', name: 'Paper', sub: 'Navy on cream', fg: '#2e3b5b', bg: '#f4eee4', accent: '#ad3b43', cue: '#245a62' },
  { id: 'day', name: 'Daylight', sub: 'Black on white', fg: '#000000', bg: '#ffffff', accent: '#ad3b43', cue: '#245a62' },
];
const FONTS = {
  sans: 'system-ui,-apple-system,"Segoe UI",Roboto,"Noto Sans","Noto Sans Devanagari",sans-serif',
  serif: '"Noto Serif","Noto Serif Devanagari",Georgia,"Times New Roman",serif',
  condensed: '"Roboto Condensed","sans-serif-condensed","Arial Narrow","Noto Sans Devanagari",sans-serif',
  rounded: 'ui-rounded,"SF Pro Rounded",Nunito,"Noto Sans Devanagari",system-ui,sans-serif',
  mono: 'ui-monospace,"Roboto Mono",SFMono-Regular,Menlo,Consolas,"Noto Sans Devanagari",monospace',
};
const LANGS = [
  ['hi-IN', 'Hindi / Hinglish (India)'], ['en-IN', 'English (India)'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'],
  ['bn-IN', 'Bengali'], ['mr-IN', 'Marathi'], ['gu-IN', 'Gujarati'], ['pa-IN', 'Punjabi'], ['ta-IN', 'Tamil'], ['te-IN', 'Telugu'],
  ['kn-IN', 'Kannada'], ['ml-IN', 'Malayalam'], ['ur-IN', 'Urdu'], ['es-ES', 'Spanish'], ['fr-FR', 'French'], ['de-DE', 'German'],
  ['pt-BR', 'Portuguese (Brazil)'], ['it-IT', 'Italian'], ['ar-SA', 'Arabic'], ['ru-RU', 'Russian'],
];
const HUES = ['#ffac4f', '#e64550', '#76d7e6', '#cebae6'];

/* ------------------------------------------------------------------ toasts */
function toast(msg, o = {}) {
  const el = document.createElement('div');
  el.className = 'toast' + (o.bad ? ' bad' : '');
  el.innerHTML = `<span>${esc(msg)}</span>` + (o.action ? `<button>${esc(o.action)}</button>` : '');
  if (o.action) el.querySelector('button').onclick = () => { el.remove(); o.onAction && o.onAction(); };
  $('#toasts').append(el);
  const all = $$('#toasts .toast'); if (all.length > 3) all[0].remove();
  setTimeout(() => el.remove(), o.ms || (o.action ? 6500 : 2800));
}
let flashT = 0;
function flash(msg) {
  const f = $('#flash'); f.textContent = msg; f.hidden = false;
  clearTimeout(flashT); flashT = setTimeout(() => { f.hidden = true; }, 1200);
}

/* ------------------------------------------------------------------ navigation (Android back button aware) */
const layers = [];
const popWaiters = [];
function pushLayer(name, onClose) { layers.push({ name, onClose }); history.pushState({ tp: layers.length }, ''); }
function back() {
  return new Promise(res => { if (!layers.length) return res(); popWaiters.push(res); history.back(); });
}
addEventListener('popstate', () => {
  const l = layers.pop();
  if (l) try { l.onClose(); } catch (e) { console.error(e); }
  const w = popWaiters.shift(); w && w();
});
let curView = 'library';
function show(view) { for (const v of $$('.view')) v.classList.toggle('active', v.id === 'v-' + view); curView = view; }
function openView(name, onClose) {
  const prev = curView; show(name);
  pushLayer(name, () => { onClose && onClose(); show(prev); });
}
const topLayer = () => layers[layers.length - 1]?.name;

/* ------------------------------------------------------------------ bottom sheet */
function openSheet(title, build, opts = {}) {
  const sh = $('#sheet'), body = $('#sheet-body');
  $('#sheet-title').textContent = title;
  body.onclick = null; body.innerHTML = ''; body.scrollTop = 0;
  build(body); hydrateIcons(body);
  sh.classList.toggle('compact', !!opts.compact);
  sh.hidden = false; $('#scrim').hidden = false;
  pushLayer('sheet', () => { sh.hidden = true; $('#scrim').hidden = true; body.innerHTML = ''; opts.onClose && opts.onClose(); });
}
const closeSheet = () => topLayer() === 'sheet' ? back() : Promise.resolve();
async function confirmBox(title, text, okLabel = 'OK', danger = false) {
  await closeSheet();
  return new Promise(res => {
    let yes = false;
    openSheet(title, b => {
      b.innerHTML = `<p class="para">${esc(text)}</p><div class="cols"><button class="btn" data-k="no">Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-k="yes">${esc(okLabel)}</button></div>`;
      b.querySelector('[data-k=no]').onclick = () => closeSheet();
      b.querySelector('[data-k=yes]').onclick = () => { yes = true; closeSheet(); };
    }, { compact: true, onClose: () => res(yes) });
  });
}

/* ================================================================ scripts */
let scripts = [];
let takes = [];

/* One reading of the script markup, shared by the word counter and the prompter, so word N is the same
   word in the library, in the editor ("From cursor") and on the prompter. */
const HEAD_RE = /^#{1,6}\s*(.*)$/, CUE_RE = /\[([^\]\n]{1,60})\]/g;
const STOP_CUE = /^(pause|stop|wait|hold|beat|breath|break|ruk)/i;
function headingOf(line) {
  const m = HEAD_RE.exec(line), h = m && m[1].replace(/\*/g, '').trim();
  return h && h.replace(/#/g, '').trim() ? h : null;
}
function emParts(line) {
  const l = line.replace(/\*{2,}/g, '*'), parts = l.split('*');
  return parts.length >= 3 && parts.length % 2 === 1 ? parts : [l];
}
/* one line -> word and cue tokens; sp = a space came before it, so "*word*," stays glued as typed */
function lineTokens(line) {
  const segs = emParts(line), out = [];
  let sp = false;
  const words = (s, em) => {
    for (const t of s.split(/(\s+)/)) {
      if (!t) continue;
      if (/^\s/.test(t)) sp = true; else { out.push({ w: t, em, sp }); sp = false; }
    }
  };
  segs.forEach((seg, i) => {
    const em = segs.length > 1 && i % 2 === 1;
    let last = 0, m;
    CUE_RE.lastIndex = 0;
    while ((m = CUE_RE.exec(seg))) {
      words(seg.slice(last, m.index), em);
      const c = m[1].trim();
      out.push({ cue: c, stop: STOP_CUE.test(c), sp }); sp = false;
      last = CUE_RE.lastIndex;
    }
    words(seg.slice(last), em);
  });
  return out;
}
function wordsIn(text) {
  let n = 0;
  for (const raw of (text || '').split('\n')) {
    const line = raw.trim();
    if (!line || headingOf(line) != null) continue;
    for (const seg of emParts(line)) { const m = seg.replace(CUE_RE, ' ').match(/\S+/g); if (m) n += m.length; }
  }
  return n;
}
function newScript(title = '', text = '') {
  const now = Date.now();
  return { id: uid(), title, text, created: now, updated: now, words: wordsIn(text), lastWord: 0 };
}
async function saveScript(s, touch = true) {
  if (touch) s.updated = Date.now();
  s.words = wordsIn(s.text);
  if (!scripts.includes(s)) scripts.push(s);
  await DB.put('scripts', s);
}
async function addScripts(list, replaceSame = true) {
  const now = Date.now();
  const byTitle = new Map(scripts.map(s => [normTitle(s.title), s]));
  const touched = []; let added = 0, updated = 0;
  list.forEach((it, i) => {
    const t = now - i;
    const title = (it.title || firstLine(it.text) || 'Untitled').trim();
    const ex = replaceSame ? byTitle.get(normTitle(title)) : null;
    if (ex) {
      if (ex.text !== it.text) { ex.text = it.text; ex.words = wordsIn(it.text); ex.lastWord = 0; updated++; }
      ex.updated = t; touched.push(ex);
    } else {
      const s = { id: uid(), title, text: it.text, created: t, updated: t, words: wordsIn(it.text), lastWord: 0 };
      scripts.push(s); touched.push(s); added++;
      byTitle.set(normTitle(title), s);
    }
  });
  await DB.putMany('scripts', touched);
  navigator.storage?.persist?.().catch(() => {});
  renderLibrary();
  const bits = [];
  if (added) bits.push(`${added} script${added > 1 ? 's' : ''} added`);
  if (updated) bits.push(`${updated} updated`);
  const same = touched.length - added - updated;
  if (same) bits.push(`${same} unchanged`);
  toast(bits.join(' · ') || 'Nothing to import');
  return touched;
}

/* ------------------------------------------------------------------ library view */
function previewOf(text) {
  return ((text || '').slice(0, 20000).split('\n').find(l => l.trim() && !/^\s*#/.test(l)) || '').replace(/\[[^\]]*\]|\*/g, '').trim().slice(0, 120);
}
function hueOf(id) { let h = 0; for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0; return HUES[h % HUES.length]; }
function renderLibrary() {
  const ul = $('#script-list');
  const q = $('#search').value.trim().toLowerCase();
  let list = scripts.filter(s => !q || (s.title || '').toLowerCase().includes(q) || (s.text || '').toLowerCase().includes(q));
  if (S.libSort === 'name') list.sort((a, b) => (a.title || '').localeCompare(b.title || '', undefined, { numeric: true, sensitivity: 'base' }));
  else if (S.libSort === 'length') list.sort((a, b) => (b.words || 0) - (a.words || 0));
  else list.sort((a, b) => b.updated - a.updated);
  $('#empty').hidden = scripts.length > 0;
  ul.hidden = scripts.length === 0;
  if (q && !list.length) { ul.innerHTML = `<li class="empty-q">No script matches “${esc(q)}”.</li>`; return; }
  ul.innerHTML = list.map(s => {
    const pct = s.lastWord > 3 && s.words ? Math.round(s.lastWord / s.words * 100) : 0;
    return `<li class="item" style="--hue:${hueOf(s.id)}" data-id="${s.id}">
      <button class="item-main" data-a="open">
        <div class="item-title">${esc(s.title || 'Untitled')}</div>
        <div class="item-prev">${esc(previewOf(s.text)) || '<i>Empty</i>'}</div>
        <div class="item-meta"><span><b>${(s.words || 0).toLocaleString()}</b> words</span><span>~${fmtTime((s.words || 0) / S.wpm * 60)} at ${S.wpm} wpm</span>${pct && pct < 98 ? `<span>stopped at ${pct}%</span>` : ''}</div>
      </button>
      <div class="item-side">
        <button class="ibtn play-mini" data-a="play" data-icon="play" aria-label="Prompt"></button>
        <button class="ibtn" data-a="more" data-icon="more" aria-label="More"></button>
      </div></li>`;
  }).join('');
  hydrateIcons(ul);
}
function renderTakesBadge() {
  const n = takes.filter(t => !t.saved).length;
  const b = $('#takes-count'); b.hidden = !n; b.textContent = n;
}
function scriptMenu(s) {
  openSheet(s.title || 'Untitled', b => {
    b.innerHTML = `<div class="menu">
      <button data-k="play"><span class="ic-wrap">${icon('play')}</span>Prompt</button>
      <button data-k="edit"><span class="ic-wrap">${icon('edit')}</span>Edit</button>
      <button data-k="dup"><span class="ic-wrap">${icon('copy')}</span>Duplicate</button>
      <button data-k="share"><span class="ic-wrap">${icon('share')}</span>Share text</button>
      <button data-k="del" class="danger"><span class="ic-wrap">${icon('trash')}</span>Delete</button></div>`;
    b.onclick = async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      await closeSheet();
      if (k === 'play') openPrompter(s);
      if (k === 'edit') openEditor(s);
      if (k === 'dup') { const c = newScript(s.title + ' (copy)', s.text); await saveScript(c); renderLibrary(); toast('Duplicated'); }
      if (k === 'share') shareText(s);
      if (k === 'del') deleteScript(s);
    };
  }, { compact: true });
}
async function shareText(s) {
  if (navigator.share) { try { await navigator.share({ title: s.title, text: s.text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(s.text); toast('Copied to clipboard'); } catch { toast('Could not share', { bad: true }); }
}
async function deleteScript(s) {
  scripts = scripts.filter(x => x !== s);
  await DB.del('scripts', s.id);
  renderLibrary();
  toast(`Deleted “${(s.title || 'Untitled').slice(0, 40)}”`, { action: 'Undo', onAction: async () => { scripts.push(s); await DB.put('scripts', s); renderLibrary(); } });
}

/* ------------------------------------------------------------------ editor */
let edScript = null;
const edText = $('#ed-text'), edTitle = $('#ed-title');
function openEditor(s, focus = false) {
  edScript = s;
  edTitle.value = s.title || '';
  edText.value = s.text || '';
  edText.style.setProperty('--ed-fs', S.editorFont + 'px');
  edBig();
  edStats();
  openView('editor', () => {
    flushEditor();
    if (edScript && !edScript.text.trim() && !edScript.title.trim() && scripts.includes(edScript)) { scripts = scripts.filter(x => x !== edScript); DB.del('scripts', edScript.id); }
    edScript = null; renderLibrary();
  });
  edText.scrollTop = 0;
  if (focus) setTimeout(() => edText.focus(), 60);
}
function flushEditor() {
  const s = edScript; if (!s) return;
  const t = edTitle.value.trim(), x = edText.value;
  if (t === (s.title || '') && x === (s.text || '') && scripts.includes(s)) return;
  if (!t && !x.trim()) return;
  s.title = t || firstLine(x) || 'Untitled';
  s.text = x;
  saveScript(s).catch(e => toast('Could not save: ' + e.message, { bad: true }));
}
const edSave = debounce(flushEditor, 600);
const edStatsLater = debounce(() => edStats(), 400);
/* a book-length text: no spell-check (it re-reads the whole box) and the word count waits for a pause */
function edBig() { const big = edText.value.length > 60000; if (edText.spellcheck === big) edText.spellcheck = !big; return big; }
function edStats() {
  const w = wordsIn(edText.value);
  $('#ed-stats').innerHTML = `<b>${w.toLocaleString()}</b> words<br>~${fmtTime(w / S.wpm * 60)} at ${S.wpm} wpm`;
}
function wordIndexAtCursor() { return wordsIn(edText.value.slice(0, edText.selectionStart || 0)); }
function editorMenu() {
  const s = edScript;
  openSheet('Script', b => {
    b.innerHTML = `<div class="menu">
      <button data-k="bigger"><span class="ic-wrap">${icon('textlg')}</span>Bigger editor text</button>
      <button data-k="smaller"><span class="ic-wrap">${icon('textsm')}</span>Smaller editor text</button>
      <button data-k="share"><span class="ic-wrap">${icon('share')}</span>Share text</button>
      <button data-k="dup"><span class="ic-wrap">${icon('copy')}</span>Duplicate</button>
      <button data-k="help"><span class="ic-wrap">${icon('help')}</span>Formatting help</button>
      <button data-k="del" class="danger"><span class="ic-wrap">${icon('trash')}</span>Delete script</button></div>`;
    b.onclick = async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      if (k === 'bigger' || k === 'smaller') { S.editorFont = clamp(S.editorFont + (k === 'bigger' ? 2 : -2), 12, 40); saveSettings(); edText.style.setProperty('--ed-fs', S.editorFont + 'px'); return; }
      await closeSheet();
      flushEditor();
      if (k === 'share') shareText(s);
      if (k === 'dup') { const c = newScript(s.title + ' (copy)', s.text); await saveScript(c); toast('Duplicated'); }
      if (k === 'help') openHelp();
      if (k === 'del') { await back(); if (scripts.includes(s)) deleteScript(s); }
    };
  }, { compact: true });
}

/* ================================================================ prompter */
const pv = $('#v-prompter'), textEl = $('#text'), clipEl = $('#clip'), winEl = $('#win'), guideEl = $('#guide'), stage = $('#stage');
const scrub = $('#scrub'), speedIn = $('#speed');
const P = {
  s: null, open: false, n: 0, norms: [], chunks: [], mounted: new Set(), base: 0, gen: 0, bg: 0,
  pos: 0, endPos: 1, lineH: 1, pxw: 10, pxwT: 10, guideY: 0, clipH: 0,
  playing: false, counting: false, ended: false, ramp: 0, gate: 1, inertia: 0, drag: null, tween: null,
  raf: 0, lastT: 0, lastUi: 0, elapsed: 0, hudT: 0, cdToken: 0, followTarget: null, dirty: true,
  pinchF: 0, pinchRaf: 0, rep: 0, scrubbing: false,
};
const LAYOUT_KEYS = new Set(['fontSize', 'lineHeight', 'paraGap', 'margin', 'letterSpacing', 'fontFamily', 'fontWeight', 'align', 'uppercase', 'windowHeight', 'windowPos']);

/* LONG SCRIPTS (100,000 words and more). The text is cut into chunks of about 150 words and only the
   chunks around the reading line are in the page, so a book-length script opens, scrolls and resizes like
   a short one. Every chunk is measured once per layout - the ones on screen at once, the rest in idle
   time - and until then its height is an estimate. When a measurement replaces an estimate, stable()
   keeps everything on screen exactly where it was. Positions (P.pos, tops) are pixels from the top of
   the script; the page itself only ever holds small numbers (P.base), so nothing loses precision. */
const CHUNK_WORDS = 150, PIECE_MIN = 200, PIECE_MAX = 400;
const SENT_END = /[.!?।॥…]["'”’)\]]*$/;

function norm(w) {
  return w.normalize('NFC').toLowerCase().replace(/़/g, '').replace(/ँ/g, 'ं').replace(/[^\p{L}\p{M}\p{N}]+/gu, '');
}
const newChunk = (i, w0) => ({ i, html: '', w0, nw: 0, nb: 0, est: 0, h: 0, top: 0, m: -1, el: null, elY: null, wEls: null, wt: new Float32Array(0), bt: [], ct: [], last: 0 });
function buildText(src) {
  const norms = [], blocks = [];
  const html = toks => toks.map(t => (t.sp ? ' ' : '') + (t.cue != null
    ? `<span class="cue${t.stop ? ' stop' : ''}">${esc(t.cue.toUpperCase())}</span>`
    : `<span class="w${t.em ? ' em' : ''}">${esc(t.w)}</span>`)).join('');
  let blank = 0;
  for (const raw of (src || '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) { if (++blank === 1 && blocks.length) blocks.push({ html: '<p class="gap"></p>', nw: 0 }); continue; }
    blank = 0;
    const head = headingOf(line);
    if (head != null) { blocks.push({ html: `<h3 data-para>${esc(head)}</h3>`, nw: 0, head: true }); continue; }
    // a paragraph over PIECE_MAX words (pasted text with no line breaks) is broken after a sentence
    const toks = lineTokens(line);
    let piece = [], nw = 0;
    const flush = more => { if (piece.length) blocks.push({ html: `<p data-para${more ? ' class="cont"' : ''}>${html(piece)}</p>`, nw }); piece = []; nw = 0; };
    toks.forEach((t, i) => {
      piece.push(t);
      if (t.w == null) return;
      norms.push(norm(t.w)); nw++;
      if (i < toks.length - 1 && (nw >= PIECE_MAX || (nw >= PIECE_MIN && SENT_END.test(t.w)))) flush(true);
    });
    flush(false);
  }
  const chunks = [];
  let c = null, w = 0;
  for (const b of blocks) {
    // never start a chunk on a heading: its top margin must merge with the block above, as on one page
    if (!c || (c.nw >= CHUNK_WORDS && !b.head)) chunks.push(c = newChunk(chunks.length, w));
    c.html += b.html; c.nw += b.nw; c.nb++; w += b.nw;
  }
  if (!chunks.length) chunks.push(newChunk(0, 0));
  return { chunks, norms };
}

function applyStyle() {
  const st = pv.style;
  st.setProperty('--p-fg', S.fg); st.setProperty('--p-bg', S.bg);
  st.setProperty('--p-accent', S.accent); st.setProperty('--p-cue', S.cue);
  st.setProperty('--p-fs', S.fontSize + 'px'); st.setProperty('--p-lh', S.lineHeight);
  st.setProperty('--p-ff', FONTS[S.fontFamily] || FONTS.sans); st.setProperty('--p-fw', S.fontWeight);
  st.setProperty('--p-ls', S.letterSpacing + 'em'); st.setProperty('--p-margin', S.margin + '%');
  st.setProperty('--p-pgap', (S.paraGap * S.lineHeight) + 'em'); st.setProperty('--p-backdrop', S.backdrop + '%');
  textEl.classList.toggle('caps', !!S.uppercase);
  textEl.classList.toggle('al-center', S.align === 'center');
  textEl.classList.toggle('al-justify', S.align === 'justify');
  guideEl.className = S.guideStyle;
  const h = S.windowHeight;
  winEl.style.height = h + '%';
  winEl.style.top = (S.windowPos === 'top' ? 0 : S.windowPos === 'center' ? (100 - h) / 2 : 100 - h) + '%';
  winEl.style.transform = (S.mirrorX || S.mirrorY) ? `scale(${S.mirrorX ? -1 : 1},${S.mirrorY ? -1 : 1})` : '';
  $('#pbar').hidden = !S.showProgress;
  $('[data-act=mirror]').classList.toggle('on', !!(S.mirrorX || S.mirrorY));
  $('[data-act=voice]').classList.toggle('on', S.voiceMode !== 'off');
  applyCamClass();
}
/* screen metrics for the current style; starts a new layout generation (every chunk is measured again) */
function screenMetrics() {
  P.clipH = clipEl.clientHeight || innerHeight;
  P.lineH = S.fontSize * S.lineHeight;
  pv.style.setProperty('--p-lineh', P.lineH + 'px');
  P.guideY = Math.round(P.clipH * S.guidePos / 100);
  guideEl.style.top = P.guideY + 'px';
  updateMask();
}
function metrics() {
  screenMetrics();
  P.gen++;
  // first guess until a chunk is measured: an average word is about 3.4 em wide with its space
  const width = Math.max(60, (textEl.clientWidth || innerWidth) * (1 - S.margin / 50));
  P.pxwT = Math.max(1, P.lineH * S.fontSize * (3.4 + S.letterSpacing * 6) / width);
  estimate();
  P.dirty = true;
}
const H = c => c.m === P.gen ? c.h : c.est;
/* heights -> tops, the scroll speed (px per word) and the end; unmeasured chunks get the measured average */
function estimate() {
  const C = P.chunks; if (!C.length) return;
  let h = 0, w = 0;
  for (const c of C) if (c.m === P.gen && c.nw) { h += c.h; w += c.nw; }
  if (w) P.pxwT = h / w;
  let t = 0;
  for (const c of C) {
    if (c.m !== P.gen) c.est = c.nw ? c.nw * P.pxwT : c.nb * P.lineH;
    c.top = t; t += H(c);
  }
  const z = C[C.length - 1];
  P.endPos = Math.max(1, z.m === P.gen ? z.top + z.last + P.lineH * 0.6 : z.top + Math.max(0, z.est - P.lineH * 0.4));
}
/* run fn (which changes chunk heights) and keep every position that is on screen where it was */
function stable(fn) {
  const C = P.chunks;
  const rel = v => { if (v == null) return null; const k = chunkAt(v); return [k, v - C[k].top]; };
  const at = r => r && C[r[0]].top + r[1];
  const p = rel(P.pos), tw = P.tween && [rel(P.tween.from), rel(P.tween.to)], ft = rel(P.followTarget), dr = P.drag && rel(P.drag.pos0);
  fn(); estimate();
  P.pos = at(p);
  if (tw) { P.tween.from = at(tw[0]); P.tween.to = at(tw[1]); }
  if (ft) P.followTarget = at(ft);
  if (dr) P.drag.pos0 = at(dr);
  P.dirty = true;
}
function mount(c) {
  const el = document.createElement('div');
  el.className = 'chunk'; el.innerHTML = c.html;
  c.el = el; c.elY = null; c.wEls = null;
  textEl.append(el); P.mounted.add(c);
}
function unmount(c) {
  if (!c.el) return;
  if (Follow.hit && c.el.contains(Follow.hit)) Follow.hit = null;
  c.el.remove(); c.el = null; c.wEls = null; P.mounted.delete(c);
}
function measureChunk(k) {
  const c = P.chunks[k];
  if (!c || c.m === P.gen) return;
  if (!c.el) mount(c);
  stable(() => {
    const el = c.el, ws = el.getElementsByClassName('w'), n = ws.length;
    c.h = el.getBoundingClientRect().height;
    const lead = n ? (P.lineH - ws[0].offsetHeight) / 2 : 0;
    c.wt = new Float32Array(n);
    for (let i = 0; i < n; i++) c.wt[i] = ws[i].offsetTop - lead;
    c.bt = [...el.querySelectorAll('[data-para]')].map(e => e.offsetTop);
    c.ct = [...el.querySelectorAll('.cue.stop')].map(e => e.offsetTop - lead);
    c.last = Math.max(n ? c.wt[n - 1] : 0, c.bt.length ? c.bt[c.bt.length - 1] : 0);
    c.m = P.gen;
  });
}
function chunkAt(v) {
  const C = P.chunks; let lo = 0, hi = C.length - 1, ans = 0;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (C[m].top <= v) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans;
}
function chunkOfWord(i) {
  const C = P.chunks; let lo = 0, hi = C.length - 1, ans = 0;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (C[m].w0 <= i) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans;
}
/* reading-line position of word i (measures its chunk if needed) */
function topOfWord(i) {
  if (!P.n) return 0;
  i = clamp(i, 0, P.n - 1);
  const k = chunkOfWord(i); measureChunk(k);
  const c = P.chunks[k];
  return c.top + (c.wt[i - c.w0] ?? 0);
}
/* index of the word on the line at pos */
function wordAt(pos) {
  if (!P.n) return 0;
  const C = P.chunks; let k = chunkAt(pos);
  while (k > 0 && !C[k].nw) k--;
  const c = C[k]; if (!c.nw) return 0;
  const rel = pos - c.top;
  if (c.m !== P.gen) return clamp(c.w0 + Math.floor(rel / Math.max(1, H(c)) * c.nw), c.w0, c.w0 + c.nw - 1);
  const t = c.wt; let lo = 0, hi = t.length - 1, ans = -1;
  while (lo <= hi) { const m = (lo + hi) >> 1; if (t[m] <= rel + 1) { ans = m; lo = m + 1; } else hi = m - 1; }
  return ans < 0 ? Math.max(0, c.w0 - 1) : c.w0 + ans;
}
function wordEl(i) {
  const c = P.chunks[chunkOfWord(i)];
  if (!c || !c.el) return null;
  c.wEls ||= [...c.el.getElementsByClassName('w')];
  return c.wEls[i - c.w0] || null;
}
/* the first stop cue crossed when moving from a to b, or null */
function cueBetween(a, b) {
  const C = P.chunks;
  for (let k = chunkAt(a); k < C.length && C[k].top <= b; k++) {
    const c = C[k]; if (c.m !== P.gen) continue;
    for (const y of c.ct) { const t = c.top + y; if (a < t && b >= t) return t; }
  }
  return null;
}
/* the chunks around the reading line go into the page (measured first); far ones come out */
function syncWindow() {
  const C = P.chunks; if (!C.length) return;
  let a = 0, b = 0;
  for (let guard = 0; guard < 80; guard++) {
    const v = P.pos - P.guideY;
    a = chunkAt(v - P.clipH * 0.6); b = chunkAt(v + P.clipH * 1.6);
    const k0 = chunkAt(P.pos);
    let k = C[k0].m !== P.gen ? k0 : -1;
    for (let j = k0 + 1; j <= b && k < 0; j++) if (C[j].m !== P.gen) k = j;
    for (let j = k0 - 1; j >= a && k < 0; j--) if (C[j].m !== P.gen) k = j;
    if (k < 0) break;
    measureChunk(k);
  }
  for (let k = a; k <= b; k++) if (!C[k].el) mount(C[k]);
  for (const c of [...P.mounted]) if (c.i < a - 1 || c.i > b + 1) unmount(c);
}
function place() {
  if (Math.abs(P.pos - P.base) > 100000) P.base = Math.round(P.pos);
  for (const c of P.mounted) {
    const y = c.top - P.base;
    if (c.elY !== y) { c.el.style.top = y.toFixed(2) + 'px'; c.elY = y; }
  }
  textEl.style.transform = `translate3d(0,${(P.guideY - P.pos + P.base).toFixed(2)}px,0)`;
}
function apply() { syncWindow(); place(); P.dirty = false; }

/* measure the rest of the script in idle time: ahead of the reading line first, then behind it */
function nextUnmeasured() {
  const C = P.chunks, k0 = chunkAt(P.pos);
  for (let k = k0; k < C.length; k++) if (C[k].m !== P.gen) return k;
  for (let k = k0 - 1; k >= 0; k--) if (C[k].m !== P.gen) return k;
  return -1;
}
function bgSchedule() {
  if (P.bg || !P.open) return;
  P.bg = window.requestIdleCallback ? requestIdleCallback(bgRun, { timeout: 300 }) : setTimeout(bgRun, 40);
}
function bgStop() {
  if (!P.bg) return;
  if (window.cancelIdleCallback) cancelIdleCallback(P.bg); else clearTimeout(P.bg);
  P.bg = 0;
}
function bgRun(dl) {
  P.bg = 0;
  if (!P.open) return;
  const t0 = performance.now();
  const more = () => !P.playing && (dl && dl.timeRemaining ? dl.timeRemaining() > 3 : performance.now() - t0 < 10);
  do {
    const k = nextUnmeasured(); if (k < 0) return;
    const c = P.chunks[k], had = !!c.el;
    measureChunk(k);
    if (!had) unmount(c);
  } while (more());
  bgSchedule();
}

function updateMask() {
  if (!S.focusFade) { clipEl.classList.remove('fade'); return; }
  const a = (1 - S.fadeStrength / 100 * 0.85).toFixed(2), b = ((+a + 1) / 2).toFixed(2), g = P.guideY, L = P.lineH;
  clipEl.style.setProperty('--p-mask', `linear-gradient(to bottom,rgba(0,0,0,${a}) 0px,rgba(0,0,0,${a}) ${Math.max(0, g - L * 0.9).toFixed(0)}px,#000 ${Math.max(1, g - L * 0.05).toFixed(0)}px,#000 ${(g + L * 3.2).toFixed(0)}px,rgba(0,0,0,${b}) 100%)`);
  clipEl.classList.add('fade');
}
function relayout() {
  if (!P.open) return;
  const atStart = P.pos <= 0.5;
  let ai = 0, frac = 0;
  if (P.n && !atStart) { ai = wordAt(P.pos); const t = topOfWord(ai); frac = clamp((P.pos - t) / P.lineH, -1, 1); }
  const dragOff = P.drag ? P.drag.pos0 - P.pos : 0;
  P.tween = null; P.followTarget = null; P.inertia = 0;
  applyStyle(); metrics();
  P.pos = atStart || !P.n ? 0 : topOfWord(ai) + frac * P.lineH;
  syncWindow();
  P.pos = clamp(P.pos, 0, P.endPos); P.pxw = P.pxwT;
  if (P.drag) P.drag.pos0 = P.pos + dragOff;
  place(); P.dirty = false; updateUi(); bgSchedule();
}

function openPrompter(s, startWord = null) {
  if (P.open) return;
  P.s = s; P.open = true;
  Object.assign(P, { playing: false, counting: false, ended: false, elapsed: 0, inertia: 0, tween: null, followTarget: null, drag: null, ramp: 0, pos: 0, base: 0 });
  const { chunks, norms } = buildText(s.text);
  textEl.innerHTML = ''; P.mounted.clear();
  P.chunks = chunks; P.norms = norms; P.n = norms.length;
  $('#hud-title').textContent = s.title || 'Untitled';
  $('#end-card').hidden = true; $('#countdown').hidden = true;
  openView('prompter', closePrompter);
  applyStyle(); metrics();
  let w = startWord;
  if (w == null && S.resume && s.lastWord > 3 && s.lastWord < P.n - 3) {
    w = s.lastWord;
    toast(`Picked up where you stopped (${Math.round(w / P.n * 100)}%)`, { action: 'Start over', onAction: () => seek(0) });
  }
  P.pos = w && P.n ? Math.max(0, topOfWord(w)) : 0;
  syncWindow(); P.pxw = P.pxwT;
  place(); P.dirty = false; syncSpeedUi(); setPlayIcon(); showHud(); updateUi();
  if (S.autoFullscreen) enterFullscreen(); else lockOrientation();
  keepAwake(true);
  if (S.camMode !== 'off') startCamera().catch(camErr);
  if (S.voiceMode === 'level') startLevel();
  P.lastT = 0; cancelAnimationFrame(P.raf); P.raf = requestAnimationFrame(tick);
  bgSchedule();
  document.fonts?.ready?.then(() => { if (P.open) relayout(); });
}
function closePrompter() {
  cancelCountdown();
  if (P.playing) { P.playing = false; }
  savePos();
  P.open = false; cancelAnimationFrame(P.raf); bgStop();
  stopFollow();
  const finish = () => { Mic.levelOn = false; micStop(); stopCamera(); };
  if (Rec.mr) stopRecording().then(t => { finish(); if (t) toast(`Take ${t.n} saved in Recordings`, { action: 'Open', onAction: openTakes }); renderTakesBadge(); });
  else finish();
  keepAwake(false); exitFullscreen();
  try { screen.orientation?.unlock?.(); } catch { /* not supported */ }
  $('#speedpill').hidden = true; pv.classList.remove('hud-on');
  textEl.innerHTML = ''; P.mounted.clear(); P.chunks = []; P.norms = []; P.n = 0;
  renderLibrary();
}
function savePos(reset = false) {
  const s = P.s; if (!s || !P.n) return;
  const w = reset ? 0 : wordAt(P.pos);
  if (s.lastWord !== w) { s.lastWord = w; DB.put('scripts', s).catch(() => {}); }
}

/* ------------------------------------------------------------------ the loop */
function tick(t) {
  P.raf = requestAnimationFrame(tick);
  const dt = P.lastT ? Math.min(0.05, (t - P.lastT) / 1000) : 0;
  P.lastT = t;
  sampleMic(t, dt);
  if (P.tween) {
    const k = clamp((t - P.tween.t0) / P.tween.dur, 0, 1), e = 1 - Math.pow(1 - k, 3);
    P.pos = P.tween.from + (P.tween.to - P.tween.from) * e; P.dirty = true;
    if (k >= 1) P.tween = null;
  } else if (P.playing && !P.drag && dt) {
    if (S.voiceMode === 'follow' && Follow.on) {
      if (P.followTarget != null) {
        const d = P.followTarget - P.pos;
        if (Math.abs(d) > 0.3) { P.pos += d * Math.min(1, dt * 3.2); P.dirty = true; }
      }
    } else {
      P.ramp = S.rampUp ? Math.min(1, P.ramp + dt / 1.1) : 1;
      P.pxw += (P.pxwT - P.pxw) * Math.min(1, dt * 2);
      const want = (S.voiceMode === 'level' && Mic.levelOn) ? (Mic.speaking ? 1 : 0) : 1;
      P.gate += (want - P.gate) * Math.min(1, dt * (want > P.gate ? 7 : 3));
      const v = S.wpm / 60 * P.pxw * smooth(P.ramp) * P.gate;
      if (v > 0.05) {
        const prev = P.pos;
        P.pos += v * dt; P.dirty = true;
        const c = S.pauseAtCues ? cueBetween(prev, P.pos) : null;
        if (c != null) { P.pos = c; pause(); flash('Paused at cue — tap to go on'); }
      }
    }
    if (P.playing) P.elapsed += dt;
    if (P.pos >= P.endPos) { P.pos = P.endPos; P.dirty = true; atEnd(); }
  } else if (!P.drag && Math.abs(P.inertia) > 4 && dt) {
    P.pos = clamp(P.pos + P.inertia * dt, 0, P.endPos);
    P.inertia *= Math.pow(0.03, dt); P.dirty = true;
    if (P.pos <= 0 || P.pos >= P.endPos) P.inertia = 0;
  }
  if (P.dirty) apply();
  if (t - P.lastUi > 200) { P.lastUi = t; updateUi(); }
}
function updateUi() {
  if (!P.open) return;
  const n = P.n, wi = n ? wordAt(P.pos) : 0;
  const frac = P.endPos > 0 ? clamp(P.pos / P.endPos, 0, 1) : 0;
  $('#pbar i').style.width = (frac * 100).toFixed(2) + '%';
  if (!P.scrubbing) { scrub.value = Math.round(frac * +scrub.max); setPct(scrub); }
  $('#t-elapsed').textContent = fmtTime(P.elapsed);
  $('#t-left').textContent = '−' + fmtTime(n ? (n - wi) / S.wpm * 60 : 0);
  const voice = S.voiceMode === 'level' ? 'voice: talk to scroll' : S.voiceMode === 'follow' ? 'voice: following' : '';
  $('#hud-sub').textContent = [`${Math.round(frac * 100)}%`, `${n.toLocaleString()} words`, Cam.stream && Cam.info ? `cam ${Cam.info}` : '', voice].filter(Boolean).join(' · ');
  if (Rec.mr) $('#rec-dot span').textContent = fmtTime((performance.now() - Rec.t0) / 1000);
}

/* ------------------------------------------------------------------ transport */
function play() {
  if (P.playing || P.counting || !P.open) return;
  if (P.pos >= P.endPos - 1) { P.pos = 0; P.dirty = true; }
  $('#end-card').hidden = true; P.ended = false; P.tween = null; P.inertia = 0;
  Mic.ctx?.resume?.();
  if (S.voiceMode === 'follow') startFollow();
  const go = () => {
    if (!P.open) return;
    P.playing = true; P.ramp = 0; P.gate = (S.voiceMode === 'level' && Mic.levelOn) ? 0 : 1;
    if (S.voiceMode === 'level' && !Mic.levelOn) startLevel();
    setPlayIcon(); hudAutoHide(); speedPill();
  };
  if (S.countdown > 0) countdown(S.countdown, go); else go();
}
function pause() {
  cancelCountdown();
  if (!P.playing) return;
  P.playing = false; stopFollow();
  setPlayIcon(); showHud(); savePos();
}
function atEnd() {
  P.playing = false; P.ended = true; stopFollow();
  setPlayIcon(); showHud();
  $('#end-card').hidden = false;
  savePos(true);
}
function countdown(n, done) {
  const tok = ++P.cdToken, cd = $('#countdown'), sp = cd.firstElementChild;
  P.counting = true; cd.hidden = false;
  pv.classList.remove('hud-on'); speedPill();
  const step = k => {
    if (tok !== P.cdToken) return;
    if (k <= 0) { cd.hidden = true; P.counting = false; done(); return; }
    sp.textContent = k; sp.style.animation = 'none'; void sp.offsetWidth; sp.style.animation = '';
    setTimeout(() => step(k - 1), 1000);
  };
  step(n);
}
function cancelCountdown() {
  if (!P.counting) return;
  P.cdToken++; P.counting = false; $('#countdown').hidden = true; stopFollow(); showHud();
}
function seek(pos, animate = false) {
  pos = clamp(pos, 0, P.endPos);
  P.inertia = 0;
  if (animate) P.tween = { from: P.pos, to: pos, t0: performance.now(), dur: 280 };
  else { P.tween = null; P.pos = pos; P.dirty = true; }
  if (P.ended && pos < P.endPos - 1) { P.ended = false; $('#end-card').hidden = true; }
  if (Follow.on) Follow.cursor = wordAt(pos);
  P.ramp = 0;
}
function jumpPara(dir) {
  const C = P.chunks; if (!C.length) return;
  const from = P.tween ? P.tween.to : P.pos, eps = P.lineH * 0.35;
  const k0 = chunkAt(from), off = from - C[k0].top, cur = () => C[k0].top + off;
  let target = null;
  for (let k = k0; target == null && k >= 0 && k < C.length; k += dir) {
    measureChunk(k);   // may move every top; cur() follows
    const c = C[k], x = cur();
    if (dir < 0) { for (let j = c.bt.length - 1; j >= 0; j--) if (c.top + c.bt[j] < x - eps) { target = c.top + c.bt[j]; break; } }
    else for (const y of c.bt) if (c.top + y > x + eps) { target = c.top + y; break; }
  }
  seek(target ?? (dir < 0 ? 0 : P.endPos), true);
}
function setWpm(v) { S.wpm = clamp(Math.round(v / 5) * 5, 30, 400); saveSettings(); syncSpeedUi(); }
function syncSpeedUi() { $('#wpm').textContent = S.wpm; $('#pill-wpm').textContent = S.wpm; speedIn.value = S.wpm; setPct(speedIn); }
function setPct(r) { r.style.setProperty('--pct', ((r.value - r.min) / (r.max - r.min) * 100).toFixed(1) + '%'); }
function setFont(px) { S.fontSize = clamp(Math.round(px), 16, 220); saveSettings(); relayout(); flash(`Text ${S.fontSize} px`); }
function setPlayIcon() {
  const b = $('[data-act=play]', pv);
  setIcon(b, P.playing || P.counting ? 'pause' : 'play');
  b.setAttribute('aria-label', P.playing ? 'Pause' : 'Play');
}
function showHud() {
  if (P.counting) return;
  pv.classList.add('hud-on'); speedPill();
  clearTimeout(P.hudT);
  if (P.playing) hudAutoHide();
}
function hideHud() { if (!P.playing && !P.counting) return; pv.classList.remove('hud-on'); speedPill(); }
function hudAutoHide() { clearTimeout(P.hudT); P.hudT = setTimeout(hideHud, Math.max(0.8, S.hideControlsAfter) * 1000); }
function speedPill() { $('#speedpill').hidden = !(S.speedPill && P.playing && !pv.classList.contains('hud-on') && S.voiceMode !== 'follow'); }

function onTap() {
  if (P.counting) { cancelCountdown(); return; }
  if (S.tapAction === 'controls' && P.playing) { pv.classList.contains('hud-on') ? hideHud() : showHud(); return; }
  P.playing ? pause() : play();
}
function act(a, fromKey = false) {
  switch (a) {
    case 'toggle': case 'play': (P.playing || P.counting) ? pause() : play(); break;
    case 'pause': pause(); break;
    case 'close': back(); return;
    case 'slower': setWpm(S.wpm - 5); if (fromKey || !pv.classList.contains('hud-on')) flash(`${S.wpm} wpm`); break;
    case 'faster': setWpm(S.wpm + 5); if (fromKey || !pv.classList.contains('hud-on')) flash(`${S.wpm} wpm`); break;
    case 'bigger': setFont(S.fontSize + 4); break;
    case 'smaller': setFont(S.fontSize - 4); break;
    case 'prev': jumpPara(-1); break;
    case 'next': jumpPara(1); break;
    case 'up': seek(P.pos - P.lineH, true); break;
    case 'down': seek(P.pos + P.lineH, true); break;
    case 'home': seek(0, true); break;
    case 'end': measureChunk(P.chunks.length - 1); seek(P.endPos - P.lineH, true); break;
    case 'mirror': S.mirrorX = !S.mirrorX; saveSettings(); applyStyle(); flash(S.mirrorX ? 'Mirrored for a glass rig' : 'Normal (not mirrored)'); break;
    case 'camera': cycleCamera(); break;
    case 'voice': cycleVoice(); break;
    case 'record': toggleRecord(); break;
    case 'settings': pause(); openSettings(true); return;
    case 'fullscreen': document.fullscreenElement ? exitFullscreen() : enterFullscreen(); break;
    case 'restart': seek(0); play(); break;
  }
  if (!fromKey && a !== 'toggle' && a !== 'play') showHud();
  else if (!P.playing) showHud();
}

/* ------------------------------------------------------------------ gestures */
const pts = new Map(); let pinch = null;
stage.addEventListener('pointerdown', e => {
  try { stage.setPointerCapture(e.pointerId); } catch { /* old browser */ }
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, f0: S.fontSize }; P.drag = null; return;
  }
  if (pts.size === 1) {
    P.tween = null; P.inertia = 0;
    const now = performance.now();
    P.drag = { x0: e.clientX, y0: e.clientY, pos0: P.pos, t0: now, mode: null, ly: e.clientY, lt: now, v: 0, w0: S.wpm };
  }
});
stage.addEventListener('pointermove', e => {
  if (!pts.has(e.pointerId)) return;
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch && pts.size >= 2) {
    const [a, b] = [...pts.values()];
    P.pinchF = clamp(Math.round(pinch.f0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d0), 16, 220);
    if (P.pinchF !== S.fontSize && !P.pinchRaf) P.pinchRaf = requestAnimationFrame(() => { P.pinchRaf = 0; setFont(P.pinchF); });
    return;
  }
  const d = P.drag; if (!d) return;
  const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
  if (!d.mode) {
    if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) d.mode = 'v';
    else if (Math.abs(dx) > 18) d.mode = 'h';
    else return;
  }
  if (d.mode === 'v') {
    const dir = S.mirrorY ? -1 : 1, now = performance.now();
    P.pos = clamp(d.pos0 - dy * dir, 0, P.endPos); P.dirty = true;
    const ddt = (now - d.lt) / 1000;
    if (ddt > 0) d.v = d.v * 0.6 + (-(e.clientY - d.ly) * dir / ddt) * 0.4;
    d.ly = e.clientY; d.lt = now;
    if (P.ended && P.pos < P.endPos - 1) { P.ended = false; $('#end-card').hidden = true; }
  } else {
    const w = d.w0 + Math.round(dx / 26) * 5;
    if (clamp(w, 30, 400) !== S.wpm) { setWpm(w); flash(`${S.wpm} wpm`); }
  }
});
function pointerEnd(e) {
  if (!pts.has(e.pointerId)) return;
  pts.delete(e.pointerId);
  if (pinch) { if (pts.size < 2) pinch = null; P.drag = null; return; }
  const d = P.drag; P.drag = null; if (!d) return;
  const now = performance.now();
  if (!d.mode && e.type === 'pointerup' && now - d.t0 < 450) onTap();
  else if (d.mode === 'v') {
    if (!P.playing && now - d.lt < 90) P.inertia = clamp(d.v, -7000, 7000);
    if (Follow.on) Follow.cursor = wordAt(P.pos);
    savePos();
  }
}
stage.addEventListener('pointerup', pointerEnd);
stage.addEventListener('pointercancel', pointerEnd);
stage.addEventListener('wheel', e => { e.preventDefault(); P.tween = null; P.inertia = 0; P.pos = clamp(P.pos + e.deltaY * (S.mirrorY ? -1 : 1), 0, P.endPos); P.dirty = true; }, { passive: false });

const REPEAT = new Set(['faster', 'slower', 'bigger', 'smaller']);
function wireActs(root) {
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b || REPEAT.has(b.dataset.act)) return;
    e.stopPropagation(); act(b.dataset.act);
  });
  root.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-act]');
    if (!b || !REPEAT.has(b.dataset.act)) return;
    e.preventDefault(); e.stopPropagation();
    const a = b.dataset.act; let n = 0;
    act(a);
    const rep = () => { act(a); n++; P.rep = setTimeout(rep, n > 6 ? 70 : 130); };
    clearTimeout(P.rep); P.rep = setTimeout(rep, 450);
    const stop = () => { clearTimeout(P.rep); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); };
    addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
  });
}
wireActs($('#hud')); wireActs($('#speedpill'));
$('#end-restart').onclick = () => { seek(0); play(); };
scrub.addEventListener('input', () => { P.scrubbing = true; P.tween = null; P.inertia = 0; P.pos = scrub.value / +scrub.max * P.endPos; P.dirty = true; setPct(scrub); showHud(); if (P.ended && P.pos < P.endPos - 1) { P.ended = false; $('#end-card').hidden = true; } });
scrub.addEventListener('change', () => { P.scrubbing = false; savePos(); if (Follow.on) Follow.cursor = wordAt(P.pos); });
speedIn.addEventListener('input', () => { setWpm(+speedIn.value); showHud(); });

addEventListener('keydown', e => {
  if (e.key === 'Escape' && topLayer() === 'sheet') { e.preventDefault(); closeSheet(); return; }
  if (!P.open || curView !== 'prompter' || topLayer() === 'sheet') return;
  if (e.target.closest && e.target.closest('input,select,textarea')) return;
  const map = {
    ' ': 'toggle', Enter: 'toggle', k: 'toggle', K: 'toggle', MediaPlayPause: 'toggle', MediaPlay: 'play', MediaPause: 'pause',
    ArrowLeft: 'slower', ArrowRight: 'faster', ArrowUp: 'up', ArrowDown: 'down',
    PageUp: 'prev', PageDown: 'next', MediaTrackPrevious: 'prev', MediaTrackNext: 'next', AudioVolumeUp: 'prev', AudioVolumeDown: 'next',
    '+': 'bigger', '=': 'bigger', '-': 'smaller', _: 'smaller', Home: 'home', End: 'end',
    m: 'mirror', M: 'mirror', f: 'fullscreen', F: 'fullscreen', r: 'record', R: 'record', c: 'camera', C: 'camera', Escape: 'close',
  };
  const a = map[e.key]; if (!a) return;
  if (e.repeat && (a === 'toggle' || a === 'record' || a === 'mirror' || a === 'close' || a === 'camera')) return;
  e.preventDefault();
  act(a === 'play' ? (P.playing ? 'noop' : 'play') : a, true);
});

new ResizeObserver(() => { if (P.open) relayout(); }).observe(clipEl);
document.addEventListener('visibilitychange', () => {
  if (!P.open) return;
  if (document.visibilityState === 'visible') keepAwake(true);
  else if (P.playing || P.counting) pause();
});

/* ------------------------------------------------------------------ screen: fullscreen, orientation, wake lock */
async function enterFullscreen() {
  const d = document.documentElement;
  if (!document.fullscreenElement && d.requestFullscreen) { try { await d.requestFullscreen({ navigationUI: 'hide' }); } catch { /* iPhone has no fullscreen */ } }
  lockOrientation();
}
function exitFullscreen() { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
async function lockOrientation() {
  try {
    if (S.orientation === 'any') screen.orientation?.unlock?.();
    else await screen.orientation.lock(S.orientation === 'portrait' ? 'portrait' : 'landscape');
  } catch { /* needs fullscreen on Android, unsupported on iPhone */ }
}
let wake = null;
async function keepAwake(on) {
  try {
    if (on && S.keepAwake && 'wakeLock' in navigator) { if (!wake || wake.released) wake = await navigator.wakeLock.request('screen'); }
    else if (wake) { await wake.release(); wake = null; }
  } catch { /* battery saver can refuse */ }
}

/* ================================================================ microphone + voice */
const Mic = { stream: null, ctx: null, an: null, buf: null, src: null, db: -100, floor: -55, speaking: false, lastSpeech: 0, levelOn: false };
function mediaOk() {
  if (navigator.mediaDevices?.getUserMedia) return true;
  toast(isSecureContext ? 'This browser has no camera / microphone access.' : 'Camera and mic only work in the installed app (https).', { bad: true });
  return false;
}
async function micGet() {
  if (Mic.stream && Mic.stream.getAudioTracks().some(t => t.readyState === 'live')) return Mic.stream;
  if (!mediaOk()) throw new Error('no media');
  const p = !!S.audioProcessing;
  Mic.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: p, noiseSuppression: p, autoGainControl: p, channelCount: { ideal: 1 } }, video: false });
  try {
    Mic.ctx = Mic.ctx || new (window.AudioContext || window.webkitAudioContext)();
    Mic.ctx.resume?.();
    Mic.src?.disconnect();
    Mic.src = Mic.ctx.createMediaStreamSource(Mic.stream);
    Mic.an = Mic.ctx.createAnalyser(); Mic.an.fftSize = 1024;
    Mic.buf = new Float32Array(Mic.an.fftSize);
    Mic.src.connect(Mic.an);
    $('#vu').hidden = false;
  } catch (e) { console.warn('analyser', e); }
  return Mic.stream;
}
function micStop() {
  if (Rec.mr) return;
  if (Mic.stream) Mic.stream.getTracks().forEach(t => t.stop());
  Mic.stream = null; try { Mic.src?.disconnect(); } catch { /* already gone */ }
  Mic.src = null; Mic.an = null; $('#vu').hidden = true;
}
function micErr(e) {
  console.warn(e);
  if (e && e.message === 'no media') return;
  toast(e && e.name === 'NotAllowedError' ? 'Microphone is blocked. Allow it in the browser’s site settings.' : 'Could not open the microphone.', { bad: true });
}
function sampleMic(now, dt) {
  if (!Mic.an) return;
  Mic.an.getFloatTimeDomainData(Mic.buf);
  let s = 0; for (let i = 0; i < Mic.buf.length; i++) s += Mic.buf[i] * Mic.buf[i];
  const db = 10 * Math.log10(s / Mic.buf.length + 1e-12);
  Mic.db = db;
  const margin = 4 + (100 - S.voiceSens) / 100 * 16;
  if (db > Mic.floor + margin && db > -66) { Mic.speaking = true; Mic.lastSpeech = now; }
  else {
    if (now - Mic.lastSpeech > 700) Mic.speaking = false;
    if (!Mic.speaking) Mic.floor = Math.min(-28, Mic.floor + 3 * dt);
  }
  if (db < Mic.floor) Mic.floor = Math.max(-85, db);
  const vu = $('#vu');
  vu.firstElementChild.style.height = (clamp((db + 60) / 56, 0, 1) * 100).toFixed(0) + '%';
  vu.classList.toggle('hot', db > -4);
}
async function startLevel() {
  try { await micGet(); Mic.levelOn = true; Mic.floor = -55; } catch (e) { Mic.levelOn = false; micErr(e); }
}

const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
const Follow = { rec: null, on: false, cursor: 0, hit: null };
function startFollow() {
  if (!SpeechRec) { flash('Voice follow is not available in this browser'); return; }
  if (Follow.on) return;
  Follow.on = true; Follow.cursor = wordAt(P.pos);
  const r = new SpeechRec();
  r.lang = S.voiceLang; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
  r.onresult = ev => { let t = ''; for (let i = ev.resultIndex; i < ev.results.length; i++) t += ev.results[i][0].transcript + ' '; followHeard(t); };
  r.onerror = ev => {
    if (ev.error === 'no-speech' || ev.error === 'aborted') return;
    const why = { 'not-allowed': 'the microphone is blocked', 'service-not-allowed': 'speech service is blocked', network: 'it needs internet', 'audio-capture': 'the mic is busy (recording?)', 'language-not-supported': 'that language is not supported' }[ev.error] || ev.error;
    Follow.on = false;
    toast(`Voice follow stopped: ${why}. Switched to “scroll while I talk”.`, { bad: true, ms: 5000 });
    setVoice('level');
  };
  r.onend = () => { if (Follow.on) setTimeout(() => { if (Follow.on && Follow.rec === r) { try { r.start(); } catch { /* already started */ } } }, 150); };
  Follow.rec = r;
  try { r.start(); } catch (e) { console.warn(e); }
}
function stopFollow() {
  Follow.on = false;
  const r = Follow.rec; Follow.rec = null;
  try { r?.abort(); } catch { /* fine */ }
  P.followTarget = null;
  Follow.hit?.classList.remove('hit'); Follow.hit = null;
}
function lev(a, b) {
  if (a === b) return 0;
  const m = a.length, n = b.length; if (!m || !n) return Math.max(m, n);
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[n];
}
function sim(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const L = Math.max(a.length, b.length);
  if (L < 3) return 0;
  const r = 1 - lev(a, b) / L;
  return r >= 0.72 ? r * 0.9 : (a.length >= 4 && b.length >= 4 && a.slice(0, 4) === b.slice(0, 4) ? 0.55 : 0);
}
function followHeard(text) {
  if (!P.open || !P.norms.length) return;
  const heard = text.split(/\s+/).map(norm).filter(Boolean);
  if (!heard.length) return;
  const tail = heard.slice(-6), W = P.norms;
  const from = Math.max(0, Follow.cursor - 4), to = Math.min(W.length - 1, Follow.cursor + 45);
  let best = -1, bestScore = 0;
  for (let j = from; j <= to; j++) {
    let score = 0, jj = j, miss = 0;
    for (let q = tail.length - 1; q >= 0 && jj >= 0; q--) {
      const s = sim(tail[q], W[jj]);
      if (s > 0) { score += s * (0.6 + Math.min(W[jj].length, 8) / 10); jj--; }
      else if (jj > 0 && sim(tail[q], W[jj - 1]) > 0) { score += 0.5; jj -= 2; }
      else if (++miss > 2) break;
    }
    score -= Math.abs(j - Follow.cursor) * 0.012;
    if (score > bestScore) { bestScore = score; best = j; }
  }
  if (best >= 0 && bestScore >= 1.5) {
    Follow.cursor = best;
    if (P.playing) P.followTarget = topOfWord(best);
    const el = wordEl(best);
    if (el !== Follow.hit) { Follow.hit?.classList.remove('hit'); el?.classList.add('hit'); Follow.hit = el; }
  }
}
function setVoice(m) {
  S.voiceMode = m; saveSettings();
  stopFollow();
  if (m !== 'level') { Mic.levelOn = false; micStop(); }
  if (P.open) {
    if (m === 'level') startLevel();
    if (m === 'follow' && P.playing) startFollow();
  }
  P.gate = 1;
  applyStyle(); speedPill(); updateUi();
}
function cycleVoice() {
  const order = SpeechRec ? ['off', 'level', 'follow'] : ['off', 'level'];
  const m = order[(order.indexOf(S.voiceMode) + 1) % order.length];
  setVoice(m);
  flash({ off: 'Voice control off', level: 'Scrolls only while you talk', follow: 'Follows your words (needs internet)' }[m]);
}

/* ================================================================ camera + recording */
const camEl = $('#cam');
const Cam = { stream: null, info: '' };
const RES = { '720': [1280, 720], '1080': [1920, 1080], '2160': [3840, 2160] };
async function startCamera() {
  if (!mediaOk()) throw new Error('no media');
  stopCamera(true);
  const r = RES[S.camRes] || RES['1080'];
  Cam.stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: { ideal: S.camFacing }, width: { ideal: r[0] }, height: { ideal: r[1] }, frameRate: { ideal: 30 } }, audio: false,
  });
  if (!P.open) { stopCamera(true); return; }
  camEl.srcObject = Cam.stream;
  camEl.play().catch(() => {});
  const st = Cam.stream.getVideoTracks()[0]?.getSettings?.() || {};
  Cam.info = st.width ? `${st.width}×${st.height}` : '';
  applyCamClass();
}
function stopCamera(force = false) {
  if (!force && Rec.mr && Rec.kind === 'video') return;
  if (Cam.stream) Cam.stream.getTracks().forEach(t => t.stop());
  Cam.stream = null; Cam.info = ''; camEl.srcObject = null;
  applyCamClass();
}
function camErr(e) {
  console.warn(e);
  if (e && e.message === 'no media') return;
  toast(e && e.name === 'NotAllowedError' ? 'Camera is blocked. Allow it in the browser’s site settings.' : e && e.name === 'NotReadableError' ? 'The camera is in use by another app.' : 'Could not start the camera.', { bad: true });
  S.camMode = 'off'; saveSettings(); applyCamClass();
}
function applyCamClass() {
  const on = !!Cam.stream;
  pv.classList.toggle('cam-behind', on && S.camMode === 'behind');
  pv.classList.toggle('cam-bubble', on && S.camMode === 'bubble');
  camEl.classList.toggle('mirror', !!S.camMirror && S.camFacing === 'user');
  $('[data-act=camera]')?.classList.toggle('on', on);
}
async function cycleCamera() {
  const recVideo = Rec.mr && Rec.kind === 'video';
  const order = recVideo ? ['behind', 'bubble'] : ['off', 'behind', 'bubble'];
  S.camMode = order[(order.indexOf(S.camMode) + 1) % order.length]; saveSettings();
  if (S.camMode === 'off') { stopCamera(); flash('Camera off'); return; }
  if (!Cam.stream) { try { await startCamera(); } catch (e) { camErr(e); return; } }
  applyCamClass();
  flash(S.camMode === 'behind' ? 'Camera behind the text' : 'Camera in a small bubble');
}

const Rec = { mr: null, chunks: [], t0: 0, mime: '', kind: 'video', done: null, starting: false };
function pickMime(kind) {
  if (!window.MediaRecorder) return null;
  const list = kind === 'video'
    ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']
    : ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  for (const m of list) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch { /* keep looking */ } }
  return '';
}
async function startRecording() {
  if (!window.MediaRecorder) { toast('Recording is not supported in this browser.', { bad: true }); return false; }
  const kind = S.recKind;
  try {
    if (kind === 'video' && !Cam.stream) { if (S.camMode === 'off') { S.camMode = 'behind'; saveSettings(); } await startCamera(); }
  } catch (e) { camErr(e); return false; }
  try { await micGet(); } catch (e) { micErr(e); return false; }
  const tracks = [...(kind === 'video' && Cam.stream ? Cam.stream.getVideoTracks() : []), ...Mic.stream.getAudioTracks()];
  const mime = pickMime(kind);
  const opts = { audioBitsPerSecond: 192000 };
  if (mime) opts.mimeType = mime;
  if (kind === 'video') opts.videoBitsPerSecond = { '720': 6e6, '1080': 12e6, '2160': 35e6 }[S.camRes] || 12e6;
  let mr;
  try { mr = new MediaRecorder(new MediaStream(tracks), opts); }
  catch { try { mr = new MediaRecorder(new MediaStream(tracks)); } catch (e2) { toast('Could not start recording: ' + e2.message, { bad: true }); return false; } }
  Rec.chunks = []; Rec.kind = kind;
  Rec.mime = mr.mimeType || mime || (kind === 'video' ? 'video/webm' : 'audio/webm');
  Rec.scriptId = P.s.id; Rec.title = P.s.title || 'Untitled';
  mr.ondataavailable = e => { if (e.data && e.data.size) Rec.chunks.push(e.data); };
  Rec.done = new Promise(res => { mr.onstop = () => finishTake().then(res, err => { console.error(err); toast('Could not save the take: ' + err.message, { bad: true }); res(null); }); });
  mr.onerror = e => { console.error(e); toast('Recording error', { bad: true }); };
  mr.start(1000);
  Rec.mr = mr; Rec.t0 = performance.now();
  recUi(true);
  navigator.storage?.persist?.().catch(() => {});
  return true;
}
function stopRecording() {
  if (!Rec.mr) return Promise.resolve(null);
  const mr = Rec.mr; Rec.mr = null; Rec.dur = (performance.now() - Rec.t0) / 1000;
  try { mr.stop(); } catch { /* already stopped */ }
  recUi(false);
  return Rec.done;
}
async function finishTake() {
  const type = Rec.mime.split(';')[0];
  const blob = new Blob(Rec.chunks, { type }); Rec.chunks = [];
  if (!blob.size) throw new Error('the recording was empty');
  const ext = type.includes('mp4') ? (Rec.kind === 'video' ? 'mp4' : 'm4a') : type.includes('ogg') ? 'ogg' : 'webm';
  const n = takes.filter(t => t.scriptId === Rec.scriptId).reduce((m, t) => Math.max(m, t.n || 0), 0) + 1;
  const t = {
    id: uid(), scriptId: Rec.scriptId, title: Rec.title, n, kind: Rec.kind, created: Date.now(),
    duration: Rec.dur || 0, size: blob.size, mime: type, ext, saved: false,
    name: `${safeName(Rec.title)} - take ${n} - ${stamp()}.${ext}`, blob,
  };
  await DB.put('takes', t);
  takes.push(t); renderTakesBadge();
  if (!Rec.mr && P.open && S.camMode === 'off') stopCamera();
  if (!Rec.mr && P.open && S.voiceMode !== 'level') micStop();
  return t;
}
function recUi(on) {
  const b = $('[data-act=record]', pv);
  setIcon(b, on ? 'stop' : 'rec'); b.classList.toggle('live', on);
  b.setAttribute('aria-label', on ? 'Stop recording' : 'Record');
  $('#rec-dot').hidden = !on;
  if (on) $('#rec-dot span').textContent = '0:00';
}
async function toggleRecord() {
  if (Rec.mr) {
    pause();
    const t = await stopRecording();
    if (t && P.open) takeSheet(t);
    return;
  }
  if (Rec.starting) return;
  Rec.starting = true;
  pause();
  const ok = await startRecording().catch(e => { console.error(e); return false; });
  Rec.starting = false;
  if (ok) play();
}
function takeSheet(t) {
  openSheet('Take saved', b => {
    b.innerHTML = `<p class="para"><b>${esc(t.title)} — take ${t.n}</b><br>${fmtTime(t.duration)} · ${fmtSize(t.size)} · ${t.ext.toUpperCase()}</p>
      <div class="cols"><button class="btn primary" data-k="save" data-icon="download">Save to phone</button><button class="btn" data-k="share" data-icon="share">Share</button></div>
      <p class="about">It also stays in <b>Recordings</b> (film icon on the home screen) until you delete it.</p>`;
    b.querySelector('[data-k=save]').onclick = () => { downloadTake(t); closeSheet(); };
    b.querySelector('[data-k=share]').onclick = () => shareTake(t);
  }, { compact: true });
}
function downloadTake(t) {
  const url = URL.createObjectURL(t.blob), a = document.createElement('a');
  a.href = url; a.download = t.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 120000);
  t.saved = true; DB.put('takes', t).catch(() => {}); renderTakesBadge();
  toast('Saving to Downloads…');
}
async function shareTake(t) {
  const f = new File([t.blob], t.name, { type: t.blob.type || t.mime });
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title: t.name }); t.saved = true; DB.put('takes', t).catch(() => {}); renderTakesBadge(); }
    catch (e) { if (e.name !== 'AbortError') toast('Share failed — try Save instead', { bad: true }); }
  } else downloadTake(t);
}

/* ------------------------------------------------------------------ recordings view */
function openTakes() { renderTakes(); openView('takes'); }
function renderTakes() {
  const ul = $('#take-list'), list = [...takes].sort((a, b) => b.created - a.created);
  $('#tk-empty').hidden = list.length > 0;
  ul.innerHTML = list.map(t => `<li class="take" data-id="${t.id}">
    <div class="take-h"><div class="take-k">${icon(t.kind === 'video' ? 'camera' : 'audio')}</div>
      <div class="take-t"><b>${esc(t.title)} — take ${t.n}</b><span>${new Date(t.created).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} · ${fmtTime(t.duration)} · ${fmtSize(t.size)} · ${esc(t.ext.toUpperCase())}${t.saved ? ' · saved' : ''}</span></div></div>
    <div class="take-a"><button class="btn small" data-a="play" data-icon="play">Play</button><button class="btn small" data-a="save" data-icon="download">Save</button><button class="btn small" data-a="share" data-icon="share">Share</button><button class="ibtn del" data-a="del" data-icon="trash" aria-label="Delete take"></button></div></li>`).join('');
  hydrateIcons(ul);
  navigator.storage?.estimate?.().then(e => { $('#tk-storage').textContent = e && e.usage ? fmtSize(e.usage) + ' used' : ''; }).catch(() => {});
}
$('#take-list').addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const li = b.closest('.take'), t = takes.find(x => x.id === li.dataset.id); if (!t) return;
  const a = b.dataset.a;
  if (a === 'play') {
    const old = li.querySelector('video,audio');
    if (old) { URL.revokeObjectURL(old.src); old.remove(); return; }
    const m = document.createElement(t.kind === 'video' ? 'video' : 'audio');
    m.controls = true; m.playsInline = true; m.src = URL.createObjectURL(t.blob); li.append(m); m.play().catch(() => {});
  }
  if (a === 'save') { downloadTake(t); renderTakes(); }
  if (a === 'share') { await shareTake(t); renderTakes(); }
  if (a === 'del') {
    const ok = await confirmBox('Delete this take?', `“${t.title} — take ${t.n}” (${fmtTime(t.duration)}) will be removed from the app. This cannot be undone${t.saved ? '' : ' — it has not been saved to your phone yet'}.`, 'Delete', true);
    if (!ok) return;
    await DB.del('takes', t.id); takes = takes.filter(x => x !== t); renderTakes(); renderTakesBadge();
  }
});

/* ================================================================ import / export */
const INBOX = new URL('__inbox/', document.baseURI).href;
function openImport() {
  openSheet('Import', b => {
    b.innerHTML = `<div class="menu">
      <button data-k="file"><span class="ic-wrap">${icon('file')}</span><span>Word or text file<span class="sub">.docx, .txt, .md — a Word file can become one script per heading</span></span></button>
      <button data-k="paste"><span class="ic-wrap">${icon('paste')}</span><span>Paste from clipboard<span class="sub">Makes a new script from copied text</span></span></button>
      <button data-k="backup"><span class="ic-wrap">${icon('backup')}</span><span>Restore a backup<span class="sub">A .json file made with Settings → Save backup</span></span></button>
      <button data-k="sample"><span class="ic-wrap">${icon('help')}</span><span>Add the sample script<span class="sub">A short guided tour of the gestures</span></span></button>
    </div><p class="about">On Android, once the app is installed, you can also tap <b>Share</b> in Google Docs, Drive, Files or WhatsApp and pick <b>Prompter</b>.</p>`;
    b.onclick = async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      if (k === 'file' || k === 'backup') { fileToEditor = false; $('#file-in').click(); closeSheet(); return; }
      if (k === 'paste') { const clip = readClip(); clip.catch(() => {}); await closeSheet(); pasteNew(clip); return; }
      await closeSheet();
      if (k === 'sample') addSample(true);
    };
  }, { compact: true });
}
let fileToEditor = false;
$('#file-in').addEventListener('change', async e => {
  const files = [...e.target.files]; e.target.value = '';
  const toEd = fileToEditor && edScript && curView === 'editor'; fileToEditor = false;
  if (!files.length) return;
  if (toEd) await fileIntoEditor(files[0]); else await importFiles(files);
});
/* a file picked from the editor goes into the open script, at the cursor, whatever its length */
async function fileIntoEditor(f) {
  const name = f.name || 'file';
  try {
    let t;
    if (/\.docx$/i.test(name) || (f.type || '').includes('wordprocessingml')) t = Docx.toText(await Docx.parse(await f.arrayBuffer()));
    else if (/\.(txt|md|text)$/i.test(name) || /^text\//.test(f.type || '')) t = cleanText(await f.text());
    else { toast(`${name}: pick a .docx or .txt file`, { bad: true }); return; }
    if (!t) { toast(`${name} is empty`, { bad: true }); return; }
    insertText(t);
    if (!edTitle.value.trim()) edTitle.value = name.replace(/\.[^.]+$/, '');
    edSave();
  } catch (err) { console.error(err); toast(`${name}: ${err.message || 'could not be read'}`, { bad: true, ms: 6000 }); }
}
async function importFiles(files) {
  for (const f of files) {
    const name = f.name || 'Imported', base = name.replace(/\.[^.]+$/, '');
    try {
      if (/\.json$/i.test(name) || f.type === 'application/json') { await restoreBackup(await f.text()); continue; }
      if (/\.docx$/i.test(name) || (f.type || '').includes('wordprocessingml')) {
        const paras = await Docx.parse(await f.arrayBuffer());
        const sp = Docx.split(paras, base);
        if (sp && sp.sections.length >= 2) await askSplit(base, paras, sp);
        else { const title = paras.find(p => p.level >= 0 && p.text)?.text || base; const r = await addScripts([{ title, text: Docx.toText(paras) }]); offerOpen(r); }
        continue;
      }
      if (/\.(doc|pages|odt|pdf|rtf)$/i.test(name)) { toast(`${name}: please save it as .docx or .txt first`, { bad: true }); continue; }
      const text = cleanText(await f.text());
      if (!text) { toast(`${name} is empty`, { bad: true }); continue; }
      offerOpen(await addScripts([{ title: base, text }]));
    } catch (err) { console.error(err); toast(`${name}: ${err.message || 'could not be read'}`, { bad: true, ms: 6000 }); }
  }
}
function offerOpen(touched) { if (touched && touched.length === 1) toast('Ready', { action: 'Open', onAction: () => openEditor(touched[0]) }); }
function askSplit(name, paras, sp) {
  const dupes = sp.sections.filter(s => scripts.some(x => normTitle(x.title) === normTitle(s.title))).length;
  return new Promise(async res => {
    await closeSheet();
    let chosen = null;
    openSheet('Import Word file', b => {
      b.innerHTML = `<p class="para"><b>${esc(name)}</b> has <b>${sp.sections.length}</b> sections (one per Heading ${sp.level}).</p>
        ${dupes ? `<div class="card"><div class="set"><label for="upd">Update the ${dupes} script${dupes > 1 ? 's' : ''} I already have<span class="note">Matched by title. Off = add them as new copies.</span></label><span class="tog"><input type="checkbox" id="upd" checked><span></span></span></div></div>` : ''}
        <div class="cols" style="margin-top:14px"><button class="btn primary" data-k="split">${sp.sections.length} scripts</button><button class="btn" data-k="one">One long script</button></div>
        <p class="about">First few: ${sp.sections.slice(0, 4).map(s => esc(s.title)).join(' · ')}${sp.sections.length > 4 ? ' …' : ''}</p>`;
      b.onclick = e => {
        const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
        chosen = { k, upd: b.querySelector('#upd') ? b.querySelector('#upd').checked : true };
        closeSheet();
      };
    }, {
      compact: true, onClose: async () => {
        if (!chosen) return res();
        if (chosen.k === 'split') await addScripts(sp.sections, chosen.upd);
        else offerOpen(await addScripts([{ title: name, text: Docx.toText(paras) }], chosen.upd));
        res();
      },
    });
  });
}
/* PASTE. readClip() must be called straight from the tap: Android then asks once for clipboard access,
   iPhone shows its own small Paste bubble. When the button cannot read the clipboard, the user is told
   why and how to paste by hand - never left looking at an empty page. */
function readClip() {
  if (!navigator.clipboard?.readText) return Promise.reject(Object.assign(new Error('no clipboard API'), { name: 'NotSupportedError' }));
  try { return navigator.clipboard.readText(); } catch (e) { return Promise.reject(e); }
}
const clipWhy = e => e?.name === 'NotAllowedError' || e?.name === 'SecurityError' ? 'blocked' : 'unsupported';
async function pasteNew(clip) {
  let t = '', why = 'empty';
  try { t = cleanText(await clip); } catch (e) { why = clipWhy(e); }
  if (!t) { openEditor(newScript()); pasteHelp(why); return; }
  const [s] = await addScripts([{ title: firstLine(t), text: t }], false);
  openEditor(s);
}
async function edPaste() {
  const clip = readClip();
  let t;
  try { t = await clip; } catch (e) { pasteHelp(clipWhy(e)); return; }
  t = (t || '').replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');
  if (!t.trim()) { pasteHelp('empty'); return; }
  insertText(t);
}
/* put text at the cursor (or after the script), without opening the keyboard */
function insertText(t) {
  const v = edText.value, len = v.length;
  let a = edText.selectionStart ?? len, b = edText.selectionEnd ?? a;
  if (a === len && b === len && v.trim() && !/\n\s*$/.test(v)) t = '\n\n' + t;
  edText.setRangeText(t, a, b, 'end');
  edText.dispatchEvent(new Event('input'));
  edStats();
  toast(`Pasted ${wordsIn(t).toLocaleString()} words`);
}
function pasteHelp(why) {
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const title = { empty: 'Nothing to paste', blocked: 'Paste was not allowed', unsupported: 'Paste by hand' }[why];
  const first = {
    empty: 'The phone handed Prompter an empty clipboard. Copy the script again, then tap <b>Paste</b>.',
    blocked: ios
      ? 'After you tap <b>Paste</b>, iPhone shows a small <b>Paste</b> bubble — tap that bubble to let Prompter read what you copied.'
      : 'Chrome asks once whether Prompter may see what you copied. If it was blocked: Chrome <b>⋮ → Settings → Site settings → Clipboard</b> → allow this site. Or paste by hand:',
    unsupported: 'This browser does not let a button read the clipboard.',
  }[why];
  openSheet(title, b => {
    b.innerHTML = `<p class="para">${first}</p>
      <p class="para"><b>By hand:</b> press and hold inside the text box, then tap <b>Paste</b>.</p>
      <p class="para"><b>Very long scripts</b> (tens of thousands of words) are often too big for the phone's clipboard, so nothing gets copied at all. Use <b>Import a file</b> instead — a Word or .txt file of any length.</p>
      <div class="cols" style="margin-top:14px"><button class="btn primary" data-k="hand">Paste by hand</button><button class="btn" data-k="file">Import a file</button></div>`;
    b.onclick = async e => {
      const k = e.target.closest('[data-k]')?.dataset.k; if (!k) return;
      if (k === 'file') { fileToEditor = true; $('#file-in').click(); closeSheet(); return; }
      await closeSheet();
      edText.focus();
    };
  }, { compact: true });
}
function exportBackup() {
  const data = {
    app: 'TheHowBr Prompter', format: 1, exported: new Date().toISOString(), settings: S,
    scripts: scripts.map(({ id, title, text, created, updated, lastWord }) => ({ id, title, text, created, updated, lastWord })),
  };
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = `prompter-backup-${stamp().replace(' ', '-')}.json`; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  toast(`Backup of ${scripts.length} scripts saved to Downloads`);
}
async function restoreBackup(json) {
  let d; try { d = JSON.parse(json); } catch { throw new Error('not a valid backup file'); }
  if (!d || !Array.isArray(d.scripts)) throw new Error('not a Prompter backup');
  const byId = new Map(scripts.map(s => [s.id, s])); const put = [];
  for (const x of d.scripts) {
    if (!x || typeof x.text !== 'string') continue;
    const ex = byId.get(x.id);
    if (ex && (ex.updated || 0) >= (x.updated || 0)) continue;
    const s = { id: x.id || uid(), title: String(x.title || 'Untitled'), text: x.text, created: x.created || Date.now(), updated: x.updated || Date.now(), lastWord: x.lastWord || 0 };
    s.words = wordsIn(s.text);
    if (ex) Object.assign(ex, s); else { scripts.push(s); byId.set(s.id, s); }
    put.push(ex || s);
  }
  await DB.putMany('scripts', put);
  if (d.settings && typeof d.settings === 'object') for (const k of Object.keys(DEFAULTS)) if (k in d.settings && typeof d.settings[k] === typeof DEFAULTS[k]) S[k] = d.settings[k];
  saveSettings(); renderLibrary();
  toast(`Backup restored · ${put.length} script${put.length === 1 ? '' : 's'} added or updated`);
}
const SAMPLE = `# Welcome
This is a sample script. Tap the text to start, and tap again to stop.
While it rolls, drag up or down to move it, and swipe left or right to change the speed.
Pinch with two fingers to make the text bigger or smaller.
[PAUSE]
# Formatting your own scripts
A line that starts with a hash becomes a section heading, like the one above.
Words in square brackets are notes for you, not for the audience. [SMILE]
Put *stars* around a word to make it stand out.
Write [PAUSE] where you want the prompter to stop and wait for your tap.
# Recording
Tap the camera icon to see yourself behind the text, then the red button to record while you read.
Keep the reading line near the top of the screen, so your eyes stay close to the lens.
# Hindi works too
ये app हिंदी और English दोनों में काम करता है।
Bas apni script paste kariye, aur bolna shuru kariye.
That is it. Have a good take!`;
async function addSample(open = false) {
  const [s] = await addScripts([{ title: 'Sample — how to use Prompter', text: SAMPLE }]);
  if (open && s) openPrompter(s, 0);
}

/* ------------------------------------------------------------------ share target + shortcuts */
async function checkLaunchParams() {
  const q = new URLSearchParams(location.search);
  if (![...q.keys()].length) return;
  history.replaceState(null, '', location.pathname);
  if (q.has('new')) { const s = newScript(); scripts.push(s); openEditor(s, true); return; }
  if (!q.has('share') || !('caches' in window)) return;
  try {
    const c = await caches.open('tp-inbox');
    const m = await c.match(INBOX + 'meta'); if (!m) return;
    const meta = await m.json(); const files = [];
    for (const f of meta.files || []) { const r = await c.match(f.key); if (r) files.push(new File([await r.blob()], f.name, { type: f.type })); await c.delete(f.key); }
    await c.delete(INBOX + 'meta');
    if (files.length) await importFiles(files);
    else {
      const text = cleanText([meta.text, meta.url].filter(Boolean).join('\n'));
      if (text) { const [s] = await addScripts([{ title: meta.title || firstLine(text), text }], false); if (s) openEditor(s); }
    }
  } catch (e) { console.warn('share inbox', e); }
}

/* ================================================================ settings UI */
const SCHEMA = [
  ['Text', [
    { k: 'fontSize', type: 'range', label: 'Text size', min: 16, max: 220, step: 1, fmt: v => v + ' px' },
    { k: 'lineHeight', type: 'range', label: 'Line spacing', min: 1, max: 2.4, step: 0.05, fmt: v => (+v).toFixed(2) },
    { k: 'paraGap', type: 'range', label: 'Gap between lines of the script', min: 0, max: 2, step: 0.1, fmt: v => (+v).toFixed(1) + ' line' },
    { k: 'margin', type: 'range', label: 'Side margins', min: 0, max: 30, step: 1, fmt: v => v + '%' },
    { k: 'letterSpacing', type: 'range', label: 'Letter spacing', min: -0.03, max: 0.15, step: 0.01, fmt: v => (+v).toFixed(2) + ' em' },
    { k: 'fontFamily', type: 'seg', label: 'Font', opts: [['sans', 'Sans'], ['serif', 'Serif'], ['condensed', 'Narrow'], ['rounded', 'Round'], ['mono', 'Mono']] },
    { k: 'fontWeight', type: 'seg', label: 'Weight', opts: [[400, 'Regular'], [600, 'Semibold'], [800, 'Bold']] },
    { k: 'align', type: 'seg', label: 'Alignment', opts: [['left', 'Left'], ['center', 'Centre'], ['justify', 'Justify']] },
    { k: 'uppercase', type: 'toggle', label: 'ALL CAPS', note: 'English letters only — Devanagari has no capitals' },
  ]],
  ['Colours', [
    { type: 'themes' },
    { k: 'fg', type: 'color', label: 'Text' }, { k: 'bg', type: 'color', label: 'Background' },
    { k: 'accent', type: 'color', label: 'Guide, headings, *stars*' }, { k: 'cue', type: 'color', label: '[Cues]' },
  ]],
  ['Scrolling', [
    { k: 'wpm', type: 'range', label: 'Speed', min: 30, max: 400, step: 5, fmt: v => v + ' wpm', note: 'Words per minute. Natural speech is about 130–160. Stays the same when you resize the text.' },
    { k: 'countdown', type: 'seg', label: 'Countdown before it starts', opts: [[0, 'Off'], [3, '3 s'], [5, '5 s'], [10, '10 s']] },
    { k: 'rampUp', type: 'toggle', label: 'Smooth start', note: 'Eases into speed instead of jumping' },
    { k: 'pauseAtCues', type: 'toggle', label: 'Stop at [PAUSE] cues', note: '[PAUSE], [STOP], [HOLD], [BREATH] or [BEAT] in your text' },
    { k: 'resume', type: 'toggle', label: 'Resume where I stopped' },
  ]],
  ['Voice control', [
    { k: 'voiceMode', type: 'seg', label: 'Mode', opts: SpeechRec ? [['off', 'Off'], ['level', 'Talk to scroll'], ['follow', 'Follow my words']] : [['off', 'Off'], ['level', 'Talk to scroll']],
      note: () => ({ off: 'Scrolls at the speed you set.', level: 'Scrolls at your speed only while you are talking, and waits when you stop. Works offline, any language.', follow: 'Listens to your words and keeps the line you are saying on the reading line. Needs internet; works best in clear English or Hindi.' }[S.voiceMode]) },
    { k: 'voiceSens', type: 'range', label: 'Mic sensitivity', min: 0, max: 100, step: 1, fmt: v => v, note: 'Raise it if it waits while you talk; lower it if room noise moves it.', show: () => S.voiceMode === 'level' },
    { k: 'voiceLang', type: 'select', label: 'Language you speak', opts: LANGS, show: () => S.voiceMode === 'follow' },
  ]],
  ['Reading line', [
    { k: 'guideStyle', type: 'seg', label: 'Marker', opts: [['band', 'Band'], ['arrows', 'Arrows'], ['line', 'Line'], ['none', 'None']] },
    { k: 'guidePos', type: 'range', label: 'Position', min: 5, max: 75, step: 1, fmt: v => v + '% down', note: 'Keep it high when recording, so your eyes stay near the camera.' },
    { k: 'focusFade', type: 'toggle', label: 'Dim lines already read' },
    { k: 'fadeStrength', type: 'range', label: 'Dim amount', min: 10, max: 100, step: 5, fmt: v => v + '%', show: () => S.focusFade },
  ]],
  ['Screen & controls', [
    { k: 'mirrorX', type: 'toggle', label: 'Mirror left ↔ right', note: 'For a teleprompter glass / beam-splitter rig' },
    { k: 'mirrorY', type: 'toggle', label: 'Flip upside down' },
    { k: 'windowHeight', type: 'range', label: 'Text area height', min: 25, max: 100, step: 5, fmt: v => v + '%', note: 'Shrink it to keep the words right under the camera.' },
    { k: 'windowPos', type: 'seg', label: 'Text area position', opts: [['top', 'Top'], ['center', 'Middle'], ['bottom', 'Bottom']], show: () => S.windowHeight < 100 },
    { k: 'tapAction', type: 'seg', label: 'Tapping the text while it rolls', opts: [['toggle', 'Pauses'], ['controls', 'Shows controls']] },
    { k: 'speedPill', type: 'toggle', label: 'Speed − / + while rolling' },
    { k: 'hideControlsAfter', type: 'range', label: 'Hide controls after', min: 1, max: 8, step: 0.5, fmt: v => v + ' s' },
    { k: 'showProgress', type: 'toggle', label: 'Progress bar' },
    { k: 'keepAwake', type: 'toggle', label: 'Keep the screen on' },
    { k: 'autoFullscreen', type: 'toggle', label: 'Full screen while prompting', note: 'Android. iPhone apps are already full screen once installed.' },
    { k: 'orientation', type: 'seg', label: 'Orientation', opts: [['any', 'Auto'], ['portrait', 'Portrait'], ['landscape', 'Landscape']] },
  ]],
  ['Camera & recording', [
    { k: 'camMode', type: 'seg', label: 'Camera preview', opts: [['off', 'Off'], ['behind', 'Behind text'], ['bubble', 'Bubble']] },
    { k: 'camFacing', type: 'seg', label: 'Camera', opts: [['user', 'Front'], ['environment', 'Back']] },
    { k: 'camRes', type: 'seg', label: 'Video quality', opts: [['720', '720p'], ['1080', '1080p'], ['2160', '4K']], note: 'The phone gives the closest it supports — the real size shows at the top while prompting.' },
    { k: 'camMirror', type: 'toggle', label: 'Mirror my preview', note: 'Preview only. The recording is never mirrored.' },
    { k: 'backdrop', type: 'range', label: 'Shade behind the text', min: 0, max: 90, step: 5, fmt: v => v + '%' },
    { k: 'recKind', type: 'seg', label: 'Record', opts: [['video', 'Video + sound'], ['audio', 'Sound only']] },
    { k: 'audioProcessing', type: 'toggle', label: 'Phone noise reduction', note: 'Off = clean, natural voice for editing. On = the phone filters noise and echo.' },
  ]],
  ['Remote & keyboard', [{ type: 'keys' }]],
  ['Backup & app', [{ type: 'data' }]],
];
function ctlHtml(it) {
  if (it.show && !it.show()) return '';
  const note = it.note ? `<span class="note">${esc(typeof it.note === 'function' ? it.note() : it.note)}</span>` : '';
  const v = S[it.k];
  switch (it.type) {
    case 'range': return `<div class="set stack" data-k="${it.k}"><div class="top"><label>${esc(it.label)}${note}</label><span class="val">${esc(it.fmt ? it.fmt(v) : v)}</span></div><input type="range" min="${it.min}" max="${it.max}" step="${it.step}" value="${v}" aria-label="${esc(it.label)}"></div>`;
    case 'seg': return `<div class="set stack" data-k="${it.k}"><div class="lbl">${esc(it.label)}${note}</div><div class="seg">${it.opts.map(([ov, ol]) => `<button data-v="${ov}" class="${String(v) === String(ov) ? 'on' : ''}">${esc(ol)}</button>`).join('')}</div></div>`;
    case 'toggle': return `<div class="set" data-k="${it.k}"><label for="t-${it.k}">${esc(it.label)}${note}</label><span class="tog"><input type="checkbox" id="t-${it.k}" ${v ? 'checked' : ''}><span></span></span></div>`;
    case 'color': return `<div class="set" data-k="${it.k}"><label for="c-${it.k}">${esc(it.label)}</label><input type="color" id="c-${it.k}" value="${v}"></div>`;
    case 'select': return `<div class="set" data-k="${it.k}"><label for="s-${it.k}">${esc(it.label)}</label><select id="s-${it.k}">${it.opts.map(([ov, ol]) => `<option value="${ov}" ${v === ov ? 'selected' : ''}>${esc(ol)}</option>`).join('')}</select></div>`;
    case 'themes': return `<div class="swatches">${THEMES.map(t => `<button class="sw ${S.theme === t.id ? 'on' : ''}" data-theme="${t.id}" style="background:${t.bg};color:${t.fg}">${esc(t.name)}<small>${esc(t.sub)}</small></button>`).join('')}</div>`;
    case 'keys': return `<div class="keys">
      <kbd>Space / Enter</kbd><span>Play / pause (most Bluetooth remotes send this)</span>
      <kbd>Page ↑ / ↓</kbd><span>Previous / next line of the script</span>
      <kbd>↑ / ↓</kbd><span>Nudge up / down</span>
      <kbd>← / →</kbd><span>Slower / faster</span>
      <kbd>+ / −</kbd><span>Text size</span>
      <kbd>Home / End</kbd><span>Start / end</span>
      <kbd>R</kbd><span>Record / stop</span>
      <kbd>M · C · F</kbd><span>Mirror · camera · full screen</span>
      <kbd>Esc</kbd><span>Close the prompter</span></div>`;
    case 'data': return `<div class="cols" style="padding:12px 0 6px"><button class="btn" data-d="export" data-icon="download">Save backup</button><button class="btn" data-d="restore" data-icon="upload">Restore</button></div>
      <div class="cols" style="padding:0 0 12px"><button class="btn" data-d="help" data-icon="help">How to use</button><button class="btn danger" data-d="reset">Reset settings</button></div>
      <p class="about">Prompter ${APP_VERSION} · made for TheHowBr. No account, no upload: scripts, settings and recordings stay on this phone, and it works offline once installed.${DB.broken ? ' <b>Storage is blocked in this browser mode — scripts will not be kept.</b>' : ''}</p>`;
  }
  return '';
}
function openSettings(fromPrompter = false) {
  openSheet('Settings', body => { const wrap = document.createElement('div'); body.append(wrap); renderSettings(wrap); wireSettings(wrap); }, { compact: fromPrompter && innerHeight > 560 });
}
function renderSettings(body) {
  const sc = body.parentElement, y = sc ? sc.scrollTop : 0;
  body.innerHTML = SCHEMA.map(([g, items]) => `<div class="grp-h">${esc(g)}</div><div class="card">${items.map(ctlHtml).join('')}</div>`).join('');
  hydrateIcons(body);
  for (const r of body.querySelectorAll('input[type=range]')) setPct(r);
  if (sc) sc.scrollTop = y;
}
function wireSettings(body) {
  const find = k => SCHEMA.flatMap(g => g[1]).find(i => i.k === k);
  const coerce = (k, v) => typeof DEFAULTS[k] === 'number' ? Number(v) : typeof DEFAULTS[k] === 'boolean' ? !!v : v;
  body.addEventListener('input', e => {
    const row = e.target.closest('[data-k]'); if (!row) return;
    const k = row.dataset.k, it = find(k);
    if (e.target.type === 'range') {
      S[k] = coerce(k, e.target.value); setPct(e.target);
      row.querySelector('.val').textContent = it.fmt ? it.fmt(S[k]) : S[k];
      onSetting(k);
    } else if (e.target.type === 'color') { S[k] = e.target.value; S.theme = 'custom'; onSetting(k); body.querySelectorAll('.sw.on').forEach(x => x.classList.remove('on')); }
  });
  body.addEventListener('change', e => {
    const row = e.target.closest('[data-k]'); if (!row) return;
    const k = row.dataset.k;
    if (e.target.type === 'checkbox') { S[k] = e.target.checked; onSetting(k); renderSettings(body); }
    else if (e.target.tagName === 'SELECT') { S[k] = coerce(k, e.target.value); onSetting(k); }
  });
  body.addEventListener('click', async e => {
    const seg = e.target.closest('.seg button');
    if (seg) { const k = seg.closest('[data-k]').dataset.k; S[k] = coerce(k, seg.dataset.v); onSetting(k); renderSettings(body); return; }
    const sw = e.target.closest('[data-theme]');
    if (sw) { const t = THEMES.find(x => x.id === sw.dataset.theme); Object.assign(S, { theme: t.id, fg: t.fg, bg: t.bg, accent: t.accent, cue: t.cue }); onSetting('theme'); renderSettings(body); return; }
    const d = e.target.closest('[data-d]')?.dataset.d;
    if (d === 'export') exportBackup();
    if (d === 'restore') { $('#file-in').click(); }
    if (d === 'help') { await closeSheet(); openHelp(); }
    if (d === 'reset') {
      const ok = await confirmBox('Reset all settings?', 'Text size, colours, speed and every other setting go back to the defaults. Your scripts and recordings are not touched.', 'Reset', true);
      if (ok) { Object.assign(S, DEFAULTS); onSetting('all'); toast('Settings reset'); }
    }
  });
}
function onSetting(k) {
  saveSettings();
  if (k === 'voiceMode' || k === 'all') { setVoice(S.voiceMode); if (k === 'voiceMode') return; }
  applyStyle();
  if (P.open) {
    if (LAYOUT_KEYS.has(k) || k === 'all') relayout();
    else if (k === 'guidePos' || k === 'focusFade' || k === 'fadeStrength') { screenMetrics(); apply(); }
    if (k === 'wpm' || k === 'all') syncSpeedUi();
    if ((k === 'camFacing' || k === 'camRes') && Cam.stream && !Rec.mr) startCamera().catch(camErr);
    if (k === 'camMode' || k === 'all') {
      if (S.camMode === 'off') stopCamera();
      else if (!Cam.stream) startCamera().catch(camErr);
      applyCamClass();
    }
    if (k === 'audioProcessing' && Mic.stream && !Rec.mr) { micStop(); if (S.voiceMode === 'level') startLevel(); }
    if (k === 'orientation') lockOrientation();
    if (k === 'keepAwake') keepAwake(S.keepAwake);
    speedPill();
  }
  if (k === 'wpm' && curView === 'editor') edStats();
}
function openHelp() {
  openSheet('How to use', b => {
    b.innerHTML = `<div class="grp-h">While it rolls</div><div class="card keys" style="padding:12px 14px">
      <kbd>Tap</kbd><span>Play / pause</span>
      <kbd>Drag ↕</kbd><span>Move the text by hand</span>
      <kbd>Swipe ↔</kbd><span>Slower / faster</span>
      <kbd>Pinch</kbd><span>Text size</span>
      <kbd>⏮ ⏭</kbd><span>Back / forward one line of the script — perfect for a retake</span></div>
      <div class="grp-h">Writing scripts</div><div class="card keys" style="padding:12px 14px">
      <kbd># Title</kbd><span>A section heading (not read out)</span>
      <kbd>[PAUSE]</kbd><span>A cue — the prompter waits for your tap</span>
      <kbd>[SMILE]</kbd><span>Any note for yourself, shown small</span>
      <kbd>*word*</kbd><span>Highlights the word</span></div>
      <div class="grp-h">Recording yourself</div>
      <p class="para">Tap the <b>camera</b> icon to see yourself behind the text (or in a bubble). Tap the <b>red button</b>: it records, counts down and rolls. Tap the screen to pause, then the button again to stop. Each take is kept under <b>Recordings</b> until you save or share it.</p>
      <p class="para">For the best eye-line, set <b>Reading line</b> high (about 20%) and the <b>Text area</b> to 50% at the top, so the words sit right under the lens.</p>
      <div class="grp-h">Speed</div>
      <p class="para">Speed is in <b>words per minute</b>, so it stays the same when you change the text size. Or let your voice drive it: the <b>mic</b> button switches between your speed, <b>talk to scroll</b> and <b>follow my words</b>.</p>`;
  });
}

/* ================================================================ install + service worker */
let deferredInstall = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; $('#btn-install').hidden = false; });
$('#btn-install').onclick = async () => {
  if (!deferredInstall) return;
  deferredInstall.prompt();
  try { await deferredInstall.userChoice; } catch { /* dismissed */ }
  deferredInstall = null; $('#btn-install').hidden = true;
};
addEventListener('appinstalled', () => { $('#btn-install').hidden = true; toast('Installed — Prompter is on your home screen'); });
function iosHint() {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let dismissed = false; try { dismissed = !!localStorage.getItem('tp.iosHint'); } catch { /* private */ }
  $('#ios-hint').hidden = !(ios && !standalone && !dismissed);
  $('#ios-hint-x').onclick = () => { $('#ios-hint').hidden = true; try { localStorage.setItem('tp.iosHint', '1'); } catch { /* private */ } };
}
function setupSW() {
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  let devNoSW = false; try { devNoSW = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !localStorage.getItem('tp.sw'); } catch { /* private */ }
  if (devNoSW) { navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())); return; }
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    const offer = w => toast('A new version of Prompter is ready', { action: 'Update', ms: 20000, onAction: () => w.postMessage('skipWaiting') });
    if (reg.waiting && hadController) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offer(w); });
    });
    setInterval(() => reg.update().catch(() => {}), 3600e3);
  }).catch(e => console.warn('service worker', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController || reloading || P.open) return; reloading = true; location.reload(); });
}

/* ================================================================ wiring + boot */
$('#btn-new').onclick = () => { const s = newScript(); openEditor(s, true); };
$('#btn-import').onclick = openImport;
$('#empty-sample').onclick = () => addSample(true);
$('#btn-takes').onclick = openTakes;
$('#btn-lib-settings').onclick = () => openSettings(false);
$('#tk-back').onclick = () => back();
$('#search').addEventListener('input', debounce(renderLibrary, 120));
$('#sort').value = S.libSort;
$('#sort').onchange = e => { S.libSort = e.target.value; saveSettings(); renderLibrary(); };
$('#script-list').addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const s = scripts.find(x => x.id === b.closest('.item').dataset.id); if (!s) return;
  if (b.dataset.a === 'open') openEditor(s);
  if (b.dataset.a === 'play') openPrompter(s);
  if (b.dataset.a === 'more') scriptMenu(s);
});
$('#ed-back').onclick = () => back();
$('#ed-more').onclick = editorMenu;
edText.addEventListener('input', () => { edSave(); if (edBig()) edStatsLater(); else edStats(); });
$('#ed-paste').onclick = edPaste;
edTitle.addEventListener('input', edSave);
edTitle.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); edText.focus(); } });
$('#ed-play').onclick = () => { flushEditor(); if (!edText.value.trim()) { toast('Write or paste something first'); return; } edText.blur(); openPrompter(edScript); };
$('#ed-from-cursor').onclick = () => {
  flushEditor(); if (!edText.value.trim()) { toast('Write or paste something first'); return; }
  const w = wordIndexAtCursor(); edText.blur(); openPrompter(edScript, w);
};
$('#sheet-x').onclick = () => closeSheet();
$('#scrim').onclick = () => closeSheet();
addEventListener('pagehide', () => { flushEditor(); if (P.open) savePos(); });

(async function boot() {
  hydrateIcons();
  try { scripts = (await DB.all('scripts')) || []; } catch (e) { console.error(e); scripts = []; }
  try { takes = (await DB.all('takes')) || []; } catch (e) { console.error(e); takes = []; }
  for (const s of scripts) if (s.words == null) s.words = wordsIn(s.text);
  renderLibrary(); renderTakesBadge(); iosHint(); applyStyle(); syncSpeedUi();
  if (DB.broken) toast('This browser mode blocks storage — scripts will not be kept after you close it.', { bad: true, ms: 8000 });
  await checkLaunchParams();
  setupSW();
})();
