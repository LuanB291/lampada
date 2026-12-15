/* js/00-util.js */
'use strict';
/* ================= Utilidades ================= */
/* Ações disparadas por data-act="..." (preenchido pelos módulos de interface) */
const A = {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const todayStr = () => ymd(new Date());
const dow = (s) => (parseD(s).getDay() + 6) % 7; /* 0 = segunda … 6 = domingo */
const mondayOf = (s) => addDays(s, -dow(s));
const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MESL = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEM = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const SEMC = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const fmtShort = (s) => { const d = parseD(s); return `${d.getDate()} ${MES[d.getMonth()]}`; };
const fmtLong = (s) => { const d = parseD(s); return `${d.getDate()} de ${MESL[d.getMonth()]} de ${d.getFullYear()}`; };
const fmtWeekday = (s) => { const d = parseD(s); return `${SEM[d.getDay()]}, ${d.getDate()} de ${MESL[d.getMonth()]}`; };
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);
/* sem acentos, minúsculo, só letras e números (comparações) */
const norm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
/* sem acentos e minúsculo, preservando espaços e pontuação (busca) */
const fold = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let _uc = 0;
const uid = () => Date.now().toString(36) + (_uc++).toString(36) + Math.random().toString(36).slice(2, 5);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const plural = (n, s, p) => `${n} ${n === 1 ? s : (p || s + 's')}`;
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const UA = navigator.userAgent || '';
const IS_IOS = /iP(hone|od|ad)/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const IS_STANDALONE = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const CFG = Object.assign({ target: 'dev', version: 'dev' }, window.LAMPADA_CFG || {});

/* ---------- Toast ---------- */
let _toastT;
function toast(msg, icon) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.innerHTML = (icon ? ic(icon, 'sm') : '') + `<span>${esc(msg)}</span>`;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(_toastT);
  _toastT = setTimeout(() => t.classList.remove('show'), 2800);
}
function haptic(ms = 8) { try { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sem vibração */ } }

/* ---------- Diálogos (confirmação e texto) ---------- */
function dialog(html, setup) {
  return new Promise((resolve) => {
    const bd = document.createElement('div'); bd.className = 'backdrop dialog-bd';
    const dg = document.createElement('div'); dg.className = 'dialog'; dg.setAttribute('role', 'dialog'); dg.setAttribute('aria-modal', 'true');
    dg.innerHTML = html;
    document.body.append(bd, dg);
    requestAnimationFrame(() => { bd.classList.add('show'); dg.classList.add('show'); });
    const done = (v) => {
      bd.classList.remove('show'); dg.classList.remove('show');
      document.removeEventListener('keydown', onKey, true);
      setTimeout(() => { bd.remove(); dg.remove(); }, 250);
      resolve(v);
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); done(null); } };
    document.addEventListener('keydown', onKey, true);
    bd.addEventListener('click', () => done(null));
    setup(dg, done);
  });
}
function ask({ title, text = '', ok = 'Confirmar', cancel = 'Cancelar', danger = false }) {
  return dialog(`<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}
    <div class="btn-row"><button class="btn" data-r="0">${esc(cancel)}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${esc(ok)}</button></div>`,
  (dg, done) => {
    dg.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) done(b.dataset.r === '1'); });
    setTimeout(() => dg.querySelector('[data-r="1"]').focus(), 60);
  }).then((v) => !!v);
}
function askText({ title, text = '', value = '', placeholder = '', ok = 'Salvar', multiline = true, del = false }) {
  return dialog(`<h3>${esc(title)}</h3>${text ? `<p class="small muted" style="margin-bottom:12px">${esc(text)}</p>` : ''}
    ${multiline ? `<textarea rows="5" placeholder="${esc(placeholder)}">${esc(value)}</textarea>` : `<input type="text" value="${esc(value)}" placeholder="${esc(placeholder)}">`}
    <div class="btn-row">${del ? '<button class="btn danger" data-r="del">Apagar</button>' : ''}<button class="btn" data-r="0">Cancelar</button><button class="btn primary" data-r="1">${esc(ok)}</button></div>`,
  (dg, done) => {
    const inp = dg.querySelector('textarea,input');
    dg.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]'); if (!b) return;
      done(b.dataset.r === '1' ? inp.value : b.dataset.r === 'del' ? '' : null);
    });
    if (!multiline) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') done(inp.value); });
    setTimeout(() => { inp.focus(); inp.setSelectionRange && inp.setSelectionRange(inp.value.length, inp.value.length); }, 80);
  });
}

/* ---------- Arquivos, cópia e compartilhamento ---------- */
function downloadFile(name, content, type) {
  const blob = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
async function shareFile(name, content, type, title) {
  try {
    const file = new File([content], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: title || name }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  downloadFile(name, content, type);
  return true;
}
async function copyText(txt) {
  try { await navigator.clipboard.writeText(txt); return true; } catch (e) {
    const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
    ta.remove(); return ok;
  }
}
async function shareText(text, title) {
  if (navigator.share) { try { await navigator.share({ text, title }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
  return (await copyText(text)) ? 'copied' : 'fail';
}
function pickFile(accept) {
  return new Promise((resolve) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept; inp.style.display = 'none';
    inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; inp.remove(); resolve(f || null); });
    document.body.appendChild(inp); inp.click();
  });
}
const readFileText = (f) => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsText(f); });

/* ---------- IndexedDB (chave-valor) ---------- */
const IDB = {
  _p: null,
  open() {
    return this._p || (this._p = new Promise((res, rej) => {
      if (!window.indexedDB) { rej(new Error('IndexedDB indisponível')); return; }
      const r = indexedDB.open('lampada', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
  },
  async req(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const tx = db.transaction('kv', mode); const out = fn(tx.objectStore('kv'));
      tx.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
      tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error);
    });
  },
  get(k) { return this.req('readonly', (st) => st.get(k)); },
  set(k, v) { return this.req('readwrite', (st) => st.put(v, k)); },
  del(k) { return this.req('readwrite', (st) => st.delete(k)); },
};

;
/* js/01-icons.js */
'use strict';
/* ================= Ícones (traço 24×24) ================= */
const ICONS = {
  sunrise: '<path d="M3 19h18"/><path d="M5.6 19a6.4 6.4 0 0 1 12.8 0"/><path d="M12 4v3.2M5 8.6l2.1 2.1M19 8.6l-2.1 2.1M2.5 15h2M19.5 15h2"/>',
  book: '<path d="M3 5.6C5 4.6 8 4.6 12 6.1c4-1.5 7-1.5 9-.5V19c-2-1-5-1-9 .5C8 18 5 18 3 19z"/><path d="M12 6.1v13.4"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>',
  cards: '<rect x="3.5" y="7" width="13" height="14" rx="2.6"/><path d="M7.5 3.5h10A2.9 2.9 0 0 1 20.5 6.4V17"/><path d="M7 12.5h6M7 16h4"/>',
  grid: '<rect x="4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="4" width="6.6" height="6.6" rx="1.8"/><rect x="4" y="13.4" width="6.6" height="6.6" rx="1.8"/><rect x="13.4" y="13.4" width="6.6" height="6.6" rx="1.8"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16"/>',
  headphones: '<path d="M4 15.5V12a8 8 0 0 1 16 0v3.5"/><rect x="3" y="14" width="4.6" height="7" rx="2"/><rect x="16.4" y="14" width="4.6" height="7" rx="2"/>',
  play: '<path d="M7.5 4.9v14.2a1 1 0 0 0 1.5.86l11.6-7.1a1 1 0 0 0 0-1.72L9 4.04a1 1 0 0 0-1.5.86z"/>',
  pause: '<rect x="6" y="4.5" width="4.2" height="15" rx="1.3"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.3"/>',
  next: '<path d="M4.5 5.6v12.8a1 1 0 0 0 1.6.8l8.6-6.4a1 1 0 0 0 0-1.6L6.1 4.8a1 1 0 0 0-1.6.8z"/><rect x="16.6" y="5" width="2.8" height="14" rx="1.3"/>',
  prev: '<path d="M19.5 5.6v12.8a1 1 0 0 1-1.6.8l-8.6-6.4a1 1 0 0 1 0-1.6l8.6-6.4a1 1 0 0 1 1.6.8z"/><rect x="4.6" y="5" width="2.8" height="14" rx="1.3"/>',
  back10: '<path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/>',
  fwd10: '<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  down: '<path d="M5.5 9l6.5 6.5L18.5 9"/>',
  up: '<path d="M5.5 15L12 8.5l6.5 6.5"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.6l4.4 4.4L19 7.4"/>',
  aa: '<path d="M3 18.5L7.6 6h.8L13 18.5M4.8 14h6.4"/><path d="M15.2 13.2c.6-1.2 1.6-1.8 2.9-1.8 1.8 0 2.9 1.1 2.9 3v4.1M21 15.8c-.6-.3-1.4-.4-2.3-.4-1.7 0-2.9.8-2.9 2 0 1 .8 1.8 2.1 1.8 1.4 0 2.6-.9 3.1-2.1"/>',
  share: '<path d="M12 3.5v11.5"/><path d="M7.8 7.6L12 3.4l4.2 4.2"/><path d="M5 11.5v7a2.5 2.5 0 0 0 2.5 2.5h9a2.5 2.5 0 0 0 2.5-2.5v-7"/>',
  copy: '<rect x="8.5" y="8.5" width="12" height="12" rx="2.6"/><path d="M15.5 8.5V6a2.5 2.5 0 0 0-2.5-2.5H6A2.5 2.5 0 0 0 3.5 6v7A2.5 2.5 0 0 0 6 15.5h2.5"/>',
  edit: '<path d="M4 20h4.2L19.3 8.9a2.9 2.9 0 0 0-4.2-4.2L4 15.8z"/><path d="M13.6 6.2l4.2 4.2"/>',
  note: '<path d="M5 3.5h14a1.5 1.5 0 0 1 1.5 1.5v10.4L15 20.5H5A1.5 1.5 0 0 1 3.5 19V5A1.5 1.5 0 0 1 5 3.5z"/><path d="M14.5 20.3V16a1 1 0 0 1 1-1h4.8"/><path d="M8 8.5h8M8 12h5"/>',
  marker: '<path d="M9.5 11.5L4 17v3h3l5.5-5.5"/><path d="M9.5 11.5l7.6-7.6a2.1 2.1 0 0 1 3 3l-7.6 7.6z"/><path d="M14 21h6"/>',
  bookmark: '<path d="M6.5 3.5h11a1 1 0 0 1 1 1v16l-6.5-4.2-6.5 4.2v-16a1 1 0 0 1 1-1z"/>',
  star: '<path d="M12 3.4l2.65 5.36 5.9.86-4.27 4.16 1 5.88L12 16.88l-5.28 2.78 1-5.88-4.27-4.16 5.9-.86z"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>',
  flame: '<path d="M12 21.5c-4 0-7-2.8-7-6.7 0-3 1.8-5 3.3-6.8.5 1.6 1.5 2.6 2.6 3C10.7 7.6 12.2 4.6 14.3 3c.2 2.9 1.7 4.7 3.1 6.4 1.1 1.4 1.6 3 1.6 4.9 0 4.1-3 7.2-7 7.2z"/>',
  music: '<path d="M9 18V6.2l10-2.2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
  repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.6"/><path d="M20 4v4.6h-4.6"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.4"/><path d="M4 20v-4.6h4.6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6"/><path d="M6 7l1 12.2A2 2 0 0 0 9 21h6a2 2 0 0 0 2-1.8L18 7"/><path d="M9 7V4.5h6V7"/>',
  sliders: '<path d="M4 7h9.5M17.5 7H20M4 17h3.5M11.5 17H20"/><circle cx="15.5" cy="7" r="2.2"/><circle cx="9.5" cy="17" r="2.2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.6 4.6L6 6M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  download: '<path d="M12 4v11"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
  upload: '<path d="M12 15V4"/><path d="M7.5 8.5L12 4l4.5 4.5"/><path d="M5 19.5h14"/>',
  chart: '<path d="M5 20V11M12 20V4M19 20v-7"/>',
  pen: '<path d="M12 20.5h8"/><path d="M16.5 3.6a2.1 2.1 0 0 1 3 3L7.2 18.9 3.5 20l1.1-3.7z"/>',
  trophy: '<path d="M8 21h8M12 16.5V21"/><path d="M7 3.5h10v5.5a5 5 0 0 1-10 0z"/><path d="M17 5.5h3v1.6a3.4 3.4 0 0 1-3.4 3.4M7 5.5H4v1.6a3.4 3.4 0 0 0 3.4 3.4"/>',
  crown: '<path d="M3 8.5l4.5 4L12 5l4.5 7.5L21 8.5l-2 10.5H5z"/><path d="M5.5 19h13"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4.2l2.6 2.4M9.5 2.5h5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.7v.1"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.8.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.6"/><path d="M6.5 10h.01M10 10h.01M14 10h.01M17.5 10h.01M7.5 14h9"/>',
  letters: '<path d="M3.5 18L8 6.5 12.5 18M5.2 14h5.6"/><path d="M15 10.5h5M15 14.2h5M15 18h3.2"/>',
  blanks: '<path d="M4 7h16M4 12h4.5M15.5 12H20M4 17h9"/><path d="M10.5 12h3" stroke-dasharray="1 2.2"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  shuffle: '<path d="M3 7h3.4c3 0 4 2.1 5.6 5s2.6 5 5.6 5H21"/><path d="M18.2 14.2L21 17l-2.8 2.8"/><path d="M3 17h3.4c1.4 0 2.4-.5 3.2-1.2M21 7h-3.4c-1.4 0-2.4.5-3.2 1.2"/><path d="M18.2 4.2L21 7l-2.8 2.8"/>',
  phone: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.6"/><path d="M11 18.5h2"/>',
  addbox: '<rect x="4" y="4" width="16" height="16" rx="3.6"/><path d="M12 8.5v7M8.5 12h7"/>',
  key: '<circle cx="8" cy="15.5" r="4"/><path d="M10.9 12.6L20 3.5M16.2 7.3l2.8 2.8M14 9.5l2 2"/>',
  lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.6"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
  bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  database: '<ellipse cx="12" cy="6" rx="7" ry="2.8"/><path d="M5 6v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8V6M5 12v6c0 1.6 3.1 2.8 7 2.8s7-1.2 7-2.8v-6"/>',
  quote: '<path d="M6.5 7.5H10v3.7c0 3-1.4 4.8-3.8 5.8M14 7.5h3.5v3.7c0 3-1.4 4.8-3.8 5.8"/>',
  wave: '<path d="M4 10v4M8 6.5v11M12 3.5v17M16 7.5v9M20 10v4"/>',
  gauge: '<path d="M4.3 18.5a8.6 8.6 0 1 1 15.4 0"/><path d="M12 13.5l3.8-4.8"/>',
  leaf: '<path d="M5 19.5c0-8.5 5.5-14 15-14 0 9.5-5.5 15-14 15"/><path d="M5 19.5l7.5-7.5"/>',
  scroll: '<path d="M8 3.5h10.5A2.5 2.5 0 0 1 21 6v.5h-3"/><path d="M18 6v12a3 3 0 0 1-3 3H6.5"/><path d="M8 3.5A2.5 2.5 0 0 0 5.5 6v12.5a2.5 2.5 0 1 0 5 0V17H15"/><path d="M9.5 8.5h5M9.5 12h5"/>',
  columns: '<path d="M3.5 20.5h17M4.5 9h15M12 3.5L4.5 7.6V9h15V7.6z"/><path d="M6.5 9v9M10 9v9M14 9v9M17.5 9v9"/>',
  mountain: '<path d="M2.5 19.5L9 8.5l4 6.5 2.5-4 6 8.5z"/><path d="M7.4 11.2L9 12.5l1.6-1.3"/>',
  dove: '<path d="M21 6.5c-1.6 0-3 .6-4 1.6L13 12 4 10l3.5 4.5L5 18.5l6.3-2.1c2.6-.9 4.6-2.8 5.6-5.3L21 6.5z"/><path d="M13 12c-.5-2.5-2.2-4.5-4.5-5.5"/>',
  cross: '<path d="M12 3v18M6.5 8.5h11"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  home: '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 10v3.5l2.2 1.6M10 2.5h4M19 5.5l1.3 1.3"/>',
  palette: '<path d="M12 3a9 9 0 0 0 0 18c1.3 0 2-.8 2-1.8 0-1.4-1.1-1.6-1.1-2.8 0-1 .8-1.6 1.9-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7" r="1.2"/><circle cx="15.5" cy="7.5" r="1.2"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".9"/>',
  list: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01"/>',
  refresh: '<path d="M20 11.5A8 8 0 1 0 17.7 17"/><path d="M20 5v6.5h-6.5"/>',
  link: '<path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1 1"/><path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1-1"/>',
  more: '<circle cx="5.5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18.5" cy="12" r="1.4"/>',
  heart: '<path d="M12 20.3s-8-4.6-8-10.8A4.6 4.6 0 0 1 12 6.8a4.6 4.6 0 0 1 8 2.7c0 6.2-8 10.8-8 10.8z"/>',
};
const FILLED = new Set(['play', 'pause', 'next', 'prev']);
function ic(name, cls = '') {
  return `<svg class="ic ${FILLED.has(name) ? 'fill ' : ''}${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}
let _logoN = 0;
/* Marca do app (chama + livro). Cada cópia recebe ids próprios para os gradientes. */
function logoSVG() {
  const k = ++_logoN;
  return `<svg viewBox="0 0 512 512" aria-hidden="true"><defs>
<linearGradient id="lg-bg-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a1c"/><stop offset="1" stop-color="#1f150d"/></linearGradient>
<radialGradient id="lg-glow-${k}" cx=".5" cy=".38" r=".42"><stop offset="0" stop-color="#ffd98a" stop-opacity=".55"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>
<linearGradient id="lg-fl-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#f6c25a"/><stop offset="1" stop-color="#e08a2c"/></linearGradient>
<linearGradient id="lg-pg-${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e3b8"/><stop offset="1" stop-color="#d9a956"/></linearGradient></defs>
<rect width="512" height="512" rx="112" fill="url(#lg-bg-${k})"/><circle cx="256" cy="200" r="190" fill="url(#lg-glow-${k})"/>
<path d="M256 96c22 40 58 62 58 106a58 58 0 0 1-116 0c0-44 36-66 58-106z" fill="url(#lg-fl-${k})"/>
<path d="M256 168c9 16 22 25 22 42a22 22 0 0 1-44 0c0-17 13-26 22-42z" fill="#fff7dc" opacity=".9"/>
<path d="M96 318c56-26 112-26 152 4v104c-40-28-96-28-152-4z" fill="url(#lg-pg-${k})"/>
<path d="M416 318c-56-26-112-26-152 4v104c40-28 96-28 152-4z" fill="url(#lg-pg-${k})"/>
<path d="M256 322v104" stroke="#8a5a20" stroke-width="6" stroke-linecap="round"/></svg>`;
}
Object.defineProperty(window, 'LOGO_SVG', { get: logoSVG });

;
/* js/02-data.js */
'use strict';
/* Gerado por tools/extract-old.py — não editar à mão. */
/* Livros: [abrev, nome, nome em inglês, versículos por capítulo (ARA)] */
const BOOKS_RAW=[["Gn","Gênesis","Genesis","31,25,24,26,32,22,24,22,29,32,32,20,18,24,21,16,27,33,38,18,34,24,20,67,34,35,46,22,35,43,55,32,20,31,29,43,36,30,23,23,57,38,34,34,28,34,31,22,33,26"],["Êx","Êxodo","Exodus","22,25,22,31,23,30,25,32,35,29,10,51,22,31,27,36,16,27,25,26,36,31,33,18,40,37,21,43,46,38,18,35,23,35,35,38,29,31,43,38"],["Lv","Levítico","Leviticus","17,16,17,35,19,30,38,36,24,20,47,8,59,57,33,34,16,30,37,27,24,33,44,23,55,46,34"],["Nm","Números","Numbers","54,34,51,49,31,27,89,26,23,36,35,16,33,45,41,50,13,32,22,29,35,41,30,25,18,65,23,31,40,16,54,42,56,29,34,13"],["Dt","Deuteronômio","Deuteronomy","46,37,29,49,33,25,26,20,29,22,32,32,18,29,23,22,20,22,21,20,23,30,25,22,19,19,26,68,29,20,30,52,29,12"],["Js","Josué","Joshua","18,24,17,24,15,27,26,35,27,43,23,24,33,15,63,10,18,28,51,9,45,34,16,33"],["Jz","Juízes","Judges","36,23,31,24,31,40,25,35,57,18,40,15,25,20,20,31,13,31,30,48,25"],["Rt","Rute","Ruth","22,23,18,22"],["1Sm","1 Samuel","1 Samuel","28,36,21,22,12,21,17,22,27,27,15,25,23,52,35,23,58,30,24,43,15,23,29,22,44,25,12,25,11,31,13"],["2Sm","2 Samuel","2 Samuel","27,32,39,12,25,23,29,18,13,19,27,31,39,33,37,23,29,33,43,26,22,51,39,25"],["1Rs","1 Reis","1 Kings","53,46,28,34,18,38,51,66,28,29,43,33,34,31,34,34,24,46,21,43,29,54"],["2Rs","2 Reis","2 Kings","18,25,27,44,27,33,20,29,37,36,21,21,25,29,38,20,41,37,37,21,26,20,37,20,30"],["1Cr","1 Crônicas","1 Chronicles","54,55,24,43,26,81,40,40,44,14,47,40,14,17,29,43,27,17,19,8,30,19,32,31,31,32,34,21,30"],["2Cr","2 Crônicas","2 Chronicles","17,18,17,22,14,42,22,18,31,19,23,16,22,15,19,14,19,34,11,37,20,12,21,27,28,23,9,27,36,27,21,33,25,33,27,23"],["Ed","Esdras","Ezra","11,70,13,24,17,22,28,36,15,44"],["Ne","Neemias","Nehemiah","11,20,32,23,19,19,73,18,38,39,36,47,31"],["Et","Ester","Esther","22,23,15,17,14,14,10,17,32,3"],["Jó","Jó","Job","22,13,26,21,27,30,21,22,35,22,20,25,28,22,35,22,16,21,29,29,34,30,17,25,6,14,23,28,25,31,40,22,33,37,16,33,24,41,30,24,34,17"],["Sl","Salmos","Psalms","6,12,8,8,12,10,17,9,20,18,7,8,6,7,5,11,15,50,14,9,13,31,6,10,22,12,14,9,11,12,24,11,22,22,28,12,40,22,13,17,13,11,5,26,17,11,9,14,20,23,19,9,6,7,23,13,11,11,17,12,8,12,11,10,13,20,7,35,36,5,24,20,28,23,10,12,20,72,13,19,16,8,18,12,13,17,7,18,52,17,16,15,5,23,11,13,12,9,9,5,8,28,22,35,45,48,43,13,31,7,10,10,9,8,18,19,2,29,176,7,8,9,4,8,5,6,5,6,8,8,3,18,3,3,21,26,9,8,24,13,10,7,12,15,21,10,20,14,9,6"],["Pv","Provérbios","Proverbs","33,22,35,27,23,35,27,36,18,32,31,28,25,35,33,33,28,24,29,30,31,29,35,34,28,28,27,28,27,33,31"],["Ec","Eclesiastes","Ecclesiastes","18,26,22,16,20,12,29,17,18,20,10,14"],["Ct","Cânticos","Song of Songs","17,17,11,16,16,13,13,14"],["Is","Isaías","Isaiah","31,22,26,6,30,13,25,22,21,34,16,6,22,32,9,14,14,7,25,6,17,25,18,23,12,21,13,29,24,33,9,20,24,17,10,22,38,22,8,31,29,25,28,28,25,13,15,22,26,11,23,15,12,17,13,12,21,14,21,22,11,12,19,12,25,24"],["Jr","Jeremias","Jeremiah","19,37,25,31,31,30,34,22,26,25,23,17,27,22,21,21,27,23,15,18,14,30,40,10,38,24,22,17,32,24,40,44,26,22,19,32,21,28,18,16,18,22,13,30,5,28,7,47,39,46,64,34"],["Lm","Lamentações","Lamentations","22,22,66,22,22"],["Ez","Ezequiel","Ezekiel","28,10,27,17,17,14,27,18,11,22,25,28,23,23,8,63,24,32,14,49,32,31,49,27,17,21,36,26,21,26,18,32,33,31,15,38,28,23,29,49,26,20,27,31,25,24,23,35"],["Dn","Daniel","Daniel","21,49,30,37,31,28,28,27,27,21,45,13"],["Os","Oseias","Hosea","11,23,5,19,15,11,16,14,17,15,12,14,16,9"],["Jl","Joel","Joel","20,32,21"],["Am","Amós","Amos","15,16,15,13,27,14,17,14,15"],["Ob","Obadias","Obadiah","21"],["Jn","Jonas","Jonah","17,10,10,11"],["Mq","Miqueias","Micah","16,13,12,13,15,16,20"],["Na","Naum","Nahum","15,13,19"],["Hc","Habacuque","Habakkuk","17,20,19"],["Sf","Sofonias","Zephaniah","18,15,20"],["Ag","Ageu","Haggai","15,23"],["Zc","Zacarias","Zechariah","21,13,10,14,11,15,14,23,17,12,17,14,9,21"],["Ml","Malaquias","Malachi","14,17,18,6"],["Mt","Mateus","Matthew","25,23,17,25,48,34,29,34,38,42,30,50,58,36,39,28,27,35,30,34,46,46,39,51,46,75,66,20"],["Mc","Marcos","Mark","45,28,35,41,43,56,37,38,50,52,33,44,37,72,47,20"],["Lc","Lucas","Luke","80,52,38,44,39,49,50,56,62,42,54,59,35,35,32,31,37,43,48,47,38,71,56,53"],["Jo","João","John","51,25,36,54,47,71,53,59,41,42,57,50,38,31,27,33,26,40,42,31,25"],["At","Atos","Acts","26,47,26,37,42,15,60,40,43,48,30,25,52,28,41,40,34,28,41,38,40,30,35,27,27,32,44,31"],["Rm","Romanos","Romans","32,29,31,25,21,23,25,39,33,21,36,21,14,23,33,27"],["1Co","1 Coríntios","1 Corinthians","31,16,23,21,13,20,40,13,27,33,34,31,13,40,58,24"],["2Co","2 Coríntios","2 Corinthians","24,17,18,18,21,18,16,24,15,18,33,21,13"],["Gl","Gálatas","Galatians","24,21,29,31,26,18"],["Ef","Efésios","Ephesians","23,22,21,32,33,24"],["Fp","Filipenses","Philippians","30,30,21,23"],["Cl","Colossenses","Colossians","29,23,25,18"],["1Ts","1 Tessalonicenses","1 Thessalonians","10,20,13,18,28"],["2Ts","2 Tessalonicenses","2 Thessalonians","12,17,18"],["1Tm","1 Timóteo","1 Timothy","20,15,16,16,25,21"],["2Tm","2 Timóteo","2 Timothy","18,26,17,22"],["Tt","Tito","Titus","16,15,15"],["Fm","Filemom","Philemon","25"],["Hb","Hebreus","Hebrews","14,18,19,16,14,20,28,13,28,39,40,29,25"],["Tg","Tiago","James","27,26,18,17,20"],["1Pe","1 Pedro","1 Peter","25,25,22,19,14"],["2Pe","2 Pedro","2 Peter","21,22,18"],["1Jo","1 João","1 John","10,29,24,21,21"],["2Jo","2 João","2 John","13"],["3Jo","3 João","3 John","15"],["Jd","Judas","Jude","25"],["Ap","Apocalipse","Revelation","20,29,22,11,14,17,17,13,21,11,19,17,18,20,8,21,18,24,21,15,27,21"]];
/* Trechos para memorizar — referência|tema (o texto vem da ARA) */
const PASSAGES_RAW=`Pv 2:6|s
Pv 1:5|s
Pv 2:3-5|s
Pv 3:13-14|s
Pv 4:7|s
Pv 4:5-6|s
Pv 8:11|s
Pv 8:17|s
Pv 8:34-35|s
Pv 9:9|s
Pv 10:14|s
Pv 11:14|s
Pv 12:1|s
Pv 12:15|s
Pv 13:20|s
Pv 14:8|s
Pv 14:12|s
Pv 15:22|s
Pv 16:16|s
Pv 18:15|s
Pv 19:20|s
Pv 20:5|s
Pv 21:30|s
Pv 22:3|s
Pv 23:23|s
Pv 24:3-4|s
Pv 24:5|s
Pv 28:26|s
Ec 3:1|s
Ec 3:11|s
Ec 7:12|s
Ec 7:19|s
Ec 9:17|s
Ec 9:18|s
Tg 1:5|s
Tg 3:13|s
Tg 3:17|s
Tg 3:18|s
Sl 119:105|s
Sl 119:11|s
Sl 119:97-98|s
Sl 119:130|s
Mt 7:24-25|s
Mt 10:16|s
1Co 1:25|s
1Co 3:18-19|s
Cl 2:3|s
Cl 3:16|s
Cl 4:5|s
Ef 5:15-16|s
Ef 5:17|s
Ef 1:17|s
Rm 12:2|s
Rm 11:33|s
2Tm 3:16-17|s
Js 1:8|s
Hb 4:12|s
Pv 3:5-6|f
Pv 16:9|f
Pv 19:21|f
Pv 18:10|f
Pv 29:25|f
Pv 30:5|f
Hb 11:1|f
Hb 11:6|f
Hb 12:2|f
Hb 4:16|f
Rm 1:16|f
Rm 5:1|f
Rm 5:8|f
Rm 8:1|f
Rm 8:28|f
Rm 8:31|f
Rm 8:38-39|f
Rm 10:17|f
Rm 15:13|f
Ef 2:8-9|f
Ef 3:20|f
Gl 2:20|f
2Co 5:7|f
2Co 5:17|f
2Co 4:18|f
2Co 12:9|f
Fp 1:6|f
Fp 4:6-7|f
Fp 4:13|f
Fp 4:19|f
Tg 1:2-3|f
Tg 1:6|f
Tg 1:12|f
Tg 2:17|f
Tg 5:16|f
Mt 6:33|f
Mt 6:34|f
Mt 6:26|f
Mt 7:7-8|f
Mt 7:11|f
Mt 11:28-30|f
Mt 6:9-10|f
Mt 6:11-13|f
Mt 5:10|f
Jo 3:16|f
Jo 14:6|f
Jo 15:5|f
Is 40:31|f
Is 41:10|f
Lm 3:22-23|f
Js 1:9|f
Sl 16:8|f
Sl 27:1|f
Sl 55:22|f
Sl 56:3|f
1Pe 5:7|f
1Co 10:13|f
2Tm 1:7|f
1Ts 5:16-18|f
Pv 4:23|c
Pv 4:26-27|c
Pv 10:9|c
Pv 11:3|c
Pv 11:25|c
Pv 14:29|c
Pv 16:32|c
Pv 17:17|c
Pv 17:22|c
Pv 19:11|c
Pv 19:17|c
Pv 20:7|c
Pv 21:3|c
Pv 21:21|c
Pv 22:1|c
Pv 25:28|c
Pv 27:17|c
Pv 28:13|c
Pv 3:3-4|c
Pv 3:27|c
Pv 24:16|c
Pv 24:17|c
Pv 25:21-22|c
Ec 7:9|c
Ec 4:9-10|c
Ec 4:12|c
Tg 1:22|c
Tg 1:27|c
Tg 4:7|c
Tg 4:8|c
Tg 4:17|c
Mt 5:6|c
Mt 5:7-9|c
Mt 5:13|c
Mt 5:14-16|c
Mt 5:44|c
Mt 6:19-21|c
Mt 6:24|c
Mt 6:14-15|c
Mt 7:12|c
Mt 7:13-14|c
Mt 22:37-39|c
Rm 12:9-10|c
Rm 12:12|c
Rm 12:17-18|c
Rm 12:21|c
Rm 13:8|c
1Co 13:4-5|c
1Co 13:6-7|c
1Co 13:13|c
1Co 15:33|c
1Co 16:13-14|c
Gl 5:22-23|c
Gl 6:7|c
Gl 6:2|c
Ef 4:32|c
Ef 4:26|c
Cl 3:12-13|c
Cl 3:14|c
Cl 3:2|c
Fp 4:8|c
Fp 4:11|c
1Tm 6:6|c
1Tm 6:10|c
1Tm 4:12|c
2Tm 2:22|c
Hb 13:5|c
Sl 51:10|c
1Sm 16:7|c
Pv 10:19|p
Pv 12:18|p
Pv 12:22|p
Pv 12:25|p
Pv 13:3|p
Pv 15:1|p
Pv 15:4|p
Pv 15:23|p
Pv 15:28|p
Pv 16:24|p
Pv 17:9|p
Pv 17:27-28|p
Pv 18:13|p
Pv 18:21|p
Pv 21:23|p
Pv 25:11|p
Pv 25:15|p
Pv 26:20|p
Pv 29:11|p
Pv 29:20|p
Pv 31:8-9|p
Pv 31:26|p
Ec 5:2|p
Ec 3:7|p
Ec 10:12|p
Tg 1:19-20|p
Tg 1:26|p
Tg 3:2|p
Tg 3:5|p
Tg 3:9-10|p
Tg 4:11|p
Tg 5:12|p
Mt 5:37|p
Mt 12:36-37|p
Lc 6:45|p
Ef 4:29|p
Ef 4:25|p
Ef 4:15|p
Ef 4:31|p
Cl 4:6|p
Cl 3:8-9|p
Fp 2:14|p
1Pe 3:10|p
1Pe 3:15|p
Sl 141:3|p
2Tm 2:23-24|p
Pv 6:6-8|t
Pv 6:10-11|t
Pv 10:4|t
Pv 10:5|t
Pv 12:11|t
Pv 12:24|t
Pv 13:4|t
Pv 13:11|t
Pv 14:23|t
Pv 16:3|t
Pv 20:4|t
Pv 20:13|t
Pv 21:5|t
Pv 22:29|t
Pv 24:27|t
Pv 27:23|t
Pv 3:9-10|t
Pv 11:24|t
Pv 23:4-5|t
Ec 9:10|t
Ec 3:12-13|t
Ec 5:12|t
Ec 5:10|t
Ec 11:4|t
Ec 11:6|t
Ec 4:6|t
Ec 10:18|t
Cl 3:23-24|t
Cl 3:17|t
1Co 15:58|t
1Co 10:31|t
1Co 4:2|t
1Co 9:24|t
Gl 6:9|t
Gl 6:10|t
2Ts 3:10|t
1Ts 4:11-12|t
Ef 4:28|t
Ef 6:7|t
Ef 2:10|t
Fp 3:13-14|t
2Tm 2:15|t
2Tm 4:7|t
2Co 9:6-7|t
Tg 5:7|t
Mt 25:21|t
Lc 16:10|t
Lc 14:28|t
Mt 9:37-38|t
Sl 128:2|t
Gn 2:15|t
Pv 1:7|m
Pv 9:10|m
Pv 3:7|m
Pv 8:13|m
Pv 10:27|m
Pv 14:26|m
Pv 14:27|m
Pv 15:16|m
Pv 15:33|m
Pv 16:6|m
Pv 19:23|m
Pv 23:17|m
Pv 31:30|m
Pv 15:3|m
Pv 5:21|m
Ec 12:13-14|m
Ec 12:1|m
Ec 3:14|m
Ec 5:1|m
Jó 28:28|m
Sl 25:14|m
Sl 33:8|m
Sl 33:18|m
Sl 128:1|m
Sl 147:11|m
Sl 145:18-19|m
Sl 86:11|m
Is 33:6|m
Is 55:8-9|m
Dt 10:12|m
Dt 6:5|m
1Sm 15:22|m
Mt 10:28|m
2Co 7:1|m
Fp 2:12-13|m
Hb 12:28-29|m
1Pe 1:15-16|m
1Pe 2:17|m
Rm 11:36|m
Ap 4:11|m
Hc 2:20|m
Pv 3:34|h
Pv 11:2|h
Pv 13:10|h
Pv 16:5|h
Pv 16:18|h
Pv 16:19|h
Pv 18:12|h
Pv 22:4|h
Pv 25:6-7|h
Pv 26:12|h
Pv 27:1|h
Pv 27:2|h
Pv 29:23|h
Pv 16:2|h
Ec 7:8|h
Ec 7:20|h
Tg 4:6|h
Tg 4:10|h
Tg 4:14-15|h
Tg 1:21|h
Mt 5:3-5|h
Mt 6:1|h
Mt 6:3-4|h
Mt 6:6|h
Mt 7:1-2|h
Mt 7:3-5|h
Mt 18:4|h
Mt 20:26-28|h
Mt 23:12|h
Lc 17:10|h
Jo 3:30|h
Jo 13:14-15|h
Rm 12:3|h
Rm 12:16|h
1Co 1:27|h
1Co 4:7|h
1Co 10:12|h
1Co 8:1|h
2Co 4:7|h
Gl 6:3|h
Gl 6:14|h
Ef 4:2-3|h
Fp 2:3-4|h
Fp 2:5-7|h
Fp 2:8|h
1Pe 5:5-6|h
Is 57:15|h
Is 66:2|h
Jr 9:23-24|h
Mq 6:8|h
Sl 51:17|h
Sl 25:9|h
2Cr 7:14|h`;
/* Histórias — era|título|capítulos */
const STORIES_RAW=`o|A Criação|Gn 1-2
o|A queda no Éden|Gn 3
o|Caim e Abel|Gn 4
o|Enoque andou com Deus|Gn 5
o|A arca de Noé e o dilúvio|Gn 6-9
o|A Torre de Babel|Gn 11
p|O chamado de Abraão|Gn 12
p|Abraão e Ló se separam|Gn 13-14
p|A aliança de Deus com Abraão|Gn 15
p|Agar e Ismael|Gn 16
p|Sodoma e Gomorra|Gn 18-19
p|O nascimento de Isaque|Gn 21
p|O sacrifício de Isaque|Gn 22
p|Rebeca, a esposa de Isaque|Gn 24
p|Esaú vende a primogenitura|Gn 25
p|Jacó recebe a bênção de Isaque|Gn 27
p|A escada de Jacó|Gn 28
p|Jacó, Raquel e Lia|Gn 29-30
p|Jacó luta com o anjo|Gn 32-33
p|José, seus sonhos e a venda pelos irmãos|Gn 37
p|José na casa de Potifar e na prisão|Gn 39-40
p|José interpreta os sonhos de Faraó|Gn 41
p|José se revela aos irmãos|Gn 42-45
p|Jacó no Egito e a morte de José|Gn 46-50
e|Moisés salvo das águas|Êx 1-2
e|A sarça ardente|Êx 3-4
e|As dez pragas do Egito|Êx 7-11
e|A Páscoa|Êx 12
e|A travessia do Mar Vermelho|Êx 14-15
e|O maná e as codornizes|Êx 16
e|Água da rocha e a vitória sobre Amaleque|Êx 17
e|Os Dez Mandamentos no Sinai|Êx 19-20
e|O bezerro de ouro|Êx 32
e|Moisés vê a glória de Deus|Êx 33-34
e|O Tabernáculo é levantado|Êx 40
e|Os doze espias|Nm 13-14
e|A vara de Arão floresce|Nm 17
e|A serpente de bronze|Nm 21
e|Balaão e a jumenta|Nm 22-24
e|As últimas palavras e a morte de Moisés|Dt 31-34
j|Raabe e os espias|Js 2
j|A travessia do Jordão|Js 3-4
j|A queda de Jericó|Js 6
j|O pecado de Acã|Js 7
j|O sol se detém em Gibeão|Js 10
j|“Eu e a minha casa serviremos ao Senhor”|Js 24
j|Débora e Baraque|Jz 4-5
j|Gideão e os trezentos|Jz 6-8
j|Sansão|Jz 13-16
j|Rute e Noemi|Rt 1-4
r|Ana e o nascimento de Samuel|1Sm 1-2
r|Deus chama o menino Samuel|1Sm 3
r|A arca nas mãos dos filisteus|1Sm 4-6
r|Saul, o primeiro rei|1Sm 9-10
r|Saul é rejeitado|1Sm 15
r|Davi é ungido rei|1Sm 16
r|Davi e Golias|1Sm 17
r|A amizade de Davi e Jônatas|1Sm 18-20
r|Davi poupa a vida de Saul|1Sm 24
r|Abigail|1Sm 25
r|Saul e a feiticeira de En-Dor|1Sm 28
r|Davi rei; a arca vai a Jerusalém|2Sm 5-6
r|A aliança com Davi|2Sm 7
r|Davi e Mefibosete|2Sm 9
r|Davi e Bate-Seba|2Sm 11-12
r|A revolta de Absalão|2Sm 15-18
r|Salomão pede sabedoria|1Rs 3
r|O templo de Salomão|1Rs 6-8
r|A rainha de Sabá|1Rs 10
d|O reino se divide|1Rs 12
d|Elias, os corvos e a viúva de Sarepta|1Rs 17
d|Elias no monte Carmelo|1Rs 18
d|Elias no Horebe: o cicio tranquilo|1Rs 19
d|A vinha de Nabote|1Rs 21
d|Elias sobe ao céu|2Rs 2
d|Eliseu, o azeite da viúva e a sunamita|2Rs 4
d|A cura de Naamã|2Rs 5
d|Os carros de fogo ao redor de Eliseu|2Rs 6
d|Ezequias e Senaqueribe|2Rs 18-19
d|A doença de Ezequias|2Rs 20
d|Josias encontra o livro da Lei|2Rs 22-23
d|A queda de Jerusalém|2Rs 25
d|Jó: provação e paciência|Jó 1-2
d|Deus responde a Jó|Jó 38-42
d|A visão de Isaías no templo|Is 6
d|O Servo sofredor|Is 53
d|O chamado de Jeremias|Jr 1
d|Jeremias na casa do oleiro|Jr 18
d|O vale de ossos secos|Ez 37
d|Jonas e o grande peixe|Jn 1-4
x|Daniel e seus amigos na Babilônia|Dn 1
x|O sonho da estátua|Dn 2
x|A fornalha ardente|Dn 3
x|A escrita na parede|Dn 5
x|Daniel na cova dos leões|Dn 6
x|O retorno e a reconstrução do templo|Ed 1-6
x|Ester, rainha “para um tempo como este”|Et 1-10
x|Neemias reconstrói os muros|Ne 1-6
x|Esdras lê a Lei ao povo|Ne 8
v|O anúncio a Zacarias e a Maria|Lc 1
v|O nascimento de Jesus|Lc 2
v|Os magos do Oriente|Mt 2
v|João Batista e o batismo de Jesus|Mt 3
v|A tentação no deserto|Mt 4
v|O Sermão do Monte|Mt 5-7
v|As bodas de Caná|Jo 2
v|Nicodemos: nascer de novo|Jo 3
v|A mulher samaritana|Jo 4
v|O paralítico baixado pelo telhado|Mc 2
v|Jesus acalma a tempestade|Mc 4
v|O endemoninhado gadareno e a filha de Jairo|Mc 5
v|A mulher pecadora perdoada|Lc 7
v|Marta e Maria|Lc 10
v|A multiplicação dos pães|Jo 6
v|Jesus anda sobre as águas|Mt 14
v|A transfiguração|Mt 17
v|O cego de nascença|Jo 9
v|O Bom Pastor|Jo 10
v|A ressurreição de Lázaro|Jo 11
v|Zaqueu|Lc 19
v|A entrada triunfal em Jerusalém|Mt 21
v|A Última Ceia e o lava-pés|Jo 13
v|Getsêmani e a prisão de Jesus|Mt 26
v|A crucificação|Mt 27
v|A ressurreição|Mt 28
v|O caminho de Emaús|Lc 24
v|Jesus restaura Pedro|Jo 21
b|O semeador e o joio|Mt 13
b|O credor incompassivo|Mt 18
b|Os trabalhadores da vinha|Mt 20
b|As dez virgens e os talentos|Mt 25
b|O bom samaritano|Lc 10
b|O rico insensato|Lc 12
b|A ovelha perdida e o filho pródigo|Lc 15
b|O rico e Lázaro|Lc 16
b|O fariseu e o publicano|Lc 18
i|A ascensão de Jesus|At 1
i|Pentecostes|At 2
i|O coxo da Porta Formosa|At 3-4
i|Ananias e Safira|At 5
i|O martírio de Estêvão|At 6-7
i|Filipe e o eunuco etíope|At 8
i|A conversão de Saulo|At 9
i|Pedro e Cornélio|At 10-11
i|Pedro liberto da prisão|At 12
i|A primeira viagem missionária|At 13-14
i|O concílio de Jerusalém|At 15
i|Paulo e Silas na prisão de Filipos|At 16
i|Paulo no Areópago|At 17
i|O naufrágio de Paulo|At 27-28
a|A visão de Cristo glorificado|Ap 1
a|As cartas às sete igrejas|Ap 2-3
a|O trono de Deus e o Cordeiro|Ap 4-5
a|Novo céu e nova terra|Ap 21-22`;
/* Ordem sugerida dos Salmos: [salmo, v. inicial, v. final, ativo] */
const PSALM_QUEUE_DEFAULT=[[1],[15],[23],[19],[37,1,20],[37,21,40],[90],[111],[112],[127],[139],[8],[121],[32],[34],[46],[91],[100],[103],[131],[133],[119,1,24,false],[119,25,48,false],[119,49,72,false],[119,73,96,false],[119,97,120,false],[119,121,144,false],[119,145,160,false],[119,161,176,false]];

;
/* js/03-books.js */
'use strict';
/* ================= Livros, capítulos e referências ================= */
const BOOKS = BOOKS_RAW.map((b, i) => ({ i, ab: b[0], name: b[1], en: b[2], vv: b[3].split(',').map(Number), nt: i >= 39 }));
const CH = [];
BOOKS.forEach((b) => { b.first = CH.length; b.vv.forEach((v, c) => CH.push({ b: b.i, c: c + 1, v })); });
const TOTAL_V = CH.reduce((a, c) => a + c.v, 0);
const GROUPS = [['Pentateuco', 0, 4], ['Livros históricos', 5, 16], ['Livros poéticos', 17, 21], ['Profetas maiores', 22, 26], ['Profetas menores', 27, 38],
  ['Evangelhos e Atos', 39, 43], ['Cartas de Paulo', 44, 56], ['Cartas gerais', 57, 64], ['Apocalipse', 65, 65]];
const groupOf = (i) => GROUPS.find(([, a, z]) => i >= a && i <= z)[0];

const k1 = (s) => String(s).toLowerCase().replace(/[\s.]/g, '');
const BK1 = new Map(), BK2 = new Map();
BOOKS.forEach((b) => { BK1.set(k1(b.ab), b); BK1.set(k1(b.name), b); });
BOOKS.forEach((b) => [b.ab, b.name, b.en].forEach((x) => { const k = norm(x); if (!BK2.has(k)) BK2.set(k, b); }));
const ALIAS = {
  sal: 'Sl', salmo: 'Sl', ps: 'Sl', slm: 'Sl', prov: 'Pv', pr: 'Pv', ecl: 'Ec', ecle: 'Ec', tia: 'Tg', hab: 'Hc', fil: 'Fp', flp: 'Fp', col: 'Cl', apoc: 'Ap',
  gen: 'Gn', ge: 'Gn', exo: 'Êx', ex: 'Êx', lev: 'Lv', num: 'Nm', deut: 'Dt', jos: 'Js', jui: 'Jz', jz: 'Jz', rute: 'Rt', mat: 'Mt', mar: 'Mc', marc: 'Mc', luc: 'Lc',
  joao: 'Jo', jo: 'Jo', atos: 'At', rom: 'Rm', ro: 'Rm', gal: 'Gl', efe: 'Ef', heb: 'Hb', job: 'Jó', isa: 'Is', jer: 'Jr', ez: 'Ez', eze: 'Ez',
  dan: 'Dn', cant: 'Ct', cantares: 'Ct', cantico: 'Ct', canticos: 'Ct', canticodoscanticos: 'Ct', lam: 'Lm', lamentacoesdejeremias: 'Lm', os: 'Os', oseias: 'Os',
  miq: 'Mq', miqueias: 'Mq', ag: 'Ag', zac: 'Zc', mal: 'Ml', ap: 'Ap', apo: 'Ap', ne: 'Ne', ed: 'Ed', est: 'Et', obd: 'Ob', jonas: 'Jn', naum: 'Na', sof: 'Sf',
  tito: 'Tt', filemon: 'Fm', filemom: 'Fm', jud: 'Jd', judas: 'Jd', tg: 'Tg', tiago: 'Tg',
};
function findBook(s) {
  const raw = String(s).trim();
  const n = norm(raw);
  const b = BK1.get(k1(raw)) || BK2.get(n) || (ALIAS[n] && BK1.get(k1(ALIAS[n])));
  if (b) return b;
  /* "1 jo", "2co", "1 sam" … */
  const m = n.match(/^([123])(.+)$/);
  if (m) {
    const rest = m[2];
    const cands = BOOKS.filter((x) => x.name.startsWith(m[1] + ' ') && norm(x.name.slice(2)).startsWith(rest));
    if (cands.length === 1) return cands[0];
    const ab = BOOKS.find((x) => norm(x.ab) === m[1] + rest);
    if (ab) return ab;
  }
  /* prefixo único do nome ("gene", "filip") */
  if (n.length >= 3) {
    const pref = BOOKS.filter((x) => norm(x.name).startsWith(n));
    if (pref.length === 1) return pref[0];
  }
  return null;
}
const REF_RE = /^\s*((?:[1-3]\s*)?[^\d\s][^\d]*?)\.?\s*(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(?:(\d+)\s*[:.]\s*)?(\d+))?)?\s*$/;
function parseRef(ref) {
  const m = String(ref).match(REF_RE); if (!m) return null;
  const b = findBook(m[1].trim()); if (!b) return null;
  const c = +m[2], v1 = m[3] ? +m[3] : null, c2 = m[4] ? +m[4] : c, v2 = m[5] ? +m[5] : v1;
  if (c < 1 || c > b.vv.length) return null;
  return { b, c, v1, c2, v2, rest: String(ref).trim().slice(m[1].length).trim() };
}
/* Busca flexível: "jo 3 16", "sl23", "1co 13:4-7", "joão 3" */
function parseLooseRef(q) {
  const s = String(q).trim().replace(/\s+/g, ' ');
  const m = s.match(/^([1-3]?\s?[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ.\s]*?)\s*(\d{1,3})(?:\s*[:.,\s]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?\s*$/);
  if (!m) return null;
  const b = findBook(m[1]); if (!b) return null;
  const c = +m[2]; if (c < 1 || c > b.vv.length) return null;
  const v1 = m[3] ? +m[3] : null; const v2 = m[4] ? +m[4] : v1;
  if (v1 && (v1 < 1 || v1 > b.vv[c - 1])) return { b, c, v1: null, v2: null };
  return { b, c, v1, v2: v2 && v2 >= v1 ? Math.min(v2, b.vv[c - 1]) : v1 };
}
function fullRef(ref) { const r = parseRef(ref); return r ? `${r.b.name} ${r.rest}` : ref; }
function refKey(ref) { const r = parseRef(ref); return r ? `${r.b.i}.${r.c}.${r.v1}.${r.c2}.${r.v2}` : norm(ref); }
function verseCount(ref) {
  const r = parseRef(ref); if (!r) return 1;
  if (r.v1 == null) return r.b.vv[r.c - 1] || 1;
  if (r.c2 === r.c) return Math.max(1, r.v2 - r.v1 + 1);
  let n = (r.b.vv[r.c - 1] || 0) - r.v1 + 1;
  for (let c = r.c + 1; c < r.c2; c++) n += r.b.vv[c - 1] || 0;
  return n + r.v2;
}
const chShort = (ci) => `${BOOKS[CH[ci].b].ab} ${CH[ci].c}`;
const chLabel = (ci) => (CH[ci].b === 18 ? `Salmo ${CH[ci].c}` : `${BOOKS[CH[ci].b].name} ${CH[ci].c}`);
const ciOf = (b, c) => BOOKS[b].first + c - 1;
const singleCh = (b) => BOOKS[b].vv.length === 1;

/* Nomes falados pelo narrador */
const ORD_M = ['', 'Primeiro', 'Segundo', 'Terceiro'], ORD_F = ['', 'Primeira', 'Segunda', 'Terceira'];
function spokenBook(b) {
  const m = b.name.match(/^([1-3]) (.+)$/);
  if (!m) return b.name === 'Lamentações' ? 'Lamentações de Jeremias' : b.name;
  return `${(b.nt ? ORD_F : ORD_M)[+m[1]]} ${m[2]}`;
}
function spokenChapter(ci) {
  const c = CH[ci], b = BOOKS[c.b];
  if (b.i === 18) return `Salmo ${c.c}.`;
  if (singleCh(b.i)) return `${spokenBook(b)}.`;
  return `${spokenBook(b)}, capítulo ${c.c}.`;
}

;
/* js/10-state.js */
'use strict';
/* ================= Estado (salvo no aparelho) ================= */
const KEY = 'lampada.v2';
const OLD_KEY = 'lampada.biblia90.v1';
let S;
const THEMES = { s: 'Sabedoria', f: 'Fé', c: 'Caráter', p: 'Palavras', t: 'Trabalho', m: 'Temor do Senhor', h: 'Humildade' };

function newPassage(ref, theme, text = '', src = 'ara') {
  return { id: uid(), ref, theme, text, src, reads: 0, best: 0, learnedOn: null, stage: 0, due: null, lapses: 0, reviews: 0 };
}
function buildDefaultPassages() {
  const by = {};
  PASSAGES_RAW.trim().split('\n').forEach((line) => {
    const [ref, th] = line.split('|');
    if (ref && th) (by[th] = by[th] || []).push(newPassage(ref.trim(), th.trim()));
  });
  /* intercala os temas: um de cada por vez */
  const out = []; let i = 0, added = true;
  while (added) { added = false; for (const th of Object.keys(THEMES)) { if (by[th] && by[th][i]) { out.push(by[th][i]); added = true; } } i++; }
  return out;
}
const psCount = (n) => BOOKS[18].vv[n - 1] || 0;
function defaultQueue() {
  return PSALM_QUEUE_DEFAULT.map(([n, f, t, a]) => ({ id: uid(), n, from: f || 1, to: t || psCount(n), active: a !== false, doneOn: null }));
}
function defaultSettings() {
  return {
    setupDone: false, start: todayStr(), days: 90, dailyNew: 3, theme: 'auto', reminder: '07:00',
    reader: { size: 19, lh: 1.72, font: 'serif', layout: 'lines', vnums: true, justify: false },
    narr: { voice: '', rate: 1, vnums: false, cont: true, follow: true, heading: true },
  };
}
function defaultState() {
  return {
    v: 2, created: todayStr(), settings: defaultSettings(), passages: buildDefaultPassages(), psalmQueue: defaultQueue(), psalmWeeks: {},
    plan: null, read: {}, log: {}, best: 0, schedule: {}, hl: {}, reflections: [], ach: {}, reviewLog: [], notified: '',
    pos: { ci: 0, v: 1 }, recent: [],
  };
}
/* ---------- Leitura segura de dados salvos ou de backups (só valores válidos entram) ---------- */
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const safeId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(v) ? v : uid());
const str = (v, max = 5000) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, a, b, d) => { const n = +v; return Number.isFinite(n) ? clamp(n, a, b) : d; };
const int = (v, a, b, d) => Math.round(num(v, a, b, d));
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const HL_CODES = ['y', 'g', 'b', 'p', 'v'];
function validPlan(pl) {
  if (!isObj(pl) || !isDate(pl.start) || !Array.isArray(pl.days) || !pl.days.length || pl.days.length > 2000) return false;
  let n = 0;
  for (const d of pl.days) {
    if (!Array.isArray(d)) return false;
    for (const ci of d) { if (!Number.isInteger(ci) || ci < 0 || ci >= CH.length) return false; n++; }
  }
  return n <= CH.length * 2;
}
function migrate(o) {
  if (!isObj(o)) throw new Error('dados inválidos');
  const d = defaultState();
  const os = isObj(o.settings) ? o.settings : {};
  const st = defaultSettings();
  st.setupDone = !!os.setupDone;
  st.start = isDate(os.start) ? os.start : st.start;
  st.days = int(os.days, 30, 730, 90);
  st.dailyNew = int(os.dailyNew, 1, 10, 3);
  st.theme = ['auto', 'light', 'sepia', 'dark', 'black'].includes(os.theme) ? os.theme : 'auto';
  st.reminder = /^\d\d:\d\d$/.test(os.reminder || '') ? os.reminder : '07:00';
  const r = isObj(os.reader) ? os.reader : {};
  st.reader = {
    size: int(r.size != null ? r.size : (os.readerSize ? os.readerSize * 16 : 19), 15, 30, 19),
    lh: [1.5, 1.72, 1.95].includes(+r.lh) ? +r.lh : 1.72,
    font: r.font === 'sans' ? 'sans' : 'serif',
    layout: r.layout === 'flow' ? 'flow' : 'lines',
    vnums: r.vnums !== false, justify: r.justify === true,
  };
  const nr = isObj(os.narr) ? os.narr : {};
  st.narr = { voice: str(nr.voice, 300), rate: num(nr.rate, 0.5, 2, 1), vnums: nr.vnums === true, cont: nr.cont !== false, follow: nr.follow !== false, heading: nr.heading !== false };

  const s = { v: 2, created: isDate(o.created) ? o.created : d.created, settings: st };
  /* v1 → v2: os textos de memorização passam a vir da ARA sempre que a referência é reconhecida */
  if ((+o.v || 1) < 2 || o.migratedFrom === 'v1') s.migratedFrom = 'v1';
  if (o.migNoteSeen === true) s.migNoteSeen = true;
  if (isDate(o.lastBackup)) s.lastBackup = o.lastBackup;

  const seen = new Set();
  s.passages = (Array.isArray(o.passages) ? o.passages : d.passages).filter((p) => isObj(p) && typeof p.ref === 'string' && p.ref.trim()).map((p) => {
    let id = safeId(p.id); if (seen.has(id)) id = uid(); seen.add(id);
    const q = {
      id, ref: str(p.ref, 80).trim(), theme: THEMES[p.theme] ? p.theme : 's', text: str(p.text, 4000), src: p.src === 'custom' ? 'custom' : 'ara',
      reads: int(p.reads, 0, 999, 0), best: int(p.best, 0, 100, 0), learnedOn: isDate(p.learnedOn) ? p.learnedOn : null,
      stage: int(p.stage, 0, 6, 0), due: isDate(p.due) ? p.due : null, lapses: int(p.lapses, 0, 99999, 0), reviews: int(p.reviews, 0, 99999, 0),
    };
    if (q.learnedOn && !q.due) q.due = addDays(q.learnedOn, 1);
    if (q.src === 'ara' && !parseRef(q.ref)) q.src = 'custom';
    if (q.src === 'custom' && !q.text && parseRef(q.ref)) q.src = 'ara';
    return q;
  }).filter((q) => q.src === 'ara' || q.text);
  const pids = new Set(s.passages.map((p) => p.id));

  const qseen = new Set();
  s.psalmQueue = (Array.isArray(o.psalmQueue) ? o.psalmQueue : d.psalmQueue).filter((q) => isObj(q) && Number.isInteger(+q.n) && +q.n >= 1 && +q.n <= 150).map((q) => {
    const n = +q.n, max = psCount(n); let id = safeId(q.id); if (qseen.has(id)) id = uid(); qseen.add(id);
    const from = int(q.from, 1, max, 1);
    return { id, n, from, to: int(q.to, from, max, max), active: q.active !== false, doneOn: isDate(q.doneOn) ? q.doneOn : null };
  });
  const qids = new Set(s.psalmQueue.map((q) => q.id));
  s.psalmWeeks = {};
  if (isObj(o.psalmWeeks)) Object.entries(o.psalmWeeks).forEach(([k, w]) => {
    if (!isDate(k) || !isObj(w) || !qids.has(w.qid)) return;
    const parts = {}; if (isObj(w.parts)) Object.entries(w.parts).forEach(([i, v]) => { if (/^[0-6]$/.test(i) && v) parts[i] = true; });
    const test = isObj(w.test) ? { best: int(w.test.best, 0, 100, 0), date: isDate(w.test.date) ? w.test.date : k } : null;
    s.psalmWeeks[k] = { qid: w.qid, parts, test, repeat: w.repeat === true };
  });

  s.plan = validPlan(o.plan) ? { start: o.plan.start, days: o.plan.days.map((x) => x.slice()) } : null;
  s.read = {};
  if (isObj(o.read)) Object.entries(o.read).forEach(([k, v]) => { const ci = +k; if (Number.isInteger(ci) && ci >= 0 && ci < CH.length && v) s.read[ci] = isDate(v) ? v : d.created; });
  s.log = {};
  if (isObj(o.log)) Object.entries(o.log).forEach(([k, v]) => { if (isDate(k) && isObj(v)) s.log[k] = { r: v.r ? 1 : 0, n: v.n ? 1 : 0, s: v.s ? 1 : 0, l: v.l ? 1 : 0 }; });
  s.best = int(o.best, 0, 100000, 0);
  s.schedule = {};
  if (isObj(o.schedule)) Object.entries(o.schedule).forEach(([k, ids]) => { if (!isDate(k) || !Array.isArray(ids)) return; const ok = ids.filter((x) => pids.has(x)); if (ok.length) s.schedule[k] = [...new Set(ok)]; });
  s.hl = {};
  if (isObj(o.hl)) Object.entries(o.hl).forEach(([k, h]) => {
    const m = /^(\d+):(\d+)$/.exec(k); if (!m || !isObj(h)) return;
    const ci = +m[1], v = +m[2]; if (ci >= CH.length || v < 1 || v > CH[ci].v + 2) return;
    const x = { c: HL_CODES.includes(h.c) ? h.c : '', d: isDate(h.d) ? h.d : '', n: str(h.n, 4000), t: str(h.t, 300) };
    if (x.c || x.n) s.hl[`${ci}:${v}`] = x;
  });
  s.reflections = (Array.isArray(o.reflections) ? o.reflections : []).filter((r) => isObj(r) && typeof r.text === 'string' && r.text.trim()).map((r) => ({
    id: safeId(r.id), date: isDate(r.date) ? r.date : d.created, ts: num(r.ts, 0, 9e15, 0), kind: str(r.kind, 4), key: str(r.key, 80), label: str(r.label, 120) || 'Reflexão', text: str(r.text, 10000),
  }));
  const achIds = new Set(['first', 'v10', 'v50', 'v100', 'v270', 'ps1', 'ps5', 'ps10', 'pent', 'hist', 'poet', 'prof', 'at', 'evang', 'nt', 'biblia', 's7', 's30', 's90', 'r100', 'j10']);
  s.ach = {};
  if (isObj(o.ach)) Object.entries(o.ach).forEach(([k, v]) => { if (achIds.has(k) && isDate(v)) s.ach[k] = v; });
  s.reviewLog = (Array.isArray(o.reviewLog) ? o.reviewLog : []).filter((x) => isObj(x) && isDate(x.d)).slice(-5000).map((x) => ({ d: x.d, id: str(x.id, 40), r: int(x.r, 0, 3, 0) }));
  s.notified = isDate(o.notified) ? o.notified : '';
  const pos = isObj(o.pos) ? o.pos : {};
  s.pos = Number.isInteger(pos.ci) && CH[pos.ci] ? { ci: pos.ci, v: int(pos.v, 1, CH[pos.ci].v, 1) } : d.pos;
  s.recent = (Array.isArray(o.recent) ? o.recent : []).filter((ci) => Number.isInteger(ci) && CH[ci]).slice(0, 12);
  if (s.settings.setupDone && !s.plan) s.plan = buildPlan(s.settings.start, s.settings.days);
  return s;
}
/* Retorna de onde vieram os dados: 'v2', 'v1' (app antigo) ou 'new' */
function load() {
  try { const raw = localStorage.getItem(KEY); if (raw) { S = migrate(JSON.parse(raw)); return 'v2'; } } catch (e) { console.warn(e); }
  try { const raw = localStorage.getItem(OLD_KEY); if (raw) { S = migrate(JSON.parse(raw)); save(); return 'v1'; } } catch (e) { console.warn(e); }
  S = defaultState();
  return 'new';
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Não foi possível salvar neste aparelho.'); }
}
const byId = (id) => S.passages.find((p) => p.id === id);

;
/* js/11-bible.js */
'use strict';
/* ================= Texto bíblico (ARA) ================= */
const BIBLE = { ready: false, c: null, name: 'Almeida Revista e Atualizada', short: 'ARA' };
const BIBLE_KEY = 'bible:ARA:v1';
const _ptCache = new Map();
function bibleSet(data) {
  if (!data || !Array.isArray(data.c) || data.c.length !== CH.length) throw new Error('Texto bíblico inválido');
  BIBLE.c = data.c; BIBLE.ready = true; BIBLE.name = data.name || BIBLE.name;
  _ptCache.clear(); _idx = null;
}
async function gunzipToText(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Response(stream).text();
}
/* Procura o texto: embutido (PC) → salvo no aparelho → arquivo local (desenvolvimento) */
async function bibleInit() {
  if (window.LAMPADA_EMBED) {
    const bin = Uint8Array.from(atob(window.LAMPADA_EMBED), (c) => c.charCodeAt(0));
    bibleSet(JSON.parse(await gunzipToText(bin)));
    window.LAMPADA_EMBED = null;
    return true;
  }
  try { const d = await IDB.get(BIBLE_KEY); if (d) { bibleSet(d); return true; } } catch (e) { console.warn(e); }
  if (CFG.target === 'dev') {
    try { const r = await fetch('../data/ara.json'); if (r.ok) { bibleSet(await r.json()); return true; } } catch (e) { /* sem arquivo local */ }
  }
  return false;
}
const normKey = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/* Baixa o texto cifrado do site e abre com a chave pessoal (só na primeira vez) */
async function bibleUnlock(key, onStep) {
  const step = (s) => onStep && onStep(s);
  if (!window.crypto || !crypto.subtle) throw new Error('secure');
  step('Baixando o texto…');
  let r;
  try { r = await fetch('data/ara.enc', { cache: 'no-store' }); } catch (e) { throw new Error('net'); }
  if (!r.ok) throw new Error('net');
  const buf = new Uint8Array(await r.arrayBuffer());
  if (String.fromCharCode(...buf.slice(0, 4)) !== 'LMP1') throw new Error('format');
  const iter = new DataView(buf.buffer, buf.byteOffset).getUint32(4);
  const salt = buf.slice(8, 24), iv = buf.slice(24, 36), body = buf.slice(36);
  step('Abrindo com a sua chave…');
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(normKey(key)), 'PBKDF2', false, ['deriveKey']);
  const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  let plain;
  try { plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, body); } catch (e) { throw new Error('key'); }
  step('Preparando a Bíblia…');
  const data = JSON.parse(await gunzipToText(new Uint8Array(plain)));
  bibleSet(data);
  try { await IDB.set(BIBLE_KEY, data); } catch (e) { console.warn(e); }
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* opcional */ }
  return true;
}

const chapter = (ci) => (BIBLE.c && BIBLE.c[ci]) || [];
const verseText = (ci, v) => chapter(ci)[v - 1] || '';
function refVerses(ref) {
  const r = parseRef(ref); if (!r || !BIBLE.ready) return [];
  const out = [];
  for (let c = r.c; c <= r.c2; c++) {
    const ci = r.b.first + c - 1, arr = chapter(ci);
    const a = (c === r.c && r.v1) ? r.v1 : 1, z = (c === r.c2 && r.v2) ? r.v2 : arr.length;
    for (let v = a; v <= Math.min(z, arr.length); v++) out.push({ ci, v, t: arr[v - 1] });
  }
  return out;
}
function passageText(p) {
  if (!p) return '';
  if (p.src === 'custom' || !BIBLE.ready) return p.text || '';
  let t = _ptCache.get(p.ref);
  if (t == null) { t = refVerses(p.ref).map((x) => x.t).join(' '); _ptCache.set(p.ref, t); }
  return t || p.text || '';
}
function refLabelOf(ci, vs) {
  const c = CH[ci], b = BOOKS[c.b];
  if (!vs || !vs.length) return chLabel(ci);
  const parts = []; let a = vs[0], z = vs[0];
  for (let i = 1; i <= vs.length; i++) { if (vs[i] === z + 1) { z = vs[i]; continue; } parts.push(a === z ? `${a}` : `${a}-${z}`); a = z = vs[i]; }
  return `${b.i === 18 ? 'Salmo' : b.name} ${c.c}:${parts.join(',')}`;
}

/* ---------- Formatação ---------- */
const UC_WORD = /(^|[^\p{L}])(\p{Lu}{2,})(?=[^\p{L}]|$)/gu;
/* "SENHOR" (o nome de Deus na ARA) aparece em versalete, como na Bíblia impressa */
function fmtVerse(t) {
  return esc(t).replace(/(^|[^\p{L}])(SENHOR|DEUS)(?=[^\p{L}]|$)/gu, (_, a, w) => `${a}<span class="sc">${w[0]}${w.slice(1).toLowerCase()}</span>`);
}
/* Texto preparado para a voz (sem colchetes, sem palavras em maiúsculas soletradas) */
function speechText(t) {
  return String(t)
    .replace(/[[\]]/g, '')
    .replace(UC_WORD, (_, a, w) => a + w[0] + w.slice(1).toLowerCase())
    .replace(/\s*—\s*/g, ', ')
    .replace(/[()]/g, ', ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/,\s*,/g, ',')
    .replace(/^[,\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/* ---------- Busca ---------- */
let _idx = null;
function searchIndex() {
  if (_idx) return _idx;
  const n = [], ref = [];
  for (let ci = 0; ci < BIBLE.c.length; ci++) {
    const ch = BIBLE.c[ci];
    for (let v = 0; v < ch.length; v++) { n.push(' ' + fold(ch[v]).replace(/[^\p{L}\p{N}-]+/gu, ' ')); ref.push(ci * 1000 + v + 1); }
  }
  return (_idx = { n, ref });
}
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function searchTerms(q) {
  const f = fold(q).replace(/[“”]/g, '"').trim();
  const m = f.match(/^"(.+)"$/);
  if (m) { const ph = m[1].replace(/[^\p{L}\p{N}\s-]/gu, ' ').replace(/\s+/g, ' ').trim(); return ph.length >= 2 ? [ph] : []; }
  return f.split(/\s+/).map((t) => t.replace(/[^\p{L}\p{N}-]/gu, '')).filter((t) => t.length >= 2);
}
function bibleSearch(q, scope = 'all') {
  const terms = searchTerms(q);
  if (!terms.length || !BIBLE.ready) return { total: 0, hits: [], terms, books: new Map() };
  const { n, ref } = searchIndex();
  const res = terms.map((t) => new RegExp('[^\\p{L}\\p{N}]' + reEsc(t), 'u'));
  const lo = scope === 'nt' ? BOOKS[39].first : 0, hi = scope === 'ot' ? BOOKS[39].first : CH.length;
  const hits = [], books = new Map();
  for (let i = 0; i < n.length; i++) {
    const ci = (ref[i] / 1000) | 0; if (ci < lo || ci >= hi) continue;
    const s = n[i]; let ok = true;
    for (let k = 0; k < terms.length; k++) { if (s.indexOf(terms[k]) < 0 || !res[k].test(s)) { ok = false; break; } }
    if (ok) { hits.push(ref[i]); const b = CH[ci].b; books.set(b, (books.get(b) || 0) + 1); }
  }
  return { total: hits.length, hits, terms, books };
}
const ACC = { a: '[aáàâãä]', e: '[eéèêë]', i: '[iíìîï]', o: '[oóòôõö]', u: '[uúùûü]', c: '[cç]', n: '[nñ]' };
function markTerms(text, terms) {
  if (!terms || !terms.length) return fmtVerse(text);
  const pat = terms.map((t) => [...t].map((ch) => ACC[ch] || reEsc(ch)).join('').replace(/\s+/g, '[^\\p{L}\\p{N}]+')).join('|');
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${pat})`, 'giu');
  let out = '', last = 0, m;
  while ((m = re.exec(text))) {
    const st = m.index + m[1].length;
    out += fmtVerse(text.slice(last, st)) + '<mark>' + fmtVerse(m[2]) + '</mark>';
    last = st + m[2].length;
    if (m[0].length === 0) re.lastIndex++;
  }
  return out + fmtVerse(text.slice(last));
}

/* ---------- Versículo do dia ---------- */
const VOTD_REFS = PASSAGES_RAW.trim().split('\n').map((l) => l.split('|')[0].trim()).filter((r) => { const x = parseRef(r); return x && x.c === x.c2 && x.v1 && x.v2 - x.v1 <= 2; });
function verseOfDay(t = todayStr()) {
  const ref = VOTD_REFS[hashStr('lampada:' + t) % VOTD_REFS.length];
  const vs = refVerses(ref);
  return { ref, label: fullRef(ref), text: vs.map((x) => x.t).join(' '), ci: vs[0] ? vs[0].ci : 0, v: vs[0] ? vs[0].v : 1 };
}

;
/* js/20-plan.js */
'use strict';
/* ================= Plano de leitura ================= */
/* Divide pesos em k grupos consecutivos com somas equilibradas */
function partition(w, k) {
  const n = w.length; if (!n) return [];
  k = Math.max(1, Math.min(k, n));
  const total = w.reduce((a, b) => a + b, 0); const groups = []; let i = 0, cum = 0;
  for (let g = 0; g < k; g++) {
    const grp = [];
    if (g === k - 1) { while (i < n) { grp.push(i); cum += w[i++]; } groups.push(grp); break; }
    const target = total * (g + 1) / k, left = k - g - 1;
    while (i < n && n - i > left) { if (grp.length && Math.abs(cum + w[i] - target) > Math.abs(cum - target)) break; grp.push(i); cum += w[i]; i++; }
    groups.push(grp);
  }
  return groups;
}
function buildPlan(start, days) { return { start, days: partition(CH.map((c) => c.v), days) }; }
const planDayIndex = (t = todayStr()) => (S.plan ? diffDays(S.plan.start, t) : -1);
const planEnd = () => addDays(S.plan.start, S.plan.days.length - 1);
const todayChs = () => { const di = planDayIndex(); return S.plan && di >= 0 && di < S.plan.days.length ? S.plan.days[di] : []; };
function behindList() {
  const n = planDayIndex(); const out = [];
  for (let i = 0; i < Math.min(n, S.plan.days.length); i++) for (const ci of S.plan.days[i]) if (!S.read[ci]) out.push(ci);
  return out;
}
function unreadPool(n) {
  const past = new Set(S.plan.days.slice(0, n).flat().filter((ci) => S.read[ci])); const pool = [], ahead = [];
  for (let ci = 0; ci < CH.length; ci++) { if (past.has(ci)) continue; (S.read[ci] ? ahead : pool).push(ci); }
  return { past, pool, ahead };
}
function replanInfo() {
  const n = Math.max(0, planDayIndex()); const { pool } = unreadPool(n);
  const poolV = pool.reduce((a, ci) => a + CH[ci].v, 0); const remaining = Math.max(1, S.plan.days.length - n);
  const avgV = TOTAL_V / S.settings.days; const extDays = Math.max(remaining, Math.ceil(poolV / avgV));
  return { n, pool, remaining, perDayRedis: Math.ceil(pool.length / remaining), extDays, extEnd: addDays(todayStr(), extDays - 1) };
}
function replan(mode) {
  const n = Math.max(0, planDayIndex()); const { pool, ahead } = unreadPool(n);
  const past = S.plan.days.slice(0, n).map((d) => d.filter((ci) => S.read[ci])); while (past.length < n) past.push([]);
  const info = replanInfo(); const R = mode === 'extend' ? info.extDays : info.remaining;
  const groups = partition(pool.map((ci) => CH[ci].v), R).map((g) => g.map((i) => pool[i]));
  if (!groups.length) groups.push([]);
  groups[0] = ahead.concat(groups[0]).sort((a, b) => a - b);
  S.plan.days = past.concat(groups);
  save();
}
function runs(chs) {
  const out = [];
  chs.forEach((ci) => { const c = CH[ci], last = out[out.length - 1]; if (last && last.b === c.b && last.c2 === c.c - 1) last.c2 = c.c; else out.push({ b: c.b, c1: c.c, c2: c.c }); });
  return out;
}
function rangesLabel(chs, short) {
  return runs(chs).map((r) => `${short ? BOOKS[r.b].ab : BOOKS[r.b].name} ${r.c1}${r.c2 > r.c1 ? '–' + r.c2 : ''}`).join(' · ');
}
const isRead = (ci) => !!S.read[ci];
const markRead = (ci, on = true) => { if (on) { if (!S.read[ci]) S.read[ci] = todayStr(); } else delete S.read[ci]; };
const bookRead = (i) => { const b = BOOKS[i]; let n = 0; for (let c = 0; c < b.vv.length; c++) if (S.read[b.first + c]) n++; return n; };
const booksDone = (a, z) => { for (let i = a; i <= z; i++) if (bookRead(i) < BOOKS[i].vv.length) return false; return true; };
function rangePct(a, z) {
  let r = 0, t = 0; const end = BOOKS[z].first + BOOKS[z].vv.length;
  for (let ci = BOOKS[a].first; ci < end; ci++) { t += CH[ci].v; if (S.read[ci]) r += CH[ci].v; }
  return t ? r / t * 100 : 0;
}
const bookPct = (i) => rangePct(i, i);
const fmtPct = (p, dec) => (dec ? p.toFixed(1).replace('.', ',') : String(Math.floor(p))) + '%';
const chsOfBook = (i) => BOOKS[i].vv.map((_, c) => BOOKS[i].first + c);
function currentBook() {
  const di = planDayIndex();
  if (S.plan && di >= 0 && di < S.plan.days.length) { const ci = S.plan.days[di].find((c) => !S.read[c]); if (ci != null) return CH[ci].b; }
  const rd = Object.entries(S.read);
  if (rd.length) { rd.sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : (+a[0]) - (+b[0]))); return CH[+rd[rd.length - 1][0]].b; }
  return CH[S.pos.ci].b;
}

/* ================= Histórias ================= */
const ERAS = { o: 'Origens', p: 'Patriarcas', e: 'Êxodo e deserto', j: 'Conquista e Juízes', r: 'Reino unido', d: 'Reino dividido e profetas', x: 'Exílio e retorno', v: 'Vida de Jesus', b: 'Parábolas de Jesus', i: 'Igreja primitiva', a: 'Apocalipse' };
function storyRange(ref) {
  const m = String(ref).trim().match(/^(.+?)\s*(\d+)(?:\s*[-–]\s*(\d+))?$/); if (!m) return null;
  const b = findBook(m[1].trim()); if (!b) return null;
  const c1 = +m[2], c2 = m[3] ? +m[3] : c1; if (c1 < 1 || c2 < c1 || c2 > b.vv.length) return null;
  const chs = []; for (let c = c1; c <= c2; c++) chs.push(b.first + c - 1);
  return { b, c1, c2, chs, label: `${b.name} ${c1}${c2 > c1 ? '–' + c2 : ''}` };
}
const STORIES = STORIES_RAW.trim().split('\n').map((l) => { const [era, title, ref] = l.split('|').map((x) => (x || '').trim()); return { era, title, ref, r: storyRange(ref) }; }).filter((s) => s.r && ERAS[s.era]);
STORIES.forEach((s, i) => { s.i = i; });
const storyRead = (s) => s.r.chs.filter((ci) => S.read[ci]).length;
const storyDone = (s) => storyRead(s) === s.r.chs.length;

/* Sequências de leitura (para "próximo capítulo" dentro de um dia do plano, história ou livro) */
function seqFromKey(key) {
  if (!key) return null;
  const [kind, v] = key.split(':'); const n = +v;
  if (kind === 'day' && S.plan && S.plan.days[n]) return { chs: S.plan.days[n], label: `Leitura do dia ${n + 1}` };
  if (kind === 'story' && STORIES[n]) return { chs: STORIES[n].r.chs, label: STORIES[n].title };
  if (kind === 'behind' && S.plan) { const b = behindList(); return b.length ? { chs: b, label: 'Leitura atrasada' } : null; }
  return null;
}

;
/* js/21-memo.js */
'use strict';
/* ================= Memorização: repetição espaçada ================= */
const IVX = [1, 3, 7, 14, 30, 60, 120];
const RLABEL = ['Errei', 'Difícil', 'Bom', 'Fácil'];
function nextInt(p, r) {
  const s = clamp(p.stage || 0, 0, 6);
  if (r === 0) return { s: 0, d: 1 };
  if (r === 1) return { s, d: IVX[s] };
  const ns = Math.min(s + (r === 2 ? 1 : 2), 6);
  return { s: ns, d: IVX[ns] };
}
const fmtInt = (d) => (d === 1 ? '1 dia' : d < 30 ? `${d} dias` : d < 60 ? '1 mês' : `${Math.round(d / 30)} meses`);
function statusOf(p) { if (!p.learnedOn) return (p.reads || p.best) ? 'learning' : 'new'; return p.stage >= 6 ? 'mastered' : 'review'; }
const ST_LABEL = { new: 'Novo', learning: 'Aprendendo', review: 'Em revisão', mastered: 'Dominado' };
function statusLabel(p) {
  const s = statusOf(p);
  if (s === 'review' || s === 'mastered') {
    const dd = diffDays(todayStr(), p.due);
    return `${ST_LABEL[s]} · ${dd <= 0 ? 'revisar hoje' : dd === 1 ? 'revisão amanhã' : `revisão em ${dd} dias`}`;
  }
  if (s === 'learning') return `Aprendendo · ${Math.min(p.reads || 0, 3)}/3 leituras${p.best ? ` · melhor nota ${p.best}%` : ''}`;
  return 'Novo';
}
const dueList = (t = todayStr()) => S.passages.filter((p) => p.learnedOn && p.due <= t).sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
function scheduledFuture(t) { const s = new Set(); Object.entries(S.schedule || {}).forEach(([d, ids]) => { if (d > t) ids.forEach((id) => s.add(id)); }); return s; }
const scheduledDateOf = (id) => Object.keys(S.schedule || {}).sort().find((d) => S.schedule[d].includes(id)) || null;
function todaysNew(t = todayStr()) {
  const learned = S.passages.filter((p) => p.learnedOn === t);
  const sch = S.schedule && S.schedule[t];
  if (sch && sch.length) { const picked = sch.map(byId).filter((p) => p && !p.learnedOn); return learned.concat(picked); }
  const fut = scheduledFuture(t), need = Math.max(0, S.settings.dailyNew - learned.length);
  return learned.concat(S.passages.filter((p) => !p.learnedOn && !fut.has(p.id)).slice(0, need));
}
/* Simula os próximos n dias: agenda escolhida ou fila automática */
function previewDays(n) {
  const t0 = todayStr(), used = new Set(), out = [];
  for (let i = 0; i < n; i++) {
    const d = addDays(t0, i), sch = S.schedule[d];
    let ps, picked = false;
    if (sch && sch.length) { picked = true; ps = sch.map(byId).filter((p) => p && (!p.learnedOn || p.learnedOn === d)); }
    else if (i === 0) ps = todaysNew(d);
    else { const fut = scheduledFuture(d); ps = S.passages.filter((p) => !p.learnedOn && !used.has(p.id) && !fut.has(p.id)).slice(0, S.settings.dailyNew); }
    ps.forEach((p) => used.add(p.id)); out.push({ d, picked, ps });
  }
  return out;
}
function schedulePassage(id, d) {
  Object.keys(S.schedule).forEach((k) => { S.schedule[k] = S.schedule[k].filter((x) => x !== id); if (!S.schedule[k].length) delete S.schedule[k]; });
  if (d) (S.schedule[d] = S.schedule[d] || []).push(id);
}
function movePassage(p, pos) { const i = S.passages.indexOf(p); if (i < 0) return; S.passages.splice(i, 1); S.passages.splice(clamp(pos, 0, S.passages.length), 0, p); }

/* ================= Salmo da semana ================= */
const psCi = (n) => BOOKS[18].first + n - 1;
const psalmVerses = (q) => { const ps = chapter(psCi(q.n)); const out = []; for (let v = q.from; v <= q.to; v++) out.push({ v, t: (ps[v - 1] || '').trim() }); return out; };
const hasText = (q) => BIBLE.ready && q.to >= q.from && psalmVerses(q).every((x) => x.t);
const qLabel = (q) => `Salmo ${q.n}${q.from === 1 && q.to === psCount(q.n) ? '' : ` · v. ${q.from}–${q.to}`}`;
function splitClauses(t, re) {
  const pieces = (t.match(re) || [t]).map((s) => s.trim()).filter(Boolean); const out = [];
  pieces.forEach((p) => { if (out.length && p.split(/\s+/).length < 3) out[out.length - 1] += ' ' + p; else out.push(p); });
  return out;
}
function splitParts(q) {
  const vs = psalmVerses(q); let units = vs.map((x) => ({ v: x.v, k: 0, nk: 1, lab: String(x.v), t: x.t }));
  for (const re of [/[^;:!?]+[;:!?]*/g, /[^;:!?,]+[;:!?,]*/g]) {
    if (units.length >= 7) break;
    units = [];
    vs.forEach((x) => { const ps = splitClauses(x.t, re); ps.forEach((p, i) => units.push({ v: x.v, k: i, nk: ps.length, lab: ps.length > 1 ? x.v + 'abcdefghij'[i] : String(x.v), t: p })); });
  }
  return partition(units.map((u) => u.t.split(/\s+/).length), 7).map((g) => {
    const us = g.map((i) => units[i]), u0 = us[0], uz = us[us.length - 1];
    const whole = u0.k === 0 && uz.k === uz.nk - 1;
    const a = whole ? String(u0.v) : u0.lab, z = whole ? String(uz.v) : uz.lab;
    return { label: `v. ${a}${z !== a ? '–' + z : ''}`, units: us, text: us.map((u) => u.t).join(' '), v1: u0.v, v2: uz.v };
  });
}
function weekInfo(t = todayStr()) {
  const mon = mondayOf(t); let rec = S.psalmWeeks[mon];
  if (rec && !S.psalmQueue.some((q) => q.id === rec.qid)) { delete S.psalmWeeks[mon]; rec = null; }
  if (!rec && BIBLE.ready) {
    const prev = S.psalmWeeks[addDays(mon, -7)]; let qid = null;
    if (prev && prev.repeat && S.psalmQueue.some((q) => q.id === prev.qid)) qid = prev.qid;
    else {
      const used = new Set(Object.values(S.psalmWeeks).map((w) => w.qid));
      const q = S.psalmQueue.find((x) => x.active && hasText(x) && !used.has(x.id) && !x.doneOn);
      qid = q ? q.id : null;
    }
    if (qid) { rec = S.psalmWeeks[mon] = { qid, parts: {}, test: null, repeat: false }; save(); }
  }
  const d = dow(t);
  if (!rec) return { mon, d, rec: null, q: null };
  const q = S.psalmQueue.find((x) => x.id === rec.qid);
  if (!q || !hasText(q)) return { mon, d, rec, q: null };
  const parts = splitParts(q);
  return { mon, d, rec, q, parts, todayPart: d < parts.length ? d : null };
}
function psalmsDoneCount() {
  const by = {}; S.psalmQueue.forEach((q) => { (by[q.n] = by[q.n] || []).push(q); });
  return Object.values(by).filter((a) => { const act = a.filter((q) => q.active || q.doneOn); return act.length && act.every((q) => q.doneOn); }).length;
}

/* ================= Treino em 4 etapas ================= */
const tokens = (s) => String(s).split(/\s+/).filter(Boolean);
const core = (w) => norm(w);
function initial(w) { const m = w.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}])[\p{L}\p{N}\-']*(.*)$/u); return m ? m[1] + m[2] + (m[3] || '') : w; }
function compare(target, typed) {
  const T = tokens(target), U = tokens(typed).filter((w) => core(w)), a = T.map(core), b = U.map(core), n = a.length, m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] && a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const marks = new Array(n).fill(false), extra = []; let i = 0, j = 0;
  while (i < n && j < m) { if (a[i] && a[i] === b[j]) { marks[i] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else { extra.push(U[j]); j++; } }
  while (j < m) extra.push(U[j++]);
  const valid = a.filter(Boolean).length, ok = marks.filter(Boolean).length, score = valid ? Math.round(ok / valid * 100) : 0;
  const html = T.map((w, k) => (!a[k] ? esc(w) : `<span class="w ${marks[k] ? 'ok' : 'miss'}">${esc(w)}</span>`)).join(' ');
  return { score, html, extra, ok, valid };
}
const GAP = [0.15, 0.3, 0.45, 0.6, 0.8, 1];
const MODES = {
  read: { n: 1, label: 'Ler', icon: 'eye' },
  init: { n: 2, label: 'Iniciais', icon: 'letters' },
  gaps: { n: 3, label: 'Lacunas', icon: 'blanks' },
  type: { n: 4, label: 'Digitar', icon: 'keyboard' },
};
const MODE_ORDER = ['read', 'init', 'gaps', 'type'];
const TR = {};
class Trainer {
  constructor(id, text, o = {}) {
    Object.assign(this, {
      id, text, mode: o.mode || 'read', modes: o.modes || MODE_ORDER, labels: o.labels || {}, display: o.display || '', reads: o.reads || 0,
      level: o.level || 1, seed: 1, revI: new Set(), revG: new Map(), typed: '', result: null, onScore: o.onScore, onRead: o.onRead, listen: o.listen || null, learn: o.learn !== false,
    });
    this.toks = tokens(text);
  }
  hidden() {
    const key = this.level + ':' + this.seed; if (this._hk === key) return this._h;
    const idx = this.toks.map((w, i) => (core(w) ? i : -1)).filter((i) => i >= 0);
    const r = rng(this.seed * 7919);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    this._h = new Set(idx.slice(0, Math.ceil(idx.length * GAP[this.level - 1]))); this._hk = key;
    return this._h;
  }
  lab(m) { return this.labels[m] || MODES[m].label; }
  html() {
    const learnFlow = this.learn && this.modes === MODE_ORDER;
    const tabs = `<div class="steps compact" role="tablist" style="--n:${this.modes.length}">${this.modes.map((m, i) => `<button class="${m === this.mode ? 'on' : ''}" role="tab" aria-selected="${m === this.mode}" data-act="t-mode" data-m="${m}"><span class="n">${learnFlow ? i + 1 : ic(MODES[m].icon, 'xs')}</span>${esc(this.lab(m))}</button>`).join('')}</div>`;
    const next = this.modes[this.modes.indexOf(this.mode) + 1];
    const nextBtn = next && learnFlow ? `<button class="btn block line mt16" data-act="t-mode" data-m="${next}">Próxima etapa: ${esc(this.lab(next))} ${ic('right', 'sm')}</button>` : '';
    let body = '';
    if (this.mode === 'read') {
      body = `<div class="scripture">${this.display || esc(this.text)}</div>`;
      if (learnFlow) {
        body += `<div class="reads" aria-label="${Math.min(this.reads, 3)} de 3 leituras">${[0, 1, 2].map((i) => `<i class="${this.reads > i ? 'on' : ''}"></i>`).join('')}</div>
        <div class="btn-row mt12">${this.listen ? `<button class="btn tonal" data-act="t-listen" style="flex:0 0 auto">${ic('headphones', 'sm')} Ouvir</button>` : ''}
        <button class="btn ${this.reads >= 3 ? '' : 'primary'}" data-act="t-read">${this.reads >= 3 ? `${ic('check', 'sm')} Lido ${this.reads}×` : `${ic('mic', 'sm')} Li em voz alta · ${this.reads}/3`}</button></div>
        <p class="hint">${ic('bulb')}<span>Leia devagar, em voz alta, prestando atenção ao sentido de cada frase.</span></p>`;
      } else if (this.listen) {
        body += `<button class="btn tonal block mt16" data-act="t-listen">${ic('headphones', 'sm')} Ouvir o texto</button>`;
      }
    } else if (this.mode === 'init') {
      body = `<div class="scripture">${this.toks.map((w, i) => (this.revI.has(i) ? `<span class="w rev" data-act="t-tap" data-i="${i}">${esc(w)}</span>` : `<span class="w ini" data-act="t-tap" data-i="${i}">${esc(initial(w))}</span>`)).join(' ')}</div>
      <p class="hint">${ic('bulb')}<span>Recite olhando só as primeiras letras. Toque numa letra para ver a palavra.</span></p>`;
    } else if (this.mode === 'gaps') {
      const hid = this.hidden();
      body = `<div class="lvl"><button class="iconbtn tonal sm" data-act="t-level" data-d="-1" aria-label="Menos lacunas">${ic('minus', 'sm')}</button>
        <div class="t">Nível ${this.level} de 6 · ${Math.round(GAP[this.level - 1] * 100)}% oculto<div class="dots">${[1, 2, 3, 4, 5, 6].map((l) => `<i class="${l <= this.level ? 'on' : ''}"></i>`).join('')}</div></div>
        <button class="iconbtn tonal sm" data-act="t-level" data-d="1" aria-label="Mais lacunas">${ic('plus', 'sm')}</button>
        <button class="iconbtn tonal sm" data-act="t-shuffle" aria-label="Sortear outras lacunas">${ic('shuffle', 'sm')}</button></div>
      <div class="scripture">${this.toks.map((w, i) => {
        if (!hid.has(i)) return esc(w);
        const st = this.revG.get(i) || 0;
        if (st >= 2) return `<span class="w rev" data-act="t-tap" data-i="${i}">${esc(w)}</span>`;
        if (st === 1) return `<span class="w gap" data-act="t-tap" data-i="${i}">${esc(initial(w).replace(/[^\p{L}\p{N}]+$/u, ''))}…</span>`;
        return `<span class="w gap" data-act="t-tap" data-i="${i}" style="min-width:${(Math.min(9, core(w).length) * 0.5 + 0.8).toFixed(1)}em">&nbsp;</span>`;
      }).join(' ')}</div>
      <p class="hint">${ic('bulb')}<span>1º toque mostra a inicial; 2º mostra a palavra. Quando ficar fácil, aumente o nível.</span></p>`;
    } else {
      const r = this.result;
      body = `<textarea class="typed" rows="5" placeholder="Digite o texto de memória…" autocapitalize="sentences" autocomplete="off" autocorrect="off" spellcheck="false" data-typed>${esc(this.typed)}</textarea>
      <div class="btn-row mt12"><button class="btn primary" data-act="t-check">${ic('check', 'sm')} Conferir</button><button class="btn" data-act="t-clear" style="flex:0 0 auto">Limpar</button></div>
      ${r ? `<div class="score ${r.score >= 80 ? 'hi' : r.score >= 50 ? 'mid' : 'lo'}"><b>${r.score}%</b><span class="small muted">${r.ok} de ${r.valid} palavras certas.<br>Em vermelho: o que faltou ou saiu diferente.</span></div>
        <div class="scripture sm">${r.html}</div>${r.extra.length ? `<p class="small muted mt8">Palavras a mais ou diferentes: ${esc(r.extra.join(' '))}</p>` : ''}
        <div class="note ${r.score >= 80 ? 'ok' : r.score >= 50 ? 'warn' : ''} mt12">${r.score >= 95 ? 'Perfeito! Glória a Deus.' : r.score >= 80 ? 'Muito bom — já pode marcar como decorado.' : r.score >= 50 ? 'Quase lá. Treine mais um pouco nas lacunas.' : 'Continue praticando com as iniciais.'}</div>` : ''}`;
    }
    return `${tabs}<div class="tbody">${body}${this.mode !== 'type' ? nextBtn : ''}</div>`;
  }
  render() { const el = document.getElementById(this.id); if (el) el.innerHTML = this.html(); }
}
function getTrainer(id, text, o = {}) {
  const t = TR[id];
  if (t && t.text === text) { t.onScore = o.onScore; t.onRead = o.onRead; t.listen = o.listen || null; if (o.display) t.display = o.display; return t; }
  return (TR[id] = new Trainer(id, text, o));
}
const trainerBox = (t) => `<div class="trainer" id="${t.id}">${t.html()}</div>`;
const trOf = (el) => { const box = el.closest('.trainer'); return box ? TR[box.id] : null; };

;
/* js/22-goals.js */
'use strict';
/* ================= Metas, sequência e conquistas ================= */
function goals(t = todayStr()) {
  const due = dueList(t).length, nw = todaysNew(t), learnedToday = nw.filter((p) => p.learnedOn === t).length;
  const wi = weekInfo(t); let s = true; if (wi.q) s = !!wi.rec.parts[wi.d] && (wi.d !== 6 || !!wi.rec.test);
  const di = planDayIndex(t); let l = true; if (S.plan && di >= 0 && di < S.plan.days.length) l = S.plan.days[di].every((ci) => S.read[ci]);
  return { r: due === 0, n: learnedToday >= nw.length, s, l, due, nw, learnedToday, wi, di };
}
const fullDay = (d) => { const l = S.log[d]; return !!(l && l.r && l.n && l.s && l.l); };
function streak() { const t = todayStr(); let d = fullDay(t) ? t : addDays(t, -1), n = 0; while (fullDay(d)) { n++; d = addDays(d, -1); } return n; }
function statCtx() {
  const learned = S.passages.filter((p) => p.learnedOn);
  const psDone = S.psalmQueue.filter((q) => q.doneOn);
  const verses = learned.reduce((a, p) => a + verseCount(p.ref), 0) + psDone.reduce((a, q) => a + (q.to - q.from + 1), 0);
  const chRead = Object.keys(S.read).length;
  const rv = S.reviewLog.length, rvOk = S.reviewLog.filter((x) => x.r > 0).length;
  return { learned: learned.length, verses, psalms: psalmsDoneCount(), chRead, rv, rvOk, acc: rv ? Math.round(rvOk / rv * 100) : null, best: S.best, streak: streak(), refl: S.reflections.length };
}
const ACH = [
  ['first', 'Primeiro trecho decorado', 'leaf', (c) => c.learned >= 1],
  ['v10', '10 trechos decorados', 'scroll', (c) => c.learned >= 10],
  ['v50', '50 trechos decorados', 'book', (c) => c.learned >= 50],
  ['v100', '100 trechos decorados', 'columns', (c) => c.learned >= 100],
  ['v270', '270 trechos decorados', 'crown', (c) => c.learned >= 270],
  ['ps1', 'Primeiro Salmo decorado', 'music', (c) => c.psalms >= 1],
  ['ps5', '5 Salmos decorados', 'music', (c) => c.psalms >= 5],
  ['ps10', '10 Salmos decorados', 'music', (c) => c.psalms >= 10],
  ['pent', 'Pentateuco lido', 'mountain', () => booksDone(0, 4)],
  ['hist', 'Livros históricos lidos', 'scroll', () => booksDone(5, 16)],
  ['poet', 'Livros poéticos lidos', 'dove', () => booksDone(17, 21)],
  ['prof', 'Profetas lidos', 'flame', () => booksDone(22, 38)],
  ['at', 'Antigo Testamento lido', 'book', () => booksDone(0, 38)],
  ['evang', 'Evangelhos lidos', 'cross', () => booksDone(39, 42)],
  ['nt', 'Novo Testamento lido', 'mail', () => booksDone(39, 65)],
  ['biblia', 'Bíblia inteira lida', 'trophy', () => booksDone(0, 65)],
  ['s7', '7 dias seguidos', 'star', (c) => c.best >= 7],
  ['s30', '30 dias seguidos', 'flame', (c) => c.best >= 30],
  ['s90', '90 dias seguidos', 'crown', (c) => c.best >= 90],
  ['r100', '100 revisões feitas', 'repeat', (c) => c.rv >= 100],
  ['j10', '10 reflexões no diário', 'pen', (c) => c.refl >= 10],
];
function updateLog() {
  if (!S.settings.setupDone || !BIBLE.ready) return null;
  const t = todayStr(), g = goals(t);
  S.log[t] = { r: +g.r, n: +g.n, s: +g.s, l: +g.l };
  S.best = Math.max(S.best || 0, streak());
  const ctx = statCtx();
  ACH.forEach(([id, name, icn, fn]) => { if (!S.ach[id] && fn(ctx)) { S.ach[id] = t; setTimeout(() => toast(`Conquista: ${name}`, icn), 500); } });
  save();
  return g;
}

;
/* js/30-narrator.js */
'use strict';
/* =====================================================================
   Narrador — lê a Bíblia em voz alta com as vozes do aparelho (Web Speech API).
   Fala uma frase inteira de cada vez, mesmo quando ela atravessa versículos, para a
   entonação não "cair" no fim de cada versículo. O destaque acompanha a fala.
   ===================================================================== */
const NR = {
  ok: 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window,
  segs: [], i: 0, pos: { i: 0, off: 0 }, utt: null, state: 'idle', gen: 0, utter: null, voices: [], vt: 0,
  source: null, sleep: null, wake: null, heard: new Map(), lastStart: 0, t0: 0, bnd: false, fails: 0, ls: new Set(), engine: 'web',
};
const RATES = [0.75, 0.9, 1, 1.15, 1.3, 1.5];
const nrSet = () => S.settings.narr;
const nrEmit = (type) => NR.ls.forEach((fn) => { try { fn(type); } catch (e) { console.warn(e); } });
const nrRate = () => clamp(+nrSet().rate || 1, 0.5, 2);

/* ---------- Vozes ----------
   No iPhone, o Safari só entrega aos sites as vozes básicas que já vêm instaladas: as
   "Melhoradas" e "Premium" baixadas nos Ajustes não entram na lista. A opção "Voz do iPhone"
   não fixa voz nenhuma — só pede português do Brasil e deixa o iOS escolher.
   Qualidade: 5 Siri · 4 natural/premium · 3 melhorada/Google · 1 comum · 0 básica · −1 robótica */
const SYS_VOICE = 'system';
function voiceQ(v) {
  const n = (v.name || '').toLowerCase(), u = (v.voiceURI || '').toLowerCase(), nu = `${n} ${u}`;
  if (/eloquence|espeak|mbrola|festival|flite|\.speech\.synthesis\.voice\./.test(u)
    || /espeak|eloquence|mbrola|festival|flite|\bpico\b|grandma|grandpa|vov[oóô]|rocko|shelley|\bflo\b|\breed\b|sandy|\beddy\b/.test(n)) return -1;
  if (/siri/.test(nu)) return 5;
  if (/premium/.test(nu) || /\bnatural\b|neural|wavenet|studio|chirp/.test(n)) return 4;
  if (/\.enhanced\.|enhanced|melhorad|aprimorad/.test(nu) || /google/.test(n)) return 3;
  if (/\.compact\.|\bcompact\b/.test(nu)) return 0;
  return 1;
}
function voiceScore(v) {
  const l = (v.lang || '').toLowerCase().replace('_', '-'), q = voiceQ(v);
  return (q >= 0 ? 1000 : 0) + (l === 'pt-br' ? 500 : 0) + q * 100 + (v.localService ? 3 : 0)
    + (/luciana|francisca|thalita|felipe|fernanda|ant[oô]nio|camila|vit[oó]ria|helo[ií]sa|daniel|ricardo|maria/.test((v.name || '').toLowerCase()) ? 5 : 0);
}
function nrLoadVoices() {
  if (!NR.ok) return;
  NR.vt = Date.now();
  let all = [];
  try { all = speechSynthesis.getVoices() || []; } catch (e) { /* nada */ }
  const list = all.filter((v) => /^pt([-_]|$)/i.test(v.lang || '')).sort((a, b) => voiceScore(b) - voiceScore(a) || a.name.localeCompare(b.name));
  const changed = list.length !== NR.voices.length || list.some((v, k) => v.voiceURI !== NR.voices[k].voiceURI || v.name !== NR.voices[k].name);
  NR.voices = list;
  if (changed) nrEmit('voices');
}
if (NR.ok) {
  nrLoadVoices();
  try { speechSynthesis.addEventListener('voiceschanged', nrLoadVoices); } catch (e) { speechSynthesis.onvoiceschanged = nrLoadVoices; }
}
const nrVoicePref = () => { const p = nrSet().voice; return p && p !== NEU_ID && !p.startsWith(G_PREFIX) && !p.startsWith(GM_PREFIX) ? p : IS_IOS ? SYS_VOICE : ''; };
/* Voz a usar; null = só o idioma (o sistema escolhe a voz de português) */
function nrVoice() {
  if (!NR.voices.length && Date.now() - NR.vt > 3000) nrLoadVoices();
  const want = nrVoicePref();
  if (want === SYS_VOICE) return null;
  if (want) { const v = NR.voices.find((x) => x.voiceURI === want) || NR.voices.find((x) => x.name === want); if (v) return v; }
  return NR.voices[0] || null;
}
const voiceName = (v) => (v ? v.name.replace(/\s*\((?:português|portuguese)[^)]*\)\)?/i, '').replace(/^Microsoft\s+/i, '').replace(/\s+Online\s*\(Natural\)/i, '').trim() : IS_IOS ? 'Voz do iPhone' : 'Voz do sistema');
const voiceTag = (v) => { if (!v) return ''; const q = voiceQ(v); return q === 5 ? 'Siri' : q === 4 ? 'Natural' : q === 3 ? (/google/i.test(v.name) ? 'Google' : 'Melhorada') : q === 0 ? 'Básica' : q < 0 ? 'Robótica' : ''; };
const voiceSub = (v) => (v ? esc(v.lang) + (voiceTag(v) ? ' · ' + voiceTag(v) : '') : IS_IOS ? 'A voz de português escolhida pelo iPhone' : NR.voices.length ? 'A voz padrão do navegador' : 'Nenhuma voz em português encontrada');

/* ---------- Montagem da fila (um segmento por versículo) ---------- */
function chapterSegs(ci, fromV = 1) {
  const arr = chapter(ci), st = nrSet(), out = [];
  if (st.heading && fromV <= 1) out.push({ kind: 'h', ci, v: 0, text: spokenChapter(ci) });
  for (let v = Math.max(1, fromV); v <= arr.length; v++) out.push({ kind: 'v', ci, v, vn: st.vnums, text: (st.vnums ? `${v}. ` : '') + speechText(arr[v - 1]) });
  return out;
}
function nrPlayChapters(cis, o = {}) {
  if (!nrReady()) return;
  const list = cis.filter((ci) => CH[ci]);
  if (!list.length) return;
  NR.source = { kind: 'chapters', cis: list, label: o.label || '' };
  NR.segs = list.flatMap((ci, k) => chapterSegs(ci, k === 0 ? (o.fromV || 1) : 1));
  NR.heard = new Map();
  nrBegin(0);
}
function nrPlayRef(ref, o = {}) {
  if (!nrReady()) return;
  const vs = refVerses(ref); if (!vs.length) { toast('Referência não encontrada.'); return; }
  const st = nrSet(), r = parseRef(ref);
  const head = `${spokenBook(r.b)} ${r.c}${r.v1 ? `, ${r.v2 && r.v2 !== r.v1 ? `versículos ${r.v1} a ${r.v2}` : `versículo ${r.v1}`}` : ''}.`;
  NR.source = { kind: 'ref', ref, label: o.label || fullRef(ref) };
  NR.segs = (st.heading ? [{ kind: 'h', ci: vs[0].ci, v: 0, text: head, ref: { b: r.b.i, c: r.c, v1: r.v1, v2: r.v2 } }] : []).concat(vs.map((x) => ({ kind: 'v', ci: x.ci, v: x.v, text: speechText(x.t) })));
  NR.heard = new Map();
  nrBegin(0);
}
function nrPlayTexts(items, o = {}) {
  if (!nrReady()) return;
  NR.source = { kind: 'text', label: o.label || '' };
  NR.segs = items.map((x) => ({ kind: 'v', ci: x.ci ?? -1, v: x.v ?? 0, custom: true, text: speechText(x.text) }));
  NR.heard = new Map();
  nrBegin(0);
}
function nrReady() {
  if (!NR.ok && !neuWanted() && !gWanted() && !gemWanted()) { toast('Este navegador não tem leitura em voz alta.'); return false; }
  if (!BIBLE.ready) { toast('A Bíblia ainda está carregando.'); return false; }
  return true;
}

/* ---------- Frases ----------
   Cada fala vai de uma posição {i: segmento, off: caractere} até o fim da frase, atravessando
   versículos seguidos do mesmo capítulo. Frase longa demais é cortada numa pausa natural
   (; : , ou espaço). "parts" liga cada pedaço da fala ao seu versículo. */
const SENT_END = /[.!?…]+["”’»)\]]*(?=\s|$)/g;
const nrJoinable = (a, b) => !!(a && b && a.kind === 'v' && b.kind === 'v' && a.ci >= 0 && b.ci === a.ci && b.v === a.v + 1 && !nrSet().vnums);
function nrMaxLen() {
  const v = nrVoice();
  if (v && !v.localService) return /google/i.test(v.name) ? 180 : 300; /* o Chrome corta falas longas das vozes on-line */
  return 400;
}
/* fim da primeira frase (índice logo após a pontuação), ignorando pontuação sem palavra antes */
function sentenceEnd(t) {
  SENT_END.lastIndex = 0;
  let m;
  while ((m = SENT_END.exec(t))) if (/\p{L}/u.test(t.slice(0, m.index))) return m.index + m[0].length;
  return -1;
}
function cutPoint(t, max) {
  const head = t.slice(0, max), min = Math.floor(max * 0.3);
  for (const re of [/[;:](?=\s)/g, /,(?=\s)/g, /\s/g]) {
    let m, best = -1;
    while ((m = re.exec(head))) best = m.index + (/\s/.test(m[0]) ? 0 : 1);
    if (best >= min) return best;
  }
  return max;
}
function nrBuildUtt(pos, maxOverride, segs = NR.segs) {
  const max = maxOverride || nrMaxLen(), parts = [];
  let i = pos.i, off = pos.off || 0, text = '';
  while (segs[i]) {
    const s = segs[i];
    let a = off; while (a < s.text.length && /\s/.test(s.text[a])) a++;
    const e = s.kind === 'h' ? -1 : sentenceEnd(s.text.slice(a));
    const b = e < 0 ? s.text.length : a + e;
    if (b > a) { parts.push({ i, a, b, at: text ? text.length + 1 : 0 }); text += (text ? ' ' : '') + s.text.slice(a, b); }
    if (e >= 0 || text.length > max || !nrJoinable(s, segs[i + 1])) break;
    i++; off = 0;
  }
  if (!parts.length) return null;
  if (text.length > max) {
    const c = cutPoint(text, max);
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      if (c > p.at) { p.b = Math.min(p.b, p.a + (c - p.at)); parts.length = k + 1; break; }
    }
    text = text.slice(0, c);
  }
  return { text: text.trim(), parts };
}
/* ponto de retomada: início do versículo atual dentro da fala (ou o começo da fala) */
function nrResumePoint() {
  const u = NR.utt; if (!u) return NR.pos;
  const p = u.parts.find((q) => q.i === NR.i) || u.parts[0];
  return { i: p.i, off: p.a };
}

/* ---------- Reprodução ---------- */
/* agenda a próxima fala só se nada mudou nesse meio-tempo (evita falar a mesma frase duas vezes) */
function nrSched(ms) { const g = NR.gen; setTimeout(() => { if (g === NR.gen && NR.state === 'playing') nrSpeak(); }, ms); }
/* para o que estiver tocando, em qualquer motor */
function nrHalt() {
  try { speechSynthesis.cancel(); } catch (e) { /* nada */ }
  neuHalt(); NEU.first = true;
}
/* motores: 'gem' (Google grátis), 'cloud' (Google Cloud), 'neural' (Faber, no aparelho) ou 'web' (voz do sistema) */
/* voz do Google escolhida mas indisponível agora (cota do dia, chave removida): a Faber, se baixada, entra no lugar */
const nrPrefGoogle = () => { const p = nrSet().voice || ''; return p.startsWith(GM_PREFIX) || p.startsWith(G_PREFIX); };
const nrPickEngine = () => (gemWanted() ? 'gem' : gWanted() ? 'cloud'
  : (neuWanted() || (nrPrefGoogle() && NEU.ok && NEU.installed)) && neuCanPlay(NR.segs) ? 'neural' : 'web');
const nrUnits = (e) => (e === 'neural' ? 'fonemas' : 'letras');
function nrBegin(i) {
  NR.gen++;
  nrHalt();
  NR.engine = nrPickEngine();
  if (NR.engine !== 'web') neuUnlock();
  if (gemOn() && gemVoiceOf(nrSet().voice) && gemLimitUntil() && !NR.limitWarned) { NR.limitWarned = true; toast(`A cota grátis de hoje do Google acabou. Até as ${gemHour(gemLimitUntil())}, uso outra voz.`, 'info'); }
  NR.i = clamp(i, 0, NR.segs.length - 1); NR.pos = { i: NR.i, off: 0 }; NR.utt = null; NR.fails = 0;
  NR.state = 'playing';
  nrWake(true);
  nrSched(IS_IOS ? 120 : 40);
  nrEmit('state');
}
function nrSpeak() {
  if (NR.state !== 'playing') return;
  if (NR.engine !== 'web') { neuSpeak(); return; } /* vozes que tocam áudio pronto (Google ou Faber) */
  let utt = null;
  while (NR.segs[NR.pos.i] && !(utt = nrBuildUtt(NR.pos))) NR.pos = { i: NR.pos.i + 1, off: 0 };
  if (!utt) { nrFinish(); return; }
  NR.utt = utt;
  const g = ++NR.gen;
  const u = new SpeechSynthesisUtterance(utt.text);
  const v = nrVoice();
  u.lang = v ? v.lang : 'pt-BR'; if (v) u.voice = v;
  u.rate = nrRate(); u.pitch = 1; u.volume = 1;
  u.onstart = () => { if (g === NR.gen) NR.t0 = Date.now(); };
  u.onboundary = (e) => { if (g === NR.gen && e && e.charIndex >= 0) { NR.bnd = true; nrTrack(e.charIndex); } };
  u.onend = () => { if (g === NR.gen) nrAdvance(true); };
  u.onerror = (e) => {
    if (g !== NR.gen) return;
    if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
    console.warn('narrador:', e && e.error);
    setTimeout(() => { if (g === NR.gen) nrAdvance(false); }, 300);
  };
  NR.utter = u; NR.lastStart = NR.t0 = Date.now(); NR.bnd = false;
  try { if (speechSynthesis.paused) speechSynthesis.resume(); speechSynthesis.speak(u); } catch (e) { console.warn(e); }
  NR.i = utt.parts[0].i; nrEmit('seg');
}
/* versículo sendo lido, a partir da posição (em caracteres) dentro da fala */
function nrTrack(ch) {
  const u = NR.utt; if (!u) return;
  let p = u.parts[0];
  for (const q of u.parts) { if (q.at <= ch) p = q; else break; }
  if (p.i !== NR.i) { NR.i = p.i; nrEmit('seg'); }
}
/* vozes sem eventos de palavra: estima o versículo pelo tempo de fala */
setInterval(() => {
  if (NR.state !== 'playing' || NR.engine !== 'web' || !NR.utt || NR.bnd || NR.utt.parts.length < 2) return;
  const dt = Date.now() - NR.t0; if (dt < 500) return;
  nrTrack(Math.floor(dt / 1000 * 14.5 * nrRate()));
}, 250);
/* ok = a fala terminou normalmente; false = erro ou fala perdida (não conta como ouvida) */
function nrAdvance(ok) {
  /* iPhone com a tela apagada: a fala é cortada — pausa no lugar em vez de pular frases */
  if (IS_IOS && document.hidden && NR.engine === 'web') { nrPause(); NR.autoPaused = true; return; }
  if (ok) NR.fails = 0;
  else if (++NR.fails >= 3) {
    nrStop();
    toast('A voz deste aparelho não respondeu. Escolha outra voz em Mais → Narrador.', 'info');
    return;
  }
  const u = NR.utt; NR.utt = null;
  if (!u) { nrSpeak(); return; }
  for (const p of u.parts) {
    const s = NR.segs[p.i];
    if (ok && p.b >= nrSegLen(s) && s.kind === 'v' && s.ci >= 0) { const h = NR.heard.get(s.ci) || new Set(); h.add(s.v); NR.heard.set(s.ci, h); }
  }
  const L = u.parts[u.parts.length - 1], ls = NR.segs[L.i], done = L.b >= nrSegLen(ls);
  NR.pos = done ? { i: L.i + 1, off: 0 } : { i: L.i, off: L.b };
  const next = NR.segs[NR.pos.i];
  /* fim de capítulo: marca como lido se ouviu quase tudo */
  const chEnd = done && ls.ci >= 0 && (!next || next.ci !== ls.ci);
  if (chEnd) nrChapterDone(ls.ci);
  if (NR.sleep) {
    if (NR.sleep.kind === 'time' && Date.now() >= NR.sleep.until) { nrStop(); toast('Narração encerrada pelo timer.', 'timer'); return; }
    if (NR.sleep.kind === 'chapter' && chEnd) { nrStop(); toast('Fim do capítulo — narração encerrada.', 'timer'); return; }
  }
  if (!next) {
    const heardHere = NR.heard.get(ls.ci);
    /* só segue para o próximo capítulo se este foi de fato ouvido */
    if (NR.source && NR.source.kind === 'chapters' && nrSet().cont && ls.ci >= 0 && ls.ci + 1 < CH.length && heardHere && heardHere.size) {
      NR.segs = NR.segs.concat(chapterSegs(ls.ci + 1, 1));
    } else { nrFinish(); return; }
  }
  nrSpeak();
}
function nrChapterDone(ci) {
  const h = NR.heard.get(ci); if (!h) return;
  const total = chapter(ci).length;
  if (total && h.size >= Math.ceil(total * 0.9) && !S.read[ci]) {
    markRead(ci); save();
    toast(`${chLabel(ci)} marcado como lido.`, 'check');
    if (typeof onReadChanged === 'function') onReadChanged();
  }
}
function nrFinish() {
  NR.gen++; NR.state = 'idle'; NR.sleep = null; NR.utt = null; nrWake(false); neuHalt();
  nrEmit('state'); nrEmit('end');
}
function nrPause() {
  NR.autoPaused = false;
  if (NR.state !== 'playing') return;
  NR.state = 'paused';
  if (NR.engine !== 'web') neuPause(); /* áudio pronto: pausa no meio da palavra e continua dali */
  else { NR.gen++; NR.pos = nrResumePoint(); NR.utt = null; try { speechSynthesis.cancel(); } catch (e) { /* nada */ } }
  nrWake(false); nrEmit('state'); neuMeta();
}
function nrResume() {
  if (NR.state !== 'paused') return;
  NR.state = 'playing'; NR.fails = 0; nrWake(true);
  if (NR.engine !== 'web' && neuResume()) { nrEmit('state'); neuMeta(); return; }
  NR.gen++; nrSched(60); nrEmit('state');
}
function nrToggle() { if (NR.state === 'playing') nrPause(); else if (NR.state === 'paused') nrResume(); }
function nrStop() {
  NR.gen++; NR.state = 'idle'; NR.segs = []; NR.i = 0; NR.pos = { i: 0, off: 0 }; NR.utt = null; NR.sleep = null; NR.fails = 0;
  nrHalt();
  nrWake(false); nrEmit('state'); nrEmit('end');
}
function nrJump(i) {
  if (!NR.segs.length) return;
  i = clamp(i, 0, NR.segs.length - 1);
  if (gemSeekTo(i)) return; /* Google grátis: o versículo já está no áudio carregado — só move a posição */
  const wasPaused = NR.state === 'paused';
  NR.gen++;
  nrHalt();
  NR.i = i; NR.pos = { i, off: 0 }; NR.utt = null;
  if (wasPaused) { nrEmit('seg'); return; }
  NR.state = 'playing';
  nrSched(IS_IOS ? 120 : 50);
}
function nrStep(d) {
  let i = NR.i + d;
  while (NR.segs[i] && NR.segs[i].kind === 'h' && d < 0 && i > 0) i--;
  if (i >= NR.segs.length && NR.source && NR.source.kind === 'chapters') { nrChapterStep(1); return; }
  if (i < 0) i = 0;
  nrJump(i);
}
function nrChapterStep(d) {
  const seg = NR.segs[NR.i]; if (!seg || seg.ci < 0) return;
  const target = seg.ci + d; if (target < 0 || target >= CH.length) return;
  const idx = NR.segs.findIndex((s) => s.ci === target);
  if (idx >= 0) { nrJump(idx); return; }
  if (NR.source && NR.source.kind === 'chapters') {
    const wasPaused = NR.state === 'paused';
    NR.segs = chapterSegs(target, 1); NR.source.cis = [target];
    if (wasPaused) { NR.gen++; nrHalt(); NR.i = 0; NR.pos = { i: 0, off: 0 }; NR.utt = null; nrEmit('seg'); } else nrBegin(0);
  }
}
/* Toque num versículo enquanto o narrador está ativo: pula para ele */
function nrSeek(ci, v) {
  const idx = NR.segs.findIndex((s) => s.ci === ci && s.v === v);
  if (idx >= 0 && NR.state !== 'idle') { if (NR.state === 'paused') NR.state = 'playing'; nrJump(idx); nrWake(true); nrEmit('state'); return; }
  nrPlayChapters([ci], { fromV: v });
}
/* recomeça a frase atual (do início do versículo em curso), p. ex. ao trocar voz ou velocidade */
function nrRestartChunk() {
  if (!nrActive()) return;
  const engine = nrPickEngine(), same = nrUnits(engine) === nrUnits(NR.engine);
  /* trocou de motor: as posições podem mudar de unidade (letras × fonemas) — volta ao início do versículo */
  const pos = same ? nrResumePoint() : { i: NR.i, off: 0 };
  NR.gen++; nrHalt();
  NR.engine = engine; NR.pos = pos; NR.utt = null;
  if (NR.state !== 'playing') return;
  if (engine !== 'web') neuUnlock();
  nrSched(IS_IOS ? 120 : 50);
}
function nrSetRate(r) {
  nrSet().rate = r; save();
  /* Google grátis: muda a velocidade do áudio na hora, sem gerar de novo */
  if (NR.engine === 'gem' && nrActive() && NEU.el) { NEU.el.defaultPlaybackRate = NEU.el.playbackRate = nrRate(); } else nrRestartChunk();
  nrEmit('settings');
}
function nrSetVoice(id) { nrSet().voice = id; save(); nrRestartChunk(); nrEmit('settings'); }
const nrCur = () => NR.segs[NR.i] || null;
const nrActive = () => NR.state !== 'idle' && NR.segs.length > 0;
function nrProgress() {
  const seg = nrCur(); if (!seg) return { pos: 0, total: 0, pct: 0 };
  if (seg.ci < 0 || NR.source.kind !== 'chapters') {
    const vs = NR.segs.filter((s) => s.kind === 'v'); const pos = vs.indexOf(seg) + 1;
    return { pos: Math.max(pos, 0), total: vs.length, pct: vs.length ? Math.max(pos, 0) / vs.length * 100 : 0 };
  }
  const total = chapter(seg.ci).length, pos = seg.v;
  return { pos, total, pct: total ? pos / total * 100 : 0 };
}
function nrTitle() {
  const seg = nrCur(); if (!seg) return '';
  if (NR.source && NR.source.kind === 'ref') return NR.source.label;
  if (NR.source && NR.source.kind === 'text') return NR.source.label;
  return seg.ci >= 0 ? chLabel(seg.ci) : '';
}
function nrSetSleep(kind, min) {
  NR.sleep = kind === 'off' ? null : kind === 'chapter' ? { kind: 'chapter' } : { kind: 'time', until: Date.now() + min * 60000, min };
  nrEmit('settings');
  toast(kind === 'off' ? 'Timer desligado.' : kind === 'chapter' ? 'Para no fim do capítulo.' : `Para em ${min} minutos.`, 'timer');
}

/* Mantém a tela acesa durante a leitura (o iPhone pausa a voz com a tela apagada) */
async function nrWake(on) {
  if (!on) { try { if (NR.wake) await NR.wake.release(); } catch (e) { /* nada */ } NR.wake = null; return; }
  try { if ('wakeLock' in navigator && !NR.wake && document.visibilityState === 'visible') { NR.wake = await navigator.wakeLock.request('screen'); NR.wake.addEventListener('release', () => { NR.wake = null; }); } } catch (e) { /* sem wake lock */ }
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (NR.autoPaused && NR.state === 'paused') { NR.autoPaused = false; nrResume(); return; }
  if (NR.state !== 'playing') return;
  nrWake(true);
  if (NR.engine !== 'web') return;
  const g = NR.gen;
  setTimeout(() => { if (g === NR.gen && NR.state === 'playing' && !speechSynthesis.speaking && !speechSynthesis.pending) { NR.pos = nrResumePoint(); NR.utt = null; nrSpeak(); } }, 400);
});
/* Vigia: alguns navegadores perdem o evento de fim da fala */
setInterval(() => {
  if (!NR.ok || NR.state !== 'playing' || NR.engine !== 'web' || !NR.utter || (IS_IOS && document.hidden)) return;
  if (!speechSynthesis.speaking && !speechSynthesis.pending && Date.now() - NR.lastStart > 2500) { const g = NR.gen; setTimeout(() => { if (g === NR.gen && NR.state === 'playing' && !speechSynthesis.speaking) nrAdvance(false); }, 600); }
}, 2000);
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  try {
    ms.setActionHandler('play', () => nrResume()); ms.setActionHandler('pause', () => nrPause());
    ms.setActionHandler('nexttrack', () => nrStep(1)); ms.setActionHandler('previoustrack', () => nrStep(-1));
    ms.setActionHandler('stop', () => nrStop());
  } catch (e) { /* nada */ }
}

/* =====================================================================
   Interface do narrador: mini player e tela "Ouvindo"
   ===================================================================== */
function playerInit() {
  const el = document.createElement('div');
  el.id = 'player'; el.className = 'player';
  el.innerHTML = `<button class="art" data-act="np-open" aria-label="Abrir narrador">${ic('headphones')}</button>
    <button class="meta" data-act="np-open"><b id="pl-t"></b><span id="pl-s"></span></button>
    <button class="pp" data-act="nr-toggle" aria-label="Tocar ou pausar" id="pl-pp"></button>
    <button class="iconbtn" data-act="nr-next" aria-label="Próximo versículo">${ic('next', 'sm')}</button>
    <button class="iconbtn sm" data-act="nr-stop" aria-label="Fechar narrador">${ic('close', 'sm')}</button>
    <div class="pbar"><i id="pl-bar"></i></div>`;
  document.body.appendChild(el);
  NR.ls.add(playerUpdate);
}
function playerUpdate() {
  const el = $('#player'); if (!el) return;
  const on = nrActive();
  el.classList.toggle('show', on);
  document.body.classList.toggle('has-player', on);
  if (!on) { if (SHEETS.some((s) => s.id === 'np')) closeSheetById('np'); return; }
  const seg = nrCur(), p = nrProgress();
  $('#pl-t').textContent = nrTitle();
  $('#pl-s').innerHTML = `<span class="eq ${NR.state === 'playing' ? '' : 'paused'}"><i></i><i></i><i></i></span>${NR.engine !== 'web' && NEU.wait && NR.state === 'playing' ? (NR.engine === 'gem' ? 'Gerando o capítulo no Google…' : 'Preparando a voz…') : seg && seg.kind === 'h' ? 'Título' : p.total ? `Versículo ${p.pos} de ${p.total}` : ''}${NR.sleep ? ' · ' + ic('timer', 'xs').replace('class="ic', 'style="display:inline;vertical-align:-2px" class="ic') : ''}`;
  $('#pl-pp').innerHTML = ic(NR.state === 'playing' ? 'pause' : 'play', 'sm');
  $('#pl-bar').style.width = p.pct.toFixed(1) + '%';
  if (SHEETS.some((s) => s.id === 'np')) renderSheetById('np');
}
/* nome e descrição da voz em uso (a natural, se escolhida) */
function voiceRowHTML(act = 'np-voices') {
  const gm = gemOn() ? gemVoiceOf(nrSet().voice) : '';
  const gv = !gm && gWanted() ? gVoiceOf(nrSet().voice) : '', nat = !gm && !gv && neuWanted(), v = nrVoice();
  const gInfo = gv && gVoices().find((x) => x.name === gv);
  const title = gm || (gv ? gShort(gv) : nat ? 'Voz natural' : voiceName(v));
  const sub = gm ? `Google grátis · ${gemLabel(gm)}${gemLimitUntil() ? ` · cota de hoje esgotada até ${gemHour(gemLimitUntil())}` : ''}`
    : gv ? `Voz do Google · ${gInfo ? gVoiceLabel(gInfo) : 'quase humana'}` : nat ? `${esc(NEU.cfg.voice || 'Faber')} · gerada no aparelho` : voiceSub(v);
  return `<div class="set-group"><button class="set-row" data-act="${act}"><span class="row-ic accent">${ic(gm || gv || nat ? 'sparkle' : 'wave')}</span><span class="row-main"><span class="row-title">${esc(title)}</span><span class="row-sub">${sub}</span></span>${ic('right', 'sm')}</button></div>`;
}
/* convite para a voz natural (quando ainda não está em uso) */
function neuPromoHTML() {
  if (gWanted() || gemOn() || (!('caches' in window) && !NEU.ok)) return '';
  if (!gOn()) return `<button class="neu-promo" data-act="np-voices">${ic('sparkle', 'sm')}<span><b>Vozes quase humanas</b><span>Conecte as vozes de IA do Google</span></span>${ic('right', 'sm')}</button>`;
  return '';
}
/* aviso sobre as vozes deste aparelho (o que dá e o que não dá para melhorar) */
function voiceNote() {
  if (IS_IOS) return 'No iPhone, os sites só recebem as vozes básicas do sistema — as “Melhoradas” e “Premium” baixadas nos Ajustes não chegam ao app.';
  const best = NR.voices[0];
  if (best && voiceQ(best) < 1) return 'Este navegador só tem vozes robóticas. No computador, o Microsoft Edge e o Google Chrome trazem vozes bem mais naturais.';
  return 'As vozes vêm do sistema e do navegador.';
}
function npSheetHTML() {
  if (!nrActive()) return sheetHead('Narrador') + '<div class="sheet-body"></div>';
  const seg = nrCur(), p = nrProgress(), st = nrSet(), v = nrVoice();
  const c = seg && seg.ci >= 0 ? CH[seg.ci] : null;
  const isRef = NR.source.kind !== 'chapters';
  const art = isRef ? `${ic('headphones', 'xl')}<div class="bk">${esc(NR.source.kind === 'ref' ? 'Trecho' : 'Ouvindo')}</div><div style="font-family:var(--font-read);font-size:24px;font-weight:500;line-height:1.2">${esc(nrTitle())}</div>`
    : `<div class="bk">${esc(BOOKS[c.b].name)}</div><div class="ch">${c.c}</div>`;
  const vtxt = seg ? (seg.kind === 'h' ? `<span class="vref">TÍTULO</span>${esc(seg.text)}` : `<span class="vref">${esc(c ? `${BOOKS[c.b].name} ${c.c}:${seg.v}` : '')}</span>${fmtVerse(c ? verseText(seg.ci, seg.v) : seg.text)}`) : '';
  const sleepLbl = !NR.sleep ? 'Desligado' : NR.sleep.kind === 'chapter' ? 'Fim do capítulo' : `${Math.max(1, Math.ceil((NR.sleep.until - Date.now()) / 60000))} min restantes`;
  return sheetHead('Ouvindo', BIBLE.name, `<button class="iconbtn" data-act="np-chapter" aria-label="Abrir no leitor">${ic('book')}</button>`) + `<div class="sheet-body">
    <div class="np-art">${art}</div>
    <div class="np-verse">${vtxt}</div>
    <div class="np-prog"><div class="bar thin"><i style="width:${p.pct.toFixed(1)}%"></i></div><div class="lbls"><span>${p.pos ? 'v. ' + p.pos : 'título'}</span><span>${p.total} versículos</span></div></div>
    <div class="np-ctrls">
      ${isRef ? '' : `<button class="iconbtn" data-act="nr-pch" aria-label="Capítulo anterior">${ic('prev')}</button>`}
      <button class="iconbtn" data-act="nr-prev" aria-label="Versículo anterior">${ic('back10')}</button>
      <button class="big" data-act="nr-toggle" aria-label="${NR.state === 'playing' ? 'Pausar' : 'Tocar'}">${ic(NR.state === 'playing' ? 'pause' : 'play')}</button>
      <button class="iconbtn" data-act="nr-next" aria-label="Próximo versículo">${ic('fwd10')}</button>
      ${isRef ? '' : `<button class="iconbtn" data-act="nr-nch" aria-label="Próximo capítulo">${ic('next')}</button>`}
    </div>
    <div class="opt-label">Velocidade</div>
    <div class="rates">${RATES.map((r) => `<button class="${Math.abs((+st.rate || 1) - r) < 0.01 ? 'on' : ''}" data-act="nr-rate" data-r="${r}">${String(r).replace('.', ',')}×</button>`).join('')}</div>
    <div class="opt-label">Timer</div>
    <div class="chips wrap">${[['off', 'Desligado'], ['chapter', 'Fim do capítulo'], ['15', '15 min'], ['30', '30 min'], ['60', '60 min']].map(([k, l]) => {
      const on = (!NR.sleep && k === 'off') || (NR.sleep && NR.sleep.kind === 'chapter' && k === 'chapter') || (NR.sleep && NR.sleep.kind === 'time' && String(NR.sleep.min) === k);
      return `<button class="chip ${on ? 'on' : ''}" data-act="nr-sleep" data-k="${k}">${l}</button>`;
    }).join('')}</div>
    ${NR.sleep ? `<p class="small muted mt8">${ic('timer', 'xs').replace('class="ic', 'style="display:inline;vertical-align:-3px" class="ic')} ${esc(sleepLbl)}</p>` : ''}
    <div class="opt-label">Voz</div>
    ${voiceRowHTML()}${neuPromoHTML()}
    <div class="set-group">
      ${toggleRow('narr.heading', 'Anunciar o capítulo', 'Diz “João, capítulo 3” antes do texto', st.heading)}
      ${toggleRow('narr.vnums', 'Ler o número dos versículos', '', st.vnums)}
      ${toggleRow('narr.cont', 'Continuar no próximo capítulo', '', st.cont)}
      ${toggleRow('narr.follow', 'Acompanhar no texto', 'Rola o leitor e destaca o versículo', st.follow)}
    </div>
    ${IS_IOS && NR.engine === 'web' ? `<div class="note small">${ic('bulb', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-4px;margin-right:4px" class="ic')}${esc(voiceNote())} A tela fica acesa enquanto o narrador lê.</div>` : ''}
  </div>`;
}
/* bloco da voz natural na lista de vozes: baixar, baixando ou escolher */
function neuBlockHTML(row) {
  if (!NEU.ok) return '';
  const total = neuTotal();
  if (NEU.dl) {
    const pct = NEU.dl.total ? Math.min(100, NEU.dl.got / NEU.dl.total * 100) : 0;
    return `<div class="neu-card"><div class="hstack" style="gap:10px">${ic('sparkle')}<b>Baixando a voz natural…</b></div>
      <div class="bar thin mt12"><i style="width:${pct.toFixed(1)}%"></i></div>
      <p class="small muted mt8">${neuMB(NEU.dl.got)} de ${neuMB(NEU.dl.total)} MB · pode continuar usando o app</p></div>`;
  }
  if (!NEU.installed) {
    return `<div class="neu-card"><div class="hstack" style="gap:10px">${ic('sparkle')}<b>Voz natural</b><span class="pill accent">Nova</span></div>
      <p class="small mt8">Uma voz neural em português do Brasil, bem mais humana que a do aparelho. É gerada no próprio ${IS_IOS ? 'iPhone' : 'aparelho'} e funciona sem internet.</p>
      <button class="btn primary block mt12" data-act="neu-install">${ic('download', 'sm')} Baixar (${neuMB(total)} MB, uma vez)</button></div>`;
  }
  const speed = NEU.rtf ? ` · ${NEU.rtf < 1 ? `gera ${String((1 / NEU.rtf).toFixed(1)).replace('.', ',')}× mais rápido que a fala` : 'lenta neste aparelho'}` : '';
  return row(NEU_ID, 'Voz natural', `${esc(NEU.cfg.voice || 'Faber')} · gerada no aparelho${speed}`, neuWanted());
}
function voicesSheetHTML() {
  const cur = nrVoice(), nat = neuWanted();
  const row = (id, title, sub, on) => `<button class="voice-row ${on ? 'on' : ''}" data-act="nr-voice" data-id="${esc(id)}"><span class="radio"></span><span class="row-main"><span class="row-title">${esc(title)}</span><span class="row-sub">${sub}</span></span><span class="iconbtn sm" data-act="nr-test" data-id="${esc(id)}" role="button" aria-label="Ouvir amostra">${ic('play', 'xs')}</span></button>`;
  const other = nat || gWanted() || !!(gemOn() && gemVoiceOf(nrSet().voice));
  const sys = NR.ok ? row(SYS_VOICE, voiceName(null), IS_IOS ? 'A voz de português escolhida pelo iPhone' : 'A voz padrão do navegador', !other && !cur) : '';
  const list = NR.voices.map((v) => row(v.voiceURI, voiceName(v), voiceSub(v) + (v.localService ? '' : ' · on-line'), !other && cur && v.voiceURI === cur.voiceURI)).join('');
  const neu = neuBlockHTML(row), neuRow = NEU.installed && !NEU.dl, gb = gemBlockHTML(row) + gBlockHTML(row);
  const count = NR.voices.length + (neuRow ? 1 : 0) + (gOn() ? gVoices().length : 0) + (gemOn() ? GM_NAMES.length : 0);
  return sheetHead('Escolher voz', `${plural(count, 'voz', 'vozes')} em português`) + `<div class="sheet-body">
    ${gb}
    ${neuRow ? '' : neu}
    ${(NEU.ok || gOn() || gemOn()) && NR.ok ? `<div class="opt-label">${gOn() || gemOn() ? 'Vozes neste aparelho' : 'Vozes'}</div>` : ''}
    <div class="set-group">${neuRow ? neu : ''}${sys}${list}</div>
    <p class="small muted">${esc(voiceNote())} Toque em ${ic('play', 'xs').replace('class="ic', 'style="display:inline;vertical-align:-2px" class="ic')} para ouvir cada uma.</p>
  </div>`;
}
function voiceSample(id) {
  if (id === NEU_ID) { neuSample(); return; }
  if (id.startsWith(GM_PREFIX)) { gemSample(id.slice(GM_PREFIX.length)); return; }
  if (id.startsWith(G_PREFIX)) { gSample(id.slice(G_PREFIX.length)); return; }
  const v = id === SYS_VOICE ? null : NR.voices.find((x) => x.voiceURI === id);
  if (id !== SYS_VOICE && !v) return;
  if (NR.state === 'playing') nrPause();
  try { speechSynthesis.cancel(); } catch (e) { /* nada */ }
  const t = BIBLE.ready ? speechText(verseText(psCi(119), 105)) : 'Lâmpada para os meus pés é a tua palavra.';
  const u = new SpeechSynthesisUtterance(t);
  u.lang = v ? v.lang : 'pt-BR'; if (v) u.voice = v; u.rate = nrRate();
  setTimeout(() => speechSynthesis.speak(u), IS_IOS ? 120 : 80);
}
Object.assign(A, {
  'np-open'() { openSheet({ id: 'np', render: npSheetHTML, full: false }); },
  'np-voices'() { nrLoadVoices(); openSheet({ id: 'voices', render: voicesSheetHTML }); },
  'np-chapter'() { const seg = nrCur(); if (!seg || seg.ci < 0) return; closeAllSheets(); openReader(seg.ci, { focusV: seg.v || 1 }); },
  'nr-toggle'() { nrToggle(); },
  'nr-stop'() { nrStop(); },
  'nr-next'() { nrStep(1); },
  'nr-prev'() { nrStep(-1); },
  'nr-nch'() { nrChapterStep(1); },
  'nr-pch'() { nrChapterStep(-1); },
  'nr-rate'(el) { nrSetRate(+el.dataset.r); },
  'nr-sleep'(el) { const k = el.dataset.k; nrSetSleep(k === 'off' || k === 'chapter' ? k : 'time', +k); },
  'nr-voice'(el, e) { if (e.target.closest('[data-act="nr-test"]')) return; nrSetVoice(el.dataset.id); renderSheetById('voices'); toast('Voz escolhida.', 'check'); },
  'nr-test'(el) { voiceSample(el.dataset.id); },
  'neu-install'() { neuInstall(); },
  'neu-remove'() { neuRemove(); },
});
/* listas de voz abertas acompanham o download e a checagem da voz natural */
NR.ls.add((type) => {
  if (type !== 'voices' && type !== 'dl' && type !== 'settings') return;
  if (typeof SHEETS === 'undefined') return;
  if (SHEETS.some((s) => s.id === 'voices')) renderSheetById('voices');
  if (SHEETS.some((s) => s.id === 'narr')) renderSheetById('narr');
  if (SHEETS.some((s) => s.id === 'gsetup')) renderSheetById('gsetup');
  if (SHEETS.some((s) => s.id === 'gemsetup')) renderSheetById('gemsetup');
});

;
/* js/31-neural.js */
'use strict';
/* =====================================================================
   Voz natural — voz neural Piper "Faber" (português do Brasil, licença CC0),
   gerada no próprio aparelho por um Web Worker com o ONNX Runtime Web (WASM).
   Os fonemas da Bíblia vêm prontos (calculados no computador com o Piper) e cifrados
   com uma chave tirada do próprio texto da ARA: só quem já liberou a Bíblia os lê.
   Tudo fica no Cache Storage ("lmp-voz-v1"), que sobrevive às atualizações do app.
   ===================================================================== */
const NEU_ID = 'neural';
const NEU_CACHE = 'lmp-voz-v1';
const NEU_SR = 22050;
const PH = { SEP: 255, SP: 3, DOT: 10, COMMA: 8, SEMI: 12, COLON: 11, Q: 13, EXCL: 4 };
const PH_END = new Set([PH.DOT, PH.Q, PH.EXCL]);
const NEU = {
  cfg: (window.LAMPADA_CFG || {}).neural || null, ok: false,
  installed: false, checked: false, dl: null, dlT: 0,
  worker: null, ready: false, loading: null, fon: null, reqs: new Map(), rid: 0,
  el: null, url: '', cur: null, pre: [], tok: 0, first: true, wait: false, unlocked: false, rtf: 0, fails: 0,
};
NEU.ok = !!(NEU.cfg && typeof Worker === 'function' && typeof WebAssembly === 'object' && 'caches' in window
  && window.crypto && crypto.subtle && typeof BigInt64Array === 'function' && typeof DecompressionStream === 'function');

/* ---------- Arquivos da voz ---------- */
function neuAssets() {
  const c = NEU.cfg, abs = (u) => new URL(u, location.href).href;
  return [
    { key: abs(c.fon), size: c.fonSize, type: 'application/octet-stream' },
    { key: abs(c.ort + 'ort.wasm.bundle.min.mjs'), size: c.ortJsSize, type: 'text/javascript' },
    { key: abs(c.ort + 'ort-wasm-simd-threaded.wasm'), size: c.ortWasmSize, type: 'application/wasm' },
    { key: abs(c.model.url), size: c.model.size, sha256: c.model.sha256, type: 'application/octet-stream' },
  ];
}
const neuMB = (n) => Math.max(1, Math.round(n / 1048576));
function neuTotal() { return NEU.ok ? neuAssets().reduce((s, a) => s + (a.size || 0), 0) : 0; }
async function neuCheck() {
  if (!NEU.ok) return false;
  try {
    const cache = await caches.open(NEU_CACHE), keys = neuAssets().map((a) => a.key);
    NEU.installed = (await Promise.all(keys.map((k) => cache.match(k)))).every(Boolean);
    if (NEU.installed) for (const r of await cache.keys()) if (!keys.includes(r.url)) cache.delete(r); /* versões antigas */
  } catch (e) { NEU.installed = false; }
  NEU.checked = true;
  nrEmit('voices');
  return NEU.installed;
}
const neuWanted = () => NEU.ok && nrSet().voice === NEU_ID && (NEU.installed || !NEU.checked);
const toHex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');

async function neuInstall() {
  if (!NEU.ok || NEU.dl) return;
  if (!BIBLE.ready) { toast('Libere a Bíblia antes de baixar a voz.'); return; }
  let cache, missing = [];
  try {
    cache = await caches.open(NEU_CACHE);
    for (const a of neuAssets()) if (!(await cache.match(a.key))) missing.push(a);
  } catch (e) { toast('Este navegador não deixa guardar a voz.', 'info'); return; }
  const total = missing.reduce((s, a) => s + (a.size || 0), 0);
  if (missing.length && !(await ask({ title: 'Baixar a voz natural?', text: `São cerca de ${neuMB(total)} MB, uma vez só. Depois ela funciona sem internet. Prefira o Wi-Fi.`, ok: 'Baixar' }))) return;
  NEU.dl = { got: 0, total }; nrEmit('dl');
  try {
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) { /* nada */ }
    for (const a of missing) {
      let res;
      try { res = await fetch(a.key, { cache: 'no-store' }); } catch (e) { throw new Error('net'); }
      if (!res.ok || !res.body) throw new Error('net');
      const reader = res.body.getReader(), parts = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value); NEU.dl.got += value.length;
        if (Date.now() - NEU.dlT > 250) { NEU.dlT = Date.now(); nrEmit('dl'); }
      }
      const blob = new Blob(parts, { type: a.type });
      if (a.size && blob.size !== a.size) throw new Error('size');
      if (a.sha256 && toHex(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer())) !== a.sha256) throw new Error('hash');
      await cache.put(a.key, new Response(blob, { headers: { 'Content-Type': a.type } }));
    }
    NEU.dl = null; NEU.installed = true; NEU.checked = true;
    nrSet().voice = NEU_ID; save();
    nrEmit('voices'); nrEmit('settings');
    toast('Voz natural instalada.', 'check');
    neuLoad().catch((e) => console.warn('voz natural:', e));
  } catch (e) {
    NEU.dl = null; nrEmit('dl');
    const m = e && e.message;
    toast(m === 'net' ? 'Sem conexão. Tente de novo no Wi-Fi.' : m === 'size' || m === 'hash' ? 'O download veio incompleto. Tente de novo.'
      : e && e.name === 'QuotaExceededError' ? 'Falta espaço no aparelho para a voz.' : 'Não deu para baixar a voz agora.', 'info');
  }
}
async function neuRemove() {
  if (!(await ask({ title: 'Remover a voz natural?', text: `Libera cerca de ${neuMB(neuTotal())} MB. O narrador volta a usar a voz do aparelho.`, ok: 'Remover', danger: true }))) return;
  if (NR.engine === 'neural' && nrActive()) nrStop();
  neuHalt();
  if (NEU.worker) { NEU.worker.terminate(); NEU.worker = null; }
  NEU.ready = false; NEU.loading = null; NEU.fon = null; NEU.installed = false;
  try { await caches.delete(NEU_CACHE); } catch (e) { /* nada */ }
  if (nrSet().voice === NEU_ID) { nrSet().voice = ''; save(); }
  nrEmit('voices'); nrEmit('settings');
  toast('Voz natural removida.', 'check');
}

/* ---------- Fonemas (cifrados com o hash do texto da ARA) ---------- */
async function neuParseFon(buf) {
  let bytes = new Uint8Array(buf);
  const magic = (b) => String.fromCharCode(b[0], b[1], b[2], b[3]);
  if (!NEU.cfg.raw) {
    if (magic(bytes) !== 'LFE1') throw new Error('format');
    const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(BIBLE.c)));
    const key = await crypto.subtle.importKey('raw', h, 'AES-GCM', false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(4, 16) }, key, bytes.subarray(16));
    bytes = new Uint8Array(await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  }
  if (magic(bytes) !== 'LFN1') throw new Error('format');
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const hl = dv.getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + hl)));
  const n = dv.getUint32(8 + hl, true), offs = new Uint32Array(n + 1);
  for (let k = 0; k <= n; k++) offs[k] = dv.getUint32(12 + hl + 4 * k, true);
  const data = bytes.subarray(12 + hl + 4 * (n + 1));
  const vOff = []; let acc = 0;
  for (let ci = 0; ci < CH.length; ci++) { vOff.push(acc); acc += chapter(ci).length; }
  if (acc !== head.verses || n !== head.verses + head.heads + head.books + head.nums + head.words.length) throw new Error('format');
  const hBase = head.verses, bBase = hBase + head.heads, nBase = bBase + head.books, wBase = nBase + head.nums;
  return { head, offs, data, vOff, hBase, bBase, nBase, wBase };
}
const fonAt = (k) => NEU.fon.data.subarray(NEU.fon.offs[k], NEU.fon.offs[k + 1]);
const fonNum = (n) => (n >= 1 && n <= NEU.fon.head.nums ? fonAt(NEU.fon.nBase + n - 1) : null);
const fonWord = (w) => fonAt(NEU.fon.wBase + NEU.fon.head.words.indexOf(w));
function phCat(...xs) {
  if (xs.some((x) => !x)) return null;
  const out = new Uint8Array(xs.reduce((s, x) => s + x.length, 0)); let k = 0;
  for (const x of xs) { out.set(x, k); k += x.length; }
  return out;
}
/* "João 3, versículos 16 a 18." montado com pedaços prontos */
function neuRefHead(r) {
  const F = NEU.fon, sp = [PH.SP], range = r.v2 && r.v2 !== r.v1;
  const tail = !r.v1 ? [[PH.DOT]] : [[PH.COMMA], sp, fonWord(range ? 'versículos' : 'versículo'), sp, fonNum(r.v1), ...(range ? [sp, fonWord('a'), sp, fonNum(r.v2)] : []), [PH.DOT]];
  return phCat(fonAt(F.bBase + r.b), sp, fonNum(r.c), ...tail.map((x) => (Array.isArray(x) ? Uint8Array.from(x) : x)).map((x) => x));
}
/* fonemas de um segmento da fila (null = sem voz natural para ele) */
function neuSegPh(s) {
  if (!NEU.fon || s.custom) return null;
  if (s.ph !== undefined) return s.ph;
  let ph = null;
  if (s.kind === 'v' && s.ci >= 0 && s.v >= 1 && s.v <= chapter(s.ci).length) {
    const verse = fonAt(NEU.fon.vOff[s.ci] + s.v - 1);
    ph = s.vn ? phCat(fonNum(s.v), Uint8Array.of(PH.DOT, PH.SEP), verse) || verse : verse;
  } else if (s.kind === 'h') {
    ph = s.ref ? neuRefHead(s.ref) : s.ci >= 0 ? fonAt(NEU.fon.hBase + s.ci) : null;
  }
  s.ph = ph;
  return ph;
}
/* dá para narrar esta fila com a voz natural? (os versículos precisam ser da ARA) */
const neuCanPlay = (segs) => segs.some((s) => s.kind === 'v') && segs.every((s) => !s.custom && (s.kind === 'h' || s.ci >= 0));

/* ---------- Frases em fonemas (mesma lógica do narrador, em fonemas em vez de letras) ---------- */
/* se depois de b só sobram espaços/separadores, o versículo terminou em b */
const phTail = (ph, b) => { let k = b; while (k < ph.length && (ph[k] === PH.SP || ph[k] === PH.SEP)) k++; return k >= ph.length ? ph.length : b; };
function neuBuildUtt(pos, max) {
  const segs = NR.segs, parts = [], out = [];
  let i = pos.i, off = pos.off || 0;
  while (segs[i]) {
    const s = segs[i], ph = neuSegPh(s) || new Uint8Array(0);
    let a = off; while (a < ph.length && (ph[a] === PH.SEP || ph[a] === PH.SP)) a++;
    if (a >= ph.length) { if (parts.length) break; i++; off = 0; continue; }
    let e = ph.indexOf(PH.SEP, a); const sep = e >= 0; if (!sep) e = ph.length;
    if (out.length && out[out.length - 1] !== PH.SP) out.push(PH.SP);
    parts.push({ i, a, b: phTail(ph, e), at: out.length });
    for (let k = a; k < e; k++) out.push(ph[k]);
    let last = e - 1; while (last > a && ph[last] === PH.SP) last--;
    if (sep || PH_END.has(ph[last]) || s.kind === 'h' || out.length > max || !nrJoinable(s, segs[i + 1])) break;
    i++; off = 0;
  }
  if (!parts.length) return null;
  if (out.length > max) {
    const c = neuCut(out, max);
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      if (c > p.at) { p.b = phTail(neuSegPh(segs[p.i]), Math.min(p.b, p.a + (c - p.at))); parts.length = k + 1; break; }
    }
    out.length = c;
  }
  while (out.length && out[out.length - 1] === PH.SP) out.pop();
  return { ids: out, parts, n: out.length };
}
function neuCut(out, max) {
  const min = Math.floor(max * 0.3), lim = Math.min(max, out.length);
  for (const set of [[PH.SEMI, PH.COLON], [PH.COMMA], [PH.SP]]) {
    let best = -1;
    for (let k = 0; k < lim; k++) if (set.includes(out[k])) best = set[0] === PH.SP ? k : k + 1;
    if (best >= min) return best;
  }
  return lim;
}
const nrSegLen = (s) => (NR.engine === 'neural' ? (neuSegPh(s) || '').length : s.text.length);
const posAfter = (u) => { const L = u.parts[u.parts.length - 1]; return L.b >= nrSegLen(NR.segs[L.i]) ? { i: L.i + 1, off: 0 } : { i: L.i, off: L.b }; };
const samePos = (a, b) => a && b && a.i === b.i && (a.off || 0) === (b.off || 0);

/* ---------- Motor (Web Worker com ONNX Runtime) ---------- */
const NEU_WORKER = `
import * as ort from '__ORT__';
let session = null, busy = false;
const Q = [];
self.onmessage = (e) => {
  const m = e.data;
  if (m.type === 'flush') { while (Q.length) self.postMessage({ type: 'error', id: Q.shift().id, error: 'canceled' }); return; }
  Q.push(m); pump();
};
async function pump() {
  if (busy) return; busy = true;
  while (Q.length) {
    const m = Q.shift();
    try {
      if (m.type === 'init') {
        ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = m.wasm;
        const t0 = performance.now();
        session = await ort.InferenceSession.create(new Uint8Array(m.model), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
        self.postMessage({ type: 'ready', id: m.id, ms: performance.now() - t0 });
      } else if (m.type === 'synth') {
        const n = m.ids.length, big = new BigInt64Array(n);
        for (let k = 0; k < n; k++) big[k] = BigInt(m.ids[k]);
        const t0 = performance.now();
        const out = await session.run({
          input: new ort.Tensor('int64', big, [1, n]),
          input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(n)), [1]),
          scales: new ort.Tensor('float32', Float32Array.of(m.noise, m.length, m.noiseW), [3]),
        });
        const pcm = new Float32Array(out.output.data);
        self.postMessage({ type: 'audio', id: m.id, pcm, ms: performance.now() - t0 }, [pcm.buffer]);
      }
    } catch (err) { self.postMessage({ type: 'error', id: m.id, error: String((err && err.message) || err) }); }
  }
  busy = false;
}`;
function neuLoad() {
  if (NEU.ready) return Promise.resolve();
  if (NEU.loading) return NEU.loading;
  NEU.loading = (async () => {
    if (!BIBLE.ready) throw new Error('bible');
    const cache = await caches.open(NEU_CACHE), [fA, jsA, wasmA, mA] = neuAssets();
    const get = async (a) => { const r = await cache.match(a.key); if (!r) throw new Error('missing'); return r; };
    if (!NEU.fon) NEU.fon = await neuParseFon(await (await get(fA)).arrayBuffer());
    const ortUrl = URL.createObjectURL(new Blob([await (await get(jsA)).text()], { type: 'text/javascript' }));
    const wasm = await (await get(wasmA)).arrayBuffer(), model = await (await get(mA)).arrayBuffer();
    const w = new Worker(URL.createObjectURL(new Blob([NEU_WORKER.replace('__ORT__', ortUrl)], { type: 'text/javascript' })), { type: 'module' });
    w.onmessage = (e) => { const m = e.data, r = NEU.reqs.get(m.id); if (!r) return; NEU.reqs.delete(m.id); if (m.type === 'error') r.reject(new Error(m.error)); else r.resolve(m); };
    w.onerror = (e) => { const err = new Error((e && e.message) || 'worker'); NEU.reqs.forEach((r) => r.reject(err)); NEU.reqs.clear(); };
    NEU.worker = w;
    await neuCall({ type: 'init', wasm, model }, [wasm, model]);
    NEU.ready = true;
  })().catch((e) => {
    NEU.loading = null; NEU.ready = false;
    if (NEU.worker) { NEU.worker.terminate(); NEU.worker = null; }
    if (e && e.message === 'missing') { NEU.installed = false; nrEmit('voices'); }
    throw e;
  });
  return NEU.loading;
}
function neuCall(msg, transfer = []) {
  return new Promise((resolve, reject) => {
    if (!NEU.worker) { reject(new Error('worker')); return; }
    const id = ++NEU.rid; NEU.reqs.set(id, { resolve, reject });
    NEU.worker.postMessage({ ...msg, id }, transfer);
  });
}
/* fonemas → ids do modelo: ^ _ (fonema _)… $ */
function neuIds(ph) {
  const ids = new Int32Array(ph.length * 2 + 3); let k = 0;
  ids[k++] = 1; ids[k++] = 0;
  for (const p of ph) { ids[k++] = p; ids[k++] = 0; }
  ids[k++] = 2;
  return ids;
}
/* áudio do modelo → WAV (com um respiro no fim da frase) */
function neuWav(pcm, tail) {
  let peak = 0;
  for (let k = 0; k < pcm.length; k++) { const a = Math.abs(pcm[k]); if (a > peak) peak = a; }
  const g = peak > 0 ? Math.min(0.9 / peak, 8) : 1, n = pcm.length + Math.round(NEU_SR * tail);
  const buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
  const str = (o, s) => { for (let k = 0; k < s.length; k++) dv.setUint8(o + k, s.charCodeAt(k)); };
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, NEU_SR, true);
  dv.setUint32(28, NEU_SR * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * 2, true);
  for (let k = 0; k < pcm.length; k++) dv.setInt16(44 + k * 2, Math.max(-1, Math.min(1, pcm[k] * g)) * 32767, true);
  return new Blob([buf], { type: 'audio/wav' });
}
function neuSynth(ph, tail) {
  const ids = neuIds(ph), c = NEU.cfg;
  return neuCall({ type: 'synth', ids, noise: c.noise ?? 0.5, length: 1 / nrRate(), noiseW: c.noiseW ?? 0.333 }, [ids.buffer]).then((m) => {
    const sec = m.pcm.length / NEU_SR;
    if (sec > 0.5) NEU.rtf = NEU.rtf ? NEU.rtf * 0.7 + (m.ms / 1000 / sec) * 0.3 : m.ms / 1000 / sec;
    return { blob: neuWav(m.pcm, tail), sec };
  });
}

/* ---------- Reprodução ---------- */
const SILENT_WAV = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAIlYAAESsAAACABAAZGF0YQIAAAAAAA==';
function neuEl() {
  if (NEU.el) return NEU.el;
  const el = NEU.el = new Audio();
  el.preload = 'auto'; el.setAttribute('playsinline', '');
  el.addEventListener('ended', () => { if (NEU.cur && NR.utt === NEU.cur && NR.state === 'playing' && NR.engine !== 'web') { NEU.fails = 0; nrAdvance(true); } });
  el.addEventListener('error', () => { if (NEU.cur && NR.utt === NEU.cur && NR.state === 'playing' && NR.engine !== 'web') nrAdvance(false); });
  el.addEventListener('timeupdate', neuTrack);
  return el;
}
/* o iPhone só deixa tocar áudio depois de um toque: "destrava" o player dentro do toque */
function neuUnlock() {
  const el = neuEl();
  if (NEU.unlocked) return;
  try { el.src = SILENT_WAV; const p = el.play(); if (p) p.then(() => { NEU.unlocked = true; }, () => {}); } catch (e) { /* nada */ }
}
function neuHalt() {
  NEU.tok++; NEU.cur = null; NEU.pre = []; NEU.wait = false;
  if (NEU.el) { try { NEU.el.pause(); } catch (e) { /* nada */ } }
  if (NEU.worker && NEU.ready) NEU.worker.postMessage({ type: 'flush' });
}
function neuMake(pos, first) {
  const e = NR.engine, cloud = e === 'cloud', gem = e === 'gem';
  /* Google Cloud: frases inteiras, sempre iguais (o áudio guardado é reaproveitado);
     Google grátis: um capítulo por pedido; Faber: fonemas */
  const u = gem ? gemBuildUtt(pos) : cloud ? nrBuildUtt(pos, 400) : neuBuildUtt(pos, first ? 90 : 300);
  if (!u) return null;
  u.pos = pos; u.tok = NEU.tok;
  if (gem) { u.n = u.text.length; u.audio = gemAudio(u.text); } else if (cloud) { u.n = u.text.length; u.audio = gAudio(u.text); } else {
    const L = u.parts[u.parts.length - 1], ph = neuSegPh(NR.segs[L.i]) || [];
    const tail = L.b >= ph.length || ph[L.b] === PH.SEP ? 0.3 : 0.12;
    u.audio = neuSynth(Uint8Array.from(u.ids), tail);
  }
  u.audio.then(() => { u.ready = true; }, () => {});
  return u;
}
/* deixa as próximas duas frases sendo geradas enquanto esta toca */
function neuPrefetch() {
  if (!NR.utt || NR.engine === 'web') return;
  let pos = posAfter(NR.utt);
  NEU.pre = NEU.pre.filter((x) => x.tok === NEU.tok);
  const depth = NR.engine === 'gem' ? 1 : 2; /* Google grátis: um capítulo à frente basta (poupa a cota) */
  for (let k = 0; k < depth; k++) {
    if (!NR.segs[pos.i]) { NEU.pre.length = k; if (NR.engine === 'gem') gemWarmNext(); break; }
    let it = NEU.pre[k];
    if (!it || !samePos(it.pos, pos)) { NEU.pre.length = k; it = neuMake(pos, false); if (!it) break; NEU.pre.push(it); }
    pos = posAfter(it);
  }
}
async function neuSpeak() {
  const tok = NEU.tok;
  if (NR.engine === 'neural' && !NEU.ready) {
    NEU.wait = true; nrEmit('state');
    try { await neuLoad(); } catch (e) { if (tok === NEU.tok) neuFail(e); return; }
    if (tok !== NEU.tok || NR.state !== 'playing') return;
  }
  let u = NR.utt && NR.utt.tok === tok && samePos(NR.utt.pos, NR.pos) && NR.utt.audio ? NR.utt : null;
  if (!u) {
    const pre = NEU.pre[0];
    if (pre && pre.tok === tok && samePos(pre.pos, NR.pos)) u = NEU.pre.shift();
    else { NEU.pre = []; u = neuMake(NR.pos, NEU.first); }
  }
  NEU.first = false;
  if (!u) { nrFinish(); return; }
  NR.utt = u; NR.i = u.parts[0].i; nrEmit('seg');
  if (!u.ready) { NEU.wait = true; nrEmit('state'); }
  neuPrefetch();
  let r;
  try { r = await u.audio; } catch (e) {
    if (tok !== NEU.tok || NR.utt !== u) return;
    if (e && e.message === 'canceled') return;
    neuFail(e); return;
  }
  if (tok !== NEU.tok || NR.utt !== u || NR.state !== 'playing') return;
  NEU.wait = false; nrEmit('state');
  const el = neuEl();
  if (NEU.url) URL.revokeObjectURL(NEU.url);
  NEU.url = URL.createObjectURL(r.blob);
  NEU.cur = u; u.sec = r.sec;
  if (NR.engine === 'gem') u.bt = gemBounds(u, r);
  /* Google grátis: a velocidade é a do player; nos outros, já vem no áudio gerado */
  const rate = NR.engine === 'gem' ? nrRate() : 1;
  el.defaultPlaybackRate = rate;
  el.src = NEU.url;
  el.playbackRate = rate;
  NR.lastStart = Date.now();
  neuMeta();
  const p = el.play();
  if (p) p.catch((e) => {
    if (tok !== NEU.tok) return;
    if (e && e.name === 'NotAllowedError') { nrPause(); toast('Toque em ▶ para continuar.', 'play'); } else if (NR.utt === u) nrAdvance(false);
  });
}
/* destaque do versículo: posição do áudio → fonema → versículo */
function neuTrack() {
  const u = NEU.cur, el = NEU.el;
  if (!u || NR.utt !== u || !el || NR.engine === 'web') return;
  if (u.bt) { /* Google grátis: tempos de cada versículo, ajustados às pausas */
    let k = 0; while (k + 1 < u.bt.length && u.bt[k + 1] <= el.currentTime + 0.05) k++;
    if (u.parts[k].i !== NR.i) { NR.i = u.parts[k].i; nrEmit('seg'); }
    return;
  }
  const dur = u.sec || (isFinite(el.duration) ? el.duration : 0);
  if (dur > 0) nrTrack(Math.floor(clamp(el.currentTime / dur, 0, 1) * u.n));
}
function neuPause() { if (NEU.el) try { NEU.el.pause(); } catch (e) { /* nada */ } }
/* retoma no meio da frase; chamado dentro do toque, então o iPhone deixa tocar */
function neuResume() {
  const el = NEU.el;
  if (el && NEU.cur && NR.utt === NEU.cur && el.src && !el.ended) { const p = el.play(); if (p) p.catch(() => {}); return true; }
  neuUnlock();
  return false;
}
/* falhou a voz (Google ou Faber): segue do início do versículo com a próxima opção */
function neuFail(e) {
  console.warn('voz:', e);
  const was = NR.engine;
  neuHalt();
  NR.engine = was === 'gem' && gOn() ? 'cloud' : was !== 'neural' && NEU.installed && neuCanPlay(NR.segs) ? 'neural' : 'web';
  NR.utt = null; NR.pos = { i: NR.i, off: 0 };
  const alt = NR.engine === 'cloud' ? 'o Google Cloud' : NR.engine === 'neural' ? 'a voz Faber' : 'a voz do aparelho';
  toast(was === 'gem' ? `${gemMsg(e)} Usando ${alt}.` : was === 'cloud' ? `${gMsg(e)} Usando ${alt}.` : `A voz natural não carregou. Usando ${alt}.`, 'info');
  if (NR.state === 'playing') { if (NR.engine !== 'web') neuUnlock(); nrSched(IS_IOS ? 120 : 50); }
  nrEmit('state');
}
function neuMeta() {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: nrTitle(), artist: 'Lâmpada', album: BIBLE.name, artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
    navigator.mediaSession.playbackState = NR.state === 'playing' ? 'playing' : 'paused';
  } catch (e) { /* nada */ }
}
/* amostra: Salmo 119:105 na voz natural */
async function neuSample() {
  neuUnlock();
  if (NR.state === 'playing') nrPause();
  try { await neuLoad(); } catch (e) { toast('A voz natural não carregou.', 'info'); return; }
  const ph = fonAt(NEU.fon.vOff[psCi(119)] + 104);
  try {
    const r = await neuSynth(ph, 0.1);
    const el = neuEl();
    if (NEU.url) URL.revokeObjectURL(NEU.url);
    NEU.url = URL.createObjectURL(r.blob); NEU.cur = null;
    el.src = NEU.url; const p = el.play(); if (p) p.catch(() => {});
    nrEmit('voices');
  } catch (e) { toast('A voz natural não carregou.', 'info'); }
}
if (NEU.ok) neuCheck();

;
/* js/32-google.js */
'use strict';
/* =====================================================================
   Vozes do Google (Cloud Text-to-Speech, "Chirp 3: HD") — vozes de IA quase humanas.
   O app fala direto com o Google usando a chave do próprio usuário, guardada só neste
   aparelho (fora dos backups). Cada frase ouvida fica guardada no aparelho: ouvir de novo
   não gasta nada e funciona sem internet.
   ===================================================================== */
const GV = {
  KEY: 'lampada.gkey', VKEY: 'lampada.gvozes', UKEY: 'lampada.guso', BKEY: 'lampada.gbytes',
  CACHE: 'lmp-google-v1', API: 'https://texttospeech.googleapis.com/v1/',
  voices: null, busy: false, err: '', input: '',
};
const G_PREFIX = 'g:';
const G_DEFAULT = 'pt-BR-Chirp3-HD-Charon';
const G_FREE = 1000000; /* letras grátis por mês nas vozes Chirp 3: HD */
/* estilo de cada voz (descrição do próprio Google), em português */
const G_STYLE = {
  Achernar: 'suave', Achird: 'amigável', Algenib: 'grave e rouca', Algieba: 'macia', Alnilam: 'firme', Aoede: 'leve',
  Autonoe: 'clara', Callirrhoe: 'tranquila', Charon: 'de locutor', Despina: 'macia', Enceladus: 'sussurrada', Erinome: 'clara',
  Fenrir: 'animada', Gacrux: 'madura', Iapetus: 'clara', Kore: 'firme', Laomedeia: 'alegre', Leda: 'jovem', Orus: 'firme',
  Pulcherrima: 'decidida', Puck: 'animada', Rasalgethi: 'de locutor', Sadachbia: 'viva', Sadaltager: 'sábia', Schedar: 'serena',
  Sulafat: 'calorosa', Umbriel: 'tranquila', Vindemiatrix: 'gentil', Zephyr: 'luminosa', Zubenelgenubi: 'descontraída',
};
/* as que combinam com leitura bíblica aparecem primeiro */
const G_SUGGEST = ['Charon', 'Sadaltager', 'Schedar', 'Iapetus', 'Sulafat', 'Gacrux', 'Vindemiatrix', 'Achernar'];
const G_FEMALE = new Set(['Achernar', 'Aoede', 'Autonoe', 'Callirrhoe', 'Despina', 'Erinome', 'Gacrux', 'Kore', 'Laomedeia', 'Leda', 'Pulcherrima', 'Sulafat', 'Vindemiatrix', 'Zephyr']);

const lsGet = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const lsSet = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch (e) { /* nada */ } };
const gKey = () => lsGet(GV.KEY);
const gOn = () => !!gKey() && 'caches' in window;
const gVoiceOf = (pref) => (pref && pref.startsWith(G_PREFIX) ? pref.slice(G_PREFIX.length) : '');
const gWanted = () => gOn() && !!gVoiceOf(nrSet().voice);
const gShort = (name) => String(name).split('-').pop();
const gSite = () => `${location.origin}/*`;

/* ---------- Chamadas ao Google ---------- */
const G_MSG = {
  net: 'Sem internet para buscar a voz do Google.',
  key: 'O Google não reconheceu a chave. Confira se copiou a chave inteira.',
  api: 'Falta ativar a “Cloud Text-to-Speech API” no seu projeto do Google Cloud.',
  billing: 'Falta ativar o faturamento (cartão) do projeto no Google Cloud.',
  referrer: () => `A chave está restrita a outro site. Inclua ${gSite()} nas restrições da chave.`,
  quota: 'O Google limitou os pedidos por agora. Tente de novo em instantes.',
  denied: 'O Google recusou o pedido. Confira a chave e as restrições dela.',
  other: 'A voz do Google não respondeu agora.',
};
const gMsg = (e) => { const m = G_MSG[(e && e.code) || 'other'] || G_MSG.other; return typeof m === 'function' ? m() : m; };
function gErrFrom(status, data) {
  const e = (data && data.error) || {}, all = `${JSON.stringify(e.details || [])} ${e.message || ''} ${e.status || ''}`;
  let code = 'other';
  if (/API_KEY_INVALID|API key not valid|API_KEY_EXPIRED/i.test(all)) code = 'key';
  else if (/REFERRER|referer/i.test(all)) code = 'referrer';
  else if (/BILLING/i.test(all)) code = 'billing';
  else if (/SERVICE_DISABLED|has not been used|is disabled|API_KEY_SERVICE_BLOCKED/i.test(all)) code = 'api';
  else if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(all)) code = 'quota';
  else if (status === 401 || status === 403) code = 'denied';
  const err = new Error(code); err.code = code; err.status = status; err.detail = e.message || '';
  return err;
}
async function gFetch(path, body, key = gKey()) {
  let res;
  try {
    res = await fetch(GV.API + path, {
      method: body ? 'POST' : 'GET', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) { const err = new Error('net'); err.code = 'net'; throw err; }
  let data = null;
  try { data = await res.json(); } catch (e) { /* nada */ }
  if (!res.ok) throw gErrFrom(res.status, data);
  return data;
}
/* vozes Chirp 3: HD de português do Brasil disponíveis para a chave */
async function gLoadVoices(key = gKey()) {
  const d = await gFetch('voices?languageCode=pt-BR', null, key);
  const list = (d && d.voices || []).filter((v) => /Chirp3-HD/i.test(v.name) && (v.languageCodes || []).some((l) => /^pt-BR$/i.test(l)))
    .map((v) => ({ name: v.name, gender: v.ssmlGender === 'FEMALE' || G_FEMALE.has(gShort(v.name)) ? 'F' : 'M' }));
  if (!list.length) { const err = new Error('other'); err.code = 'other'; throw err; }
  GV.voices = list; lsSet(GV.VKEY, JSON.stringify(list));
  return list;
}
function gVoices() {
  if (!GV.voices) { try { GV.voices = JSON.parse(lsGet(GV.VKEY) || 'null'); } catch (e) { GV.voices = null; } }
  return GV.voices || G_SUGGEST.map((s) => ({ name: `pt-BR-Chirp3-HD-${s}`, gender: G_FEMALE.has(s) ? 'F' : 'M' }));
}
/* letras pedidas ao Google neste mês, neste aparelho (para acompanhar a cota grátis) */
function gUsage() {
  const m = todayStr().slice(0, 7);
  let u; try { u = JSON.parse(lsGet(GV.UKEY) || 'null'); } catch (e) { u = null; }
  return u && u.m === m ? u : { m, n: 0 };
}
function gCount(n) { const u = gUsage(); u.n += n; lsSet(GV.UKEY, JSON.stringify(u)); }

/* áudio de um trecho: do aparelho, se já ouvido; senão, do Google (e guarda) */
async function gAudio(text, voice = gVoiceOf(nrSet().voice) || G_DEFAULT) {
  const rate = Math.round(nrRate() * 100) / 100;
  const h = toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${voice}|${rate}|${text}`))).slice(0, 40);
  const key = `https://audio.lampada.invalid/g/${h}.mp3`;
  let cache = null;
  try {
    cache = await caches.open(GV.CACHE);
    const hit = await cache.match(key);
    if (hit) return { blob: await hit.blob(), cached: true };
  } catch (e) { cache = null; }
  const d = await gFetch('text:synthesize', {
    input: { text }, voice: { languageCode: 'pt-BR', name: voice },
    audioConfig: { audioEncoding: 'MP3', speakingRate: rate },
  });
  if (!d || !d.audioContent) { const err = new Error('other'); err.code = 'other'; throw err; }
  const bin = atob(d.audioContent), bytes = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
  const blob = new Blob([bytes], { type: 'audio/mpeg' });
  gCount(text.length);
  if (cache) {
    try { await cache.put(key, new Response(blob, { headers: { 'Content-Type': 'audio/mpeg' } })); lsSet(GV.BKEY, String(gBytes() + blob.size)); } catch (e) { /* sem espaço: só não guarda */ }
  }
  return { blob };
}
/* tamanho dos áudios guardados (conta ao guardar; zera ao apagar) */
const gBytes = () => +lsGet(GV.BKEY) || 0;
/* "Apagar todos os dados": esquece a chave e os áudios do Google deste aparelho */
function gForget() {
  [GV.KEY, GV.VKEY, GV.UKEY, GV.BKEY].forEach((k) => lsSet(k, ''));
  GV.voices = null;
  try { caches.delete(GV.CACHE); } catch (e) { /* nada */ }
}

/* ---------- Ações ---------- */
async function gConnect() {
  const inp = $('[data-input="g-key"]');
  const key = String((inp ? inp.value : GV.input) || '').trim().replace(/^["']|["']$/g, '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(key)) { GV.err = 'Cole a chave de API inteira (começa com “AIza”).'; renderSheetById('gsetup'); return; }
  GV.busy = true; GV.err = ''; GV.input = key; renderSheetById('gsetup');
  try {
    await gLoadVoices(key);
    lsSet(GV.KEY, key); GV.input = '';
    if (!gVoiceOf(nrSet().voice)) { nrSet().voice = G_PREFIX + G_DEFAULT; save(); }
    toast('Vozes do Google conectadas.', 'check');
    nrRestartChunk(); nrEmit('voices'); nrEmit('settings');
  } catch (e) { GV.err = gMsg(e); }
  GV.busy = false;
  renderSheetById('gsetup');
}
async function gDisconnect() {
  if (!(await ask({ title: 'Remover a chave do Google?', text: 'O narrador volta para a outra voz. Os áudios já guardados continuam no aparelho até você apagá-los.', ok: 'Remover', danger: true }))) return;
  lsSet(GV.KEY, '');
  if (gVoiceOf(nrSet().voice)) { nrSet().voice = NEU.installed ? NEU_ID : ''; save(); }
  nrRestartChunk(); nrEmit('voices'); nrEmit('settings');
  renderSheetById('gsetup');
  toast('Chave removida deste aparelho.', 'check');
}
async function gClearAudio() {
  if (!(await ask({ title: 'Apagar os áudios guardados?', text: 'Ouvir de novo esses trechos vai pedir ao Google outra vez (e contar na cota).', ok: 'Apagar', danger: true }))) return;
  try { await caches.delete(GV.CACHE); } catch (e) { /* nada */ }
  lsSet(GV.BKEY, ''); renderSheetById('gsetup');
  toast('Áudios apagados.', 'check');
}
/* amostra de uma voz do Google (fica guardada: ouvir de novo não gasta) */
async function gSample(voice) {
  neuUnlock();
  if (NR.state === 'playing') nrPause();
  try {
    const r = await gAudio(BIBLE.ready ? speechText(verseText(psCi(119), 105)) : 'Lâmpada para os meus pés é a tua palavra.', voice);
    const el = neuEl();
    if (NEU.url) URL.revokeObjectURL(NEU.url);
    NEU.url = URL.createObjectURL(r.blob); NEU.cur = null;
    el.src = NEU.url; const p = el.play(); if (p) p.catch(() => {});
  } catch (e) { toast(gMsg(e), 'info'); }
}

/* ---------- Telas ---------- */
const gVoiceLabel = (v) => `${v.gender === 'F' ? 'Feminina' : 'Masculina'} · ${G_STYLE[gShort(v.name)] || 'natural'}`;
/* bloco "Vozes do Google" na lista de vozes */
function gBlockHTML(row) {
  if (!('caches' in window)) return '';
  if (!gOn()) {
    if (gemOn()) return '';
    return `<div class="neu-card g-card"><div class="hstack" style="gap:10px">${ic('sparkle')}<b>Vozes do Google</b><span class="pill">Quase humanas</span></div>
      <p class="small mt8">30 vozes de IA em português do Brasil, com jeito de locutor. Precisam de uma chave do Google e de internet na primeira vez que você ouve cada capítulo; depois ficam guardadas.</p>
      <button class="btn primary block mt12" data-act="gm-setup">${ic('key', 'sm')} Usar grátis (sem cartão)</button>
      <button class="btn ghost block mt8" data-act="g-setup">Usar o Google Cloud (com cartão)</button></div>`;
  }
  const cur = gVoiceOf(nrSet().voice), all = gVoices();
  const sug = G_SUGGEST.map((s) => all.find((v) => gShort(v.name) === s)).filter(Boolean);
  const rest = all.filter((v) => !G_SUGGEST.includes(gShort(v.name))).sort((a, b) => gShort(a.name).localeCompare(gShort(b.name)));
  const r = (v) => row(G_PREFIX + v.name, gShort(v.name), gVoiceLabel(v), cur === v.name);
  const u = gUsage();
  return `<div class="opt-label">Vozes do Google</div>
    <div class="set-group">${sug.map(r).join('')}</div>
    ${rest.length ? `<details class="more-voices" ${openAttr('gall')}><summary>Mais ${rest.length} vozes do Google</summary><div class="set-group">${rest.map(r).join('')}</div></details>` : ''}
    <button class="link-row small muted" data-act="g-setup">${ic('key', 'xs')} Chave e cota · ${fmtThousands(u.n)} de ${fmtThousands(G_FREE)} de letras grátis usadas neste mês</button>`;
}
const fmtThousands = (n) => {
  if (n >= 1000000) { const m = n / 1000000, t = Number.isInteger(m) ? String(m) : m.toFixed(1).replace('.', ','); return `${t} ${m < 2 ? 'milhão' : 'milhões'}`; }
  return n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n);
};
function gSetupHTML() {
  const on = gOn(), key = gKey(), u = gUsage(), bytes = gBytes();
  const steps = [
    `Entre em <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">console.cloud.google.com</a> com sua conta Google e crie um projeto (por exemplo, “Lâmpada”).`,
    `Ative o <a href="https://console.cloud.google.com/billing" target="_blank" rel="noopener">faturamento</a> do projeto (pede cartão). Dica: crie um alerta de orçamento de US$ 5.`,
    `Ative a <a href="https://console.cloud.google.com/apis/library/texttospeech.googleapis.com" target="_blank" rel="noopener">Cloud Text-to-Speech API</a>.`,
    `Em <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">Credenciais</a>, crie uma <b>chave de API</b> e restrinja: API “Cloud Text-to-Speech API” e site <b>${esc(gSite())}</b>.`,
    'Copie a chave e cole aqui embaixo.',
  ];
  return sheetHead('Vozes do Google') + `<div class="sheet-body">
    ${on ? `<div class="note ok">${ic('check', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-3px;margin-right:4px" class="ic')}Conectado. A chave (…${esc(key.slice(-4))}) fica só neste aparelho e não vai nos backups.</div>
      <div class="set-group mt16">
        <div class="set-row static"><span class="row-main"><span class="row-title">Uso neste mês</span><span class="row-sub">${fmtThousands(u.n)} de ${fmtThousands(G_FREE)} de letras grátis · contado só neste aparelho</span></span></div>
        <div class="set-row static"><span class="row-main"><span class="row-title">Áudios guardados</span><span class="row-sub">${(bytes / 1048576).toFixed(1).replace('.', ',')} MB · ouvir de novo não gasta cota</span></span>${bytes > 0 ? `<button class="btn ghost sm" data-act="g-clear">Apagar</button>` : ''}</div>
      </div>
      <p class="small muted">Cada capítulo tem em média 3 mil letras. Acima de 1 milhão no mês, o Google cobra cerca de US$ 0,09 por capítulo.</p>
      <button class="btn ghost block mt16 bad" data-act="g-off">${ic('trash', 'sm')} Remover a chave deste aparelho</button>`
    : `<p class="small">Para usar as vozes do Google, crie uma chave de API grátis (uma vez só, uns 10 minutos — fica mais fácil no computador):</p>
      <ol class="g-steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <div class="hstack mt16" style="gap:8px"><input type="text" class="key-input grow" placeholder="Chave de API (AIza…)" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" data-input="g-key" value="${esc(GV.input)}" ${GV.busy ? 'disabled' : ''} aria-label="Chave de API do Google">
      <button class="btn tonal" data-act="g-paste" style="flex:none;height:48px" ${GV.busy ? 'disabled' : ''}>${ic('copy', 'sm')} Colar</button></div>
      ${GV.err ? `<p class="small bad mt8">${esc(GV.err)}</p>` : ''}
      <button class="btn primary block lg mt16" data-act="g-connect" ${GV.busy ? 'disabled' : ''}>${GV.busy ? '<span class="spinner"></span><span>Conferindo com o Google…</span>' : 'Conectar'}</button>
      <p class="small muted mt12">1 milhão de letras por mês são grátis (cerca de 330 capítulos). O texto bíblico vai ao Google só para gerar o áudio.</p>`}
  </div>`;
}
/* campo da chave (registrado em 45-ui-more.js, depois que INPUTS existe) */
const gKeyInput = (el) => { GV.input = el.value; if (GV.err) { GV.err = ''; const p = el.closest('.sheet-body') && el.closest('.sheet-body').querySelector('.bad'); if (p) p.remove(); } };
Object.assign(A, {
  'g-setup'() { GV.err = ''; openSheet({ id: 'gsetup', render: gSetupHTML }); },
  'g-connect'() { gConnect(); },
  'g-off'() { gDisconnect(); },
  'g-clear'() { gClearAudio(); },
  async 'g-paste'() {
    try {
      const t = (await navigator.clipboard.readText() || '').trim();
      if (!t) { toast('A área de transferência está vazia.', 'info'); return; }
      GV.input = t; GV.err = ''; renderSheetById('gsetup');
    } catch (e) { toast('Não deu para colar. Toque e segure no campo e escolha Colar.', 'info'); }
  },
});

;
/* js/33-gemini.js */
'use strict';
/* =====================================================================
   Vozes do Google grátis (Gemini, Google AI Studio): as mesmas vozes de IA do Google, com
   uma chave gratuita que não pede cartão — sem faturamento, o Google não tem como cobrar.
   Para render a cota diária, cada pedido gera um capítulo inteiro (ou um bom pedaço dele).
   O áudio fica guardado no aparelho (até ~600 MB; os mais antigos saem sozinhos) e depois
   toca sem internet e sem gastar nada. Pular versículos move o áudio; a velocidade muda na hora.
   ===================================================================== */
const GM = {
  KEY: 'lampada.gemkey', MKEY: 'lampada.gemmodelo', AKEY: 'lampada.gemapi', UKEY: 'lampada.gemuso',
  LKEY: 'lampada.gemlimite', IKEY: 'lampada.gemidx',
  CACHE: 'lmp-gemini-v1', API: 'https://generativelanguage.googleapis.com/v1beta/',
  MODELS: ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts'],
  STYLE: 'Narrador de audiolivro lendo a Bíblia em português do Brasil: voz calma, clara e reverente, com ritmo pausado e natural.',
  MAXC: 6000, BUDGET: 600 * 1048576,
  busy: false, err: '', input: '', inflight: new Map(), warm: new Set(), prep: null,
};
const GM_PREFIX = 'gm:';
const GM_DEFAULT = 'Charon';
const gemKey = () => lsGet(GM.KEY);
const gemOn = () => !!gemKey() && 'caches' in window;
const gemVoiceOf = (p) => (p && p.startsWith(GM_PREFIX) ? p.slice(GM_PREFIX.length) : '');
const gemLimitUntil = () => { const t = +lsGet(GM.LKEY) || 0; return t > Date.now() ? t : 0; };
const gemWanted = () => gemOn() && !!gemVoiceOf(nrSet().voice) && !gemLimitUntil();
const gemHour = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

/* ---------- Chamadas ---------- */
const GM_MSG = {
  net: 'Sem internet para gerar a voz do Google.',
  key: 'O Google não reconheceu a chave. Confira se copiou a chave inteira.',
  'quota-day': 'A cota grátis de hoje do Google acabou.',
  quota: 'O Google pediu uma pausa (limite por minuto).',
  denied: 'O Google recusou o pedido. Confira a chave.',
  api: 'Essa chave não tem acesso ao Gemini. Crie a chave em aistudio.google.com.',
  referrer: 'A chave está restrita a outro site.',
  billing: 'O Google pediu faturamento para essa chave.',
  model: 'Sua chave não tem acesso às vozes do Gemini agora.',
  format: 'O Google respondeu num formato inesperado.',
  other: 'A voz do Google não respondeu agora.',
};
const gemMsg = (e) => {
  const m = GM_MSG[(e && e.code) || 'other'] || GM_MSG.other;
  return e && e.code === 'quota-day' && gemLimitUntil() ? `${m} Volta às ${gemHour(gemLimitUntil())}.` : m;
};
async function gemFetch(path, body, key = gemKey()) {
  let res;
  try {
    res = await fetch(GM.API + path, {
      method: body ? 'POST' : 'GET', cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) { const err = new Error('net'); err.code = 'net'; throw err; }
  let data = null;
  try { data = await res.json(); } catch (e) { /* nada */ }
  if (!res.ok) {
    const err = gErrFrom(res.status, data);
    if (err.code === 'quota' && /per.?day|PerDay|daily/i.test(`${err.detail} ${JSON.stringify((data && data.error && data.error.details) || '')}`)) err.code = 'quota-day';
    throw err;
  }
  return data;
}
/* a cota grátis renova à meia-noite do horário do Pacífico (Califórnia) */
function gemNextReset() {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' })
      .formatToParts(new Date()).map((x) => [x.type, x.value]));
    return Date.now() + Math.max(60, (24 - +p.hour) * 3600 - +p.minute * 60 - +p.second + 120) * 1000;
  } catch (e) { return Date.now() + 6 * 3600000; }
}
/* pedidos feitos hoje neste aparelho (só para você acompanhar) */
function gemUsage() {
  const d = todayStr();
  let u; try { u = JSON.parse(lsGet(GM.UKEY) || 'null'); } catch (e) { u = null; }
  return u && u.d === d ? u : { d, n: 0, c: 0 };
}
function gemCount(chars) { const u = gemUsage(); u.n++; u.c += chars; lsSet(GM.UKEY, JSON.stringify(u)); }

/* ---------- Áudio: WAV ⇄ amostras ---------- */
function b64bytes(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) u[k] = bin.charCodeAt(k); return u; }
function parseWavBytes(b) {
  if (!(b.length > 44 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46)) return null;
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let off = 12, rate = 24000, ch = 1, bits = 16, data = null;
  while (off + 8 <= b.length) {
    const id = String.fromCharCode(b[off], b[off + 1], b[off + 2], b[off + 3]), size = dv.getUint32(off + 4, true);
    if (id === 'fmt ') { ch = dv.getUint16(off + 10, true); rate = dv.getUint32(off + 12, true); bits = dv.getUint16(off + 22, true); }
    else if (id === 'data') { data = b.subarray(off + 8, Math.min(b.length, off + 8 + size)); break; }
    off += 8 + size + (size & 1);
  }
  if (!data || bits !== 16) return null;
  let s = new Int16Array(data.buffer.slice(data.byteOffset, data.byteOffset + (data.length & ~1)));
  if (ch === 2) { const m = new Int16Array(s.length >> 1); for (let k = 0; k < m.length; k++) m[k] = (s[2 * k] + s[2 * k + 1]) >> 1; s = m; }
  return { s, rate };
}
/* acha o áudio na resposta (API "interactions" ou generateContent) */
function gemAudioItems(o, out = []) {
  if (!o || typeof o !== 'object') return out;
  if (Array.isArray(o)) { o.forEach((x) => gemAudioItems(x, out)); return out; }
  const mime = o.mimeType || o.mime_type || '';
  if (typeof o.data === 'string' && o.data.length > 64 && (o.type === 'audio' || /^audio\//i.test(mime))) out.push({ data: o.data, mime });
  else for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') gemAudioItems(o[k], out);
  return out;
}
function gemPcmFrom(json) {
  const items = gemAudioItems(json).map((it) => {
    const b = b64bytes(it.data), wav = parseWavBytes(b);
    if (wav) return { ...wav, wav: true };
    return { s: new Int16Array(b.buffer.slice(0, b.length & ~1)), rate: +((it.mime.match(/rate=(\d+)/) || [])[1] || 24000), wav: false };
  }).filter((x) => x && x.s.length);
  if (!items.length) return null;
  if (items.length === 1 || items.some((x) => x.wav)) return items[items.length - 1];
  const s = new Int16Array(items.reduce((n, x) => n + x.s.length, 0)); let k = 0;
  for (const x of items) { s.set(x.s, k); k += x.s.length; }
  return { s, rate: items[0].rate };
}
function gemWav(s, rate, tail = 0.25) {
  const n = s.length + Math.round(rate * tail), buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
  const str = (o, t) => { for (let k = 0; k < t.length; k++) dv.setUint8(o + k, t.charCodeAt(k)); };
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, rate, true);
  dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * 2, true);
  new Int16Array(buf, 44, s.length).set(s);
  return new Blob([buf], { type: 'audio/wav' });
}
/* pausas da fala (meio de cada silêncio ≥ 0,18 s), para o destaque trocar de versículo na hora certa */
function gemSilences(s, rate) {
  const win = Math.max(1, Math.round(rate * 0.02)), frames = [];
  for (let k = 0; k + win <= s.length; k += win) { let e = 0; for (let j = k; j < k + win; j += 2) e += s[j] * s[j]; frames.push(Math.sqrt(e / Math.ceil(win / 2))); }
  if (!frames.length) return [];
  const sorted = [...frames].sort((a, b) => a - b), thr = Math.max(120, sorted[Math.floor(sorted.length * 0.7)] * 0.12);
  const out = []; let run = 0;
  frames.forEach((r, f) => {
    if (r < thr) run++;
    else { if (run * 0.02 >= 0.18) out.push((f - run / 2) * 0.02); run = 0; }
  });
  return out;
}
const gemInfo = (s, rate, blob) => ({ blob, sec: s.length / rate, sil: gemSilences(s, rate) });

/* ---------- Áudio guardado (com limite de espaço) ---------- */
function gemIndex() { try { return JSON.parse(lsGet(GM.IKEY) || '[]'); } catch (e) { return []; } }
const gemBytes = () => gemIndex().reduce((n, x) => n + (x.b || 0), 0);
async function gemKeep(cache, key, blob) {
  try {
    await cache.put(key, new Response(blob, { headers: { 'Content-Type': 'audio/wav' } }));
    let idx = gemIndex().filter((x) => x.k !== key);
    idx.push({ k: key, b: blob.size, t: Date.now() });
    idx.sort((a, b) => a.t - b.t);
    let total = idx.reduce((n, x) => n + x.b, 0);
    while (total > GM.BUDGET && idx.length > 1) { const old = idx.shift(); total -= old.b; cache.delete(old.k); }
    lsSet(GM.IKEY, JSON.stringify(idx));
  } catch (e) { /* sem espaço: só não guarda */ }
}
function gemTouch(key) {
  const idx = gemIndex(), it = idx.find((x) => x.k === key);
  if (it) { it.t = Date.now(); lsSet(GM.IKEY, JSON.stringify(idx)); }
}

/* ---------- Geração ---------- */
async function gemSynthOnce(text, voice, model) {
  const api = lsGet(GM.AKEY);
  const viaInteractions = () => gemFetch('interactions', {
    model,
    input: [{ type: 'user_input', content: [{ type: 'text', text, annotations: [{ type: 'speech_metadata', style: GM.STYLE }] }] }],
    response_format: { type: 'audio' },
    generation_config: { speech_config: [{ voice }] },
  });
  const viaGenerate = () => gemFetch(`models/${model}:generateContent`, {
    contents: [{ parts: [{ text }] }],
    generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } } },
  });
  let data;
  if (api === 'generate') data = await viaGenerate();
  else {
    try { data = await viaInteractions(); if (!api) lsSet(GM.AKEY, 'interactions'); } catch (e) {
      /* formato novo recusado (404/400): tenta o generateContent e lembra qual funcionou */
      if (api || !(e.status === 404 || (e.status === 400 && e.code === 'other'))) throw e;
      data = await viaGenerate(); lsSet(GM.AKEY, 'generate');
    }
  }
  const pcm = gemPcmFrom(data);
  if (!pcm || pcm.s.length < 100) { const err = new Error('format'); err.code = 'format'; throw err; }
  return pcm;
}
async function gemSynth(text, voice) {
  const model = lsGet(GM.MKEY) || GM.MODELS[0];
  for (let attempt = 0; ; attempt++) {
    try { return await gemSynthOnce(text, voice, model); } catch (e) {
      if (e.code === 'quota-day') { lsSet(GM.LKEY, String(gemNextReset())); nrEmit('voices'); throw e; }
      if (e.code === 'quota' && attempt < 2) { await new Promise((r) => setTimeout(r, 20000 * (attempt + 1))); continue; }
      throw e;
    }
  }
}
/* áudio de um trecho: do aparelho, se já gerado; senão, do Google (e guarda) */
async function gemAudio(text, voice = gemVoiceOf(nrSet().voice) || GM_DEFAULT) {
  const h = toHex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${voice}|${text}`))).slice(0, 40);
  const key = `https://audio.lampada.invalid/gm/${h}.wav`;
  let cache = null;
  try {
    cache = await caches.open(GM.CACHE);
    const hit = await cache.match(key);
    if (hit) {
      const blob = await hit.blob(), pcm = parseWavBytes(new Uint8Array(await blob.arrayBuffer()));
      if (pcm) { gemTouch(key); return gemInfo(pcm.s, pcm.rate, blob); }
    }
  } catch (e) { cache = null; }
  if (GM.inflight.has(key)) return GM.inflight.get(key);
  if (gemLimitUntil()) { const err = new Error('quota-day'); err.code = 'quota-day'; throw err; }
  const job = (async () => {
    const pcm = await gemSynth(text, voice);
    const blob = gemWav(pcm.s, pcm.rate);
    gemCount(text.length);
    if (cache) await gemKeep(cache, key, blob);
    return gemInfo(pcm.s, pcm.rate, blob);
  })();
  GM.inflight.set(key, job);
  job.then(() => GM.inflight.delete(key), () => GM.inflight.delete(key));
  return job;
}

/* ---------- Trechos: um capítulo por pedido ---------- */
/* junta frases inteiras do mesmo capítulo até ~6.000 letras (rende a cota e soa contínuo) */
function gemBuildUtt(pos, segs = NR.segs) {
  let p = pos, text = '', ci = null;
  const parts = [];
  for (let guard = 0; guard < 4000; guard++) {
    const s = segs[p.i]; if (!s) break;
    if (ci === null) ci = s.ci; else if (s.ci !== ci) break;
    const u = nrBuildUtt(p, 400, segs);
    if (!u) { p = { i: p.i + 1, off: 0 }; continue; }
    if (text && text.length + 1 + u.text.length > GM.MAXC) break;
    const base = text ? text.length + 1 : 0;
    u.parts.forEach((q) => parts.push({ ...q, at: q.at + base }));
    text += (text ? ' ' : '') + u.text;
    const L = u.parts[u.parts.length - 1];
    p = L.b >= segs[L.i].text.length ? { i: L.i + 1, off: 0 } : { i: L.i, off: L.b };
  }
  return parts.length ? { text, parts } : null;
}
/* tempo (s) em que cada pedaço começa: proporção do texto, ajustada para a pausa mais próxima */
function gemBounds(u, info) {
  const sec = info.sec, sil = info.sil || [];
  let prev = 0;
  return u.parts.map((p, k) => {
    if (k === 0) return 0;
    let t = p.at / Math.max(1, u.n) * sec;
    let best = null;
    for (const x of sil) { if (x > prev + 0.25 && Math.abs(x - t) <= 1.2 && (best === null || Math.abs(x - t) < Math.abs(best - t))) best = x; }
    if (best !== null) t = best;
    t = Math.max(prev, Math.min(sec, t)); prev = t;
    return t;
  });
}
/* pular para um versículo que já está no áudio carregado: só move a posição */
function gemSeekTo(i) {
  const u = NR.utt, el = NEU.el;
  if (NR.engine !== 'gem' || !u || NEU.cur !== u || !el || !u.bt) return false;
  const k = u.parts.findIndex((p) => p.i === i); /* primeiro pedaço desse versículo */
  if (k < 0) return false;
  try { el.currentTime = u.bt[k]; } catch (e) { return false; }
  NR.i = i; nrEmit('seg');
  return true;
}
/* já vai gerando o próximo capítulo enquanto este toca */
function gemWarmNext() {
  if (NR.engine !== 'gem' || !NR.source || NR.source.kind !== 'chapters' || !nrSet().cont) return;
  const last = NR.segs[NR.segs.length - 1];
  if (!last || last.ci < 0 || last.ci + 1 >= CH.length) return;
  const segs = chapterSegs(last.ci + 1, 1), u = gemBuildUtt({ i: 0, off: 0 }, segs);
  if (!u || GM.warm.has(u.text)) return;
  GM.warm.add(u.text);
  gemAudio(u.text).catch(() => GM.warm.delete(u.text));
}
/* prepara (gera e guarda) os capítulos de hoje, para ouvir depois sem esperar e sem internet */
async function gemPrepareToday() {
  if (GM.prep || !gemWanted()) return;
  const chs = todayChs();
  if (!chs.length) { toast('Não há leitura no plano para hoje.', 'info'); return; }
  const jobs = [];
  for (const ci of chs) {
    const segs = chapterSegs(ci, 1); let p = { i: 0, off: 0 };
    for (let g = 0; g < 20 && segs[p.i]; g++) {
      const u = gemBuildUtt(p, segs); if (!u) break;
      jobs.push(u.text);
      const L = u.parts[u.parts.length - 1];
      p = L.b >= segs[L.i].text.length ? { i: L.i + 1, off: 0 } : { i: L.i, off: L.b };
    }
  }
  GM.prep = { done: 0, total: jobs.length }; nrEmit('voices');
  try {
    for (const t of jobs) { await gemAudio(t); GM.prep.done++; nrEmit('voices'); }
    toast('Leitura de hoje pronta para ouvir, até sem internet.', 'check');
  } catch (e) { toast(gemMsg(e), 'info'); }
  GM.prep = null; nrEmit('voices');
}
/* amostra de uma voz (fica guardada: ouvir de novo não gasta) */
async function gemSample(voice) {
  neuUnlock();
  if (NR.state === 'playing') nrPause();
  try {
    const r = await gemAudio(BIBLE.ready ? speechText(verseText(psCi(119), 105)) : 'Lâmpada para os meus pés é a tua palavra.', voice);
    const el = neuEl();
    if (NEU.url) URL.revokeObjectURL(NEU.url);
    NEU.url = URL.createObjectURL(r.blob); NEU.cur = null;
    el.src = NEU.url; el.defaultPlaybackRate = el.playbackRate = 1;
    const p = el.play(); if (p) p.catch(() => {});
  } catch (e) { toast(gemMsg(e), 'info'); }
}

/* ---------- Conectar e telas ---------- */
async function gemPickModel(key) {
  const d = await gemFetch('models?pageSize=1000', null, key);
  const names = (d && d.models || []).map((m) => String(m.name || '').replace(/^models\//, ''));
  const m = GM.MODELS.find((x) => names.includes(x)) || names.find((x) => /tts/i.test(x));
  if (!m) { const err = new Error('model'); err.code = 'model'; throw err; }
  return m;
}
async function gemConnect() {
  const inp = $('[data-input="gm-key"]');
  const key = String((inp ? inp.value : GM.input) || '').trim().replace(/^["']|["']$/g, '');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(key)) { GM.err = 'Cole a chave inteira (começa com “AIza”).'; renderSheetById('gemsetup'); return; }
  GM.busy = true; GM.err = ''; GM.input = key; renderSheetById('gemsetup');
  try {
    const model = await gemPickModel(key);
    lsSet(GM.KEY, key); lsSet(GM.MKEY, model); lsSet(GM.AKEY, ''); lsSet(GM.LKEY, ''); GM.input = '';
    if (!gemVoiceOf(nrSet().voice)) { nrSet().voice = GM_PREFIX + GM_DEFAULT; save(); }
    toast('Vozes do Google grátis conectadas.', 'check');
    nrRestartChunk(); nrEmit('voices'); nrEmit('settings');
  } catch (e) { GM.err = gemMsg(e); }
  GM.busy = false;
  renderSheetById('gemsetup');
}
async function gemDisconnect() {
  if (!(await ask({ title: 'Remover a chave grátis?', text: 'O narrador volta para a outra voz. Os áudios já guardados continuam no aparelho até você apagá-los.', ok: 'Remover', danger: true }))) return;
  lsSet(GM.KEY, '');
  if (gemVoiceOf(nrSet().voice)) { nrSet().voice = gOn() ? G_PREFIX + G_DEFAULT : NEU.installed ? NEU_ID : ''; save(); }
  nrRestartChunk(); nrEmit('voices'); nrEmit('settings');
  renderSheetById('gemsetup');
  toast('Chave removida deste aparelho.', 'check');
}
async function gemClearAudio() {
  if (!(await ask({ title: 'Apagar os áudios guardados?', text: 'Ouvir de novo esses capítulos vai pedir ao Google outra vez (e contar na cota do dia).', ok: 'Apagar', danger: true }))) return;
  try { await caches.delete(GM.CACHE); } catch (e) { /* nada */ }
  lsSet(GM.IKEY, ''); renderSheetById('gemsetup');
  toast('Áudios apagados.', 'check');
}
function gemForget() {
  [GM.KEY, GM.MKEY, GM.AKEY, GM.UKEY, GM.LKEY, GM.IKEY].forEach((k) => lsSet(k, ''));
  try { caches.delete(GM.CACHE); } catch (e) { /* nada */ }
}
const GM_NAMES = Object.keys(G_STYLE);
const gemLabel = (name) => `${G_FEMALE.has(name) ? 'Feminina' : 'Masculina'} · ${G_STYLE[name] || 'natural'}`;
/* bloco das vozes grátis na lista de vozes */
function gemBlockHTML(row) {
  if (!gemOn()) return '';
  const cur = gemVoiceOf(nrSet().voice), u = gemUsage(), lim = gemLimitUntil();
  const sug = G_SUGGEST.filter((n) => GM_NAMES.includes(n)), rest = GM_NAMES.filter((n) => !sug.includes(n)).sort();
  const r = (n) => row(GM_PREFIX + n, n, gemLabel(n), cur === n);
  return `<div class="opt-label">Vozes do Google · grátis</div>
    ${lim ? `<div class="note warn small">A cota grátis de hoje acabou. Até as ${gemHour(lim)}, o narrador usa outra voz.</div>` : ''}
    <div class="set-group">${sug.map(r).join('')}</div>
    <details class="more-voices" ${openAttr('gmall')}><summary>Mais ${rest.length} vozes</summary><div class="set-group">${rest.map(r).join('')}</div></details>
    <button class="link-row small muted" data-act="gm-setup">${ic('key', 'xs')} Chave grátis e cota · ${plural(u.n, 'pedido')} hoje</button>`;
}
function gemSetupHTML() {
  const on = gemOn(), key = gemKey(), u = gemUsage(), lim = gemLimitUntil(), mb = (gemBytes() / 1048576).toFixed(0);
  const steps = [
    `Abra <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a> e entre com sua conta Google.`,
    'Toque em <b>Criar chave de API</b> (se pedir, aceite os termos).',
    'Copie a chave e cole aqui embaixo.',
  ];
  const nToday = todayChs().length;
  return sheetHead('Vozes do Google grátis') + `<div class="sheet-body">
    ${on ? `<div class="note ok">${ic('check', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-3px;margin-right:4px" class="ic')}Conectado. A chave (…${esc(key.slice(-4))}) fica só neste aparelho e não vai nos backups.</div>
      ${lim ? `<div class="note warn mt12">A cota grátis de hoje acabou. Volta às ${gemHour(lim)}; até lá, o narrador usa outra voz.</div>` : ''}
      <div class="set-group mt16">
        <div class="set-row static"><span class="row-main"><span class="row-title">Hoje</span><span class="row-sub">${plural(u.n, 'pedido')} ao Google (cerca de um por capítulo) · contado só neste aparelho</span></span></div>
        <div class="set-row static"><span class="row-main"><span class="row-title">Áudios guardados</span><span class="row-sub">${mb} MB de até ${GM.BUDGET / 1048576} MB · os mais antigos saem sozinhos</span></span>${+mb > 0 ? `<button class="btn ghost sm" data-act="gm-clear">Apagar</button>` : ''}</div>
      </div>
      ${nToday ? `<button class="btn tonal block mt8" data-act="gm-prep" ${GM.prep || lim ? 'disabled' : ''}>${GM.prep ? `<span class="spinner"></span><span>Preparando ${GM.prep.done + 1} de ${GM.prep.total}…</span>` : `${ic('download', 'sm')} Preparar a leitura de hoje (${plural(nToday, 'capítulo')})`}</button>
        <p class="small muted mt8">Gera e guarda os capítulos de hoje para ouvir sem esperar, até sem internet. Use o Wi-Fi: cada capítulo tem uns 8 MB.</p>` : ''}
      <p class="small muted mt12">Sem cartão, o Google não cobra nada. No plano grátis, ele pode usar o texto enviado (só o texto bíblico) para melhorar os produtos dele.</p>
      <button class="btn ghost block mt16 bad" data-act="gm-off">${ic('trash', 'sm')} Remover a chave deste aparelho</button>`
    : `<p class="small">As mesmas vozes de IA do Google, de graça. A chave é gratuita e <b>não pede cartão</b> — sem faturamento, o Google não tem como cobrar (uns 2 minutos):</p>
      <ol class="g-steps">${steps.map((s) => `<li>${s}</li>`).join('')}</ol>
      <div class="hstack mt16" style="gap:8px"><input type="text" class="key-input grow" placeholder="Chave de API (AIza…)" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" data-input="gm-key" value="${esc(GM.input)}" ${GM.busy ? 'disabled' : ''} aria-label="Chave de API do Google AI Studio">
      <button class="btn tonal" data-act="gm-paste" style="flex:none;height:48px" ${GM.busy ? 'disabled' : ''}>${ic('copy', 'sm')} Colar</button></div>
      ${GM.err ? `<p class="small bad mt8">${esc(GM.err)}</p>` : ''}
      <button class="btn primary block lg mt16" data-act="gm-connect" ${GM.busy ? 'disabled' : ''}>${GM.busy ? '<span class="spinner"></span><span>Conferindo com o Google…</span>' : 'Conectar'}</button>
      <p class="small muted mt12">O Google limita os pedidos grátis por dia (cerca de um por capítulo). Se acabar, o narrador usa a outra voz até o dia seguinte. Cada capítulo ouvido fica guardado e depois toca sem internet. No plano grátis, o Google pode usar o texto enviado (só o texto bíblico) para melhorar os produtos dele.</p>`}
  </div>`;
}
const gemKeyInput = (el) => { GM.input = el.value; if (GM.err) { GM.err = ''; const p = el.closest('.sheet-body') && el.closest('.sheet-body').querySelector('.bad'); if (p) p.remove(); } };
Object.assign(A, {
  'gm-setup'() { GM.err = ''; openSheet({ id: 'gemsetup', render: gemSetupHTML }); },
  'gm-connect'() { gemConnect(); },
  'gm-off'() { gemDisconnect(); },
  'gm-clear'() { gemClearAudio(); },
  'gm-prep'() { gemPrepareToday(); },
  async 'gm-paste'() {
    try {
      const t = (await navigator.clipboard.readText() || '').trim();
      if (!t) { toast('A área de transferência está vazia.', 'info'); return; }
      GM.input = t; GM.err = ''; renderSheetById('gemsetup');
    } catch (e) { toast('Não deu para colar. Toque e segure no campo e escolha Colar.', 'info'); }
  },
});

;
/* js/40-ui-core.js */
'use strict';
/* ================= Interface: estrutura, navegação e componentes ================= */
const TABS = [['hoje', 'Hoje', 'sunrise'], ['biblia', 'Bíblia', 'book'], ['plano', 'Plano', 'calendar'], ['memorizar', 'Memorizar', 'cards'], ['mais', 'Mais', 'grid']];
let TAB = 'hoje';
let APP_READY = false;
const SCROLL = {};

/* ---------- Componentes ---------- */
function ring(pct, size = 56, stroke = 6, label = '', sub = '', cls = '') {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, off = c * (1 - clamp(pct, 0, 100) / 100);
  return `<div class="ring ${cls}" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}" aria-hidden="true"><circle class="trk" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}"/><circle class="val" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="${stroke}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}"/></svg><div class="lbl" style="${String(label).length > 3 && size < 60 ? 'font-size:13px' : ''}">${label}${sub ? `<small>${sub}</small>` : ''}</div></div>`;
}
const bar = (pct, cls = '') => `<div class="bar ${cls}"><i style="width:${clamp(pct, 0, 100).toFixed(2)}%"></i></div>`;
function progRow(label, pct, detail = '', dec = false) {
  return `<div class="prog"><div class="prog-l"><span>${label}</span><span class="muted">${detail ? detail + ' · ' : ''}<b style="color:var(--ink)">${pct >= 100 ? '100%' : fmtPct(pct, dec)}</b></span></div>${bar(pct, pct >= 100 ? 'ok' : '')}</div>`;
}
function sheetHead(title, sub = '', right = '', back = false) {
  return `<div class="sheet-hd"><button class="iconbtn" data-act="close" aria-label="${back ? 'Voltar' : 'Fechar'}">${ic(back ? 'left' : 'close')}</button><div class="t"><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${right || '<span class="sp"></span>'}</div>`;
}
function toggleRow(key, title, sub, on) {
  return `<label class="toggle-row"><span class="row-main"><span class="row-title">${esc(title)}</span>${sub ? `<span class="row-sub">${esc(sub)}</span>` : ''}</span><span class="switch"><input type="checkbox" data-set="${key}" ${on ? 'checked' : ''}><i></i></span></label>`;
}
const checkMark = (on, cls = '') => `<span class="check ${on ? 'on' : ''} ${cls}">${ic('check')}</span>`;
const emptyState = (icon, title, text) => `<div class="empty">${ic(icon)}<b>${esc(title)}</b>${text ? `<span>${esc(text)}</span>` : ''}</div>`;
const pageHead = (title, eyebrow = '', right = '') => `<header class="page-hd"><div class="grow">${eyebrow ? `<div class="eyebrow">${eyebrow}</div>` : ''}<h1 class="title-xl">${title}</h1></div>${right}</header>`;
const seg = (items, cur, act) => `<div class="seg" role="tablist">${items.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" role="tab" aria-selected="${cur === k}" data-act="${act}" data-v="${k}">${l}</button>`).join('')}</div>`;

/* ---------- Tema ---------- */
function applyTheme() {
  const t = S ? S.settings.theme : 'auto'; const root = document.documentElement;
  if (t === 'auto') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
  $$('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', bg || '#f7f4ef'));
}
try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme); } catch (e) { /* navegador antigo */ }

/* ---------- Barra de navegação ---------- */
function tabbarHTML() {
  return `<div class="brand"><span class="brand-logo">${LOGO_SVG}</span><div><b>Lâmpada</b><small>BÍBLIA ARA</small></div></div>` +
    TABS.map(([k, l, icn]) => `<button class="tab" data-act="tab" data-tab="${k}" aria-label="${l}">${ic(icn)}<span>${l}</span><span class="dot" hidden></span></button>`).join('');
}
function updateTabbar() {
  const nav = $('#tabbar'); if (!nav) return;
  nav.hidden = !APP_READY;
  nav.querySelectorAll('[data-tab]').forEach((b) => { const on = b.dataset.tab === TAB; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const due = APP_READY ? dueList().length : 0;
  const dot = nav.querySelector('[data-tab="memorizar"] .dot');
  if (dot) { dot.hidden = !due; dot.textContent = due > 99 ? '99+' : due; }
}

/* ---------- Renderização ---------- */
const VIEWS = {};
const MOUNTS = {};
function fabSync() {
  let f = $('#fab');
  if (!f) { f = document.createElement('button'); f.id = 'fab'; f.className = 'fab-play'; f.dataset.act = 'rd-listen'; f.setAttribute('aria-label', 'Ouvir este capítulo'); f.innerHTML = ic('headphones'); document.body.appendChild(f); }
  f.hidden = !(APP_READY && TAB === 'biblia');
}
function renderMain(o = {}) {
  const m = $('#main');
  document.body.classList.toggle('ready', APP_READY);
  if (!APP_READY) { m.innerHTML = onboardingHTML(); updateTabbar(); fabSync(); mountOnboarding(); return; }
  updateTabbar(); fabSync();
  m.innerHTML = `<div class="view ${TAB === 'biblia' ? 'reader-view' : ''} ${o.anim ? 'enter' : ''}" id="view">${VIEWS[TAB]()}</div>`;
  if (MOUNTS[TAB]) MOUNTS[TAB](o);
}
function go(tab, o = {}) {
  if (!VIEWS[tab]) tab = 'hoje';
  if (TAB !== tab) SCROLL[TAB] = window.scrollY;
  const changed = TAB !== tab;
  TAB = tab;
  try { sessionStorage.setItem('lmp-tab', tab); } catch (e) { /* sem armazenamento de sessão */ }
  document.body.classList.remove('immersive');
  if (tab !== 'biblia') clearSelection(true);
  renderMain({ anim: changed, ...o });
  if (o.keepScroll) return;
  if (tab !== 'biblia') window.scrollTo(0, changed ? (SCROLL[tab] || 0) : window.scrollY);
}
/* Re-renderiza a tela atual mantendo a rolagem */
function refresh() {
  updateLog();
  if (!APP_READY) { renderMain(); return; }
  const y = window.scrollY;
  if (TAB === 'biblia') { updateTabbar(); rdRefreshMarks(); }
  else { renderMain(); window.scrollTo(0, y); }
  SHEETS.forEach((s) => renderSheetById(s.id));
}
function onReadChanged() {
  if (!APP_READY) return;
  updateLog(); updateTabbar();
  const y = window.scrollY;
  if (TAB === 'biblia') rdRefreshMarks();
  else if (!SHEETS.length) { renderMain(); window.scrollTo(0, y); }
}
/* <details> abertos sobrevivem às re-renderizações */
const OPEN = new Set();
const openAttr = (k) => `data-key="${k}" ${OPEN.has(k) ? 'open' : ''}`;
document.addEventListener('toggle', (e) => { const d = e.target; if (d.tagName === 'DETAILS' && d.dataset.key) { if (d.open) OPEN.add(d.dataset.key); else OPEN.delete(d.dataset.key); } }, true);

/* ---------- Folhas (sheets) ---------- */
const SHEETS = [];
let ignorePop = 0, _lockY = 0;
function lockScroll() {
  if (document.body.classList.contains('locked')) return;
  _lockY = window.scrollY; document.body.style.top = `-${_lockY}px`; document.body.classList.add('locked');
}
function unlockScroll() {
  if (!document.body.classList.contains('locked')) return;
  document.body.classList.remove('locked'); document.body.style.top = ''; window.scrollTo(0, _lockY);
}
function openSheet({ id, render, full = false, onClose = null, onMount = null }) {
  const ex = SHEETS.find((s) => s.id === id);
  if (ex) { ex.render = render; renderSheetById(id); return ex; }
  const bd = document.createElement('div'); bd.className = 'backdrop';
  const el = document.createElement('div'); el.className = 'sheet' + (full ? ' full' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="sheet-grab"></div>' + render();
  bd.style.zIndex = 60 + SHEETS.length * 2; el.style.zIndex = 61 + SHEETS.length * 2;
  document.body.append(bd, el);
  const s = { id, render, el, bd, full, onClose, onMount };
  SHEETS.push(s);
  bd.addEventListener('click', () => closeSheet());
  lockScroll();
  requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.add('show'); el.classList.add('show'); }));
  try { history.pushState({ sheet: SHEETS.length }, ''); } catch (e) { /* file:// */ }
  sheetDrag(s);
  if (onMount) onMount(el);
  return s;
}
function renderSheetById(id) {
  const s = SHEETS.find((x) => x.id === id); if (!s) return;
  const body = s.el.querySelector('.sheet-body'); const st = body ? body.scrollTop : 0;
  const act = document.activeElement; const actSel = act && s.el.contains(act) && act.dataset && act.dataset.input ? `[data-input="${act.dataset.input}"]` : null;
  const caret = actSel && act.selectionStart;
  const keep = {};
  s.el.querySelectorAll('input[id],textarea[id],select[id]').forEach((f) => { keep[f.id] = f.type === 'checkbox' ? f.checked : f.value; });
  s.el.innerHTML = '<div class="sheet-grab"></div>' + s.render();
  Object.entries(keep).forEach(([id, v]) => { const f = s.el.querySelector('#' + CSS.escape(id)); if (f) { if (f.type === 'checkbox') f.checked = v; else f.value = v; } });
  const nb = s.el.querySelector('.sheet-body'); if (nb) nb.scrollTop = st;
  if (actSel) { const n = s.el.querySelector(actSel); if (n) { n.focus(); try { n.setSelectionRange(caret, caret); } catch (e) { /* nada */ } } }
  if (s.onMount) s.onMount(s.el);
}
function removeSheet(s) {
  s.el.classList.add('closing'); s.el.classList.remove('show'); s.bd.classList.remove('show');
  setTimeout(() => { s.el.remove(); s.bd.remove(); }, 280);
  if (s.onClose) s.onClose();
}
function closeSheet(fromPop) {
  const s = SHEETS.pop(); if (!s) return;
  removeSheet(s);
  if (!fromPop && history.state && history.state.sheet) { ignorePop++; history.back(); }
  if (!SHEETS.length) unlockScroll();
}
function closeSheetById(id) {
  const i = SHEETS.findIndex((x) => x.id === id); if (i < 0) return;
  if (i === SHEETS.length - 1) { closeSheet(); return; }
  const [s] = SHEETS.splice(i, 1); removeSheet(s);
  if (history.state && history.state.sheet) { ignorePop++; history.back(); }
  if (!SHEETS.length) unlockScroll();
}
function closeAllSheets() {
  const n = SHEETS.length; if (!n) return;
  while (SHEETS.length) removeSheet(SHEETS.pop());
  unlockScroll();
  if (history.state && history.state.sheet) { ignorePop++; try { history.go(-n); } catch (e) { /* nada */ } }
}
window.addEventListener('popstate', () => { if (ignorePop) { ignorePop--; return; } if (SHEETS.length) closeSheet(true); });
/* Arrastar a folha para baixo para fechar (celular) */
function sheetDrag(s) {
  if (s.full) return;
  let y0 = null, dy = 0, t0 = 0;
  s.el.addEventListener('touchstart', (e) => {
    const body = s.el.querySelector('.sheet-body');
    const inHead = e.target.closest('.sheet-grab,.sheet-hd');
    if (!inHead && !(body && body.scrollTop <= 0 && e.target.closest('.sheet-body'))) { y0 = null; return; }
    if (e.target.closest('input,textarea,select,input[type=range]')) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0; t0 = Date.now();
  }, { passive: true });
  s.el.addEventListener('touchmove', (e) => {
    if (y0 == null) return;
    dy = e.touches[0].clientY - y0;
    if (dy > 0) { s.el.style.transition = 'none'; s.el.style.transform = `translateY(${dy}px)`; }
  }, { passive: true });
  s.el.addEventListener('touchend', () => {
    if (y0 == null) return;
    s.el.style.transition = ''; s.el.style.transform = '';
    const fast = dy > 60 && Date.now() - t0 < 250;
    if (dy > 120 || fast) { if (SHEETS[SHEETS.length - 1] === s) closeSheet(); else closeSheetById(s.id); }
    y0 = null;
  });
}

/* ---------- Eventos globais ---------- */
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});
const INPUTS = {};
document.addEventListener('input', (e) => {
  const el = e.target;
  if (el.matches('[data-typed]')) { const t = trOf(el); if (t) t.typed = el.value; return; }
  const k = el.dataset.input; if (k && INPUTS[k]) INPUTS[k](el);
});
const CHANGES = {};
function setByPath(path, val) {
  const ks = path.split('.'); let o = S.settings;
  for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]];
  o[ks[ks.length - 1]] = val;
}
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.set) {
    const key = el.dataset.set;
    const val = el.type === 'checkbox' ? el.checked : el.type === 'number' || el.type === 'range' ? +el.value : el.value;
    if (CHANGES['set:' + key]) { CHANGES['set:' + key](val, el); return; }
    setByPath(key, val); save();
    if (key.startsWith('narr.')) { nrEmit('settings'); if (key === 'narr.heading' || key === 'narr.vnums') toast('Vale a partir do próximo capítulo.'); }
    if (key.startsWith('reader.')) { if (TAB === 'biblia') renderMain({ keepScroll: true }); }
    return;
  }
  const c = el.dataset.change; if (c && CHANGES[c]) CHANGES[c](el);
});
A.close = () => closeSheet();
A.tab = (el) => {
  const t = el.dataset.tab;
  if (t === TAB && t !== 'biblia') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  go(t);
};
document.addEventListener('keydown', (e) => {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
  const typing = e.target.closest('input,textarea,select,[contenteditable]');
  if (e.key === 'Escape') {
    if (SHEETS.length) { closeSheet(); e.preventDefault(); return; }
    if (RD.sel.size) { clearSelection(); e.preventDefault(); }
    return;
  }
  if (typing || !APP_READY || SHEETS.length) return;
  if (e.key === '/') { e.preventDefault(); openSearch(); return; }
  if (TAB === 'biblia') {
    if (e.key === 'ArrowRight') { e.preventDefault(); rdStep(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); rdStep(-1); }
    else if (e.key === ' ' && nrActive()) { e.preventDefault(); nrToggle(); }
  }
});
/* Modo imersivo: ao rolar o texto para baixo, as barras se recolhem */
let _lastY = 0;
window.addEventListener('scroll', () => {
  const y = window.scrollY;
  if (APP_READY && TAB === 'biblia' && !SHEETS.length && !RD.sel.size) {
    const dy = y - _lastY;
    if (y > 140 && dy > 6) document.body.classList.add('immersive');
    else if (dy < -6 || y < 80) document.body.classList.remove('immersive');
    const top = $('#rd-top'); if (top) top.classList.toggle('scrolled', y > 8);
    rdSavePos();
  } else document.body.classList.remove('immersive');
  _lastY = y;
}, { passive: true });

;
/* js/41-ui-today.js */
'use strict';
/* ================= Hoje ================= */
function greeting() { const h = new Date().getHours(); return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'; }
function psalmSub(wi) {
  if (!wi.q) return 'Nenhum Salmo na fila';
  return `${qLabel(wi.q)} · ${wi.todayPart != null ? `parte ${wi.todayPart + 1} de ${wi.parts.length}` : 'revisão do Salmo inteiro'}${wi.d === 6 ? ' + teste' : ''}`;
}
function readingSub(di) {
  if (!S.plan) return '';
  if (di < 0) return `O plano começa em ${fmtShort(S.plan.start)}`;
  if (di >= S.plan.days.length) return Object.keys(S.read).length >= CH.length ? 'Bíblia concluída!' : 'Prazo encerrado — veja o Plano';
  const chs = S.plan.days[di]; return `${rangesLabel(chs)} · ${plural(chs.length, 'capítulo')}`;
}
const goalRow = (r) => `<button class="row" data-act="${r.act}"><span class="goal-ic ${r.on ? 'done' : ''}">${ic(r.icon)}${r.on ? `<span class="badge">${ic('check')}</span>` : ''}</span><span class="row-main"><span class="row-title">${r.t}</span><span class="row-sub">${esc(r.sub)}</span></span><span class="row-end">${ic('right', 'sm')}</span></button>`;
function chChips(chs, seqKey) {
  return `<div class="chs-chips">${chs.map((ci) => `<button class="chip ${isRead(ci) ? 'read' : ''}" data-act="seq-ch" data-ci="${ci}" data-seq="${seqKey}">${isRead(ci) ? ic('check') : ''}${esc(chShort(ci))}</button>`).join('')}</div>`;
}
function behindHTML() {
  if (!S.plan || planDayIndex() < 1) return '';
  const b = behindList(); if (!b.length) return '';
  const info = replanInfo(), over = planDayIndex() >= S.plan.days.length;
  return `<div class="alert mt16"><b>${ic('clock', 'sm')} ${plural(b.length, 'capítulo')} em atraso</b>
    <p class="small mt8">Leia os atrasados ou reorganize o plano:</p>
    <div class="vstack mt12">
      <button class="btn sm" data-act="seq-ch" data-ci="${b[0]}" data-seq="behind">${ic('book', 'sm')} Ler os atrasados</button>
      ${over ? '' : `<button class="btn sm" data-act="replan" data-mode="redis">Redistribuir até ${fmtShort(planEnd())} (~${info.perDayRedis} cap./dia)</button>`}
      <button class="btn sm" data-act="replan" data-mode="extend">Estender o prazo até ${fmtShort(info.extEnd)}</button>
    </div></div>`;
}
function todayReadingCard() {
  if (!S.plan) return '';
  const di = planDayIndex();
  if (di < 0) return `<section class="card section"><div class="title-md">Leitura</div><p class="sub mt8">O plano começa em <b>${fmtLong(S.plan.start)}</b>. Primeiro dia: ${esc(rangesLabel(S.plan.days[0]))}.</p></section>`;
  if (di >= S.plan.days.length) {
    const left = CH.length - Object.keys(S.read).length;
    return `<section class="card section"><div class="title-md">Leitura</div>${left ? `<p class="sub mt8">O prazo terminou e faltam ${plural(left, 'capítulo')}.</p>${behindHTML()}` : `<p class="sub mt8">Você leu a Bíblia inteira! Toda a glória a Deus.</p>`}</section>`;
  }
  const chs = S.plan.days[di], done = chs.filter(isRead).length, all = done === chs.length;
  return `<section class="card section"><div class="card-hd"><div><div class="eyebrow">Dia ${di + 1} de ${S.plan.days.length}</div><div class="title-md mt4">Leitura do dia</div></div>${ring(done / chs.length * 100, 48, 5, `${done}/${chs.length}`, '', all ? 'ok' : '')}</div>
    <p class="serif" style="font-size:17px;line-height:1.45;margin-bottom:14px">${esc(rangesLabel(chs))}</p>
    ${chChips(chs, 'day:' + di)}
    <div class="btn-row mt16"><button class="btn ${all ? '' : 'primary'}" data-act="day-read" data-day="${di}">${ic('book', 'sm')} ${all ? 'Reler' : done ? 'Continuar' : 'Ler agora'}</button><button class="btn tonal" data-act="day-listen" data-day="${di}">${ic('headphones', 'sm')} Ouvir</button></div>
    ${behindHTML()}</section>`;
}
function progressCard() {
  if (!S.plan) return '';
  const b = currentBook(), bk = BOOKS[b];
  return `<section class="card section"><div class="card-hd"><div class="title-md">Progresso na Bíblia</div><button class="link" data-act="go-books">Livros</button></div>
    <div class="vstack" style="gap:14px">
    ${progRow('<b>Bíblia inteira</b>', rangePct(0, 65), `${Object.keys(S.read).length}/${CH.length} cap.`, true)}
    ${progRow(`Livro atual: <b>${esc(bk.name)}</b>`, bookPct(b), `${bookRead(b)}/${bk.vv.length}`)}
    <div class="btn-row" style="gap:16px"><div class="grow">${progRow('Antigo T.', rangePct(0, 38))}</div><div class="grow">${progRow('Novo T.', rangePct(39, 65))}</div></div>
    </div></section>`;
}
function renderToday() {
  const t = todayStr(), g = goals(t), st = streak(), votd = verseOfDay(t);
  let h = `<header class="greet"><div><div class="eyebrow">${esc(cap1(fmtWeekday(t)))}</div><h1 class="title-xl mt4">${greeting()}</h1></div>
    <div class="streak ${st ? '' : 'zero'}" title="Dias seguidos com todas as metas · recorde ${S.best || 0}">${ic('flame')}<span class="num">${st}</span></div></header>`;
  if (S.migratedFrom === 'v1' && !S.migNoteSeen) {
    h += `<div class="note ok mb16 hstack" style="align-items:flex-start">${ic('check', 'sm')}<div class="grow"><b>Seus dados do Lâmpada antigo vieram junto.</b><div class="small mt4">Plano, trechos, Salmos, destaques e diário — agora com o texto da Almeida Revista e Atualizada.</div></div><button class="iconbtn sm" data-act="mig-ok" aria-label="Fechar aviso">${ic('close', 'sm')}</button></div>`;
  }
  h += `<section class="hero"><div class="eyebrow">${ic('sparkle', 'sm')} Versículo do dia</div><blockquote>${fmtVerse(votd.text)}</blockquote><div class="ref">${esc(votd.label)}</div>
    <div class="actions"><button class="hbtn" data-act="votd-listen">${ic('headphones')}Ouvir</button><button class="hbtn" data-act="votd-share">${ic('share')}Enviar</button><button class="hbtn" data-act="votd-open">${ic('book')}Capítulo</button></div></section>`;
  const rows = [
    { on: g.r, icon: 'repeat', t: 'Revisões', sub: g.due ? `${plural(g.due, 'trecho')} para revisar` : 'Tudo em dia', act: 'go-review' },
    { on: g.n, icon: 'leaf', t: `${plural(S.settings.dailyNew, 'trecho novo', 'trechos novos')}`, sub: g.nw.length ? `${g.learnedToday} de ${g.nw.length} decorados hoje` : 'Lista inteira decorada', act: 'go-new' },
    { on: g.s, icon: 'music', t: 'Salmo da semana', sub: psalmSub(g.wi), act: 'go-psalm' },
    { on: g.l, icon: 'book', t: 'Leitura do dia', sub: readingSub(g.di), act: 'go-reading' },
  ];
  const done = rows.filter((r) => r.on).length;
  h += `<section class="card section"><div class="goals-hd">${ring(done / 4 * 100, 58, 6, `${done}/4`, '', done === 4 ? 'ok' : '')}<div class="grow"><div class="title-md">Metas de hoje</div><div class="sub">${done === 4 ? 'Tudo cumprido hoje. Glória a Deus!' : `${4 - done} ${4 - done === 1 ? 'meta pendente' : 'metas pendentes'} · sequência de ${plural(st, 'dia')}`}</div></div></div>
    <div class="list">${rows.map(goalRow).join('')}</div></section>`;
  const pc = CH[S.pos.ci];
  h += `<section class="card section"><div class="continue"><div class="book-ic">${esc(BOOKS[pc.b].ab)}</div><div class="grow"><div class="eyebrow">Continuar lendo</div><div class="title-md mt4">${esc(chLabel(S.pos.ci))}</div><div class="sub">${S.pos.v > 1 ? `a partir do versículo ${S.pos.v}` : 'do início do capítulo'}</div></div><button class="btn primary sm" data-act="continue">Abrir</button></div></section>`;
  h += todayReadingCard();
  h += progressCard();
  return h;
}
function seqFor(key) { const s = seqFromKey(key); return s ? { ...s, key } : null; }
Object.assign(A, {
  'go-review'() { if (dueList().length) startReview(); else { MEMO_SEG = 'trechos'; go('memorizar'); } },
  'go-new'() { const p = todaysNew().find((x) => !x.learnedOn); if (p) openStudy(p.id); else { MEMO_SEG = 'trechos'; go('memorizar'); } },
  'go-psalm'() { MEMO_SEG = 'salmo'; go('memorizar'); },
  'go-reading'() { PLAN_SEG = 'hoje'; go('plano'); },
  'go-books'() { PLAN_SEG = 'livros'; go('plano'); },
  'mig-ok'() { S.migNoteSeen = true; save(); renderMain(); },
  'votd-listen'() { nrPlayRef(verseOfDay().ref, { label: 'Versículo do dia' }); },
  async 'votd-share'() { const v = verseOfDay(); const r = await shareText(shareFmt(v.text, v.label), v.label); if (r === 'copied') toast('Versículo copiado.', 'copy'); },
  'votd-open'() { const v = verseOfDay(); openReader(v.ci, { focusV: v.v, flash: true, seq: null }); },
  continue() { openReader(S.pos.ci, { focusV: S.pos.v > 1 ? S.pos.v : null, seq: null }); },
  'day-read'(el) {
    const d = +el.dataset.day, chs = S.plan.days[d]; if (!chs || !chs.length) return;
    const first = chs.find((ci) => !isRead(ci)) ?? chs[0];
    openReader(first, { seq: seqFor('day:' + d) });
  },
  'day-listen'(el) {
    const d = +el.dataset.day, chs = S.plan.days[d]; if (!chs || !chs.length) return;
    const left = chs.filter((ci) => !isRead(ci));
    nrPlayChapters(left.length ? left : chs, { label: `Leitura do dia ${d + 1}` });
  },
  'seq-ch'(el) { openReader(+el.dataset.ci, { seq: seqFor(el.dataset.seq) }); },
  async replan(el) {
    const ex = el.dataset.mode === 'extend';
    if (!(await ask({ title: ex ? 'Estender o prazo?' : 'Redistribuir a leitura?', text: ex ? 'O ritmo diário continua o mesmo e o plano termina mais tarde.' : 'Os capítulos atrasados são divididos pelos dias que restam, mantendo a data final.', ok: ex ? 'Estender' : 'Redistribuir' }))) return;
    replan(ex ? 'extend' : 'redis'); toast('Plano atualizado.', 'calendar'); refresh();
  },
});
VIEWS.hoje = renderToday;

;
/* js/42-ui-reader.js */
'use strict';
/* ================= Leitor da Bíblia ================= */
const RD = { ci: 0, seq: null, sel: new Set(), focusV: null, flash: false, dir: 0, lastSpokenCi: -1, userScrollT: 0 };
const HL_COLORS = [['y', 'Amarelo'], ['g', 'Verde'], ['b', 'Azul'], ['p', 'Rosa'], ['v', 'Lilás']];
const COPYRIGHT = 'Almeida Revista e Atualizada, 2ª edição · © Sociedade Bíblica do Brasil, 1993 · uso pessoal';

function openReader(ci, o = {}) {
  if (!CH[ci]) return;
  RD.dir = o.dir || 0;
  RD.ci = ci;
  if ('seq' in o) RD.seq = o.seq || null;
  else if (RD.seq && !RD.seq.chs.includes(ci)) RD.seq = null;
  RD.sel.clear(); RD.focusV = o.focusV || null; RD.flash = !!o.flash;
  S.pos = { ci, v: o.focusV || 1 };
  S.recent = [ci, ...S.recent.filter((x) => x !== ci)].slice(0, 12);
  save();
  if (SHEETS.length && !o.keepSheets) closeAllSheets();
  clearSelection(true);
  SCROLL.biblia = 0;
  if (TAB !== 'biblia') go('biblia', { keepScroll: true, fromOpen: true });
  else renderMain({ keepScroll: true, fromOpen: true });
}
function rdNeighbor(d) {
  if (RD.seq) { const i = RD.seq.chs.indexOf(RD.ci); const j = i + d; if (i >= 0 && j >= 0 && j < RD.seq.chs.length) return { ci: RD.seq.chs[j], inSeq: true }; }
  const n = RD.ci + d;
  return n >= 0 && n < CH.length ? { ci: n, inSeq: false } : null;
}
function rdStep(d) {
  const n = rdNeighbor(d); if (!n) return;
  openReader(n.ci, { dir: d, seq: n.inSeq ? RD.seq : null });
}
function rdFirstVisibleVerse() {
  const els = $$('#rd-text .vs'); const top = 76;
  for (const el of els) { const r = el.getBoundingClientRect(); if (r.bottom > top + 16) return +el.dataset.v; }
  return 1;
}
const rdSavePos = debounce(() => {
  if (TAB !== 'biblia' || !APP_READY) return;
  const v = rdFirstVisibleVerse();
  if (S.pos.ci !== RD.ci || S.pos.v !== v) { S.pos = { ci: RD.ci, v }; save(); }
}, 700);

function renderReader() {
  const ci = RD.ci, c = CH[ci], b = BOOKS[c.b], st = S.settings.reader;
  const verses = chapter(ci), read = isRead(ci);
  const top = `<div class="rd-top" id="rd-top">
    <button class="rd-title" data-act="rd-pick" aria-label="Escolher livro e capítulo"><span>${esc(chLabel(ci))}</span>${ic('down')}</button>
    <span class="rd-ver" title="${esc(BIBLE.name)}">ARA</span>
    <span class="grow"></span>
    <button class="iconbtn" data-act="search" aria-label="Buscar na Bíblia">${ic('search')}</button>
    <button class="iconbtn" data-act="rd-aa" aria-label="Texto e aparência">${ic('aa')}</button>
  </div>`;
  let seqBar = '';
  if (RD.seq) {
    const i = RD.seq.chs.indexOf(ci), n = RD.seq.chs.length, done = RD.seq.chs.filter(isRead).length;
    seqBar = `<div class="rd-seq">${ic('calendar', 'sm')}<span class="grow"><b>${esc(RD.seq.label)}</b> · capítulo ${i + 1} de ${n}${done ? ` · ${done} lido${done > 1 ? 's' : ''}` : ''}</span><button class="link" data-act="rd-seq-exit">Sair</button></div>`;
  }
  const head = `<div class="rd-head"><div class="bk">${esc(b.name)}</div><div class="chn">${singleCh(b.i) ? '' : c.c}</div><div class="orn"></div></div>`;
  const cls = ['rd-text', st.layout === 'flow' ? 'flow' : 'lines', st.font === 'sans' ? 'sans' : '', st.vnums ? '' : 'no-vn', st.justify ? 'justify' : '', RD.dir > 0 ? 'rd-anim-l' : RD.dir < 0 ? 'rd-anim-r' : ''].join(' ');
  const vs = verses.map((t, i) => {
    const v = i + 1, h = S.hl[ci + ':' + v];
    return `<span class="vs${h && h.c ? ' hl-' + h.c : ''}${RD.sel.has(v) ? ' sel' : ''}" data-v="${v}" id="v${v}"><span class="vn">${v}</span>${fmtVerse(t)}${h && h.n ? `<span class="note-ic" data-note="${v}">${ic('note')}</span>` : ''}</span>`;
  }).join(st.layout === 'flow' ? ' ' : '');
  const notes = verses.map((_, i) => ({ v: i + 1, h: S.hl[ci + ':' + (i + 1)] })).filter((x) => x.h && x.h.n);
  const prev = rdNeighbor(-1), next = rdNeighbor(1);
  const pager = `<div class="rd-pager">
    ${prev ? `<button class="btn" data-act="rd-prev">${ic('left', 'sm')}<span class="lbl"><small>Anterior</small><span>${esc(chLabel(prev.ci))}</span></span></button>` : '<span style="flex:1"></span>'}
    ${next ? `<button class="btn nx" data-act="rd-next"><span class="lbl"><small>${next.inSeq ? 'Próximo do dia' : 'Próximo'}</small><span>${esc(chLabel(next.ci))}</span></span>${ic('right', 'sm')}</button>` : '<span style="flex:1"></span>'}
  </div>`;
  return `${top}${seqBar}${head}
  <div class="${cls}" id="rd-text" style="--rd-size:${st.size}px;--rd-lh:${st.lh}">${vs}</div>
  <div class="rd-end">
    <button class="rd-done ${read ? 'on' : ''}" data-act="rd-done" aria-pressed="${read}">${checkMark(read)}${read ? 'Capítulo lido' : 'Marcar como lido'}</button>
    ${pager}
  </div>
  ${notes.length ? `<div class="card rd-notes"><div class="card-hd"><div class="title-md">${ic('note', 'sm')} Suas notas</div></div><div class="list plain">${notes.map((x) => `<button class="row no-ic" data-act="rd-note-open" data-v="${x.v}"><span class="row-main"><span class="row-title">Versículo ${x.v}</span><span class="row-sub" style="white-space:pre-wrap">${esc(x.h.n)}</span></span>${ic('edit', 'sm')}</button>`).join('')}</div></div>` : ''}
  <p class="rd-copy">${esc(COPYRIGHT)}</p>`;
}
function mountReader(o = {}) {
  const box = $('#rd-text'); if (!box) return;
  box.addEventListener('click', (e) => {
    if (Date.now() - (RD.swiped || 0) < 400) return;
    const n = e.target.closest('[data-note]');
    if (n) { e.stopPropagation(); A['rd-note-open']({ dataset: { v: n.dataset.note } }); return; }
    const el = e.target.closest('.vs'); if (!el) return;
    const sel = window.getSelection && String(window.getSelection());
    if (sel && sel.length > 1) return;
    const v = +el.dataset.v;
    if (RD.sel.has(v)) RD.sel.delete(v); else RD.sel.add(v);
    haptic(6);
    updateSelMarks(); showSelbar();
  });
  attachSwipe(box);
  const seg = nrCur();
  if (seg && nrActive() && seg.ci === RD.ci && seg.v) { RD.lastSpokenCi = RD.ci; document.getElementById('v' + seg.v)?.classList.add('speaking'); }
  if (o.fromOpen || o.anim) {
    const fv = RD.focusV;
    requestAnimationFrame(() => {
      if (fv) {
        const el = document.getElementById('v' + fv);
        if (el) { window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.28)); if (RD.flash) el.classList.add('flash'); }
      } else window.scrollTo(0, o.fromOpen ? 0 : (SCROLL.biblia || 0));
      RD.focusV = null; RD.flash = false;
    });
  }
  RD.dir = 0;
}
function rdRefreshMarks() { if (TAB === 'biblia') renderMain({ keepScroll: true }); }
function attachSwipe(el) {
  let x0 = null, y0 = 0, t0 = 0;
  el.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { x0 = null; return; } x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = Date.now(); }, { passive: true });
  el.addEventListener('touchend', (e) => {
    if (x0 == null) return;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; x0 = null;
    if (Date.now() - t0 > 700) return;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2.2) { RD.swiped = Date.now(); rdStep(dx < 0 ? 1 : -1); }
  }, { passive: true });
}
['touchmove', 'wheel'].forEach((ev) => window.addEventListener(ev, () => { RD.userScrollT = Date.now(); }, { passive: true }));

/* ---------- Narrador ↔ leitor ---------- */
function rdSpeakMark(v) {
  $$('#rd-text .vs.speaking').forEach((e) => e.classList.remove('speaking'));
  if (!v) return;
  const el = document.getElementById('v' + v); if (!el) return;
  el.classList.add('speaking');
  if (nrSet().follow && NR.state === 'playing' && Date.now() - RD.userScrollT > 4000 && !SHEETS.length) {
    const r = el.getBoundingClientRect();
    if (r.top < 90 || r.bottom > window.innerHeight - 170) window.scrollTo({ top: r.top + window.scrollY - window.innerHeight * 0.3, behavior: 'smooth' });
  }
}
NR.ls.add((type) => {
  if (!APP_READY || !['seg', 'state', 'end'].includes(type) || TAB !== 'biblia') return;
  const seg = nrCur();
  if (type === 'end' || !seg || !nrActive()) { rdSpeakMark(null); return; }
  if (seg.ci !== RD.ci) {
    rdSpeakMark(null);
    if (nrSet().follow && RD.lastSpokenCi === RD.ci && seg.ci === RD.ci + 1 && !SHEETS.length && !RD.sel.size) {
      RD.lastSpokenCi = seg.ci; openReader(seg.ci, { dir: 1, keepSheets: true });
    }
    return;
  }
  RD.lastSpokenCi = seg.ci;
  rdSpeakMark(seg.v);
});

/* ---------- Seleção de versículos ---------- */
const selVerses = () => [...RD.sel].sort((a, b) => a - b);
function updateSelMarks() { $$('#rd-text .vs').forEach((el) => el.classList.toggle('sel', RD.sel.has(+el.dataset.v))); }
function selbarHTML() {
  const vs = selVerses(); if (!vs.length) return '';
  const cols = vs.map((v) => (S.hl[RD.ci + ':' + v] || {}).c || '');
  const same = cols.every((c) => c && c === cols[0]) ? cols[0] : '';
  return `<div class="top"><b>${esc(refLabelOf(RD.ci, vs))}</b><span class="grow"></span><button class="iconbtn sm" data-act="sel-clear" aria-label="Cancelar seleção">${ic('close', 'sm')}</button></div>
  <div class="swatches">${HL_COLORS.map(([k, l]) => `<button class="sw hl-${k} ${same === k ? 'on' : ''}" data-act="sel-hl" data-c="${k}" aria-label="Destacar em ${l}"></button>`).join('')}
    <button class="sw none" data-act="sel-unhl" aria-label="Remover destaque">${ic('close', 'xs')}</button></div>
  <div class="sel-actions">
    <button data-act="sel-copy">${ic('copy')}Copiar</button>
    <button data-act="sel-share">${ic('share')}Enviar</button>
    <button data-act="sel-note">${ic('note')}Nota</button>
    <button data-act="sel-mem">${ic('cards')}Decorar</button>
    <button data-act="sel-listen">${ic('headphones')}Ouvir</button>
  </div>`;
}
function showSelbar() {
  let el = $('#selbar');
  if (!el) { el = document.createElement('div'); el.id = 'selbar'; el.className = 'selbar'; el.setAttribute('role', 'toolbar'); document.body.appendChild(el); }
  if (!RD.sel.size) { el.classList.remove('show'); document.body.classList.remove('has-sel'); return; }
  el.innerHTML = selbarHTML();
  document.body.classList.add('has-sel'); document.body.classList.remove('immersive');
  requestAnimationFrame(() => el.classList.add('show'));
}
function clearSelection(silent) { RD.sel.clear(); if (!silent) updateSelMarks(); showSelbar(); }
function selText() {
  const vs = selVerses();
  return { vs, text: vs.map((v) => verseText(RD.ci, v)).join(' '), ref: refLabelOf(RD.ci, vs) };
}
const shareFmt = (text, ref) => `“${text}”\n— ${ref} (ARA)`;

Object.assign(A, {
  'rd-pick'() { openPicker(); },
  'rd-aa'() { openSheet({ id: 'aa', render: aaHTML }); },
  search() { openSearch(); },
  'rd-prev'() { rdStep(-1); },
  'rd-next'() { rdStep(1); },
  'rd-seq-exit'() { RD.seq = null; renderMain({ keepScroll: true }); },
  'rd-done'() {
    const ci = RD.ci, was = isRead(ci);
    markRead(ci, !was); haptic(12); updateLog(); save(); updateTabbar();
    if (!was) {
      if (RD.seq) {
        const i = RD.seq.chs.indexOf(ci), nx = RD.seq.chs.slice(i + 1).find((x) => !isRead(x));
        if (nx != null) { toast(`${chLabel(ci)} lido. Próximo: ${chLabel(nx)}`, 'check'); setTimeout(() => openReader(nx, { dir: 1 }), 380); renderMain({ keepScroll: true }); return; }
        if (RD.seq.chs.every(isRead)) { toast(`${RD.seq.label}: concluída!`, 'trophy'); RD.seq = null; }
      } else toast(`${chLabel(ci)} marcado como lido.`, 'check');
    }
    renderMain({ keepScroll: true });
  },
  'rd-listen'() {
    if (nrActive()) { A['np-open'](); return; }
    const v = rdFirstVisibleVerse(), from = v > 2 ? v : 1;
    if (RD.seq) { const i = RD.seq.chs.indexOf(RD.ci); nrPlayChapters(RD.seq.chs.slice(i), { fromV: from, label: RD.seq.label }); }
    else nrPlayChapters([RD.ci], { fromV: from });
    if (from > 1) toast(`Ouvindo a partir do versículo ${from}.`, 'headphones');
  },
  async 'rd-note-open'(el) {
    const v = +el.dataset.v, k = RD.ci + ':' + v, h = S.hl[k] || {};
    const n = await askText({ title: `Nota · ${chLabel(RD.ci)}:${v}`, value: h.n || '', placeholder: 'O que este versículo diz a você?', del: !!h.n });
    if (n == null) return;
    if (!n.trim()) { if (h.c) { h.n = ''; S.hl[k] = h; } else delete S.hl[k]; }
    else S.hl[k] = { c: h.c || '', d: todayStr(), n: n.trim(), t: verseText(RD.ci, v).slice(0, 240) };
    save(); renderMain({ keepScroll: true });
  },
  'sel-clear'() { clearSelection(); },
  'sel-hl'(el) {
    const t = todayStr();
    selVerses().forEach((v) => { const k = RD.ci + ':' + v, old = S.hl[k] || {}; S.hl[k] = { c: el.dataset.c, d: t, n: old.n || '', t: verseText(RD.ci, v).slice(0, 240) }; });
    haptic(10); save(); RD.sel.clear(); showSelbar(); renderMain({ keepScroll: true });
  },
  'sel-unhl'() {
    selVerses().forEach((v) => { const k = RD.ci + ':' + v, h = S.hl[k]; if (!h) return; if (h.n) h.c = ''; else delete S.hl[k]; });
    save(); RD.sel.clear(); showSelbar(); renderMain({ keepScroll: true });
  },
  async 'sel-copy'() { const { text, ref } = selText(); const ok = await copyText(shareFmt(text, ref)); toast(ok ? 'Copiado.' : 'Não foi possível copiar.', ok ? 'copy' : 'info'); clearSelection(); },
  async 'sel-share'() { const { text, ref } = selText(); const r = await shareText(shareFmt(text, ref), ref); if (r === 'copied') toast('Texto copiado para enviar.', 'copy'); clearSelection(); },
  async 'sel-note'() {
    const vs = selVerses(), k = RD.ci + ':' + vs[0], old = S.hl[k] || {};
    const n = await askText({ title: `Nota · ${refLabelOf(RD.ci, vs)}`, value: old.n || '', placeholder: 'O que Deus está lhe ensinando aqui?' });
    if (n == null) return;
    if (!n.trim()) { if (old.c) { old.n = ''; S.hl[k] = old; } else delete S.hl[k]; }
    else {
      S.hl[k] = { c: old.c || '', d: todayStr(), n: n.trim(), t: vs.map((v) => verseText(RD.ci, v)).join(' ').slice(0, 240) };
    }
    save(); RD.sel.clear(); showSelbar(); renderMain({ keepScroll: true }); toast('Nota salva.', 'note');
  },
  'sel-mem'() {
    const vs = selVerses();
    if (vs.some((v, i) => i && v !== vs[i - 1] + 1)) { toast('Selecione versículos seguidos.', 'info'); return; }
    const c = CH[RD.ci], ref = `${BOOKS[c.b].ab} ${c.c}:${vs[0]}${vs.length > 1 ? '-' + vs[vs.length - 1] : ''}`;
    if (S.passages.some((p) => refKey(p.ref) === refKey(ref))) { toast('Este trecho já está na sua lista.', 'info'); return; }
    const p = newPassage(ref, 's');
    const fp = S.passages.findIndex((x) => !x.learnedOn && !todaysNew().includes(x));
    S.passages.splice(fp < 0 ? S.passages.length : fp, 0, p);
    save(); clearSelection();
    toast('Adicionado aos trechos para decorar.', 'cards');
    openEditor(p.id);
  },
  'sel-listen'() { const vs = selVerses(); clearSelection(); nrSeek(RD.ci, vs[0]); },
});

/* ---------- Seletor de livro e capítulo ---------- */
const PK = { b: 0, view: 'books', t: 'ot', q: '' };
function openPicker() {
  PK.b = CH[RD.ci].b; PK.view = 'books'; PK.t = BOOKS[PK.b].nt ? 'nt' : 'ot'; PK.q = ''; PK._scrolled = false;
  openSheet({ id: 'picker', full: true, render: pickerHTML, onMount: pickerMount });
}
function pickerMount(el) {
  if (PK.view !== 'books' || PK._scrolled) return;
  PK._scrolled = true;
  const cur = el.querySelector('.bk-row.on'); const body = el.querySelector('.sheet-body');
  if (cur && body) body.scrollTop = Math.max(0, cur.offsetTop - body.clientHeight / 3);
}
function bookRows(list) {
  return list.map((b) => {
    const pct = bookPct(b.i);
    return `<button class="bk-row ${b.i === CH[RD.ci].b ? 'on' : ''}" data-act="pk-book" data-b="${b.i}"><span class="ab">${esc(b.ab)}</span><span class="nm">${esc(b.name)}</span><span class="meta">${b.vv.length} cap.</span><span class="mini">${bar(pct, 'thin' + (pct >= 100 ? ' ok' : ''))}</span></button>`;
  }).join('');
}
function pickerHTML() {
  if (PK.view === 'chapters') {
    const b = BOOKS[PK.b], today = new Set(todayChs()), cur = RD.ci;
    return `<div class="sheet-hd"><button class="iconbtn" data-act="pk-back" aria-label="Voltar aos livros">${ic('left')}</button><div class="t"><b>${esc(b.name)}</b><small>${b.vv.length} capítulos · ${plural(bookRead(b.i), 'lido')}</small></div><button class="iconbtn" data-act="close" aria-label="Fechar">${ic('close')}</button></div>
    <div class="sheet-body pad0"><div class="ch-grid">${b.vv.map((_, i) => { const ci = b.first + i; return `<button class="${ci === cur ? 'cur' : isRead(ci) ? 'read' : ''} ${today.has(ci) ? 'plan' : ''}" data-act="pk-ch" data-ci="${ci}" aria-label="Capítulo ${i + 1}${isRead(ci) ? ', lido' : ''}">${i + 1}</button>`; }).join('')}</div>
    <p class="small muted" style="padding:0 16px">${ic('check', 'xs').replace('class="ic', 'style="display:inline;vertical-align:-2px;color:var(--ok)" class="ic')} verde = lido · ponto = leitura de hoje</p></div>`;
  }
  const q = norm(PK.q);
  let body = '';
  if (q) {
    const list = BOOKS.filter((b) => norm(b.name).includes(q) || norm(b.ab) === q || norm(b.en).includes(q));
    body = list.length ? `<div class="bk-list">${bookRows(list)}</div>` : emptyState('search', 'Nenhum livro encontrado', '');
  } else {
    const groups = GROUPS.filter(([, a]) => (PK.t === 'nt' ? a >= 39 : a < 39));
    body = groups.map(([name, a, z]) => `<div class="bk-group">${name}</div><div class="bk-list">${bookRows(BOOKS.slice(a, z + 1))}</div>`).join('');
  }
  return sheetHead('Livros', BIBLE.name) + `<div class="sheet-body pad0">
    <div class="picker-tabs">${seg([['ot', 'Antigo Testamento'], ['nt', 'Novo Testamento']], PK.t, 'pk-t')}
    <div class="search mt12">${ic('search', 'sm')}<input type="search" placeholder="Filtrar livros" value="${esc(PK.q)}" data-input="pk-q" autocomplete="off" autocorrect="off"></div></div>
    <div id="pk-list">${body}</div></div>`;
}
INPUTS['pk-q'] = (el) => { PK.q = el.value; renderSheetById('picker'); };
Object.assign(A, {
  'pk-t'(el) { PK.t = el.dataset.v; PK.q = ''; renderSheetById('picker'); const b = SHEETS.find((s) => s.id === 'picker'); if (b) b.el.querySelector('.sheet-body').scrollTop = 0; },
  'pk-book'(el) {
    const b = +el.dataset.b;
    if (singleCh(b)) { openReader(BOOKS[b].first, { seq: null }); return; }
    PK.b = b; PK.view = 'chapters'; renderSheetById('picker');
    const s = SHEETS.find((x) => x.id === 'picker'); if (s) s.el.querySelector('.sheet-body').scrollTop = 0;
  },
  'pk-back'() { PK.view = 'books'; PK._scrolled = false; renderSheetById('picker'); },
  'pk-ch'(el) { openReader(+el.dataset.ci, { seq: null }); },
});

/* ---------- Busca ---------- */
const SR = { q: '', scope: 'all', shown: 50 };
function openSearch(q) {
  if (!BIBLE.ready) return;
  if (q != null) SR.q = q;
  SR.shown = 50;
  openSheet({ id: 'search', full: true, render: searchHTML });
  const inp = $('.sheet [data-input="sq"]'); if (inp) { inp.focus(); inp.select(); }
}
function searchHTML() {
  return `<div class="sheet-hd"><button class="iconbtn" data-act="close" aria-label="Fechar">${ic('left')}</button>
    <div class="search grow">${ic('search', 'sm')}<input type="search" enterkeyhint="search" placeholder="Palavra, frase ou referência (ex.: Jo 3:16)" value="${esc(SR.q)}" data-input="sq" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"></div></div>
    <div class="sheet-body" id="s-res">${searchResultsHTML()}</div>`;
}
function searchResultsHTML() {
  const q = SR.q.trim();
  if (!q) {
    const rec = S.recent.filter((ci) => CH[ci]).slice(0, 8);
    return `${rec.length ? `<div class="opt-label">Lidos recentemente</div><div class="chips wrap">${rec.map((ci) => `<button class="chip" data-act="s-ch" data-ci="${ci}">${esc(chLabel(ci))}</button>`).join('')}</div>` : ''}
    <div class="opt-label">Dicas</div>
    <div class="card flat"><div class="list plain">
      <div class="row no-ic"><span class="row-main"><span class="row-title">Referências</span><span class="row-sub">“jo 3 16”, “Sl 23”, “1co 13:4-7”</span></span></div>
      <div class="row no-ic"><span class="row-main"><span class="row-title">Palavras</span><span class="row-sub">Encontra versículos com todas as palavras, sem se importar com acentos.</span></span></div>
      <div class="row no-ic"><span class="row-main"><span class="row-title">Frase exata</span><span class="row-sub">Use aspas: “o senhor é o meu pastor”</span></span></div>
    </div></div>`;
  }
  let h = '';
  const r = parseLooseRef(q);
  if (r) {
    const ci = r.b.first + r.c - 1;
    const label = `${r.b.name} ${r.c}${r.v1 ? ':' + r.v1 + (r.v2 && r.v2 !== r.v1 ? '-' + r.v2 : '') : ''}`;
    h += `<button class="s-goto" data-act="s-open" data-ci="${ci}" data-v="${r.v1 || ''}">${ic('book')}<span class="grow">Abrir ${esc(label)}</span>${ic('right', 'sm')}</button>`;
    if (r.v1) {
      const vs = []; for (let v = r.v1; v <= (r.v2 || r.v1); v++) vs.push(v);
      h += vs.map((v) => `<button class="s-hit" data-act="s-open" data-ci="${ci}" data-v="${v}"><div class="r">${esc(r.b.name)} ${r.c}:${v}</div><div class="t">${fmtVerse(verseText(ci, v))}</div></button>`).join('');
      return h;
    }
  } else if (!/\d/.test(q)) {
    const b = findBook(q);
    if (b && norm(q).length >= 3 && norm(b.name).startsWith(norm(q).slice(0, 3))) h += `<button class="s-goto" data-act="s-open" data-ci="${b.first}" data-v="">${ic('book')}<span class="grow">Abrir ${esc(b.name)}</span>${ic('right', 'sm')}</button>`;
  }
  const res = bibleSearch(q);
  if (!res.terms.length) return h + `<p class="small muted mt12">Digite pelo menos 2 letras.</p>`;
  const ntFirst = BOOKS[39].first;
  const hits = SR.scope === 'ot' ? res.hits.filter((x) => ((x / 1000) | 0) < ntFirst) : SR.scope === 'nt' ? res.hits.filter((x) => ((x / 1000) | 0) >= ntFirst) : res.hits;
  let ot = 0, nt = 0; res.books.forEach((n, b) => { if (b < 39) ot += n; else nt += n; });
  h += `<div class="chips wrap mt8">${[['all', 'Tudo', res.total], ['ot', 'Antigo T.', ot], ['nt', 'Novo T.', nt]].map(([k, l, n]) => `<button class="chip ${SR.scope === k ? 'on' : ''}" data-act="s-scope" data-v="${k}">${l} <span class="n">${n}</span></button>`).join('')}</div>`;
  if (!hits.length) return h + emptyState('search', 'Nada encontrado', 'Tente outras palavras ou verifique a grafia.');
  h += `<div class="s-sum"><span>${plural(hits.length, 'versículo')}</span><span>${esc(BIBLE.short)}</span></div><div class="s-results">`;
  h += hits.slice(0, SR.shown).map((x) => {
    const ci = (x / 1000) | 0, v = x % 1000;
    return `<button class="s-hit" data-act="s-open" data-ci="${ci}" data-v="${v}"><div class="r">${esc(chLabel(ci))}:${v}</div><div class="t">${markTerms(verseText(ci, v), res.terms)}</div></button>`;
  }).join('');
  h += '</div>';
  if (hits.length > SR.shown) h += `<button class="btn block line mt16" data-act="s-more">Mostrar mais (${hits.length - SR.shown} restantes)</button>`;
  return h;
}
const runSearch = debounce(() => { const el = $('#s-res'); if (el) el.innerHTML = searchResultsHTML(); }, 180);
INPUTS.sq = (el) => { SR.q = el.value; SR.shown = 50; runSearch(); };
Object.assign(A, {
  's-open'(el) { const ci = +el.dataset.ci, v = +el.dataset.v || null; openReader(ci, { focusV: v, flash: !!v, seq: null }); },
  's-ch'(el) { openReader(+el.dataset.ci, { seq: null }); },
  's-scope'(el) { SR.scope = el.dataset.v; SR.shown = 50; const r = $('#s-res'); if (r) { r.innerHTML = searchResultsHTML(); r.scrollTop = 0; } },
  's-more'() { SR.shown += 100; const r = $('#s-res'); if (r) { const st = r.scrollTop; r.innerHTML = searchResultsHTML(); r.scrollTop = st; } },
});

/* ---------- Texto e aparência (Aa) ---------- */
const THEME_OPTS = [['auto', 'Auto', 'linear-gradient(135deg,#f7f4ef 50%,#1c1b19 50%)', '#1d1b18'], ['light', 'Claro', '#ffffff', '#1d1b18'], ['sepia', 'Sépia', '#f2e8d5', '#382c1f'], ['dark', 'Escuro', '#1c1b19', '#ede8e0'], ['black', 'Preto', '#000000', '#ede8e0']];
function themeGrid() {
  return `<div class="themes" style="grid-template-columns:repeat(5,1fr)">${THEME_OPTS.map(([k, l, bg, ink]) => `<button class="theme-sw ${S.settings.theme === k ? 'on' : ''}" data-act="theme" data-v="${k}"><i style="background:${bg};color:${ink}">${k === 'auto' ? '' : 'Aa'}</i>${l}</button>`).join('')}</div>`;
}
function aaHTML() {
  const st = S.settings.reader;
  const sample = BIBLE.ready ? fmtVerse(verseText(psCi(119), 105)) : 'Lâmpada para os meus pés';
  return sheetHead('Texto e aparência') + `<div class="sheet-body">
    <div class="aa-preview" id="aa-prev" style="font-size:${st.size}px;line-height:${st.lh};font-family:${st.font === 'sans' ? 'var(--font-ui)' : 'var(--font-read)'}">${sample}</div>
    <div class="opt-label">Tamanho da letra · <span id="aa-sz">${st.size}</span> px</div>
    <div class="aa-sizes"><span class="a1">A</span><input type="range" min="15" max="30" step="1" value="${st.size}" data-input="aa-size" aria-label="Tamanho da letra"><span class="a2">A</span></div>
    <div class="opt-label">Espaçamento entre linhas</div>
    ${seg([['1.5', 'Compacto'], ['1.72', 'Normal'], ['1.95', 'Amplo']], String(st.lh), 'aa-lh')}
    <div class="opt-label">Fonte</div>
    ${seg([['serif', 'Literata'], ['sans', 'Inter']], st.font, 'aa-font')}
    <div class="opt-label">Disposição</div>
    ${seg([['lines', 'Um versículo por linha'], ['flow', 'Texto corrido']], st.layout, 'aa-layout')}
    <div class="set-group mt16">${toggleRow('reader.vnums', 'Números dos versículos', '', st.vnums)}${toggleRow('reader.justify', 'Texto justificado', '', st.justify)}</div>
    <div class="opt-label">Tema</div>
    ${themeGrid()}
  </div>`;
}
const saveSoon = debounce(save, 500);
INPUTS['aa-size'] = (el) => {
  const v = +el.value; S.settings.reader.size = v; saveSoon();
  const p = $('#aa-prev'); if (p) p.style.fontSize = v + 'px';
  const z = $('#aa-sz'); if (z) z.textContent = v;
  const t = $('#rd-text'); if (t) t.style.setProperty('--rd-size', v + 'px');
};
Object.assign(A, {
  'aa-lh'(el) { S.settings.reader.lh = +el.dataset.v; save(); renderSheetById('aa'); if (TAB === 'biblia') renderMain({ keepScroll: true }); },
  'aa-font'(el) { S.settings.reader.font = el.dataset.v; save(); renderSheetById('aa'); if (TAB === 'biblia') renderMain({ keepScroll: true }); },
  'aa-layout'(el) { S.settings.reader.layout = el.dataset.v; save(); renderSheetById('aa'); if (TAB === 'biblia') renderMain({ keepScroll: true }); },
  theme(el) { S.settings.theme = el.dataset.v; save(); applyTheme(); SHEETS.forEach((s) => renderSheetById(s.id)); },
});
VIEWS.biblia = renderReader;
MOUNTS.biblia = mountReader;

;
/* js/43-ui-plan.js */
'use strict';
/* ================= Plano de leitura ================= */
let PLAN_SEG = 'hoje';
const SF = { era: 'all', q: '' };
function renderPlan() {
  if (!S.plan) return emptyState('calendar', 'Plano não configurado', '');
  const pct = rangePct(0, 65);
  let h = pageHead(`Bíblia em ${S.plan.days.length} dias`, `${fmtShort(S.plan.start)} → ${fmtShort(planEnd())}`,
    ring(pct, 66, 7, fmtPct(pct, pct > 0 && pct < 10), 'lido', pct >= 100 ? 'ok' : ''));
  h += seg([['hoje', 'Hoje'], ['dias', 'Dias'], ['livros', 'Livros'], ['historias', 'Histórias']], PLAN_SEG, 'plan-seg');
  h += ({ hoje: planTodayHTML, dias: planDaysHTML, livros: planBooksHTML, historias: planStoriesHTML })[PLAN_SEG]();
  return h;
}
function planTodayHTML() {
  let h = todayReadingCard();
  const di = planDayIndex();
  const next = [];
  for (let i = Math.max(0, di + 1); i < Math.min(S.plan.days.length, di + 4); i++) next.push(i);
  if (next.length) {
    h += `<div class="section"><div class="section-hd"><h2>Próximos dias</h2><button class="link" data-act="plan-seg" data-v="dias">Ver todos</button></div><div class="card tight"><div class="list">${next.map(dayRow).join('')}</div></div></div>`;
  }
  h += `<div class="section"><button class="btn block line" data-act="plan-cfg">${ic('sliders', 'sm')} Ajustar o plano</button></div>`;
  return h;
}
function dayRow(i) {
  const chs = S.plan.days[i], date = addDays(S.plan.start, i), done = chs.length && chs.every(isRead), isT = i === planDayIndex(), n = chs.filter(isRead).length;
  return `<button class="day-row ${isT ? 'today' : ''} ${done ? 'done' : ''}" data-act="day-open" data-day="${i}" ${isT ? 'id="day-today"' : ''}><span class="dn"><b>${i + 1}</b><small>${fmtShort(date)}</small></span>
    <span class="row-main"><span class="row-title">${esc(rangesLabel(chs, true)) || '—'}</span><span class="row-sub">${isT ? 'Hoje · ' : ''}${plural(chs.length, 'capítulo')}${n && !done ? ` · ${n} lido${n > 1 ? 's' : ''}` : ''}</span></span>${checkMark(done)}</button>`;
}
function planDaysHTML() {
  return `<div class="section"><div class="card tight"><div class="list">${S.plan.days.map((_, i) => dayRow(i)).join('')}</div></div></div>`;
}
function daySheetHTML(i) {
  const chs = S.plan.days[i] || [], date = addDays(S.plan.start, i), done = chs.filter(isRead).length, all = chs.length && done === chs.length;
  return sheetHead(`Dia ${i + 1}`, cap1(fmtWeekday(date))) + `<div class="sheet-body">
    <p class="serif" style="font-size:19px;line-height:1.45;margin:4px 0 16px">${esc(rangesLabel(chs))}</p>
    ${progRow('Lido', chs.length ? done / chs.length * 100 : 0, `${done}/${chs.length} cap.`)}
    <div class="mt16">${chChips(chs, 'day:' + i)}</div>
    <div class="btn-row mt16"><button class="btn primary" data-act="day-read" data-day="${i}">${ic('book', 'sm')} Ler</button><button class="btn tonal" data-act="day-listen" data-day="${i}">${ic('headphones', 'sm')} Ouvir</button></div>
    <button class="btn block line mt12" data-act="day-mark" data-day="${i}">${all ? 'Desmarcar o dia' : `${ic('check', 'sm')} Marcar o dia inteiro como lido`}</button>
  </div>`;
}
function planBooksHTML() {
  let h = `<div class="section"><div class="card"><div class="vstack" style="gap:14px">${progRow('<b>Bíblia inteira</b>', rangePct(0, 65), `${Object.keys(S.read).length}/${CH.length} cap.`, true)}
    <div class="btn-row" style="gap:16px"><div class="grow">${progRow('Antigo T.', rangePct(0, 38))}</div><div class="grow">${progRow('Novo T.', rangePct(39, 65))}</div></div></div></div></div>`;
  GROUPS.forEach(([name, a, z]) => {
    const p = rangePct(a, z);
    h += `<div class="section"><div class="section-hd"><h2>${name}</h2><span class="small muted num">${p >= 100 ? 'completo' : fmtPct(p)}</span></div><div class="card tight">`;
    for (let i = a; i <= z; i++) { const b = BOOKS[i], bp = bookPct(i); h += `<button class="book-prog" data-act="book" data-i="${i}"><span class="nm">${esc(b.name)}</span>${bar(bp, bp >= 100 ? 'ok' : '')}<span class="pc">${bp >= 100 ? ic('check', 'xs').replace('class="ic', 'style="display:inline;color:var(--ok)" class="ic') : fmtPct(bp)}</span></button>`; }
    h += '</div></div>';
  });
  return h + '<p class="small muted center mt16">Percentuais pelo número de versículos lidos.</p>';
}
function bookSheetHTML(i) {
  const b = BOOKS[i], chs = chsOfBook(i), all = chs.every(isRead), sts = STORIES.filter((s) => s.r.b.i === i);
  const today = new Set(todayChs());
  return sheetHead(b.name, `${groupOf(i)} · ${b.vv.length} capítulos`) + `<div class="sheet-body">
    ${progRow('Lido', bookPct(i), `${bookRead(i)}/${b.vv.length} cap.`)}
    <div class="ch-grid" style="padding:16px 0 4px">${chs.map((ci, k) => `<button class="${isRead(ci) ? 'read' : ''} ${today.has(ci) ? 'plan' : ''}" data-act="pk-ch" data-ci="${ci}">${k + 1}</button>`).join('')}</div>
    <div class="btn-row mt12"><button class="btn primary" data-act="pk-ch" data-ci="${chs.find((ci) => !isRead(ci)) ?? chs[0]}">${ic('book', 'sm')} ${bookRead(i) && !all ? 'Continuar' : 'Ler'}</button><button class="btn tonal" data-act="book-listen" data-i="${i}">${ic('headphones', 'sm')} Ouvir</button></div>
    <button class="btn block line mt12" data-act="mark-chs" data-chs="${chs.join(',')}">${all ? 'Desmarcar o livro' : `${ic('check', 'sm')} Marcar o livro inteiro como lido`}</button>
    ${sts.length ? `<div class="opt-label">Histórias em ${esc(b.name)}</div><div class="card tight"><div class="list">${sts.map(storyRow).join('')}</div></div>` : ''}
  </div>`;
}
function storyRow(s) {
  const n = storyRead(s), tot = s.r.chs.length, done = n === tot;
  return `<button class="row" data-act="story" data-i="${s.i}"><span class="row-ic ${done ? 'ok' : ''}">${done ? ic('check') : ic('scroll')}</span><span class="row-main"><span class="row-title">${esc(s.title)}</span><span class="row-sub">${esc(s.r.label)}${!done && n ? ` · ${n}/${tot} cap.` : ''}</span></span><span class="row-end">${ic('right', 'sm')}</span></button>`;
}
function storyListHTML() {
  const q = norm(SF.q); let h = '';
  Object.entries(ERAS).forEach(([k, name]) => {
    if (SF.era !== 'all' && SF.era !== k) return;
    const all = STORIES.filter((s) => s.era === k), list = all.filter((s) => !q || norm(s.title + ' ' + s.r.label).includes(q));
    if (!list.length) return;
    h += `<div class="section"><div class="section-hd"><h2>${name}</h2><span class="small muted num">${all.filter(storyDone).length}/${all.length}</span></div><div class="card tight"><div class="list">${list.map(storyRow).join('')}</div></div></div>`;
  });
  return h || emptyState('search', 'Nenhuma história encontrada', '');
}
function planStoriesHTML() {
  const done = STORIES.filter(storyDone).length;
  return `<div class="section"><div class="card">${progRow('<b>Histórias lidas</b>', done / STORIES.length * 100, `${done} de ${STORIES.length}`)}<p class="small muted mt8">Uma história fica concluída quando todos os capítulos dela estão lidos — pelo plano ou aqui.</p></div></div>
    <div class="section"><div class="chips">${[['all', 'Todas'], ...Object.entries(ERAS)].map(([k, v]) => `<button class="chip ${SF.era === k ? 'on' : ''}" data-act="sf-era" data-v="${k}">${v}</button>`).join('')}</div>
    <div class="search mt12">${ic('search', 'sm')}<input type="search" placeholder="Buscar história (ex.: Davi, Jonas, Pentecostes)" value="${esc(SF.q)}" data-input="sf-q"></div></div>
    <div id="s-list">${storyListHTML()}</div>`;
}
function storySheetHTML(i) {
  const s = STORIES[i]; if (!s) return sheetHead('História') + '<div class="sheet-body"></div>';
  const chs = s.r.chs, n = storyRead(s), done = n === chs.length;
  return sheetHead(s.title, ERAS[s.era]) + `<div class="sheet-body">
    <p class="serif" style="font-size:19px;margin:4px 0 16px">${esc(s.r.label)}</p>
    ${progRow('Lido', n / chs.length * 100, `${n}/${chs.length} cap.`)}
    <div class="mt16">${chChips(chs, 'story:' + i)}</div>
    <div class="btn-row mt16"><button class="btn primary" data-act="seq-ch" data-ci="${chs.find((ci) => !isRead(ci)) ?? chs[0]}" data-seq="story:${i}">${ic('book', 'sm')} Ler</button><button class="btn tonal" data-act="story-listen" data-i="${i}">${ic('headphones', 'sm')} Ouvir</button></div>
    <button class="btn block line mt12" data-act="mark-chs" data-chs="${chs.join(',')}">${done ? 'Desmarcar a história' : `${ic('check', 'sm')} Marcar como lida`}</button>
    <p class="small muted mt16">Os capítulos marcados aqui também contam no plano e no progresso dos livros.</p>
  </div>`;
}
/* Ajustes do plano */
const PC = { start: '', days: 90 };
function planCfgHTML() {
  return sheetHead('Plano de leitura') + `<div class="sheet-body">
    <label class="field"><span>Data de início</span><input type="date" value="${PC.start}" data-input="pc-start"></label>
    <div class="field"><span>Duração</span>${durGrid(PC.days, 'pc-days')}</div>
    <label class="field"><span>Ou digite o número de dias</span><input type="number" inputmode="numeric" min="30" max="730" value="${PC.days}" data-input="pc-days-n"></label>
    <p class="small muted">Cerca de ${Math.ceil(CH.length / PC.days)} capítulos por dia. Os capítulos já lidos continuam marcados.</p>
    <button class="btn primary block lg mt16" data-act="pc-save">Gerar o plano de novo</button>
  </div>`;
}
const durGrid = (cur, act) => `<div class="dur-grid">${[[90, '3 meses'], [180, '6 meses'], [365, '1 ano'], [730, '2 anos']].map(([d, l]) => `<button class="${cur === d ? 'on' : ''}" data-act="${act}" data-v="${d}">${d}<small>${l}</small></button>`).join('')}</div>`;
INPUTS['pc-start'] = (el) => { PC.start = el.value; };
INPUTS['pc-days-n'] = (el) => { PC.days = clamp(+el.value || 90, 30, 730); };
INPUTS['sf-q'] = (el) => { SF.q = el.value; const l = $('#s-list'); if (l) l.innerHTML = storyListHTML(); };
Object.assign(A, {
  'plan-seg'(el) { PLAN_SEG = el.dataset.v; renderMain(); window.scrollTo(0, 0); if (PLAN_SEG === 'dias') { const t = $('#day-today'); if (t) window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + window.scrollY - 160)); } },
  'day-open'(el) { const i = +el.dataset.day; openSheet({ id: 'day', render: () => daySheetHTML(i) }); },
  'day-mark'(el) {
    const chs = S.plan.days[+el.dataset.day] || []; const all = chs.every(isRead);
    chs.forEach((ci) => markRead(ci, !all)); if (!all) toast('Dia marcado como lido.', 'check');
    refresh();
  },
  book(el) { const i = +el.dataset.i; openSheet({ id: 'book', render: () => bookSheetHTML(i) }); },
  'book-listen'(el) { const i = +el.dataset.i; const chs = chsOfBook(i); const start = chs.find((ci) => !isRead(ci)) ?? chs[0]; nrPlayChapters([start], {}); },
  story(el) { const i = +el.dataset.i; openSheet({ id: 'story', render: () => storySheetHTML(i) }); },
  'story-listen'(el) { const s = STORIES[+el.dataset.i]; if (s) nrPlayChapters(s.r.chs, { label: s.title }); },
  'sf-era'(el) { SF.era = el.dataset.v; renderMain({ keepScroll: true }); },
  'mark-chs'(el) {
    const chs = el.dataset.chs.split(',').map(Number); const all = chs.every(isRead);
    chs.forEach((ci) => markRead(ci, !all)); if (!all) toast('Marcado como lido.', 'check');
    refresh();
  },
  'plan-cfg'() { PC.start = S.settings.start; PC.days = S.settings.days; openSheet({ id: 'plan-cfg', render: planCfgHTML }); },
  'pc-days'(el) { PC.days = +el.dataset.v; renderSheetById('plan-cfg'); },
  async 'pc-save'() {
    if (!PC.start) { toast('Escolha a data de início.', 'info'); return; }
    if (!(await ask({ title: 'Gerar o plano de novo?', text: `${PC.days} dias a partir de ${fmtLong(PC.start)}. Os capítulos já lidos continuam marcados.`, ok: 'Gerar plano' }))) return;
    S.settings.start = PC.start; S.settings.days = PC.days; S.plan = buildPlan(PC.start, PC.days); save();
    closeSheet(); toast('Plano gerado de novo.', 'calendar'); refresh();
  },
});
VIEWS.plano = renderPlan;
MOUNTS.plano = (o) => { if (o.anim && PLAN_SEG === 'dias') { const t = $('#day-today'); if (t) requestAnimationFrame(() => window.scrollTo(0, Math.max(0, t.getBoundingClientRect().top + window.scrollY - 160))); } };

;
/* js/44-ui-memo.js */
'use strict';
/* ================= Memorizar ================= */
let MEMO_SEG = 'trechos';
const PF = { theme: 'all', status: 'all', q: '' };
let AG_N = 14;
const DP = { theme: 'all', q: '', d: '' };
let PS_VIEW = null, PS_WEEK = null;

function listenPassage(p) {
  if (p.src === 'custom' || !BIBLE.ready) nrPlayTexts([{ text: p.text }], { label: fullRef(p.ref) });
  else nrPlayRef(p.ref);
}
const dropTrainers = (id) => { delete TR['st-' + id]; delete TR['rv-' + id]; };
function refDisplay(p) {
  if (p.src === 'custom' || !BIBLE.ready) return esc(p.text);
  const vs = refVerses(p.ref);
  return vs.length ? vs.map((x) => `<sup>${x.v}</sup>${fmtVerse(x.t)}`).join(' ') : esc(p.text);
}
function passageItem(p, i, canOrder) {
  const s = statusOf(p);
  return `<div class="p-row">${i != null ? `<span class="idx">${i + 1}</span>` : ''}
    <button class="row-main" data-act="study" data-id="${p.id}" style="text-align:left">
      <span class="row-title"><span class="status-dot ${s}"></span>${esc(fullRef(p.ref))} <span class="tag">· ${THEMES[p.theme] || ''}</span></span>
      <span class="row-snip clamp2">${fmtVerse(passageText(p))}</span>
      <span class="row-sub small">${esc(statusLabel(p))}</span>
    </button>
    ${canOrder ? `<div class="ord"><button data-act="p-up" data-id="${p.id}" aria-label="Subir">${ic('up', 'sm')}</button><button data-act="p-down" data-id="${p.id}" aria-label="Descer">${ic('down', 'sm')}</button></div>` : ''}</div>`;
}
function passageMatches(p) {
  if (PF.theme !== 'all' && p.theme !== PF.theme) return false;
  if (PF.status !== 'all' && statusOf(p) !== PF.status) return false;
  if (PF.q) { const q = norm(PF.q); if (!norm(p.ref + ' ' + fullRef(p.ref) + ' ' + passageText(p)).includes(q)) return false; }
  return true;
}
function passageListHTML() {
  const canOrder = PF.theme === 'all' && PF.status === 'all' && !PF.q;
  const rows = S.passages.map((p, i) => (passageMatches(p) ? passageItem(p, i, canOrder) : '')).join('');
  return rows || emptyState('search', 'Nenhum trecho encontrado', 'Mude o filtro ou a busca.');
}
function renderMemo() {
  const learned = S.passages.filter((p) => p.learnedOn).length;
  let h = pageHead('Memorizar', `${learned} de ${S.passages.length} trechos decorados`, MEMO_SEG === 'trechos' ? `<button class="btn primary sm" data-act="p-new">${ic('plus', 'sm')} Novo</button>` : '');
  h += seg([['trechos', 'Trechos'], ['salmo', 'Salmo'], ['agenda', 'Agenda']], MEMO_SEG, 'memo-seg');
  if (MEMO_SEG === 'salmo') return h + psalmHTML();
  if (MEMO_SEG === 'agenda') return h + agendaHTML();
  const t = todayStr(), due = dueList(t), nw = todaysNew(t);
  if (due.length) {
    h += `<section class="card section" style="background:var(--accent-soft);border-color:transparent"><div class="hstack"><span class="row-ic accent" style="background:var(--elev)">${ic('repeat')}</span><div class="grow"><div class="title-md">${plural(due.length, 'revisão', 'revisões')} para hoje</div><div class="sub">${esc(due.slice(0, 3).map((p) => fullRef(p.ref)).join(' · '))}${due.length > 3 ? '…' : ''}</div></div></div>
      <button class="btn primary block mt16" data-act="start-review">${ic('play', 'sm')} Revisar agora</button></section>`;
  }
  h += `<div class="section"><div class="section-hd"><h2>Trechos de hoje</h2><button class="link" data-act="day-pick" data-d="${t}">Escolher</button></div>
    <div class="card tight" style="padding:2px 12px">${nw.length ? nw.map((p) => passageItem(p)).join('') : emptyState('trophy', 'Lista inteira decorada!', 'Adicione novos trechos com o botão Novo.')}</div></div>`;
  const counts = {}; S.passages.forEach((p) => { counts[p.theme] = (counts[p.theme] || 0) + 1; });
  h += `<div class="section"><div class="section-hd"><h2>Todos os trechos</h2></div>
    <div class="chips">${[['all', 'Todos', S.passages.length], ...Object.entries(THEMES).map(([k, v]) => [k, v, counts[k] || 0])].map(([k, v, n]) => `<button class="chip ${PF.theme === k ? 'on' : ''}" data-act="pf-theme" data-v="${k}">${v} <span class="n">${n}</span></button>`).join('')}</div>
    <div class="hstack mt12"><div class="search grow">${ic('search', 'sm')}<input type="search" placeholder="Buscar referência ou palavra" value="${esc(PF.q)}" data-input="pf-q"></div>
    <select data-change="pf-status" style="width:auto;flex:0 0 auto" aria-label="Filtrar por estado">${[['all', 'Todos'], ['new', 'Novos'], ['learning', 'Aprendendo'], ['review', 'Em revisão'], ['mastered', 'Dominados']].map(([k, v]) => `<option value="${k}" ${PF.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <p class="small muted mt12">A ordem da lista define os próximos trechos de cada dia.</p>
    <div class="card tight mt12" style="padding:2px 8px 2px 4px" id="p-list">${passageListHTML()}</div></div>`;
  return h;
}

/* ---------- Estudo de um trecho ---------- */
function openStudy(id) { openSheet({ id: 'study', render: () => studyHTML(id) }); }
function studyHTML(id) {
  const p = byId(id); if (!p) return sheetHead('Trecho') + `<div class="sheet-body">${emptyState('info', 'Trecho não encontrado', '')}</div>`;
  const text = passageText(p);
  const tr = getTrainer('st-' + p.id, text, { reads: p.reads || 0, onRead: (n) => { p.reads = n; save(); }, onScore: (sc) => { p.best = Math.max(p.best || 0, sc); save(); }, listen: () => listenPassage(p), display: refDisplay(p) });
  const s = statusOf(p), sd = scheduledDateOf(p.id);
  return sheetHead(fullRef(p.ref), THEMES[p.theme] || '', `<button class="iconbtn" data-act="p-edit" data-id="${p.id}" aria-label="Editar trecho">${ic('edit')}</button>`) + `<div class="sheet-body">
    <div class="hstack wrap mb12"><span class="pill ${s === 'mastered' ? 'ok' : s === 'new' ? '' : 'accent'}"><span class="status-dot ${s}" style="margin:0"></span>${esc(statusLabel(p))}</span><span class="pill">${p.src === 'custom' ? 'Texto próprio' : 'ARA'}</span></div>
    <div class="card">${trainerBox(tr)}</div>
    ${s === 'new' || s === 'learning' ? `<button class="btn primary block lg mt16" data-act="learn" data-id="${p.id}">${ic('check', 'sm')} Já sei de cor</button>
      <p class="small muted center mt8">Depois ele volta para revisão em 1, 3, 7, 14, 30 e 60 dias.</p>
      <div class="card mt16"><div class="title-sm mb8">${ic('calendar', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-3px;margin-right:6px" class="ic')}Agendar para um dia</div>
      <p class="small muted mb12">${sd ? `Agendado para <b>${esc(cap1(fmtWeekday(sd)))}</b>.` : 'Sem data: entra pela ordem da lista.'}</p>
      <div class="hstack"><input type="date" id="sch-date" min="${todayStr()}" value="${sd || addDays(todayStr(), 1)}" style="flex:1"><button class="btn primary" data-act="sch-set" data-id="${p.id}">Agendar</button></div>
      ${sd ? `<button class="btn ghost block mt8" data-act="sch-clear" data-id="${p.id}">Tirar a data</button>` : ''}</div>`
    : `<div class="note ok mt16">Decorado em ${fmtShort(p.learnedOn)} · ${plural(p.reviews || 0, 'revisão', 'revisões')} · próxima: ${fmtShort(p.due)}</div>`}
    ${reflectHTML('p', p.id, fullRef(p.ref))}
  </div>`;
}
function reflectHTML(kind, key, label) {
  const list = S.reflections.filter((r) => r.kind === kind && r.key === key).sort((a, b) => (a.date < b.date ? 1 : -1));
  return `<div class="card mt16"><div class="title-sm mb8">${ic('pen', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-3px;margin-right:6px" class="ic')}O que Deus está me ensinando com isso?</div>
    <textarea id="rf-text" rows="3" placeholder="Escreva uma reflexão curta…"></textarea>
    <button class="btn tonal block mt12" data-act="rf-save" data-kind="${kind}" data-key="${esc(key)}" data-label="${esc(label)}">Salvar no diário</button>
    ${list.length ? `<div class="mt12">${list.map((r) => `<div class="refl"><div class="between"><span class="small muted">${fmtLong(r.date)}</span><button class="link muted small" data-act="rf-del" data-id="${r.id}">apagar</button></div><p>${esc(r.text)}</p></div>`).join('')}</div>` : ''}</div>`;
}

/* ---------- Revisão ---------- */
let RV = null;
function startReview() {
  const list = dueList(); if (!list.length) { toast('Nenhuma revisão pendente hoje.', 'check'); return; }
  RV = { ids: list.map((p) => p.id), i: 0, res: [] };
  openSheet({ id: 'review', full: true, render: reviewHTML });
}
function reviewHTML() {
  if (RV.i >= RV.ids.length) {
    const ok = RV.res.filter((r) => r > 0).length, pct = RV.res.length ? Math.round(ok / RV.res.length * 100) : 0;
    return sheetHead('Revisão concluída') + `<div class="sheet-body"><div class="vstack" style="align-items:center;text-align:center;padding:30px 0 10px">
      ${ring(pct, 120, 10, `${pct}%`, 'acerto', pct >= 70 ? 'ok' : '')}
      <div class="title-lg mt16">Muito bem!</div><p class="lead">Você revisou ${plural(RV.res.length, 'trecho')}. Os que errou voltam amanhã.</p></div>
      <button class="btn primary block lg mt16" data-act="close">Continuar</button></div>`;
  }
  const p = byId(RV.ids[RV.i]); if (!p) { RV.i++; return reviewHTML(); }
  const tr = getTrainer('rv-' + p.id, passageText(p), {
    modes: ['type', 'init', 'gaps', 'read'], mode: 'type', learn: false, labels: { read: 'Ver texto' }, display: refDisplay(p), listen: () => listenPassage(p),
    onScore: (sc) => { p.best = Math.max(p.best || 0, sc); save(); },
  });
  return sheetHead(`Revisão ${RV.i + 1} de ${RV.ids.length}`, 'Recite de memória') + `<div class="sheet-body">
    ${bar(RV.i / RV.ids.length * 100, 'thin')}
    <div class="eyebrow mt16">${THEMES[p.theme] || ''}</div><div class="ref-big">${esc(fullRef(p.ref))}</div>
    <p class="small muted mb16">Recite em voz alta ou digitando. Use as dicas se precisar, confira em “Ver texto” e avalie com sinceridade.</p>
    <div class="card">${trainerBox(tr)}</div>
    <div class="opt-label">Como foi?</div>
    <div class="rate">${[0, 1, 2, 3].map((r) => `<button class="r${r}" data-act="rate" data-r="${r}">${RLABEL[r]}<small>${fmtInt(nextInt(p, r).d)}</small></button>`).join('')}</div>
  </div>`;
}

/* ---------- Editor de trecho ---------- */
function openEditor(id) { openSheet({ id: 'edit', render: () => editHTML(id) }); }
function editHTML(id) {
  const p = id ? byId(id) : null;
  const firstPending = S.passages.findIndex((x) => !x.learnedOn && !todaysNew().includes(x));
  const pos = p ? S.passages.indexOf(p) + 1 : (firstPending < 0 ? S.passages.length + 1 : firstPending + 1);
  return sheetHead(p ? 'Editar trecho' : 'Novo trecho') + `<div class="sheet-body">
    <label class="field"><span>Referência</span><input type="text" id="ed-ref" value="${esc(p ? p.ref : '')}" placeholder="Ex.: Pv 3:5-6 ou Romanos 8:28" autocomplete="off" autocorrect="off"></label>
    <label class="field"><span>Tema</span><select id="ed-theme">${Object.entries(THEMES).map(([k, v]) => `<option value="${k}" ${(p ? p.theme : 's') === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label class="field"><span>Texto</span><textarea id="ed-text" rows="5" placeholder="Deixe em branco para usar o texto da ARA">${esc(p && p.src === 'custom' ? p.text : '')}</textarea><small>Em branco, o texto vem automaticamente da Almeida Revista e Atualizada.</small></label>
    <label class="field"><span>Posição na lista (1 a ${S.passages.length + (p ? 0 : 1)})</span><input id="ed-pos" type="number" inputmode="numeric" min="1" value="${pos}"></label>
    <button class="btn primary block lg" data-act="ed-save" data-id="${p ? p.id : ''}">Salvar</button>
    ${p ? `<button class="btn line block mt12" data-act="ed-reset" data-id="${p.id}">Recomeçar o progresso deste trecho</button><button class="btn danger block mt12" data-act="ed-del" data-id="${p.id}">${ic('trash', 'sm')} Excluir trecho</button>` : ''}
  </div>`;
}

/* ---------- Salmo da semana ---------- */
function psDisplay(units) { return units.map((u) => `<sup>${esc(u.lab)}</sup>${fmtVerse(u.t)}`).join(' '); }
function psalmHTML() {
  const wi = weekInfo();
  let h = `<div class="section"><div class="eyebrow">Semana de ${fmtShort(wi.mon)} a ${fmtShort(addDays(wi.mon, 6))}</div><div class="title-lg mt4">${wi.q ? esc(qLabel(wi.q)) : 'Salmo da semana'}</div></div>`;
  if (!wi.q) return h + `<div class="card section"><p>${wi.rec ? 'O Salmo desta semana não está disponível.' : 'Todos os Salmos ativos da fila já foram estudados. Ative outro Salmo na fila abaixo.'}</p></div>` + queueHTML(wi);
  const { rec, q, parts, d } = wi;
  if (PS_WEEK !== wi.mon + q.id) { PS_WEEK = wi.mon + q.id; PS_VIEW = null; }
  if (PS_VIEW == null || PS_VIEW >= parts.length) PS_VIEW = wi.todayPart != null ? wi.todayPart : parts.length - 1;
  h += `<div class="week section">${SEMC.map((nm, i) => { const has = i < parts.length; return `<button class="${i === d ? 'today' : ''} ${has && i === PS_VIEW ? 'sel' : ''} ${rec.parts[i] ? 'done' : ''}" ${has ? `data-act="ps-view" data-i="${i}"` : 'disabled'}>${nm}<span class="d">${rec.parts[i] ? ic('check', 'xs') : has ? i + 1 : i === 6 ? ic('trophy', 'xs') : '·'}</span></button>`; }).join('')}</div>`;
  const pv = parts[PS_VIEW];
  const tr = getTrainer(`ps-${q.id}-${PS_VIEW}`, pv.text, { display: psDisplay(pv.units), listen: () => nrPlayRef(`Sl ${q.n}:${pv.v1}-${pv.v2}`, { label: `Salmo ${q.n} · ${pv.label}` }) });
  h += `<div class="card section"><div class="card-hd"><div class="title-md">${PS_VIEW === wi.todayPart ? 'Parte de hoje' : 'Parte'} ${PS_VIEW + 1} de ${parts.length}</div><span class="pill accent">${esc(pv.label)}</span></div>${trainerBox(tr)}
    <button class="btn ${rec.parts[PS_VIEW] ? 'ok' : 'primary'} block mt16" data-act="ps-done" data-i="${PS_VIEW}">${rec.parts[PS_VIEW] ? `${ic('check', 'sm')} Parte concluída` : `Concluí a parte ${PS_VIEW + 1}`}</button></div>`;
  if (wi.todayPart == null) h += `<div class="note section">Hoje não há parte nova: revise o Salmo inteiro e marque o dia.<button class="btn ${rec.parts[d] ? 'ok' : 'primary'} block mt12" data-act="ps-done" data-i="${d}">${rec.parts[d] ? `${ic('check', 'sm')} Revisão feita` : 'Marcar a revisão de hoje'}</button></div>`;
  const upto = Math.max(PS_VIEW, wi.todayPart != null ? wi.todayPart : parts.length - 1);
  if (upto > 0) {
    const cum = parts.slice(0, upto + 1);
    const ct = getTrainer(`psc-${q.id}-${upto}`, cum.map((x) => x.text).join(' '), { modes: ['init', 'gaps', 'type', 'read'], mode: 'init', learn: false, labels: { read: 'Ver texto' }, display: psDisplay(cum.flatMap((x) => x.units)) });
    h += `<div class="card section"><div class="title-md">Revisão acumulada</div><p class="sub mt4 mb16">Partes 1 a ${upto + 1} — recite tudo o que já aprendeu nesta semana.</p>${trainerBox(ct)}</div>`;
  }
  const full = psalmVerses(q);
  const tt = getTrainer(`pst-${q.id}`, full.map((x) => x.t).join(' '), {
    modes: ['type', 'gaps'], mode: 'type', level: 4, learn: false, labels: { type: 'Digitar tudo' },
    onScore: (sc) => { const best = Math.max(rec.test ? rec.test.best : 0, sc); rec.test = { best, date: todayStr() }; if (best >= 80 && !q.doneOn) { q.doneOn = todayStr(); toast('Salmo decorado!', 'music'); } refresh(); },
  });
  const testBody = `<p class="sub mb16">Recite o Salmo inteiro digitando (ou use as lacunas). Com 80% ou mais, ele conta como decorado.</p>${rec.test ? `<p class="mb12"><b>Melhor nota: ${rec.test.best}%</b>${q.doneOn ? ' · decorado' : ''}</p>` : ''}${trainerBox(tt)}
    ${toggleRowChange('ps-repeat', 'Repetir este Salmo na próxima semana', rec.repeat)}`;
  h += d === 6 ? `<div class="card section"><div class="title-md mb12">${ic('trophy', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-3px;margin-right:6px" class="ic')}Teste final de domingo</div>${testBody}</div>`
    : `<div class="card section"><details class="disc" ${openAttr('pstest')}><summary>${ic('trophy', 'sm')}<span>Teste final <span class="small muted">(no domingo — pode treinar antes)</span></span>${ic('right', 'sm chev')}</summary><div class="disc-body">${testBody}</div></details></div>`;
  h += `<div class="card section"><details class="disc" ${openAttr('psfull')}><summary>${ic('book', 'sm')}<span>Ler ${esc(qLabel(q))} completo</span>${ic('right', 'sm chev')}</summary><div class="disc-body"><div class="scripture sm">${full.map((x) => `<sup>${x.v}</sup>${fmtVerse(x.t)}`).join(' ')}</div>
    <div class="btn-row mt16"><button class="btn tonal" data-act="ps-listen" data-n="${q.n}" data-a="${q.from}" data-z="${q.to}">${ic('headphones', 'sm')} Ouvir</button><button class="btn line" data-act="pk-ch" data-ci="${psCi(q.n)}">${ic('book', 'sm')} Abrir no leitor</button></div></div></details></div>`;
  h += reflectHTML('s', 'ps' + q.n, `Salmo ${q.n}`);
  return h + queueHTML(wi);
}
const toggleRowChange = (change, title, on) => `<label class="toggle-row mt8" style="padding:8px 0"><span class="row-main"><span class="row-title" style="font-weight:560">${esc(title)}</span></span><span class="switch"><input type="checkbox" data-change="${change}" ${on ? 'checked' : ''}><i></i></span></label>`;
function queueHTML(wi) {
  const opts = S.psalmQueue.filter((q) => hasText(q));
  return `<div class="card section"><details class="disc" ${openAttr('psq')}><summary>${ic('list', 'sm')}<span>Ordem dos Salmos <span class="small muted">· ${plural(psalmsDoneCount(), 'decorado')}</span></span>${ic('right', 'sm chev')}</summary><div class="disc-body">
    ${wi.rec ? `<label class="field"><span>Trocar o Salmo desta semana</span><select data-change="ps-assign">${opts.map((q) => `<option value="${q.id}" ${q.id === wi.rec.qid ? 'selected' : ''}>${esc(qLabel(q))}${q.doneOn ? ' ✓' : ''}</option>`).join('')}</select></label>` : ''}
    <p class="small muted mb8">Toda segunda-feira entra o próximo Salmo ativo ainda não estudado. Os longos ficam divididos em semanas.</p>
    ${S.psalmQueue.map((q, i) => `<div class="p-row" style="align-items:center"><span class="idx">${i + 1}</span><button class="row-main" data-act="q-edit" data-id="${q.id}" style="text-align:left"><span class="row-title">${esc(qLabel(q))}</span><span class="row-sub">${q.doneOn ? 'decorado' : q.active ? 'ativo' : 'opcional (inativo)'}</span></button>
      <span class="switch" style="transform:scale(.85)"><input type="checkbox" data-change="q-active" data-id="${q.id}" ${q.active ? 'checked' : ''} aria-label="Ativo"><i></i></span>
      <div class="ord"><button data-act="q-up" data-id="${q.id}" aria-label="Subir">${ic('up', 'sm')}</button><button data-act="q-down" data-id="${q.id}" aria-label="Descer">${ic('down', 'sm')}</button></div></div>`).join('')}
    <button class="btn line block mt12" data-act="q-edit" data-id="">${ic('plus', 'sm')} Adicionar Salmo</button></div></details></div>`;
}
function qEditHTML(id) {
  const q = id ? S.psalmQueue.find((x) => x.id === id) : null;
  const n = q ? q.n : 1, from = q ? q.from : 1, to = q ? q.to : psCount(n);
  return sheetHead(q ? qLabel(q) : 'Adicionar Salmo') + `<div class="sheet-body">
    <div class="hstack"><label class="field grow"><span>Salmo</span><input id="qe-n" type="number" inputmode="numeric" min="1" max="150" value="${n}"></label>
    <label class="field grow"><span>Do versículo</span><input id="qe-from" type="number" inputmode="numeric" min="1" value="${from}"></label>
    <label class="field grow"><span>Até</span><input id="qe-to" type="number" inputmode="numeric" min="1" value="${to}"></label></div>
    <p class="small muted mb16">O texto vem da Almeida Revista e Atualizada. Deixe “até” maior que o último versículo para pegar o Salmo inteiro.</p>
    <label class="toggle-row" style="padding:4px 0 14px"><span class="row-main"><span class="row-title">Ativo na fila</span></span><span class="switch"><input type="checkbox" id="qe-active" ${!q || q.active ? 'checked' : ''}><i></i></span></label>
    <button class="btn primary block lg" data-act="q-save" data-id="${q ? q.id : ''}">Salvar</button>
    ${q ? `<button class="btn line block mt12" data-act="q-undone" data-id="${q.id}">${q.doneOn ? 'Desmarcar “decorado”' : 'Marcar como decorado'}</button><button class="btn danger block mt12" data-act="q-del" data-id="${q.id}">${ic('trash', 'sm')} Remover da fila</button>` : ''}
  </div>`;
}

/* ---------- Agenda ---------- */
const wdName = (d) => cap1(SEM[parseD(d).getDay()]);
function agendaHTML() {
  const t = todayStr();
  return `<p class="small muted section">Toque em “Escolher” para definir os trechos de um dia. Os demais dias seguem a ordem da lista.</p>` + previewDays(AG_N).map(({ d, picked, ps }) => `<div class="card mt12"><div class="card-hd"><div><div class="title-sm">${d === t ? 'Hoje' : d === addDays(t, 1) ? 'Amanhã' : wdName(d)}</div><div class="small muted">${fmtShort(d)}</div></div><div class="hstack"><span class="pill ${picked ? 'accent' : ''}">${picked ? 'escolhido' : 'automático'}</span><button class="btn sm tonal" data-act="day-pick" data-d="${d}">Escolher</button></div></div>
    ${ps.length ? `<div class="vstack" style="gap:6px">${ps.map((p) => `<div class="small">${p.learnedOn ? ic('check', 'xs').replace('class="ic', 'style="display:inline;vertical-align:-2px;color:var(--ok)" class="ic') : '<span class="status-dot"></span>'}<b>${esc(fullRef(p.ref))}</b> <span class="tag">· ${THEMES[p.theme] || ''}</span></div>`).join('')}</div>` : '<p class="small muted">Nenhum trecho.</p>'}</div>`).join('') + `<button class="btn line block mt16" data-act="ag-more">Ver mais 14 dias</button>`;
}
function dpListHTML() {
  const d = DP.d, sch = S.schedule[d] || [], q = norm(DP.q);
  const c = S.passages.filter((p) => !p.learnedOn && !sch.includes(p.id) && (DP.theme === 'all' || p.theme === DP.theme) && (!q || norm(p.ref + ' ' + fullRef(p.ref) + ' ' + passageText(p)).includes(q)));
  const rows = c.slice(0, 60).map((p) => { const od = scheduledDateOf(p.id); return `<div class="p-row" style="align-items:center"><div class="row-main"><span class="row-title">${esc(fullRef(p.ref))} <span class="tag">· ${THEMES[p.theme] || ''}</span></span><span class="row-snip clamp2">${fmtVerse(passageText(p))}</span>${od ? `<span class="small warn">agendado para ${fmtShort(od)} — será movido</span>` : ''}</div><button class="iconbtn tonal" data-act="day-add" data-id="${p.id}" aria-label="Adicionar">${ic('plus')}</button></div>`; }).join('');
  return (rows || emptyState('search', 'Nenhum trecho encontrado', '')) + (c.length > 60 ? `<p class="small muted mt8">Mostrando 60 de ${c.length}. Refine pela busca ou pelos temas.</p>` : '');
}
function dayPickHTML() {
  const d = DP.d, sch = S.schedule[d] || [], picked = sch.map(byId).filter(Boolean), goal = S.settings.dailyNew;
  const pv = sch.length ? [] : ((previewDays(Math.max(1, diffDays(todayStr(), d) + 1)).pop() || { ps: [] }).ps.filter((p) => !p.learnedOn));
  return sheetHead(`${d === todayStr() ? 'Hoje' : wdName(d)}, ${fmtShort(d)}`, 'Trechos do dia') + `<div class="sheet-body">
    <div class="card"><div class="card-hd"><div class="title-md">Escolhidos</div><span class="pill ${picked.length === goal ? 'ok' : ''}">${picked.length} de ${goal}</span></div>
    ${picked.length ? picked.map((p) => `<div class="p-row" style="align-items:center"><div class="row-main"><span class="row-title">${p.learnedOn ? '✓ ' : ''}${esc(fullRef(p.ref))} <span class="tag">· ${THEMES[p.theme] || ''}</span></span><span class="row-snip clamp2">${fmtVerse(passageText(p))}</span></div><button class="iconbtn" data-act="day-rm" data-id="${p.id}" aria-label="Remover">${ic('close', 'sm')}</button></div>`).join('')
      : `<p class="small muted">Nada escolhido: este dia segue a ordem da lista${pv.length ? ` (${esc(pv.map((p) => p.ref).join(', '))})` : ''}.</p>${pv.length ? '<button class="btn sm tonal mt12" data-act="day-copy">Começar a partir destes</button>' : ''}`}
    ${picked.length > goal ? `<p class="small warn mt8">Mais que a meta de ${goal} por dia — tudo bem, o dia só fica mais puxado.</p>` : ''}
    ${sch.length ? '<button class="btn line block mt12" data-act="day-auto">Voltar ao automático</button>' : ''}</div>
    <div class="opt-label">Adicionar trechos</div>
    <div class="chips">${[['all', 'Todos'], ...Object.entries(THEMES)].map(([k, v]) => `<button class="chip ${DP.theme === k ? 'on' : ''}" data-act="dp-theme" data-v="${k}">${v}</button>`).join('')}</div>
    <div class="search mt12">${ic('search', 'sm')}<input type="search" placeholder="Buscar referência ou palavra" value="${esc(DP.q)}" data-input="dp-q"></div>
    <div class="card tight mt12" style="padding:2px 10px" id="dp-list">${dpListHTML()}</div>
  </div>`;
}

INPUTS['pf-q'] = (el) => { PF.q = el.value; const l = $('#p-list'); if (l) l.innerHTML = passageListHTML(); };
INPUTS['dp-q'] = (el) => { DP.q = el.value; const l = $('#dp-list'); if (l) l.innerHTML = dpListHTML(); };
CHANGES['pf-status'] = (el) => { PF.status = el.value; const l = $('#p-list'); if (l) l.innerHTML = passageListHTML(); };
CHANGES['ps-repeat'] = (el) => { const wi = weekInfo(); if (wi.rec) { wi.rec.repeat = el.checked; save(); toast(el.checked ? 'Este Salmo se repete na próxima semana.' : 'Ok, segue a ordem normal.', 'music'); } };
CHANGES['ps-assign'] = (el) => { const wi = weekInfo(); if (wi.rec) { wi.rec.qid = el.value; wi.rec.parts = {}; wi.rec.test = null; PS_VIEW = null; refresh(); } };
CHANGES['q-active'] = (el) => { const q = S.psalmQueue.find((x) => x.id === el.dataset.id); if (q) { q.active = el.checked; save(); refresh(); } };

function qMove(id, d) { const i = S.psalmQueue.findIndex((q) => q.id === id), j = i + d; if (i < 0 || j < 0 || j >= S.psalmQueue.length) return; const [q] = S.psalmQueue.splice(i, 1); S.psalmQueue.splice(j, 0, q); save(); refresh(); }
Object.assign(A, {
  'memo-seg'(el) { MEMO_SEG = el.dataset.v; renderMain(); window.scrollTo(0, 0); },
  'start-review'() { startReview(); },
  study(el) { openStudy(el.dataset.id); },
  'p-new'() { openEditor(''); },
  'p-edit'(el) { openEditor(el.dataset.id); },
  'pf-theme'(el) { PF.theme = el.dataset.v; renderMain({ keepScroll: true }); },
  'p-up'(el) { const p = byId(el.dataset.id), i = S.passages.indexOf(p); if (i > 0) { movePassage(p, i - 1); save(); renderMain({ keepScroll: true }); } },
  'p-down'(el) { const p = byId(el.dataset.id), i = S.passages.indexOf(p); if (i >= 0 && i < S.passages.length - 1) { movePassage(p, i + 1); save(); renderMain({ keepScroll: true }); } },
  learn(el) {
    const p = byId(el.dataset.id); if (!p) return; const t = todayStr();
    p.learnedOn = t; p.stage = 0; p.due = addDays(t, 1); haptic(15);
    toast('Decorado! Primeira revisão amanhã.', 'check'); updateLog(); closeSheet(); refresh();
  },
  rate(el) {
    const r = +el.dataset.r, p = byId(RV.ids[RV.i]);
    if (p) { const nx = nextInt(p, r), t = todayStr(); p.stage = nx.s; p.due = addDays(t, nx.d); p.reviews = (p.reviews || 0) + 1; if (r === 0) p.lapses = (p.lapses || 0) + 1; S.reviewLog.push({ d: t, id: p.id, r }); RV.res.push(r); }
    RV.i++; updateLog(); haptic(8); renderSheetById('review');
    const s = SHEETS.find((x) => x.id === 'review'); if (s) s.el.querySelector('.sheet-body').scrollTop = 0;
    updateTabbar(); if (TAB !== 'biblia') renderMain({ keepScroll: true });
  },
  'sch-set'(el) { const d = $('#sch-date').value; if (!d) { toast('Escolha uma data.', 'info'); return; } if (d < todayStr()) { toast('Escolha hoje ou um dia futuro.', 'info'); return; } schedulePassage(el.dataset.id, d); save(); toast(`Agendado para ${fmtShort(d)}.`, 'calendar'); refresh(); },
  'sch-clear'(el) { schedulePassage(el.dataset.id, null); save(); toast('Data removida.', 'calendar'); refresh(); },
  'rf-save'(el) {
    const ta = el.closest('.card').querySelector('textarea'); const text = ta && ta.value.trim(); if (!text) { toast('Escreva algo primeiro.', 'info'); return; }
    S.reflections.push({ id: uid(), date: todayStr(), ts: Date.now(), kind: el.dataset.kind, key: el.dataset.key, label: el.dataset.label, text });
    ta.value = '';
    save(); toast('Reflexão salva no diário.', 'pen'); refresh();
  },
  async 'rf-del'(el) { if (!(await ask({ title: 'Apagar esta reflexão?', ok: 'Apagar', danger: true }))) return; S.reflections = S.reflections.filter((r) => r.id !== el.dataset.id); save(); refresh(); },
  async 'ed-save'(el) {
    const ref = $('#ed-ref').value.trim(), text = $('#ed-text').value.replace(/\s+/g, ' ').trim(), theme = $('#ed-theme').value, pos = (+$('#ed-pos').value || 1) - 1;
    if (!ref) { toast('Preencha a referência.', 'info'); return; }
    const ok = !!parseRef(ref);
    if (!ok && !text) { toast('Não reconheci a referência. Escreva o texto ou corrija a referência.', 'info'); return; }
    if (!ok && !(await ask({ title: 'Referência não reconhecida', text: 'Salvar mesmo assim, com o texto que você escreveu?', ok: 'Salvar' }))) return;
    let p = el.dataset.id ? byId(el.dataset.id) : null;
    if (!p) { p = newPassage(ref, theme); S.passages.push(p); }
    p.ref = ref; p.theme = theme; p.text = text; p.src = text ? 'custom' : 'ara';
    _ptCache.delete(ref); dropTrainers(p.id);
    movePassage(p, pos); save(); toast('Trecho salvo.', 'check'); updateLog(); closeSheet(); refresh();
  },
  async 'ed-reset'(el) { const p = byId(el.dataset.id); if (!p || !(await ask({ title: 'Recomeçar este trecho?', text: 'O progresso de memorização dele volta ao zero.', ok: 'Recomeçar' }))) return; Object.assign(p, { reads: 0, best: 0, learnedOn: null, stage: 0, due: null, lapses: 0, reviews: 0 }); dropTrainers(p.id); save(); refresh(); },
  async 'ed-del'(el) { if (!(await ask({ title: 'Excluir este trecho?', ok: 'Excluir', danger: true }))) return; S.passages = S.passages.filter((p) => p.id !== el.dataset.id); save(); updateLog(); closeAllSheets(); renderMain({ keepScroll: true }); },
  'ps-view'(el) { PS_VIEW = +el.dataset.i; renderMain({ keepScroll: true }); },
  'ps-done'(el) { const wi = weekInfo(); if (!wi.rec) return; const i = +el.dataset.i; wi.rec.parts[i] = !wi.rec.parts[i]; if (wi.rec.parts[i]) { toast('Parte concluída!', 'check'); haptic(12); } save(); refresh(); },
  'ps-listen'(el) { nrPlayRef(`Sl ${el.dataset.n}:${el.dataset.a}-${el.dataset.z}`); },
  'q-up'(el) { qMove(el.dataset.id, -1); }, 'q-down'(el) { qMove(el.dataset.id, 1); },
  'q-edit'(el) { const id = el.dataset.id; openSheet({ id: 'qedit', render: () => qEditHTML(id) }); },
  'q-save'(el) {
    const n = clamp(+$('#qe-n').value || 1, 1, 150), max = psCount(n);
    const from = clamp(+$('#qe-from').value || 1, 1, max), to = clamp(+$('#qe-to').value || max, from, max);
    let q = el.dataset.id ? S.psalmQueue.find((x) => x.id === el.dataset.id) : null;
    if (q) Object.assign(q, { n, from, to }); else { q = { id: uid(), n, from, to, active: true, doneOn: null }; S.psalmQueue.push(q); }
    q.active = $('#qe-active').checked; save(); toast('Salmo salvo.', 'music'); closeSheet(); refresh();
  },
  async 'q-del'(el) { if (!(await ask({ title: 'Remover este Salmo da fila?', ok: 'Remover', danger: true }))) return; S.psalmQueue = S.psalmQueue.filter((q) => q.id !== el.dataset.id); save(); closeSheet(); refresh(); },
  'q-undone'(el) { const q = S.psalmQueue.find((x) => x.id === el.dataset.id); if (!q) return; q.doneOn = q.doneOn ? null : todayStr(); save(); refresh(); },
  'ag-more'() { AG_N += 14; renderMain({ keepScroll: true }); },
  'day-pick'(el) { Object.assign(DP, { theme: 'all', q: '', d: el.dataset.d }); openSheet({ id: 'daypick', render: dayPickHTML }); },
  'day-add'(el) { schedulePassage(el.dataset.id, DP.d); save(); refresh(); },
  'day-rm'(el) { const a = S.schedule[DP.d] || []; S.schedule[DP.d] = a.filter((x) => x !== el.dataset.id); if (!S.schedule[DP.d].length) delete S.schedule[DP.d]; save(); refresh(); },
  'day-auto'() { delete S.schedule[DP.d]; save(); refresh(); },
  'day-copy'() { const pv = (previewDays(Math.max(1, diffDays(todayStr(), DP.d) + 1)).pop() || { ps: [] }).ps.filter((p) => !p.learnedOn); pv.forEach((p) => schedulePassage(p.id, DP.d)); save(); refresh(); },
  'dp-theme'(el) { DP.theme = el.dataset.v; renderSheetById('daypick'); },
  /* treino */
  't-mode'(el) { const t = trOf(el); if (!t) return; t.mode = el.dataset.m; t.render(); },
  't-read'(el) { const t = trOf(el); if (!t) return; t.reads++; if (t.onRead) t.onRead(t.reads); haptic(8); if (t.reads === 3) toast('Ótimo! Agora tente pelas iniciais.', 'letters'); t.render(); },
  't-listen'(el) { const t = trOf(el); if (t && t.listen) t.listen(); },
  't-tap'(el) { const t = trOf(el); if (!t) return; const i = +el.dataset.i; if (t.mode === 'init') { if (t.revI.has(i)) t.revI.delete(i); else t.revI.add(i); } else t.revG.set(i, Math.min(2, (t.revG.get(i) || 0) + 1)); t.render(); },
  't-level'(el) { const t = trOf(el); if (!t) return; t.level = clamp(t.level + (+el.dataset.d), 1, 6); t.revG.clear(); t.render(); },
  't-shuffle'(el) { const t = trOf(el); if (!t) return; t.seed++; t.revG.clear(); t.render(); },
  't-check'(el) { const t = trOf(el); if (!t) return; const ta = $('#' + t.id + ' textarea'); t.typed = ta ? ta.value : t.typed; if (!t.typed.trim()) { toast('Digite o texto primeiro.', 'keyboard'); return; } t.result = compare(t.text, t.typed); t.render(); if (t.onScore) t.onScore(t.result.score); },
  't-clear'(el) { const t = trOf(el); if (!t) return; t.typed = ''; t.result = null; t.render(); },
});
VIEWS.memorizar = renderMemo;

;
/* js/45-ui-more.js */
'use strict';
/* ================= Mais ================= */
const setRow = (act, icon, title, sub = '', val = '', cls = '', icCls = '') => `<button class="set-row ${cls}" data-act="${act}"><span class="row-ic ${icCls}">${ic(icon)}</span><span class="row-main"><span class="row-title">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span>${val ? `<span class="v">${val}</span>` : ''}${ic('right', 'sm')}</button>`;
function renderMore() {
  const c = statCtx(), pct = rangePct(0, 65);
  const themeName = { auto: 'Automático', light: 'Claro', sepia: 'Sépia', dark: 'Escuro', black: 'Preto' }[S.settings.theme];
  let h = pageHead('Mais');
  h += `<div class="stats mb16"><div class="stat"><b>${c.streak}</b><span>dias seguidos · recorde ${c.best || 0}</span></div><div class="stat"><b>${fmtPct(pct, true)}</b><span>da Bíblia lida</span></div>
    <div class="stat"><b>${c.learned}</b><span>trechos decorados</span></div><div class="stat"><b>${c.psalms}</b><span>Salmos decorados</span></div></div>`;
  h += `<div class="section-hd"><h2>Seu caminho</h2></div><div class="set-group">
    ${setRow('more-stats', 'chart', 'Progresso e conquistas', `${Object.keys(S.ach).length} de ${ACH.length} conquistas`, '', '', 'accent')}
    ${setRow('more-diary', 'pen', 'Diário espiritual', plural(S.reflections.length, 'reflexão', 'reflexões'), '', '', 'accent')}
    ${setRow('more-hl', 'marker', 'Destaques e notas', `${Object.values(S.hl).filter((x) => x.c).length} destaques · ${Object.values(S.hl).filter((x) => x.n).length} notas`, '', '', 'accent')}
  </div>`;
  h += `<div class="section-hd"><h2>Preferências</h2></div><div class="set-group">
    ${setRow('rd-aa', 'aa', 'Texto e aparência', '', themeName)}
    ${setRow('more-narr', 'headphones', 'Narrador', '', NR.ok ? esc(voiceName(nrVoice())) : 'indisponível')}
    ${setRow('plan-cfg', 'calendar', 'Plano de leitura', '', `${S.settings.days} dias`)}
    ${setRow('more-memo', 'cards', 'Memorização', '', `${S.settings.dailyNew} por dia`)}
    ${setRow('more-remind', 'bell', 'Lembrete diário', '', esc(S.settings.reminder || '07:00'))}
  </div>`;
  h += `<div class="section-hd"><h2>Dados</h2></div><div class="set-group">
    ${setRow('export', 'download', 'Fazer backup', 'Salva seu progresso num arquivo')}
    ${setRow('import', 'upload', 'Restaurar backup', 'Também aceita backups do Lâmpada antigo')}
    ${CFG.target === 'site' || IS_IOS ? setRow('more-install', 'phone', 'Instalar no iPhone', IS_STANDALONE() ? 'Instalado neste aparelho' : 'Tela de Início, sem internet') : setRow('more-install', 'phone', 'Usar no iPhone', 'Como instalar o app no celular')}
  </div>`;
  h += `<div class="set-group">${setRow('more-about', 'info', 'Sobre o Lâmpada', `Versão ${esc(String(CFG.version).split('+')[0])}`)}${setRow('reset-all', 'trash', 'Apagar todos os dados', '', '', 'danger')}</div>`;
  return h;
}
/* ---------- Progresso ---------- */
function heatmapHTML() {
  const t = todayStr(); const start = S.plan ? S.plan.start : S.created; const end = S.plan ? planEnd() : addDays(start, 89);
  let from = mondayOf(addDays(t, -7 * 17)); if (from < mondayOf(start)) from = mondayOf(start);
  const logs = Object.keys(S.log).sort(); if (logs[0] && logs[0] < from && logs[0] >= addDays(t, -7 * 26)) from = mondayOf(logs[0]);
  let to = addDays(mondayOf(t), 6 + 7 * 3); if (to > addDays(mondayOf(end > t ? end : t), 6)) to = addDays(mondayOf(end > t ? end : t), 6);
  let cells = SEMC.map((n) => `<i class="lbl">${n[0]}</i>`).join('');
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const l = S.log[d]; let c;
    if (d > t) c = 'fut'; else if (l && l.r && l.n && l.s && l.l) c = 'g'; else if (l && (l.r || l.n || l.s || l.l)) c = 'y'; else if (d < start) c = 'out'; else c = '';
    cells += `<i class="${c} ${d === t ? 'now' : ''}" title="${fmtShort(d)}"></i>`;
  }
  return `<div class="heat-wrap" id="heat"><div class="heat">${cells}</div></div><div class="legend"><span><i style="background:var(--ok)"></i>Tudo cumprido</span><span><i style="background:var(--gold);opacity:.75"></i>Parcial</span><span><i style="background:var(--sunk-2)"></i>Perdido</span></div>`;
}
function statsHTML() {
  const c = statCtx();
  const tiles = [[c.verses, 'versículos decorados'], [c.learned, `trechos de ${S.passages.length}`], [c.psalms, 'Salmos decorados'], [c.chRead, `capítulos de ${CH.length}`],
    [c.acc == null ? '—' : c.acc + '%', `acerto em ${plural(c.rv, 'revisão', 'revisões')}`], [`${c.streak}`, `dias seguidos · recorde ${c.best || 0}`], [STORIES.filter(storyDone).length, `histórias de ${STORIES.length}`], [fmtPct(rangePct(0, 65), true), 'da Bíblia lida']];
  const due7 = [...Array(7)].map((_, i) => { const d = addDays(todayStr(), i); return S.passages.filter((p) => p.learnedOn && (i === 0 ? p.due <= d : p.due === d)).length; });
  const mx = Math.max(1, ...due7);
  return sheetHead('Progresso e conquistas') + `<div class="sheet-body">
    <div class="stats">${tiles.map(([b, s]) => `<div class="stat"><b>${b}</b><span>${s}</span></div>`).join('')}</div>
    <div class="opt-label">Constância</div><div class="card">${heatmapHTML()}</div>
    <div class="opt-label">Revisões nos próximos 7 dias</div>
    <div class="card"><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:120px">${due7.map((n, i) => `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end"><b class="small num">${n}</b><div style="width:100%;max-width:28px;border-radius:6px;background:${i === 0 ? 'var(--accent)' : 'var(--accent-soft-2)'};height:${Math.max(4, n / mx * 70)}px"></div><span class="tiny muted">${i === 0 ? 'hoje' : SEMC[dow(addDays(todayStr(), i))]}</span></div>`).join('')}</div></div>
    <div class="opt-label">Conquistas · ${Object.keys(S.ach).length} de ${ACH.length}</div>
    <div class="ach">${ACH.map(([id, name, icn]) => `<div class="${S.ach[id] ? '' : 'lock'}"><span class="medal">${ic(icn)}</span>${esc(name)}${S.ach[id] ? `<small>${fmtShort(S.ach[id])}</small>` : ''}</div>`).join('')}</div>
  </div>`;
}
/* ---------- Diário ---------- */
let DQ = '';
function diaryListHTML() {
  const q = norm(DQ);
  const list = S.reflections.filter((r) => !q || norm(r.label + ' ' + r.text).includes(q)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (a.ts || 0) < (b.ts || 0) ? 1 : -1));
  if (!list.length) return emptyState('pen', S.reflections.length ? 'Nada encontrado' : 'Seu diário está vazio', S.reflections.length ? '' : 'Ao estudar um trecho ou Salmo, escreva o que Deus está lhe ensinando.');
  const by = {}; list.forEach((r) => { (by[r.date] = by[r.date] || []).push(r); });
  return Object.entries(by).map(([d, rs]) => `<div class="diary-day"><h3>${esc(cap1(fmtWeekday(d)))}</h3><div class="card" style="padding:4px 16px">${rs.map((r) => `<div class="refl"><div class="between"><b class="small accent">${esc(r.label)}</b><span class="hstack" style="gap:2px"><button class="iconbtn sm" data-act="rf-edit" data-id="${r.id}" aria-label="Editar">${ic('edit', 'sm')}</button><button class="iconbtn sm" data-act="rf-del" data-id="${r.id}" aria-label="Apagar">${ic('trash', 'sm')}</button></span></div><p>${esc(r.text)}</p></div>`).join('')}</div></div>`).join('');
}
function diaryHTML() {
  return sheetHead('Diário espiritual', plural(S.reflections.length, 'reflexão', 'reflexões')) + `<div class="sheet-body">
    <div class="search">${ic('search', 'sm')}<input type="search" placeholder="Buscar nas reflexões" value="${esc(DQ)}" data-input="dq"></div>
    <button class="btn tonal block mt12" data-act="rf-new">${ic('plus', 'sm')} Nova reflexão</button>
    <div id="d-list">${diaryListHTML()}</div></div>`;
}
INPUTS.dq = (el) => { DQ = el.value; const l = $('#d-list'); if (l) l.innerHTML = diaryListHTML(); };
/* ---------- Destaques e notas ---------- */
let HF = 'all';
function hlListHTML() {
  const all = Object.entries(S.hl);
  const keys = all.filter(([, h]) => (HF === 'all' ? true : HF === 'note' ? !!h.n : h.c === HF)).map(([k]) => k)
    .sort((a, b) => { const [ca, va] = a.split(':').map(Number), [cb, vb] = b.split(':').map(Number); return ca - cb || va - vb; });
  if (!keys.length) return emptyState('marker', all.length ? 'Nada com este filtro' : 'Nenhum destaque ainda', all.length ? '' : 'No leitor, toque nos versículos para destacar com cores ou escrever notas.');
  const by = new Map(); keys.forEach((k) => { const ci = +k.split(':')[0]; if (!by.has(ci)) by.set(ci, []); by.get(ci).push(k); });
  let h = '';
  by.forEach((ks, ci) => {
    h += `<div class="opt-label">${esc(chLabel(ci))}</div><div class="card" style="padding:2px 14px">${ks.map((k) => { const x = S.hl[k], v = +k.split(':')[1];
      return `<button class="hl-item" data-act="hl-open" data-ci="${ci}" data-v="${v}"><span class="bar-c ${x.c ? 'hl-' + x.c : 'none'}"></span><span class="row-main"><span class="small accent" style="font-weight:700">${esc(chLabel(ci))}:${v}</span><span class="row-snip">${fmtVerse(BIBLE.ready ? verseText(ci, v) : (x.t || ''))}</span>${x.n ? `<span class="row-sub mt4" style="white-space:pre-wrap">${ic('note', 'xs').replace('class="ic', 'style="display:inline;vertical-align:-2px" class="ic')} ${esc(x.n)}</span>` : ''}</span></button>`; }).join('')}</div>`;
  });
  return h;
}
function hlHTML() {
  const all = Object.values(S.hl), cnt = (k) => all.filter((h) => h.c === k).length;
  return sheetHead('Destaques e notas') + `<div class="sheet-body">
    <div class="chips">${[['all', 'Todos', all.length], ['note', 'Com nota', all.filter((h) => h.n).length], ...HL_COLORS.map(([k, l]) => [k, l, cnt(k)])].map(([k, l, n]) => `<button class="chip ${HF === k ? 'on' : ''}" data-act="hf" data-v="${k}">${k.length === 1 ? `<span class="sw hl-${k}" style="width:14px;height:14px;border-width:1px"></span>` : ''}${l} <span class="n">${n}</span></button>`).join('')}</div>
    <div id="hl-list">${hlListHTML()}</div></div>`;
}
/* ---------- Narrador (ajustes) ---------- */
function narrCfgHTML() {
  const st = nrSet();
  if (!NR.ok && !NEU.ok) return sheetHead('Narrador') + `<div class="sheet-body">${emptyState('headphones', 'Sem leitura em voz alta', 'Este navegador não oferece vozes. No iPhone, use o Safari.')}</div>`;
  return sheetHead('Narrador') + `<div class="sheet-body">
    ${voiceRowHTML()}${neuPromoHTML()}
    <div class="opt-label">Velocidade</div>
    <div class="rates">${RATES.map((r) => `<button class="${Math.abs((+st.rate || 1) - r) < 0.01 ? 'on' : ''}" data-act="nr-rate" data-r="${r}">${String(r).replace('.', ',')}×</button>`).join('')}</div>
    <div class="set-group mt16">
      ${toggleRow('narr.heading', 'Anunciar o capítulo', 'Diz “João, capítulo 3” antes do texto', st.heading)}
      ${toggleRow('narr.vnums', 'Ler o número dos versículos', '', st.vnums)}
      ${toggleRow('narr.cont', 'Continuar no próximo capítulo', '', st.cont)}
      ${toggleRow('narr.follow', 'Acompanhar no texto', 'Rola o leitor e destaca o versículo lido', st.follow)}
    </div>
    <button class="btn tonal block" data-act="nr-try">${ic('play', 'sm')} Ouvir um exemplo</button>
    <p class="small muted mt16">${gemOn() && gemVoiceOf(st.voice) ? 'Vozes do Google grátis: cada capítulo ouvido fica guardado no aparelho e depois toca sem internet.' : gWanted() ? 'Vozes do Google: cada trecho ouvido fica guardado no aparelho e depois toca sem internet.' : neuWanted() ? 'A voz natural é gerada no próprio aparelho, sem internet.' : esc(voiceNote())} Ao ouvir um capítulo inteiro, ele é marcado como lido.</p>
    ${gemOn() ? `<button class="btn ghost block mt8" data-act="gm-setup">${ic('key', 'sm')} Vozes do Google grátis: chave e cota</button>` : ''}
    ${gOn() ? `<button class="btn ghost block mt8" data-act="g-setup">${ic('key', 'sm')} Google Cloud: chave e cota</button>` : ''}
    ${NEU.installed && !NEU.dl ? `<button class="btn ghost block mt8 bad" data-act="neu-remove">${ic('trash', 'sm')} Remover a voz natural (${neuMB(neuTotal())} MB)</button>` : ''}
  </div>`;
}
INPUTS['g-key'] = gKeyInput;
INPUTS['gm-key'] = gemKeyInput;
/* ---------- Memorização e lembrete ---------- */
function memoCfgHTML() {
  const n = S.settings.dailyNew;
  return sheetHead('Memorização') + `<div class="sheet-body">
    <div class="field"><span>Trechos novos por dia</span><div class="hstack"><button class="iconbtn tonal" data-act="mc-n" data-d="-1" aria-label="Menos">${ic('minus')}</button><b class="title-lg num" style="min-width:44px;text-align:center">${n}</b><button class="iconbtn tonal" data-act="mc-n" data-d="1" aria-label="Mais">${ic('plus')}</button></div></div>
    <p class="small muted">Cada trecho decorado volta para revisão em 1, 3, 7, 14, 30, 60 e 120 dias. Revisões em dia vêm antes dos trechos novos.</p>
    <div class="note mt16">Os textos de memorização seguem a <b>Almeida Revista e Atualizada</b>. Para usar um texto próprio num trecho, edite-o e escreva o texto.</div>
  </div>`;
}
function remindHTML() {
  return sheetHead('Lembrete diário') + `<div class="sheet-body">
    <label class="field"><span>Horário</span><input type="time" value="${esc(S.settings.reminder)}" data-set="reminder"></label>
    <p class="small muted mb16">O jeito mais confiável de ser lembrado no iPhone é um alarme no Calendário. O arquivo abaixo cria um evento diário com alerta nesse horário.</p>
    <button class="btn primary block lg" data-act="ics">${ic('calendar', 'sm')} Adicionar ao Calendário</button>
    ${IS_IOS ? '<p class="small muted mt12">No iPhone: escolha “Salvar em Arquivos”, depois abra o arquivo no app Arquivos e toque em “Adicionar Tudo”.</p>' : ''}
  </div>`;
}
function icsFile() {
  const st = S.settings, [hh, mm] = (/^\d\d:\d\d$/.test(st.reminder || '') ? st.reminder : '07:00').split(':'); const d = (st.start > todayStr() ? st.start : todayStr()).replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lampada//Biblia//PT-BR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', `UID:lampada-${uid()}@local`, `DTSTAMP:${stamp}`, `DTSTART:${d}T${hh}${mm}00`, 'DURATION:PT20M',
    `RRULE:FREQ=DAILY;COUNT=${(S.plan ? S.plan.days.length : st.days) + 30}`, 'SUMMARY:Lâmpada: hora da Palavra', 'DESCRIPTION:Revisões\\, trechos novos\\, Salmo da semana e leitura do dia.',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Hora da Palavra', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
/* ---------- Instalar no iPhone ---------- */
function installHTML() {
  const url = CFG.target === 'site' ? location.origin + location.pathname : '';
  return sheetHead('Instalar no iPhone') + `<div class="sheet-body">
    ${IS_STANDALONE() ? `<div class="note ok mb16">${ic('check', 'sm').replace('class="ic', 'style="display:inline;vertical-align:-3px;margin-right:4px" class="ic')}O Lâmpada já está instalado neste aparelho.</div>` : ''}
    <div class="card">${installSteps()}</div>
    ${url ? `<div class="opt-label">Endereço do app</div><div class="card flat hstack"><span class="grow small" style="word-break:break-all">${esc(url)}</span><button class="btn sm tonal" data-act="copy-url" data-url="${esc(url)}">${ic('copy', 'sm')} Copiar</button></div>`
      : '<p class="small muted mt16">Esta é a versão para o computador. O app do iPhone fica num endereço próprio (veja o arquivo LEIA-ME na pasta do projeto).</p>'}
    <p class="small muted mt16">Na primeira vez, o app pede a sua chave pessoal para liberar o texto da Bíblia. Depois disso, tudo funciona sem internet.</p>
  </div>`;
}
const installSteps = () => `<div class="ios-step"><span class="n">1</span><span>Abra o endereço do app no <b>Safari</b>.</span></div>
  <div class="ios-step"><span class="n">2</span><span>Toque em <b>Compartilhar</b> ${ic('share', 'inline')} na barra do Safari.</span></div>
  <div class="ios-step"><span class="n">3</span><span>Escolha <b>Adicionar à Tela de Início</b> ${ic('addbox', 'inline')} e toque em <b>Adicionar</b>.</span></div>
  <div class="ios-step"><span class="n">4</span><span>Abra o <b>Lâmpada</b> pelo ícone na Tela de Início.</span></div>`;
function aboutHTML() {
  return sheetHead('Sobre') + `<div class="sheet-body"><div class="vstack" style="align-items:center;text-align:center;padding:12px 0 6px">
    <div class="logo" style="width:84px;height:84px;margin-bottom:6px;border-radius:22px;overflow:hidden">${LOGO_SVG}</div>
    <div class="title-lg">Lâmpada</div><p class="muted">Bíblia · plano de leitura · memorização · narrador</p><span class="pill mt8">Versão ${esc(String(CFG.version))}</span></div>
    <div class="card mt16"><div class="list plain">
      <div class="row no-ic"><span class="row-main"><span class="row-title">Texto bíblico</span><span class="row-sub">Almeida Revista e Atualizada, 2ª edição. © Sociedade Bíblica do Brasil, 1993. Incluída apenas para uso pessoal — não distribua este app com o texto.</span></span></div>
      <div class="row no-ic"><span class="row-main"><span class="row-title">Privacidade</span><span class="row-sub">Tudo fica salvo só neste aparelho. Nada é enviado para servidores. Faça backups de vez em quando.</span></span></div>
      <div class="row no-ic"><span class="row-main"><span class="row-title">Narrador</span><span class="row-sub">Usa as vozes do próprio aparelho (no iPhone, as vozes do iOS).</span></span></div>
      <div class="row no-ic"><span class="row-main"><span class="row-title">Fontes</span><span class="row-sub">Literata e Inter (SIL Open Font License).</span></span></div>
    </div></div></div>`;
}
/* ---------- Backup ---------- */
async function restoreFrom(txt) {
  let o;
  try { o = JSON.parse(txt); } catch (e) { toast('Arquivo de backup inválido.', 'info'); return; }
  if (!o || !o.settings || !Array.isArray(o.passages)) { toast('Este arquivo não é um backup do Lâmpada.', 'info'); return; }
  let next;
  try { next = migrate(o); } catch (e) { toast('Este backup está danificado.', 'info'); return; }
  if (!(await ask({ title: 'Restaurar este backup?', text: 'Os dados atuais deste aparelho serão substituídos pelos do arquivo.', ok: 'Restaurar' }))) return;
  S = next; if (!S.settings.setupDone) { S.settings.setupDone = true; if (!S.plan) S.plan = buildPlan(S.settings.start, S.settings.days); }
  save(); applyTheme(); closeAllSheets(); Object.keys(TR).forEach((k) => delete TR[k]);
  RD.ci = S.pos.ci; refresh(); toast('Backup restaurado.', 'check');
}
Object.assign(A, {
  'more-stats'() { openSheet({ id: 'stats', render: statsHTML, onMount: (el) => { const h = el.querySelector('#heat'); if (h) h.scrollLeft = h.scrollWidth; } }); },
  'more-diary'() { openSheet({ id: 'diary', render: diaryHTML }); },
  'more-hl'() { openSheet({ id: 'hl', render: hlHTML }); },
  'more-narr'() { nrLoadVoices(); openSheet({ id: 'narr', render: narrCfgHTML }); },
  'more-memo'() { openSheet({ id: 'memo-cfg', render: memoCfgHTML }); },
  'more-remind'() { openSheet({ id: 'remind', render: remindHTML }); },
  'more-install'() { openSheet({ id: 'install', render: installHTML }); },
  'more-about'() { openSheet({ id: 'about', render: aboutHTML }); },
  'mc-n'(el) { S.settings.dailyNew = clamp(S.settings.dailyNew + (+el.dataset.d), 1, 10); save(); refresh(); },
  hf(el) { HF = el.dataset.v; renderSheetById('hl'); },
  'hl-open'(el) { openReader(+el.dataset.ci, { focusV: +el.dataset.v, flash: true, seq: null }); },
  async 'rf-new'() {
    const t = await askText({ title: 'Nova reflexão', placeholder: 'O que Deus está lhe ensinando hoje?' });
    if (t == null || !t.trim()) return;
    S.reflections.push({ id: uid(), date: todayStr(), ts: Date.now(), kind: 'd', key: todayStr(), label: 'Reflexão livre', text: t.trim() });
    save(); refresh();
  },
  async 'rf-edit'(el) {
    const r = S.reflections.find((x) => x.id === el.dataset.id); if (!r) return;
    const v = await askText({ title: 'Editar reflexão', value: r.text });
    if (v != null && v.trim()) { r.text = v.trim(); save(); refresh(); }
  },
  'nr-try'() { if (!NR.ok && !neuWanted()) return; const v = verseOfDay(); nrPlayRef(v.ref, { label: 'Exemplo' }); },
  async ics() { const f = icsFile(); await shareFile('lampada-lembrete.ics', f, 'text/calendar', 'Lembrete do Lâmpada'); },
  async export() {
    const name = `lampada-backup-${todayStr()}.json`;
    await shareFile(name, JSON.stringify(S, null, 1), 'application/json', 'Backup do Lâmpada');
    S.lastBackup = todayStr(); save();
  },
  async import() { const f = await pickFile('application/json,.json'); if (!f) return; try { await restoreFrom(await readFileText(f)); } catch (e) { console.warn(e); toast('Não foi possível ler o arquivo.', 'info'); } },
  async 'copy-url'(el) { const ok = await copyText(el.dataset.url); toast(ok ? 'Endereço copiado.' : 'Não foi possível copiar.', 'copy'); },
  async 'reset-all'() {
    if (!(await ask({ title: 'Apagar todos os dados?', text: 'Plano, trechos, destaques, notas e diário deste aparelho serão apagados. Faça um backup antes.', ok: 'Continuar', danger: true }))) return;
    if (!(await ask({ title: 'Tem certeza?', text: 'Isso não pode ser desfeito.', ok: 'Apagar tudo', danger: true }))) return;
    nrStop(); localStorage.removeItem(KEY); gForget(); gemForget(); S = defaultState(); save();
    closeAllSheets(); APP_READY = false; ONB.step = 'welcome'; TAB = 'hoje'; renderMain(); applyTheme();
  },
});
VIEWS.mais = renderMore;

;
/* js/46-ui-onboarding.js */
'use strict';
/* ================= Abertura: instalação, chave da Bíblia e plano ================= */
const ONB = { step: 'splash', busy: false, msg: '', err: '', key: '', start: todayStr(), days: 90, daily: 3 };
function onboardingHTML() {
  const logo = `<div class="logo" style="overflow:hidden">${LOGO_SVG}</div>`;
  if (ONB.step === 'splash') return `<div class="onb dark"><div class="inner">${logo}</div></div>`;
  if (ONB.step === 'install') {
    return `<div class="onb dark"><div class="inner">${logo}<h1>Instale o Lâmpada</h1>
      <p class="lead mt8">Coloque o app na Tela de Início do iPhone para usar em tela cheia e sem internet.</p>
      <div class="card">${installSteps()}</div>
      <button class="btn ghost block mt16" style="color:var(--hero-muted)" data-act="onb-skip-install">Continuar no navegador</button></div></div>`;
  }
  if (ONB.step === 'unlock') {
    return `<div class="onb dark"><div class="inner">${logo}<h1>Lâmpada</h1><p class="lead mt8">Bíblia Sagrada · Almeida Revista e Atualizada</p>
      <div class="card"><div class="title-md hstack" style="gap:8px">${ic('key', 'sm')} Liberar a Bíblia neste aparelho</div>
      <p class="sub mt8">Digite a sua chave pessoal. Ela está no arquivo <b>PRIVADO/chave-da-biblia.txt</b>, dentro da pasta do Lâmpada no seu computador.</p>
      <div class="hstack mt16" style="gap:8px"><input type="text" class="key-input grow" placeholder="Sua chave" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go" data-input="onb-key" value="${esc(ONB.key)}" ${ONB.busy ? 'disabled' : ''} aria-label="Chave pessoal">
      <button class="btn tonal" data-act="onb-paste" style="flex:none;height:48px" ${ONB.busy ? 'disabled' : ''}>${ic('copy', 'sm')} Colar</button></div>
      ${ONB.err ? `<p class="small bad mt8">${esc(ONB.err)}</p>` : ''}
      <button class="btn primary block lg mt16" data-act="onb-unlock" id="onb-unlock" ${ONB.busy ? 'disabled' : ''}>${ONB.busy ? `<span class="spinner"></span><span>${esc(ONB.msg)}</span>` : 'Liberar a Bíblia'}</button>
      <p class="small muted mt12">É só na primeira vez. Depois, tudo funciona sem internet.</p></div></div></div>`;
  }
  if (ONB.step === 'welcome') {
    const v = BIBLE.ready ? verseText(psCi(119), 105) : '';
    const feats = [['book', 'A Bíblia completa', 'Almeida Revista e Atualizada, sem precisar de internet'], ['headphones', 'Narrador', 'Ouça qualquer capítulo com a voz do seu aparelho'],
      ['calendar', 'Plano de leitura', 'A Bíblia inteira no ritmo que você escolher'], ['cards', 'Memorização', 'Trechos e Salmos, com revisões no tempo certo']];
    return `<div class="onb dark"><div class="inner">${logo}<h1>Lâmpada</h1>
      ${v ? `<p class="verse">“${fmtVerse(v)}”</p><div class="vref">SALMO 119:105</div>` : ''}
      <div style="width:100%;margin:26px 0 28px">${feats.map(([i, t, s]) => `<div class="feat"><span class="row-ic">${ic(i)}</span><div><b>${t}</b><span>${s}</span></div></div>`).join('')}</div>
      <button class="btn primary block lg" data-act="onb-start">Começar</button></div></div>`;
  }
  /* setup */
  return `<div class="onb"><div class="inner" style="align-items:stretch;text-align:left">
    <div class="eyebrow">Último passo</div><h1 class="title-xl mt4">Seu plano</h1><p class="lead mt8">Escolha o ritmo da leitura e da memorização. Dá para mudar depois.</p>
    <div class="card">
      <label class="field"><span>Começar em</span><input type="date" value="${ONB.start}" data-input="onb-start-d"></label>
      <div class="field"><span>Ler a Bíblia inteira em</span>${durGrid(ONB.days, 'onb-days')}</div>
      <p class="small muted mb16">Cerca de ${Math.ceil(CH.length / ONB.days)} capítulos por dia.</p>
      <div class="field" style="margin:0"><span>Trechos novos para decorar por dia</span><div class="hstack"><button class="iconbtn tonal" data-act="onb-daily" data-d="-1" aria-label="Menos">${ic('minus')}</button><b class="title-lg num" style="min-width:40px;text-align:center">${ONB.daily}</b><button class="iconbtn tonal" data-act="onb-daily" data-d="1" aria-label="Mais">${ic('plus')}</button></div></div>
    </div>
    <button class="btn primary block lg mt24" data-act="onb-done">Criar meu plano</button>
    <p class="small muted center mt16">Tudo fica salvo só neste aparelho.</p></div></div>`;
}
function mountOnboarding() {
  const inp = $('[data-input="onb-key"]');
  if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') A['onb-unlock'](); });
}
INPUTS['onb-key'] = (el) => { ONB.key = el.value; if (ONB.err) { ONB.err = ''; const p = el.closest('.card') && el.closest('.card').querySelector('.bad'); if (p) p.remove(); } };
INPUTS['onb-start-d'] = (el) => { ONB.start = el.value || todayStr(); };
Object.assign(A, {
  'onb-skip-install'() { try { sessionStorage.setItem('lmp-skip-install', '1'); } catch (e) { /* nada */ } ONB.step = 'unlock'; renderMain(); },
  async 'onb-unlock'() {
    if (ONB.busy) return;
    const inp = $('[data-input="onb-key"]'); if (inp) ONB.key = inp.value;
    if (normKey(ONB.key).length < 6) { ONB.err = 'Digite a chave completa: as 4 palavras e o número do arquivo da chave.'; renderMain(); return; }
    ONB.busy = true; ONB.err = ''; ONB.msg = 'Conectando…'; renderMain();
    try {
      await bibleUnlock(ONB.key, (m) => { ONB.msg = m; const b = $('#onb-unlock'); if (b) b.innerHTML = `<span class="spinner"></span><span>${esc(m)}</span>`; });
      ONB.busy = false; ONB.key = '';
      toast('Bíblia liberada neste aparelho.', 'check');
      afterBible();
    } catch (e) {
      ONB.busy = false;
      const m = e && e.message;
      ONB.err = m === 'key' ? 'Chave incorreta. Confira as palavras e tente de novo.' : m === 'net' ? 'Sem conexão. Conecte-se à internet só desta vez.' : m === 'secure' ? 'Abra o app pelo endereço com https://.' : 'Não foi possível liberar a Bíblia agora.';
      renderMain();
    }
  },
  async 'onb-paste'() {
    try {
      const t = (await navigator.clipboard.readText() || '').trim();
      if (!t) { toast('A área de transferência está vazia.', 'info'); return; }
      ONB.key = t.replace(/^CHAVE:\s*/i, ''); ONB.err = ''; renderMain();
    } catch (e) { toast('Não deu para colar. Digite a chave.', 'info'); }
  },
  'onb-start'() { ONB.step = 'setup'; ONB.daily = S.settings.dailyNew || 3; ONB.days = S.settings.days || 90; renderMain(); window.scrollTo(0, 0); },
  'onb-days'(el) { ONB.days = +el.dataset.v; renderMain(); },
  'onb-daily'(el) { ONB.daily = clamp(ONB.daily + (+el.dataset.d), 1, 10); renderMain(); },
  'onb-done'() {
    const st = S.settings;
    st.start = ONB.start || todayStr(); st.days = ONB.days; st.dailyNew = ONB.daily; st.setupDone = true;
    S.plan = buildPlan(st.start, st.days); save();
    enterApp();
    toast('Tudo pronto. Que Deus abençoe sua jornada!', 'sparkle');
  },
});

;
/* js/99-main.js */
'use strict';
/* ================= Início ================= */
function afterBible() {
  if (!S.settings.setupDone) { ONB.step = 'welcome'; renderMain(); return; }
  enterApp();
}
function enterApp() {
  APP_READY = true;
  RD.ci = S.pos.ci; RD.focusV = S.pos.v > 1 ? S.pos.v : null;
  let h = (location.hash || '').slice(1);
  if (!VIEWS[h]) { try { h = sessionStorage.getItem('lmp-tab') || ''; } catch (e) { h = ''; } }
  TAB = VIEWS[h] ? h : 'hoje';
  if (location.hash) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* file:// */ } }
  updateLog();
  renderMain({ anim: true });
  window.scrollTo(0, 0);
  /* prepara o índice de busca sem travar a abertura */
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1800));
  idle(() => { try { searchIndex(); } catch (e) { /* tenta de novo na primeira busca */ } });
}
async function boot() {
  load();
  applyTheme();
  $('#tabbar').innerHTML = tabbarHTML();
  playerInit();
  ONB.step = 'splash'; renderMain();
  let ok = false;
  try { ok = await bibleInit(); } catch (e) { console.warn(e); }
  if (!ok) {
    let skip = false; try { skip = !!sessionStorage.getItem('lmp-skip-install'); } catch (e) { /* nada */ }
    ONB.step = CFG.target === 'site' && IS_IOS && !IS_STANDALONE() && !skip ? 'install' : 'unlock';
    renderMain();
  } else afterBible();
  registerSW();
}
/* Troca de dia com o app aberto */
let _day = todayStr();
setInterval(() => {
  if (!APP_READY || todayStr() === _day) return;
  _day = todayStr(); updateLog(); updateTabbar();
  if (!SHEETS.length && TAB !== 'biblia') renderMain({ keepScroll: true });
}, 30000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !APP_READY) return;
  updateLog(); updateTabbar();
  if (todayStr() !== _day) { _day = todayStr(); if (!SHEETS.length && TAB !== 'biblia') renderMain({ keepScroll: true }); }
});

/* ---------- Atualização do app (versão do iPhone) ---------- */
function registerSW() {
  if (CFG.target !== 'site' || !('serviceWorker' in navigator) || !/^https:|^http:\/\/(localhost|127\.0\.0\.1)/.test(location.href)) return;
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = (w) => { if (w && navigator.serviceWorker.controller) showUpdateBar(w); };
    offer(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed') offer(w); }); });
    const check = () => reg.update().catch(() => {});
    setInterval(check, 60 * 60 * 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
  }).catch((e) => console.warn('sw', e));
  /* recarrega só quando a pessoa pediu a atualização (não na primeira instalação) */
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading || !window.__lmpUpdating) return; reloading = true; location.reload(); });
}
function showUpdateBar(worker) {
  if ($('#upd')) return;
  const el = document.createElement('div'); el.id = 'upd'; el.className = 'update-bar';
  el.innerHTML = `${ic('sparkle', 'sm')}<span>Nova versão disponível</span><button class="btn sm">Atualizar</button>`;
  el.querySelector('button').addEventListener('click', () => { el.querySelector('button').disabled = true; window.__lmpUpdating = true; nrStop(); worker.postMessage('skip'); setTimeout(() => location.reload(), 2500); });
  document.body.appendChild(el);
}
window.addEventListener('error', (e) => console.warn('erro:', e.message));
boot();
