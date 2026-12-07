/* MiniWar Country Planner — app completa (datos del wiki) */
(() => {
'use strict';

/* ============================== DATOS ============================== */
const D = window.MW_DATA;

/* ---------- idioma / tema ---------- */
let LANG = 'es';
try {
  const saved = localStorage.getItem('mwpl.lang');
  LANG = saved === 'en' ? 'en' : saved === 'es' ? 'es' : ((navigator.language || '').toLowerCase().startsWith('en') ? 'en' : 'es');
} catch {}
const L = (es, en) => (LANG === 'en' ? en : es);
const GROUP_LABEL = {
  Factories: ['Fábricas', 'Factories'],
  Houses: ['Casas', 'Houses'],
  Military: ['Militar', 'Military'],
  Special: ['Especial', 'Special'],
  BlackMarket: ['Mercado Negro', 'Black Market'],
  All: ['Todo', 'All']
};
const gLabel = (g) => { const v = GROUP_LABEL[g] || [g, g]; return L(v[0], v[1]); };

let THEME = 'dark';
try { THEME = localStorage.getItem('mwpl.theme') === 'light' ? 'light' : 'dark'; } catch {}
const isLight = () => THEME === 'light';
function themeColors() {
  return isLight()
    ? { bg1: '#e6eef9', bg2: '#dfe8f5', board: '#f8fbff', boardShadow: 'rgba(30,60,110,.22)', grid1: 'rgba(60,90,140,.10)', grid2: 'rgba(60,90,140,.22)', empty: 'rgba(60,80,115,.55)', empty2: 'rgba(60,80,115,.35)', mini: '#eef4fc', miniLine: 'rgba(60,90,140,.25)', ringText: 'rgba(160,80,10,.95)' }
    : { bg1: '#131d31', bg2: '#070b12', board: '#0e1522', boardShadow: 'rgba(0,0,0,.6)', grid1: 'rgba(120,150,210,.06)', grid2: 'rgba(120,150,210,.16)', empty: 'rgba(142,160,191,.55)', empty2: 'rgba(142,160,191,.35)', mini: '#0e1522', miniLine: 'rgba(255,209,102,.9)', ringText: 'rgba(255,193,120,.9)' };
}

const BUILD = D.buildings;
const BY = new Map(BUILD.map(b => [b.name, b]));
const INF = D.influence || {};
const RCOL = D.rarityColors;
const RORDER = D.rarityOrder;
const CELL = 20;                 // px por celda a zoom 1
const LS_CUR = 'mwpl.current.v2';
const LS_PLANS = 'mwpl.plans.v2';
const LS_SIZES = 'mwpl.sizes.v2';
const LS_PRICES = 'mwpl.prices.v2';
const LS_SETTINGS = 'mwpl.settings.v2';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('es-MX', { maximumFractionDigits: 1 });
const big = n => {
  if (n == null || isNaN(n)) return '—';
  const units = [[1e21, 'Sx'], [1e18, 'Qi'], [1e15, 'Q'], [1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  for (const [v, s] of units) if (Math.abs(n) >= v) return (n / v).toLocaleString('es-MX', { maximumFractionDigits: 2 }) + s;
  return Number(n).toLocaleString('es-MX', { maximumFractionDigits: 1 });
};
const money = n => n == null ? '—' : '$' + big(n);
const esc2 = esc;

/* ============================== ESTADO ============================== */
const S = {
  name: L('Mi base', 'My base'),
  pieces: [],
  nextId: 1,
  sel: new Set(),
  view: { x: 0, y: 0, zoom: 1 },
  snap: true, grid: true, rings: true, mini: true,
  tool: 'select',
  sizes: loadJSON(LS_SIZES) || {},
  prices: loadJSON(LS_PRICES) || {},
  settings: Object.assign({ research: {}, clan: {}, cash: 0, generals: [0, 0, 0], conquered: {}, market: 0, sw: 0 }, loadJSON(LS_SETTINGS) || {}),
  undo: [], redo: [],
  hover: null,
  ghost: null,
  marquee: null,
  paletteDrag: null,
  dirty: false
};

function loadJSON(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }
function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
let STORAGE_OK = true;
try { localStorage.setItem('__mw_t', '1'); if (localStorage.getItem('__mw_t') !== '1') STORAGE_OK = false; localStorage.removeItem('__mw_t'); } catch { STORAGE_OK = false; }
let welcomeClosed = false;
try { welcomeClosed = localStorage.getItem('mwpl.welcome') === '1'; } catch {}
const PANELS_KEY = 'mwpl.panels';
const panels = Object.assign({ left: false, right: false }, loadJSON(PANELS_KEY) || {});

const def = p => BY.get(p.name) || {};
const influenceOf = p => INF[p.name] || null;
const isHouse = p => def(p).group === 'Houses';
const isProducer = p => !!def(p).prod;
const isMilitary = p => (def(p).slots || 0) > 0 || def(p).group === 'Military';
const isStatue = p => !!influenceOf(p);

function plotSize() { return S.settings.research.plot ? D.plot.big : D.plot.base; }
function sizeOf(name) {
  const o = S.sizes[name];
  if (o && o[0] && o[1]) return [o[0], o[1]];
  const b = BY.get(name);
  if (b && b.w && b.h) return [b.w, b.h];
  return null;
}
function placeholderSize(name) { return sizeOf(name) || [1, 1]; }
function sizeKnown(name) { return !!sizeOf(name); }
function radiusOf(name) {
  const inf = INF[name];
  if (!inf) return 0;
  if (S.settings.research.radius2) return inf.better || Math.floor(inf.r * 1.35);
  if (S.settings.research.radius) return Math.floor(inf.r * 1.25);
  return inf.r;
}
const center = p => [p.x + p.w / 2, p.y + p.h / 2];
function inRing(s, p, r) {
  r = r || radiusOf(s.name);
  const [cx, cy] = center(s);
  // El juego aplica el buff si al menos la MITAD del edificio cae dentro del círculo.
  const N = 9;
  let inside = 0, total = 0;
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      const x = p.x + ((i + 0.5) / N) * p.w;
      const y = p.y + ((j + 0.5) / N) * p.h;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) inside++;
      total++;
    }
  }
  return inside / total >= 0.5;
}
const overlap = (p, q) => p.x < q.x + q.w && p.x + p.w > q.x && p.y < q.y + q.h && p.y + p.h > q.y;
function overlapsAny(p, list = S.pieces) {
  for (const q of list) if (q !== p && q.id !== p.id && overlap(p, q)) return true;
  return false;
}

/* ============================== COBERTURA / BOOSTS ============================== */
function coverageMap() {
  const map = new Map();
  for (const s of S.pieces) {
    const inf = INF[s.name];
    if (!inf) continue;
    const r = radiusOf(s.name);
    const set = new Set();
    for (const q of S.pieces) {
      if (q.id === s.id) continue;
      if (inRing(s, q, r)) set.add(q.id);
    }
    map.set(s.id, set);
  }
  return map;
}
let COV = new Map();

function badgesFor(p) {
  const out = { speed: 0, dmg: 0, veh: 0, air: 0, inf: 0, mutation: 0, mutationPct: 0 };
  const producers = isProducer(p), military = isMilitary(p);
  for (const s of S.pieces) {
    if (s.id === p.id) continue;
    const inf = INF[s.name];
    if (!inf) continue;
    if (!inRing(s, p)) continue;
    if (inf.kind === 'speed' && producers) out.speed = Math.max(out.speed, inf.val || 0);
    if (inf.kind === 'mil' && military) {
      for (const k of ['dmg', 'veh', 'air', 'inf']) if (inf[k]) out[k] = Math.max(out[k], inf[k]);
    }
    if (inf.kind === 'lab' && producers) {
      const lvl = inf.better ? 2 : 1;
      if (lvl > out.mutation) { out.mutation = lvl; out.mutationPct = inf.mutationPct || 0; }
    }
  }
  return out;
}

/* ============================== TOTALES / INGRESOS ============================== */
function genSum(field) {
  const idx = { name: 0, income: 1, speed: 2, civ: 3, conquer: 4, builders: 5, rockets: 6 }[field];
  return (S.settings.generals || []).reduce((t, g) => t + ((D.generals[g] || D.generals[0])[idx] || 0), 0);
}
function conqSum(kind) {
  let t = 0;
  for (const c of D.conquered) {
    const n = S.settings.conquered[c[0]] || 0;
    t += kind === 'sell' ? n * c[3] : n * c[4];
  }
  return t;
}
const cashPct = () => (D.cash[S.settings.cash] || D.cash[0])[1];

function totals() {
  const t = { civ: 0, jobs: 0, builders: 0, rockets: 0, troops: 0, power: 0, swMax: 0, houses: 0, cost: 0, pieces: S.pieces.length, area: 0 };
  for (const p of S.pieces) {
    const b = def(p);
    t.area += p.w * p.h;
    if (b.civ) { t.civ += b.civ; t.houses++; t.swMax += (b.sw || 0) + (S.settings.research.sw ? 1 : 0); }
    if (b.jobs) t.jobs += b.jobs;
    if (/workshop|builders? hub|architect/i.test(p.name)) t.builders++;
    if (/rocket|warhead|missile/i.test(p.name)) t.rockets++;
    else if (b.slots) t.troops += b.slots;
    if (/military cloner v2|titan replicator/i.test(p.name)) t.troops += 3;
    else if (/military cloner/i.test(p.name)) t.troops += 5;
    if (b.strength) t.power += b.strength;
    if (b.cost) t.cost += b.cost;
  }
  if (S.settings.research.pop) t.civ += t.houses;
  t.civCap = 50 + conqSum('civ') + genSum('civ')
    + (S.settings.research.civ3 ? 15 : 0) + (S.settings.research.civpass ? 50 : 0)
    + (S.settings.clan.civil ? 30 : S.settings.clan.cpop ? 20 : 0);
  t.builderCap = 10 + (S.settings.clan.cbuild ? 2 : 0) + (S.settings.clan.carch ? 2 : 0) + genSum('builders');
  t.rocketCap = 6 + genSum('rockets');
  t.troopCap = 35;
  t.conqCap = 10 + genSum('conquer') + (S.settings.clan.conquer ? 2 : 0);
  t.citizens = Math.min(t.civ, t.civCap);
  return t;
}

function income() {
  const t = totals();
  const groups = {}, res = {};
  let gemsHr = 0, unknown = false;
  const staff = t.jobs ? Math.min(t.citizens, t.jobs) / t.jobs : 1;
  const swRatio = t.citizens ? Math.min(1, (S.settings.sw || 0) / t.citizens) : 0;
  const bonus = 1 + (conqSum('sell') + genSum('income') + cashPct()) / 100;
  const market = 1 + (S.settings.market || 0) / 100;
  const pass = S.settings.research.money ? 2 : 1;

  for (const p of S.pieces) {
    const b = def(p);
    if (!b.prod) continue;
    const badges = badgesFor(p);
    const isGem = /gem/i.test(p.name) || /gem/i.test(b.prod.res || '');
    const speed = 1 + ((S.settings.research.smart ? 25 : 0) + badges.speed + genSum('speed')) / 100;
    const lab = badges.mutation === 2 ? (isGem ? 1.25 : 1.347) : badges.mutation === 1 ? (isGem ? 1.115 : 1.172) : 1;
    const swFactor = 1 + 0.0625 * (b.jobs || 0) * swRatio;
    const units = b.prod.perSec * 60 * speed * lab * swFactor * staff;
    const key = b.prod.resKey || b.prod.res || '?';
    const price = S.prices[key] != null ? S.prices[key] : (b.prod.price != null ? b.prod.price : null);
    const g = groups[p.name] || (groups[p.name] = { name: p.name, count: 0, units: 0, statue: 0, mutation: 0, res: key, gem: isGem });
    g.count++; g.units += units; g.statue = Math.max(g.statue, badges.speed); g.mutation = Math.max(g.mutation, badges.mutation);
    if (isGem) gemsHr += units * 60;
    else {
      const r = res[key] || (res[key] = { name: key, units: 0, price });
      r.units += units;
    }
  }
  let base = 0;
  for (const k of Object.keys(res)) {
    if (res[k].price == null) { unknown = true; res[k].income = 0; }
    else res[k].income = res[k].units * res[k].price;
    base += res[k].income;
  }
  const mult = bonus * market * pass;
  return { perMin: base * mult, base, mult, gemsHr, groups, res, unknown, staff, bonus, market, pass, swRatio, jobs: t.jobs, citizens: t.citizens, t };
}

/* ============================== PERSISTENCIA ============================== */
function snapshot() {
  return JSON.stringify({ name: S.name, pieces: S.pieces, settings: S.settings, sizes: S.sizes, prices: S.prices });
}
function pushUndo(raw) {
  S.undo.push(raw || snapshot());
  if (S.undo.length > 80) S.undo.shift();
  S.redo.length = 0;
}
function undo() {
  if (!S.undo.length) return;
  S.redo.push(snapshot());
  restore(S.undo.pop());
  toast(L('Deshecho', 'Undone'));
}
function redo() {
  if (!S.redo.length) return;
  S.undo.push(snapshot());
  restore(S.redo.pop());
  toast(L('Rehecho', 'Redone'));
}
function restore(raw) {
  const o = JSON.parse(raw);
  S.name = o.name || S.name;
  S.pieces = o.pieces || [];
  S.settings = o.settings || S.settings;
  S.sizes = o.sizes || S.sizes;
  S.prices = o.prices || S.prices;
  S.sel.clear();
  S.nextId = S.pieces.reduce((m, p) => Math.max(m, p.id), 0) + 1;
  $('#planName').value = S.name;
  refreshAll();
  saveCurrent();
}

let saveTimer = 0;
function saveCurrent() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveJSON(LS_CUR, { name: S.name, pieces: S.pieces, settings: S.settings, sizes: S.sizes, prices: S.prices, view: S.view });
  }, 250);
}
function saveSizes() { saveJSON(LS_SIZES, S.sizes); }
function saveSettings() { saveJSON(LS_SETTINGS, S.settings); }
function savePrices() { saveJSON(LS_PRICES, S.prices); }

/* ============================== PALETA ============================== */
let palCat = 'All';
let palQuery = '';

function renderChips() {
  const cats = ['All', ...Object.keys(GROUP_LABEL).filter(k => k !== 'All')];
  $('#chips').innerHTML = cats.map(c => `<button class="chip ${palCat === c ? 'on' : ''}" data-cat="${c}">${gLabel(c)}</button>`).join('');
}

function palFilter(b) {
  if (palCat !== 'All' && b.group !== palCat) return false;
  if (palQuery && !b.name.toLowerCase().includes(palQuery)) return false;
  if ($('#onlyRanges').checked && !INF[b.name]) return false;
  if ($('#onlyOwned').checked && /koth|event|pass|reward|crate|gems|alien cores|tbd/i.test(b.obtainable + ' ' + b.costText)) return false;
  return true;
}

function renderPalette() {
  const list = BUILD.filter(palFilter);
  $('#paletteCount').textContent = L(`${list.length} de ${BUILD.length} edificios`, `${list.length} of ${BUILD.length} buildings`);
  const groups = {};
  for (const b of list) (groups[b.rarity] = groups[b.rarity] || []).push(b);
  let html = '';
  for (const r of RORDER) {
    const arr = groups[r];
    if (!arr || !arr.length) continue;
    arr.sort((a, b) => a.name.localeCompare(b.name));
    const col = (RCOL[r] || RCOL.Unsorted)[0];
    html += `<div class="pal-group"><span style="color:${col}">${r}</span> <span class="cnt">${arr.length}</span></div>`;
    for (const b of arr) {
      const statue = !!INF[b.name];
      const size = sizeOf(b.name);
      const sizeTxt = size ? `${size[0]}×${size[1]}` : L('tamaño ?', 'size ?');
      const fallback = b.imgRemote
        ? `onerror="this.onerror=null;this.src='${esc(b.imgRemote)}'"`
        : `onerror="this.remove()"`;
      html += `<div class="pal-item" data-name="${esc(b.name)}" role="button" tabindex="0" aria-label="${esc(b.name)} · ${sizeTxt}" title="${esc(b.name)} · ${sizeTxt}${statue ? ' · ' + L('radio', 'radius') + ' ' + radiusOf(b.name) : ''}${size ? '' : ' · ' + L('el wiki no documenta el tamaño', 'the wiki does not document the size')}">
        <div class="pal-thumb">
          ${b.img ? `<img loading="lazy" src="${esc(b.img)}" alt="" ${fallback}>` : `<span class="ph">${esc((b.name[0] || '?') + (b.name.split(' ')[1] || '')[0] || '')}</span>`}
          ${statue ? `<span class="pal-badge">◯</span>` : ''}
          ${!size ? `<span class="pal-badge q">?</span>` : ''}
        </div>
        <div class="pal-name">${esc(b.name)}</div>
        <div class="pal-size">${sizeTxt}</div>
      </div>`;
    }
  }
  $('#palette').innerHTML = html || `<div class="empty">${L('Nada coincide con el filtro', 'Nothing matches the filter')}</div>`;
}

/* ============================== CANVAS ============================== */
const board = $('#board');
const ctx = board.getContext('2d');
const wrap = $('#boardWrap');
const mini = $('#mini');
const mctx = mini.getContext('2d');
let dpr = 1, VW = 0, VH = 0;
const imgs = new Map();

function loadImg(name) {
  if (imgs.has(name)) return;
  const b = BY.get(name); if (!b) return;
  const src = b.img || b.imgRemote;
  if (!src) { imgs.set(name, null); return; }
  const im = new Image();
  im.crossOrigin = 'anonymous';
  let triedRemote = false;
  im.onload = () => { imgs.set(name, im); draw(); };
  im.onerror = () => {
    if (!triedRemote && b.imgRemote && im.src !== b.imgRemote) { triedRemote = true; im.src = b.imgRemote; return; }
    imgs.set(name, null);
  };
  im.src = src;
  imgs.set(name, null);
}

function resize() {
  const topbarEl = $('#topbar');
  if (topbarEl) document.documentElement.style.setProperty('--hdr', topbarEl.offsetHeight + 'px');
  const r = wrap.getBoundingClientRect();
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  VW = Math.max(1, r.width); VH = Math.max(1, r.height);
  board.width = Math.round(VW * dpr); board.height = Math.round(VH * dpr);
  const mr = mini.getBoundingClientRect();
  mini.width = Math.round(mr.width * dpr); mini.height = Math.round(mr.height * dpr);
  draw();
}
window.addEventListener('resize', () => { resize(); });

function vw() { return wrap.getBoundingClientRect(); }
function toWorld(clientX, clientY) {
  const r = board.getBoundingClientRect();
  const sx = clientX - r.left, sy = clientY - r.top;
  return { x: (sx - S.view.x) / (CELL * S.view.zoom), y: (sy - S.view.y) / (CELL * S.view.zoom) };
}
function toScreen(wx, wy) {
  return { x: wx * CELL * S.view.zoom + S.view.x, y: wy * CELL * S.view.zoom + S.view.y };
}

function fit() {
  const [pw, ph] = plotSize();
  const w = pw * CELL, h = ph * CELL;
  const r = vw();
  S.view.zoom = clamp(Math.min((r.width - 70) / w, (r.height - 70) / h), 0.15, 2.5);
  S.view.x = (r.width - w * S.view.zoom) / 2;
  S.view.y = (r.height - h * S.view.zoom) / 2;
  draw();
}
function homeView() {
  const [pw, ph] = plotSize();
  const w = pw * CELL, h = ph * CELL;
  const r = vw();
  const fitZoom = Math.min((r.width - 70) / w, (r.height - 70) / h);
  S.view.zoom = clamp(Math.max(fitZoom * 1.5, 0.5), 0.2, 1.2);
  S.view.x = r.width / 2 - (w / 2) * S.view.zoom;
  S.view.y = r.height / 2 - (h / 2) * S.view.zoom;
  draw();
}
function zoomAt(cx, cy, factor) {
  const before = toWorld(cx, cy);
  S.view.zoom = clamp(S.view.zoom * factor, 0.12, 3.5);
  const after = toWorld(cx, cy);
  S.view.x += (after.x - before.x) * CELL * S.view.zoom;
  S.view.y += (after.y - before.y) * CELL * S.view.zoom;
  draw();
}

function roundRect(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

let now = 0;
function draw() {
  now = performance.now();
  if (!VW) return;
  const C = themeColors();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, VW, VH);
  // fondo
  const bg = ctx.createRadialGradient(VW * .62, VH * .1, 40, VW * .62, VH * .1, Math.max(VW, VH));
  bg.addColorStop(0, C.bg1); bg.addColorStop(1, C.bg2);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, VW, VH);

  const [pw, ph] = plotSize();
  ctx.save();
  ctx.translate(S.view.x, S.view.y);
  ctx.scale(S.view.zoom, S.view.zoom);

  const W = pw * CELL, H = ph * CELL;
  // terreno
  ctx.fillStyle = C.board;
  ctx.shadowColor = C.boardShadow; ctx.shadowBlur = 28;
  ctx.fillRect(0, 0, W, H);
  ctx.shadowBlur = 0;

  if (!S.pieces.length) {
    ctx.save();
    ctx.fillStyle = C.empty;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `700 ${26 / S.view.zoom}px "Segoe UI",sans-serif`;
    ctx.fillText(L('Arrastra un edificio desde el panel', 'Drag a building from the panel'), W / 2, H / 2 - 22 / S.view.zoom);
    ctx.font = `400 ${15 / S.view.zoom}px "Segoe UI",sans-serif`;
    ctx.fillStyle = C.empty2;
    ctx.fillText(L('o haz doble clic para colocarlo en el centro', 'or double-click it to place it in the center'), W / 2, H / 2 + 18 / S.view.zoom);
    ctx.restore();
  }

  // cuadrícula
  if (S.grid) {
    const step = 1;
    ctx.beginPath();
    for (let x = 0; x <= pw; x += step) { ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); }
    for (let y = 0; y <= ph; y += step) { ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); }
    ctx.strokeStyle = C.grid1; ctx.lineWidth = 1 / S.view.zoom; ctx.stroke();
    ctx.beginPath();
    for (let x = 0; x <= pw; x += 8) { ctx.moveTo(x * CELL, 0); ctx.lineTo(x * CELL, H); }
    for (let y = 0; y <= ph; y += 8) { ctx.moveTo(0, y * CELL); ctx.lineTo(W, y * CELL); }
    ctx.strokeStyle = C.grid2; ctx.lineWidth = 1 / S.view.zoom; ctx.stroke();
  }

  // rangos
  if (S.rings) {
    for (const p of S.pieces) {
      const inf = INF[p.name];
      if (!inf) continue;
      const selected = S.sel.has(p.id);
      const hovered = S.hover && S.hover.id === p.id;
      drawRing(p, !(selected || hovered));
      if (selected || hovered) drawCovered(p);
    }
  }

  // piezas
  const sorted = [...S.pieces].sort((a, b) => (a.y + a.h) - (b.y + b.h) || a.id - b.id);
  for (const p of sorted) drawPiece(p);

  // marquesina
  if (S.marquee) {
    const m = S.marquee;
    const x = Math.min(m.x0, m.x1) * CELL, y = Math.min(m.y0, m.y1) * CELL;
    const w = Math.abs(m.x1 - m.x0) * CELL, h = Math.abs(m.y1 - m.y0) * CELL;
    ctx.fillStyle = 'rgba(255,154,60,.10)';
    ctx.fillRect(x, y, w, h);
    ctx.setLineDash([5 / S.view.zoom, 4 / S.view.zoom]);
    ctx.strokeStyle = 'rgba(255,154,60,.9)'; ctx.lineWidth = 1.5 / S.view.zoom;
    ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
  }

  // fantasma
  if (S.ghost) drawGhost(S.ghost);

  ctx.restore();
  drawMini();
  const zl = $('#zoomLabel');
  if (zl) zl.textContent = Math.round(S.view.zoom * 100) + '%';
}

function drawRing(p, soft) {
  const r = radiusOf(p.name) * CELL;
  const [cx, cy] = center(p);
  const pulse = .5 + .5 * Math.sin(now / 380);
  ctx.beginPath(); ctx.arc(cx * CELL, cy * CELL, r, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,154,60,${soft ? .035 : .07 + .05 * pulse})`;
  ctx.fill();
  ctx.setLineDash([7 / S.view.zoom, 5 / S.view.zoom]);
  ctx.lineDashOffset = -now / 55;
  ctx.strokeStyle = `rgba(255,154,60,${soft ? .35 : .95})`;
  ctx.lineWidth = (soft ? 1.2 : 2) / S.view.zoom;
  ctx.stroke();
  ctx.setLineDash([]); ctx.lineDashOffset = 0;
  if (!soft) {
    ctx.fillStyle = themeColors().ringText;
    ctx.font = `600 ${10 / S.view.zoom}px "Segoe UI",sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('r ' + radiusOf(p.name), cx * CELL, cy * CELL - r - 6 / S.view.zoom);
  }
}

function drawCovered(p) {
  for (const q of S.pieces) {
    if (q.id === p.id) continue;
    if (inRing(p, q)) {
      ctx.save();
      ctx.fillStyle = 'rgba(255,209,102,.26)';
      roundRect(ctx, q.x * CELL - 2, q.y * CELL - 2, q.w * CELL + 4, q.h * CELL + 4, 7);
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawPiece(p) {
  const b = def(p);
  const x = p.x * CELL, y = p.y * CELL, w = p.w * CELL, h = p.h * CELL;
  const rc = RCOL[b.rarity] || RCOL.Unsorted;
  const r = Math.min(8, w / 6, h / 6);
  const sel = S.sel.has(p.id);

  ctx.save();
  // halo de selección (sin borde)
  if (sel) {
    ctx.save();
    ctx.shadowColor = 'rgba(255,176,46,.85)';
    ctx.shadowBlur = 18 / S.view.zoom;
    ctx.fillStyle = 'rgba(255,176,46,.5)';
    roundRect(ctx, x, y, w, h, r + 1);
    ctx.fill();
    ctx.restore();
  }

  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (p.color) { g.addColorStop(0, p.color); g.addColorStop(1, shade(p.color, -.35)); }
  else { g.addColorStop(0, rc[0]); g.addColorStop(1, rc[1]); }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,.5)';
  ctx.shadowBlur = 10 / S.view.zoom;
  ctx.shadowOffsetY = 2 / S.view.zoom;
  roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r);
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();

  const im = imgs.get(p.name);
  if (im && w > 10) {
    ctx.save();
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.clip();
    ctx.globalAlpha = .78;
    const side = Math.min(w, h) * .82;
    const ar = im.width / im.height || 1;
    let iw = side, ih = side;
    if (ar > 1) ih = side / ar; else iw = side * ar;
    ctx.drawImage(im, x + w / 2 - iw / 2, y + (h - ih) / 2 - h * .04, iw, ih);
    ctx.restore();
  }

  // oscurecer pie para texto
  if (h * S.view.zoom > 26) {
    const tg = ctx.createLinearGradient(0, y + h * .45, 0, y + h);
    tg.addColorStop(0, 'rgba(0,0,0,0)'); tg.addColorStop(1, 'rgba(0,0,0,.62)');
    ctx.save(); roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.clip();
    ctx.fillStyle = tg; ctx.fillRect(x, y + h * .4, w, h * .6); ctx.restore();
  }

  // solapamiento: tinte rojo, sin borde
  if (overlapsAny(p) && !S.marquee) {
    ctx.save();
    roundRect(ctx, x + 1, y + 1, w - 2, h - 2, r); ctx.clip();
    ctx.fillStyle = 'rgba(239,68,68,.24)';
    ctx.fillRect(x, y, w, h);
    ctx.restore();
  }

  // nombre
  if (w * S.view.zoom > 20 && h * S.view.zoom > 14) {
    const label = p.label || p.name;
    const fs = clamp((w - 4) / Math.max(1, label.length * 0.56), 4.5, 11);
    ctx.font = `700 ${fs}px "Segoe UI",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,.96)';
    ctx.shadowColor = 'rgba(0,0,0,.85)'; ctx.shadowBlur = 3;
    ctx.fillText(label, x + w / 2, y + h - Math.max(6, fs * .8));
    ctx.shadowBlur = 0;
  }

  // insignias de estatua
  if (INF[p.name]) {
    ctx.beginPath(); ctx.arc(x + w - 9, y + 9, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,154,60,.92)'; ctx.fill();
    ctx.fillStyle = '#2a1600'; ctx.font = '700 8px "Segoe UI",sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('◯', x + w - 9, y + 9.5);
  } else if (isMilitary(p)) {
    ctx.beginPath(); ctx.arc(x + w - 9, y + 9, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(74,141,255,.9)'; ctx.fill();
  } else if (b.prod) {
    ctx.beginPath(); ctx.arc(x + w - 9, y + 9, 5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(63,185,80,.9)'; ctx.fill();
  }
  ctx.restore();
}

function fitText(t, max) {
  // aproximación: 0.55em por carácter a 700
  const fs = 10;
  const maxChars = Math.max(3, Math.floor(max / (fs * .55)));
  return t.length > maxChars ? t.slice(0, maxChars - 1) + '…' : t;
}
function shade(hex, amt) {
  const c = hex.replace('#', '');
  const n = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const f = v => clamp(Math.round(v + 255 * amt), 0, 255);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

function drawGhost(gh) {
  const { x, y, w, h, name, bad } = gh;
  ctx.save();
  ctx.globalAlpha = .8;
  ctx.save();
  ctx.shadowColor = bad ? 'rgba(239,68,68,.85)' : 'rgba(255,209,102,.75)';
  ctx.shadowBlur = 20 / S.view.zoom;
  roundRect(ctx, x * CELL + 1, y * CELL + 1, w * CELL - 2, h * CELL - 2, Math.min(8, w * CELL / 6));
  ctx.fillStyle = bad ? 'rgba(239,68,68,.32)' : 'rgba(255,255,255,.16)';
  ctx.fill();
  ctx.restore();
  const im = imgs.get(name);
  if (im) {
    ctx.save();
    roundRect(ctx, x * CELL + 1, y * CELL + 1, w * CELL - 2, h * CELL - 2, Math.min(8, w * CELL / 6));
    ctx.clip();
    ctx.globalAlpha = .55;
    const side = Math.min(w, h) * CELL * .8;
    ctx.drawImage(im, (x + w / 2) * CELL - side / 2, (y + h / 2) * CELL - side / 2, side, side);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (!sizeOf(name)) {
    const side = Math.min(w, h) * CELL;
    ctx.fillStyle = 'rgba(255,205,140,.95)';
    ctx.font = `700 ${Math.max(10, side * .45)}px "Segoe UI",sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', (x + w / 2) * CELL, (y + h / 2) * CELL + 1);
  }
  if (radiusOf(name)) {
    ctx.beginPath();
    ctx.arc((x + w / 2) * CELL, (y + h / 2) * CELL, radiusOf(name) * CELL, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,154,60,.06)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,154,60,.5)'; ctx.lineWidth = 1.5 / S.view.zoom; ctx.stroke();
  }
  ctx.restore();
}

/* ---------- minimapa ---------- */
function drawMini() {
  if (!S.mini) { mini.style.display = 'none'; return; }
  mini.style.display = '';
  const mw = mini.width / dpr, mh = mini.height / dpr;
  const C = themeColors();
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  mctx.clearRect(0, 0, mw, mh);
  const [pw, ph] = plotSize();
  const pad = 8;
  const sc = Math.min((mw - pad * 2) / pw, (mh - pad * 2) / ph);
  const ox = (mw - pw * sc) / 2, oy = (mh - ph * sc) / 2;
  mctx.fillStyle = C.mini; mctx.fillRect(ox, oy, pw * sc, ph * sc);
  for (const p of S.pieces) {
    const rc = RCOL[def(p).rarity] || RCOL.Unsorted;
    mctx.fillStyle = rc[0];
    mctx.fillRect(ox + p.x * sc, oy + p.y * sc, Math.max(1, p.w * sc), Math.max(1, p.h * sc));
  }
  // ventana visible
  const r = vw();
  const x0 = (0 - S.view.x) / (CELL * S.view.zoom), y0 = (0 - S.view.y) / (CELL * S.view.zoom);
  const x1 = (r.width - S.view.x) / (CELL * S.view.zoom), y1 = (r.height - S.view.y) / (CELL * S.view.zoom);
  mctx.strokeStyle = 'rgba(255,209,102,.9)'; mctx.lineWidth = 1;
  mctx.strokeRect(ox + clamp(x0, 0, pw) * sc, oy + clamp(y0, 0, ph) * sc,
    (clamp(x1, 0, pw) - clamp(x0, 0, pw)) * sc, (clamp(y1, 0, ph) - clamp(y0, 0, ph)) * sc);
}

/* ============================== INTERACCIÓN ============================== */
let spaceDown = false;
let drag = null;
const ptrs = new Map();
let pinch = null;
const localPt = e => {
  const r = board.getBoundingClientRect();
  return { x: e.clientX - r.left, y: e.clientY - r.top };
};

board.addEventListener('contextmenu', e => e.preventDefault());

board.addEventListener('pointerdown', e => {
  try { board.setPointerCapture(e.pointerId); } catch {}
  ptrs.set(e.pointerId, localPt(e));
  if (ptrs.size === 2) {
    // dos dedos: pinch zoom + pan
    drag = null;
    S.marquee = null;
    const [a, b] = [...ptrs.values()];
    pinch = {
      d: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2,
      zoom: S.view.zoom, vx: S.view.x, vy: S.view.y
    };
    draw();
    return;
  }
  if (ptrs.size > 2) return;
  const w = toWorld(e.clientX, e.clientY);
  if (e.button === 1 || e.button === 2 || spaceDown || S.tool === 'pan') {
    drag = { kind: 'pan', sx: e.clientX, sy: e.clientY, vx: S.view.x, vy: S.view.y };
    board.classList.add('panning');
    return;
  }
  const p = pieceAt(w.x, w.y);
  if (p) {
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      if (S.sel.has(p.id)) S.sel.delete(p.id); else S.sel.add(p.id);
    } else if (!S.sel.has(p.id)) {
      S.sel.clear(); S.sel.add(p.id);
    }
    if (S.sel.has(p.id)) {
      const raw = snapshot();
      const startPos = [...S.sel].map(id => { const q = byId(id); return { id, x: q.x, y: q.y }; });
      drag = { kind: 'move', w0: w, startPos, raw, moved: false };
    }
    refreshSelection();
    draw();
    return;
  }
  // marquesina
  if (!(e.shiftKey || e.ctrlKey)) S.sel.clear();
  drag = { kind: 'marquee', x0: w.x, y0: w.y };
  S.marquee = { x0: w.x, y0: w.y, x1: w.x, y1: w.y };
  refreshSelection();
  draw();
});

board.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, localPt(e));
  if (pinch && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const zoom = clamp(pinch.zoom * (d / pinch.d), 0.12, 3.5);
    const wx = (pinch.mx - pinch.vx) / (CELL * pinch.zoom);
    const wy = (pinch.my - pinch.vy) / (CELL * pinch.zoom);
    S.view.zoom = zoom;
    S.view.x = mx - wx * CELL * zoom;
    S.view.y = my - wy * CELL * zoom;
    draw();
    return;
  }
  const w = toWorld(e.clientX, e.clientY);
  const [pw, ph] = plotSize();
  const cx = clamp(Math.floor(w.x), 0, pw - 1), cy = clamp(Math.floor(w.y), 0, ph - 1);
  $('#coord').textContent = `x ${cx} · y ${cy}`;

  if (S.paletteDrag) {
    const b = BY.get(S.paletteDrag);
    const s = sizeOf(b.name);
    S.ghost = { name: b.name, x: Math.round(w.x - s[0] / 2), y: Math.round(w.y - s[1] / 2), w: s[0], h: s[1], bad: false };
    S.ghost.bad = S.ghost.x < 0 || S.ghost.y < 0 || S.ghost.x + s[0] > pw || S.ghost.y + s[1] > ph || overlapsAny(S.ghost);
    draw();
    return;
  }
  if (!drag) {
    const p = pieceAt(w.x, w.y);
    if ((p?.id || null) !== (S.hover?.id || null)) { S.hover = p; draw(); }
    showTip(e, p);
    return;
  }
  hideTip();
  if (drag.kind === 'pan') {
    S.view.x = drag.vx + (e.clientX - drag.sx);
    S.view.y = drag.vy + (e.clientY - drag.sy);
    draw();
  } else if (drag.kind === 'move') {
    let dx = w.x - drag.w0.x, dy = w.y - drag.w0.y;
    if (S.snap) { dx = Math.round(dx); dy = Math.round(dy); }
    else { dx = Math.round(dx * 10) / 10; dy = Math.round(dy * 10) / 10; }
    if (dx || dy) drag.moved = true;
    for (const s of drag.startPos) {
      const q = byId(s.id); if (!q) continue;
      q.x = clamp(s.x + dx, 0, pw - q.w);
      q.y = clamp(s.y + dy, 0, ph - q.h);
    }
    draw();
  } else if (drag.kind === 'marquee') {
    S.marquee.x1 = w.x; S.marquee.y1 = w.y;
    draw();
  }
});

board.addEventListener('pointerup', e => {
  board.classList.remove('panning');
  ptrs.delete(e.pointerId);
  if (pinch && ptrs.size < 2) pinch = null;
  if (S.paletteDrag) return; // lo maneja window
  if (!drag) return;
  if (drag.kind === 'move' && drag.moved) {
    pushUndo(drag.raw);
    S.dirty = true;
    refreshAll();
    saveCurrent();
  } else if (drag.kind === 'marquee') {
    const m = S.marquee;
    if (m) {
      const x0 = Math.min(m.x0, m.x1), x1 = Math.max(m.x0, m.x1);
      const y0 = Math.min(m.y0, m.y1), y1 = Math.max(m.y0, m.y1);
      for (const p of S.pieces) if (p.x < x1 && p.x + p.w > x0 && p.y < y1 && p.y + p.h > y0) S.sel.add(p.id);
      refreshSelection(); draw();
    }
    S.marquee = null;
  }
  drag = null;
  draw();
});

board.addEventListener('pointerleave', () => { S.hover = null; hideTip(); if (!drag) draw(); });
board.addEventListener('pointercancel', e => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  drag = null;
  S.marquee = null;
  board.classList.remove('panning');
  draw();
});

board.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.shiftKey) {
    S.view.x -= e.deltaX;
    S.view.y -= e.deltaY;
    draw();
    return;
  }
  zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * .0018));
}, { passive: false });

mini.addEventListener('pointerdown', e => { miniJump(e); try { mini.setPointerCapture(e.pointerId); } catch {} });
mini.addEventListener('pointermove', e => { if (e.buttons) miniJump(e); });
function miniJump(e) {
  const r = mini.getBoundingClientRect();
  const mw = r.width, mh = r.height, pad = 8;
  const [pw, ph] = plotSize();
  const sc = Math.min((mw - pad * 2) / pw, (mh - pad * 2) / ph);
  const ox = (mw - pw * sc) / 2, oy = (mh - ph * sc) / 2;
  const wx = (e.clientX - r.left - ox) / sc, wy = (e.clientY - r.top - oy) / sc;
  const v = vw();
  S.view.x = v.width / 2 - wx * CELL * S.view.zoom;
  S.view.y = v.height / 2 - wy * CELL * S.view.zoom;
  draw();
}

/* ---------- piezas ---------- */
function showTip(e, p) {
  const tip = $('#tip');
  if (!p) { hideTip(); return; }
  const b = def(p);
  const inf = INF[p.name];
  const parts = [];
  if (b.civ) parts.push(L(`+${b.civ} ciudadanos`, `+${b.civ} citizens`));
  if (b.jobs) parts.push(L(`${b.jobs} trabajadores`, `${b.jobs} workers`));
  if (b.slots) parts.push(`${b.slots} ${L('slots mil.', 'mil. slots')}`);
  if (inf) parts.push(`${L('radio', 'radius')} ${radiusOf(p.name)}`);
  if (b.cost != null) parts.push(money(b.cost));
  const badges = badgesFor(p);
  const boost = [];
  if (badges.speed) boost.push(`+${badges.speed}% ${L('vel', 'spd')}`);
  if (badges.dmg) boost.push(`+${badges.dmg}% ${L('daño', 'damage')}`);
  if (badges.veh) boost.push(`+${badges.veh}% ${L('HP veh', 'veh HP')}`);
  if (badges.air) boost.push(`+${badges.air}% ${L('HP aire', 'air HP')}`);
  if (badges.mutation) boost.push(`${L('mutación', 'mutation')} ×${badges.mutation === 2 ? 2 : 1}`);
  tip.innerHTML = `<b>${esc(p.name)}</b>
    <div class="m">${esc(b.rarity)} · ${gLabel(b.group)} · ${p.w}×${p.h}</div>
    ${parts.length ? `<div class="m">${esc(parts.join(' · '))}</div>` : ''}
    ${inf ? `<div class="m">${esc(effectText(p.name))}</div>` : ''}
    ${boost.length ? `<div style="color:#9be8a8">${esc(boost.join(' · '))}</div>` : ''}`;
  tip.hidden = false;
  const bw = wrap.getBoundingClientRect();
  let x = e.clientX - bw.left + 14, y = e.clientY - bw.top + 16;
  const tw = tip.offsetWidth, th = tip.offsetHeight;
  if (x + tw > bw.width - 8) x = e.clientX - bw.left - tw - 12;
  if (y + th > bw.height - 8) y = e.clientY - bw.top - th - 12;
  tip.style.left = Math.max(6, x) + 'px';
  tip.style.top = Math.max(6, y) + 'px';
}
function hideTip() { const t = $('#tip'); if (t) t.hidden = true; }

function byId(id) { return S.pieces.find(p => p.id === id); }function pieceAt(x, y) {
  for (let i = S.pieces.length - 1; i >= 0; i--) {
    const p = S.pieces[i];
    if (x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h) return p;
  }
  return null;
}
function addPiece(name, x, y, forced) {
  const s = forced || sizeOf(name);
  if (!s) { askSize(name, sz => addPiece(name, x, y, sz)); return null; }
  const [pw, ph] = plotSize();
  const w = s[0], h = s[1];
  x = clamp(Math.round(x), 0, pw - w); y = clamp(Math.round(y), 0, ph - h);
  pushUndo();
  const p = { id: S.nextId++, name, x, y, w, h, color: '', label: '' };
  S.pieces.push(p);
  S.sel.clear(); S.sel.add(p.id);
  S.dirty = true;
  loadImg(name);
  refreshAll(); saveCurrent();
  return p;
}
function addPieceCentered(name, cx, cy) {
  const s = sizeOf(name);
  if (!s) { askSize(name, () => addPieceCentered(name, cx, cy)); return; }
  addPiece(name, cx - s[0] / 2, cy - s[1] / 2, s);
}
function askSize(name, cb) {
  const b = BY.get(name) || {};
  const body = `
    <div class="small">${L(`El wiki <b>no documenta</b> cuántas celdas ocupa <b>${esc(name)}</b>.<br>Mídelo con el <b>martillo</b> en el juego y pon el ancho × alto. Se recordará para las próximas copias.`, `The wiki <b>does not document</b> how many cells <b>${esc(name)}</b> takes.<br>Measure it with the <b>hammer</b> in-game and set width × height. It will be remembered for future copies.`)}</div>
    <div class="sel-grid" style="margin-top:14px">
      <label class="field">${L('Ancho (celdas)', 'Width (cells)')}<input id="szW" type="number" min="1" step="1" value="1"></label>
      <label class="field">${L('Alto (celdas)', 'Height (cells)')}<input id="szH" type="number" min="1" step="1" value="1"></label>
    </div>
    <div class="sel-actions" id="szPresets">
      ${[1, 2, 3, 4, 6, 8, 10].map(n => `<button class="mini-btn" data-preset="${n}">${n}×${n}</button>`).join('')}
    </div>`;
  modal({
    title: L('Tamaño de ', 'Size of ') + (b.name || name),
    body, small: true,
    foot: `<button class="btn" data-close>${L('Cancelar', 'Cancel')}</button><button class="btn gold" id="szOk">${L('Colocar', 'Place')}</button>`
  });
  const w = $('#szW'), h = $('#szH');
  $('#szPresets').addEventListener('click', e => {
    const p = e.target.closest('[data-preset]'); if (!p) return;
    w.value = p.dataset.preset; h.value = p.dataset.preset;
  });
  const ok = () => {
    const W = clamp(parseFloat(w.value) || 1, 1, 64);
    const H = clamp(parseFloat(h.value) || 1, 1, 64);
    S.sizes[name] = [W, H]; saveSizes();
    closeModal();
    renderPalette();
    cb([W, H]);
  };
  $('#szOk').addEventListener('click', ok);
  for (const inp of [w, h]) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } });
  setTimeout(() => { w.focus(); w.select(); }, 50);
}
function deleteSel() {
  if (!S.sel.size) return;
  pushUndo();
  S.pieces = S.pieces.filter(p => !S.sel.has(p.id));
  S.sel.clear();
  S.dirty = true;
  refreshAll(); saveCurrent();
}
function rotateSel() {
  if (!S.sel.size) return;
  const [pw, ph] = plotSize();
  pushUndo();
  for (const id of S.sel) {
    const p = byId(id); if (!p) continue;
    const t = p.w; p.w = p.h; p.h = t;
    p.x = clamp(p.x, 0, pw - p.w); p.y = clamp(p.y, 0, ph - p.h);
  }
  refreshAll(); saveCurrent();
}
let clipboard = [];
function copySel() {
  if (!S.sel.size) return;
  const sel = S.pieces.filter(p => S.sel.has(p.id));
  const minx = Math.min(...sel.map(p => p.x)), miny = Math.min(...sel.map(p => p.y));
  clipboard = sel.map(p => ({ name: p.name, x: p.x - minx, y: p.y - miny, w: p.w, h: p.h, color: p.color, label: p.label }));
  toast(L(`${sel.length} pieza(s) copiadas`, `${sel.length} piece(s) copied`));
}
function pasteSel(offset = 1) {
  if (!clipboard.length) return;
  const [pw, ph] = plotSize();
  pushUndo();
  S.sel.clear();
  for (const c of clipboard) {
    const p = { id: S.nextId++, name: c.name, x: clamp(c.x + offset, 0, pw - c.w), y: clamp(c.y + offset, 0, ph - c.h), w: c.w, h: c.h, color: c.color, label: c.label };
    S.pieces.push(p); S.sel.add(p.id);
  }
  refreshAll(); saveCurrent();
}
function duplicateSel() { copySel(); pasteSel(1); }

/* ---------- arrastrar desde la paleta ---------- */
const paletteEl = $('#palette');
paletteEl.addEventListener('pointerdown', e => {
  const item = e.target.closest('.pal-item');
  if (!item || e.button) return;
  e.preventDefault();
  S.paletteDrag = item.dataset.name;
  S.paletteStart = { x: e.clientX, y: e.clientY };
  S.paletteMoved = false;
  S.paletteTouch = e.pointerType === 'touch';
  board.classList.add('place');
  loadImg(S.paletteDrag);
  const w = toWorld(e.clientX, e.clientY);
  const s = placeholderSize(S.paletteDrag);
  S.ghost = { name: S.paletteDrag, x: Math.round(w.x - s[0] / 2), y: Math.round(w.y - s[1] / 2), w: s[0], h: s[1], bad: false };
  draw();
});
paletteEl.addEventListener('dblclick', e => {
  if (Date.now() - (S.touchTapAt || 0) < 600) return; // en táctil ya se colocó con el toque
  const item = e.target.closest('.pal-item');
  if (!item) return;
  const [pw, ph] = plotSize();
  addPieceCentered(item.dataset.name, pw / 2, ph / 2);
});
paletteEl.addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const item = e.target.closest('.pal-item');
  if (!item) return;
  e.preventDefault();
  const [pw, ph] = plotSize();
  addPieceCentered(item.dataset.name, pw / 2, ph / 2);
});
window.addEventListener('pointermove', e => {
  if (!S.paletteDrag) return;
  if (S.paletteStart && !S.paletteMoved && Math.hypot(e.clientX - S.paletteStart.x, e.clientY - S.paletteStart.y) > 8) {
    S.paletteMoved = true;
  }
  const r = board.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  if (!inside) { S.ghost = null; draw(); return; }
  const w = toWorld(e.clientX, e.clientY);
  const [pw, ph] = plotSize();
  const s = placeholderSize(S.paletteDrag);
  const g = { name: S.paletteDrag, x: Math.round(w.x - s[0] / 2), y: Math.round(w.y - s[1] / 2), w: s[0], h: s[1], bad: false };
  g.bad = g.x < 0 || g.y < 0 || g.x + s[0] > pw || g.y + s[1] > ph || overlapsAny(g);
  S.ghost = g;
  draw();
});
window.addEventListener('pointerup', e => {
  if (!S.paletteDrag) return;
  const r = board.getBoundingClientRect();
  const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  const name = S.paletteDrag;
  const moved = S.paletteMoved;
  const touch = S.paletteTouch;
  S.paletteDrag = null; S.ghost = null; S.paletteStart = null; S.paletteMoved = false; S.paletteTouch = false;
  board.classList.remove('place');
  if (inside && moved) {
    const w = toWorld(e.clientX, e.clientY);
    addPieceCentered(name, w.x, w.y);
  } else if (!moved && touch) {
    // toque en la paleta (móvil): lo coloca en el centro
    S.touchTapAt = Date.now();
    const [pw, ph] = plotSize();
    addPieceCentered(name, pw / 2, ph / 2);
  } else draw();
});
window.addEventListener('pointercancel', () => {
  if (!S.paletteDrag) return;
  S.paletteDrag = null; S.ghost = null; S.paletteStart = null; S.paletteMoved = false; S.paletteTouch = false;
  board.classList.remove('place');
  draw();
});

/* ---------- teclado ---------- */
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
  if (e.code === 'Space' && !typing) { spaceDown = true; board.classList.add('pan'); }
  if (typing) return;
  const mod = e.ctrlKey || e.metaKey;
  if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); return; }
  if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); return; }
  if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); savePlan(); return; }
  if (mod && e.key.toLowerCase() === 'c') { e.preventDefault(); copySel(); return; }
  if (mod && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteSel(1); return; }
  if (mod && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSel(); return; }
  if (mod && e.key.toLowerCase() === 'a') { e.preventDefault(); S.sel = new Set(S.pieces.map(p => p.id)); refreshSelection(); draw(); return; }
  if (e.key === 'Escape') { closeModal(); S.sel.clear(); S.marquee = null; refreshSelection(); draw(); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSel(); return; }
  if (e.key.toLowerCase() === 'r') { rotateSel(); return; }
  if (e.key.toLowerCase() === 'v') { setTool('select'); return; }
  if (e.key.toLowerCase() === 'h') { setTool('pan'); return; }
  if (e.key.toLowerCase() === 'g') { toggle('grid'); return; }
  if (e.key.toLowerCase() === 'e') { toggle('rings'); return; }
  if (e.key.toLowerCase() === 's') { toggle('snap'); return; }
  if (e.key.toLowerCase() === 'f') { fit(); return; }
  if (e.key === '[') { togglePanel('left'); return; }
  if (e.key === ']') { togglePanel('right'); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    e.preventDefault();
    const step = e.shiftKey ? 5 : 1;
    const [pw, ph] = plotSize();
    pushUndo();
    for (const id of S.sel) {
      const p = byId(id); if (!p) continue;
      if (e.key === 'ArrowUp') p.y = clamp(p.y - step, 0, ph - p.h);
      if (e.key === 'ArrowDown') p.y = clamp(p.y + step, 0, ph - p.h);
      if (e.key === 'ArrowLeft') p.x = clamp(p.x - step, 0, pw - p.w);
      if (e.key === 'ArrowRight') p.x = clamp(p.x + step, 0, pw - p.w);
    }
    refreshAll(); saveCurrent();
  }
});
document.addEventListener('keyup', e => {
  if (e.code === 'Space') { spaceDown = false; board.classList.remove('pan'); }
});

/* ============================== PANELES ============================== */
function refreshAll() {
  const [pw, ph] = plotSize();
  for (const p of S.pieces) {
    p.w = Math.max(1, Math.min(p.w, pw));
    p.h = Math.max(1, Math.min(p.h, ph));
    p.x = clamp(p.x, 0, pw - p.w);
    p.y = clamp(p.y, 0, ph - p.h);
  }
  COV = coverageMap();
  renderSelCard();
  renderResumen();
  renderEstatuas();
  renderEdificios();
  renderAjustes();
  updateStatus();
  draw();
  $('#zoomLabel').textContent = Math.round(S.view.zoom * 100) + '%';
  $$('[data-act="undo"]').forEach(b => b.disabled = !S.undo.length);
  $$('[data-act="redo"]').forEach(b => b.disabled = !S.redo.length);
}
function updateStatus() {
  const t = totals(), inc = income();
  const [pw, ph] = plotSize();
  $('#welcome').hidden = welcomeClosed || S.pieces.length > 0;
  $('#stCount').textContent = L(`${t.pieces} piezas`, `${t.pieces} pieces`);
  $('#stArea').textContent = `${((t.area / (pw * ph)) * 100).toFixed(1)}% ${L('del terreno', 'of the plot')}`;
  $('#stCiv').innerHTML = `${L('Ciudadanos', 'Citizens')} <b>${fmt(t.citizens)}</b>/${fmt(t.civCap)}`;
  $('#stTroops').innerHTML = `${L('Tropas', 'Troops')} <b>${t.troops}</b>/${t.troopCap}`;
  $('#stIncome').innerHTML = `${L('Ingreso', 'Income')} <b>${inc.unknown ? L('fija precios', 'set prices') : inc.perMin ? money(inc.perMin) + '/min' : '—'}</b>`;
  const bad = S.pieces.filter(p => overlapsAny(p)).length;
  const w = $('#stOver'); w.hidden = !bad; w.textContent = bad ? L(`⚠ ${bad} solapadas`, `⚠ ${bad} overlapping`) : '';
  $('#overlapWarn').hidden = !bad;
  $('#planName').value = S.name;
}
function refreshSelection() { renderSelCard(); draw(); }

/* ---------- tarjeta de selección ---------- */
function renderSelCard() {
  const el = $('#selCard');
  if (!S.sel.size) { el.hidden = true; el.innerHTML = ''; return; }
  el.hidden = false;
  if (S.sel.size > 1) {
    el.innerHTML = `<div class="sel-head"><div class="sel-title">${S.sel.size} ${L('piezas seleccionadas', 'pieces selected')}</div></div>
      <div class="sel-actions">
        <button class="mini-btn" data-sel="rot">${L('Girar', 'Rotate')}</button>
        <button class="mini-btn" data-sel="dup">${L('Duplicar', 'Duplicate')}</button>
        <button class="mini-btn" data-sel="del">${L('Borrar', 'Delete')}</button>
      </div>`;
    return;
  }
  const p = byId([...S.sel][0]); if (!p) { el.hidden = true; return; }
  const b = def(p);
  const inf = INF[p.name];
  const badges = badgesFor(p);
  const facts = [];
  if (b.civ) facts.push([L('Civiles', 'Civilians'), '+' + b.civ, 'good']);
  if (b.jobs) facts.push([L('Trabajadores', 'Workers'), b.jobs, '']);
  if (b.slots) facts.push([L('Slots', 'Slots'), b.slots, '']);
  if (b.strength) facts.push([L('Fuerza', 'Strength'), fmt(b.strength), '']);
  if (inf) facts.push([L('Radio', 'Radius'), radiusOf(p.name) + L(' celdas', ' cells'), 'good']);
  if (b.cost != null) facts.push([L('Coste', 'Cost'), money(b.cost), '']);
  if (b.buildSec != null) facts.push([L('Construcción', 'Build time'), b.buildText, '']);
  const boost = [];
  if (badges.speed) boost.push(`+${badges.speed}% ${L('velocidad', 'speed')}`);
  if (badges.dmg) boost.push(`+${badges.dmg}% ${L('daño', 'damage')}`);
  if (badges.veh) boost.push(`+${badges.veh}% ${L('HP vehículos', 'vehicle HP')}`);
  if (badges.air) boost.push(`+${badges.air}% ${L('HP aéreo', 'air HP')}`);
  if (badges.mutation) boost.push(`${L('mutación', 'mutation')} ×${badges.mutation === 2 ? '2' : '1'}`);

  el.innerHTML = `<div class="sel-head">
      ${b.img ? `<img class="sel-img" src="${esc(b.img)}" alt="" ${b.imgRemote ? `onerror="this.onerror=null;this.src='${esc(b.imgRemote)}'"` : ''}>` : `<div class="sel-img"></div>`}
      <div style="min-width:0">
        <div class="sel-title">${esc(p.name)}</div>
        <div class="sel-sub">
          <span class="dot" style="display:inline-block;background:${(RCOL[b.rarity] || RCOL.Unsorted)[0]}"></span>
          ${esc(b.rarity)} · ${gLabel(b.group)}
        </div>
      </div>
    </div>
    ${(() => {
      if (S.sizes[p.name]) return `<div class="small" style="margin-bottom:6px">${L('Tamaño definido por ti (puedes cambiarlo con W/H).', 'Size set by you (you can change it with W/H).')}</div>`;
      if (b.sizeKind === 'community') return `<div class="small" style="margin-bottom:6px">${L(`Tamaño aportado por la comunidad (${b.w}×${b.h}). Puedes cambiarlo con W/H.`, `Community-reported size (${b.w}×${b.h}). You can change it with W/H.`)}</div>`;
      if (b.sizeKind === 'tile') return `<div class="small" style="margin-bottom:6px">${L(`Loseta de decoración 1×1 según su tipo (${b.type || 'Path/Cosmetic'}). Editable con W/H.`, `1×1 decoration tile by its type (${b.type || 'Path/Cosmetic'}). Editable with W/H.`)}</div>`;
      if (b.size === null || b.sizeKind === 'unknown') return `<div class="small" style="margin-bottom:6px;color:#ffc78a">${L('⚠ El wiki no documenta el tamaño de este edificio. Mídelo con el martillo en el juego y ajusta W/H; se guardará para las próximas copias.', '⚠ The wiki does not document this building size. Measure it with the hammer in-game and set W/H; it will be saved for future copies.')}</div>`;
      return '';
    })()}
    <div class="sel-facts">${facts.map(f => `<span class="fact ${f[2] || ''}">${f[0]}: ${f[1]}</span>`).join('')}</div>
    ${boost.length ? `<div class="sel-facts">${boost.map(t => `<span class="fact good">${esc(t)}</span>`).join('')}</div>` : ''}
    ${inf ? `<div class="sel-facts"><span class="fact">${esc(effectText(p.name))}</span></div>` : ''}
    <div class="sel-grid">
      <label class="field">${L('Ancho', 'Width')}<input type="number" min="1" step="1" value="${p.w}" data-size="w"></label>
      <label class="field">${L('Alto', 'Height')}<input type="number" min="1" step="1" value="${p.h}" data-size="h"></label>
      <label class="field">${L('Nombre', 'Name')}<input value="${esc(p.label || '')}" placeholder="${esc(p.name)}" data-label></label>
      <label class="field">${L('Color', 'Color')}<input type="color" value="${p.color || '#ff9a3c'}" data-color></label>
    </div>
    <div class="sel-actions">
      <button class="mini-btn" data-sel="rot">${L('Girar (R)', 'Rotate (R)')}</button>
      <button class="mini-btn" data-sel="dup">${L('Duplicar', 'Duplicate')}</button>
      <button class="mini-btn" data-sel="sizeall">${L('Tamaño a todas', 'Size to all')}</button>
      <button class="mini-btn danger" data-sel="del">${L('Borrar', 'Delete')}</button>
    </div>`;
}

$('#selCard').addEventListener('change', e => {
  const p = byId([...S.sel][0]); if (!p) return;
  const t = e.target;
  if (t.dataset.size) {
    pushUndo();
    p[t.dataset.size] = Math.max(1, parseFloat(t.value) || 1);
    const [pw, ph] = plotSize();
    p.x = clamp(p.x, 0, pw - p.w); p.y = clamp(p.y, 0, ph - p.h);
    S.sizes[p.name] = [p.w, p.h]; saveSizes();
    refreshAll(); saveCurrent();
  } else if (t.dataset.label != null) {
    pushUndo(); p.label = t.value.trim(); refreshAll(); saveCurrent();
  } else if (t.dataset.color != null) {
    pushUndo(); p.color = t.value; draw(); saveCurrent();
  }
});
$('#selCard').addEventListener('click', e => {
  const btn = e.target.closest('[data-sel]'); if (!btn) return;
  const p = byId([...S.sel][0]);
  if (btn.dataset.sel === 'rot') rotateSel();
  if (btn.dataset.sel === 'dup') duplicateSel();
  if (btn.dataset.sel === 'del') deleteSel();
  if (btn.dataset.sel === 'sizeall' && p) {
    S.sizes[p.name] = [p.w, p.h]; saveSizes();
    for (const q of S.pieces) if (q.name === p.name) { q.w = p.w; q.h = p.h; }
    refreshAll(); saveCurrent();
    toast(L('Tamaño aplicado a todas las ', 'Size applied to all ') + p.name);
  }
});

function effectText(name) {
  const inf = INF[name];
  if (!inf) return '';
  if (inf.kind === 'speed') return L(`+${inf.val}% velocidad de trabajadores en radio`, `+${inf.val}% worker speed in radius`);
  if (inf.kind === 'mil') {
    const parts = [];
    if (inf.dmg) parts.push(`+${inf.dmg}% ${L('daño', 'damage')}`);
    if (inf.veh) parts.push(`+${inf.veh}% ${L('HP vehículos', 'vehicle HP')}`);
    if (inf.air) parts.push(`+${inf.air}% ${L('HP aéreo', 'air HP')}`);
    if (inf.inf) parts.push(`+${inf.inf}% ${L('infantería', 'infantry')}`);
    return (parts.join(' · ') || L('Bonus militar', 'Military bonus')) + L(' (no acumulable)', ' (not stackable)');
  }
  if (inf.kind === 'lab') return L(`+${inf.mutationPct || 25}% mutación de granjas en radio`, `+${inf.mutationPct || 25}% farm mutation chance in radius`);
  return L('Decorativo / sin bonus', 'Decorative / no bonus');
}

/* ---------- resumen ---------- */
function renderResumen() {
  const t = totals(), inc = income();
  const over = (v, c) => v > c ? 'over' : '';
  const stat = (k, v, sub, cls = '') => `<div class="stat ${cls}"><div class="k">${k}</div><div class="v">${v}${sub ? ` <small>${sub}</small>` : ''}</div></div>`;
  const used = Object.values(inc.res).sort((a, b) => (b.income || 0) - (a.income || 0));
  const pane = $('[data-pane="resumen"]');
  pane.innerHTML = `
    <div class="block">
      <div class="block-title">${L('Base', 'Base')}</div>
      <div class="stat-grid">
        ${stat(L('Ciudadanos', 'Citizens'), fmt(t.citizens), '/' + fmt(t.civCap), over(t.civ, t.civCap))}
        ${stat(L('Trabajadores', 'Workers'), fmt(t.jobs), t.citizens ? Math.round(inc.staff * 100) + '% ' + L('cubierto', 'covered') : '', inc.staff < 1 ? 'over' : '')}
        ${stat(L('Casas', 'Houses'), t.houses, '')}
        ${stat(L('Edificios', 'Buildings'), t.pieces, '')}
        ${stat(L('Tropas', 'Troops'), t.troops, '/' + t.troopCap, over(t.troops, t.troopCap))}
        ${stat(L('Poder', 'Power'), fmt(t.power), L('fuerza', 'strength'))}
        ${stat(L('Constructores', 'Builders'), t.builders, '/' + t.builderCap, over(t.builders, t.builderCap))}
        ${stat(L('Cohetes', 'Rockets'), t.rockets, '/' + t.rocketCap, over(t.rockets, t.rocketCap))}
        ${stat(L('Super workers', 'Super workers'), fmt(S.settings.sw), t.swMax ? '/ ' + t.swMax : '/ —')}
        ${stat(L('Celdas usadas', 'Cells used'), fmt(t.area), L('de ', 'of ') + (plotSize()[0] * plotSize()[1]))}
        ${stat(L('Coste total', 'Total cost'), money(t.cost), '', 'wide')}
      </div>
    </div>
    <div class="block">
      <div class="block-title">${L('Ingreso estimado', 'Estimated income')}</div>
      <div class="stat-grid">
        ${stat(L('Por minuto', 'Per minute'), inc.unknown ? L('fija precios', 'set prices') : money(inc.perMin), '', 'wide')}
        ${stat(L('Por hora', 'Per hour'), inc.unknown ? '—' : money(inc.perMin * 60), '')}
        ${stat(L('Gemas', 'Gems'), inc.gemsHr ? fmt(inc.gemsHr) + '/h' : '—', '')}
        ${stat(L('Multiplicador', 'Multiplier'), '×' + (inc.mult || 1).toFixed(2), L('bonus + mercado', 'bonus + market'))}
        ${stat(L('Personal', 'Staff'), Math.round(inc.staff * 100) + '%', L('mano de obra', 'workforce'))}
      </div>
      <div class="rows" style="margin-top:6px">
        <div class="row"><span class="muted">${L('Base (recursos)', 'Base (resources)')}</span><span class="num">${money(inc.base)}/min</span></div>
        <div class="row"><span class="muted">${L('Conquistados + generales + caja', 'Conquests + generals + cash')}</span><span class="num">×${inc.bonus.toFixed(2)}</span></div>
        <div class="row"><span class="muted">${L('Mercado', 'Market')}</span><span class="num">×${inc.market.toFixed(2)}</span></div>
        <div class="row"><span class="muted">${L('Pase x2 dinero', 'x2 Money pass')}</span><span class="num">×${inc.pass}</span></div>
      </div>
    </div>
    <div class="block">
      <div class="block-title">${L('Recursos por minuto', 'Resources per minute')}</div>
      ${used.length ? `<div class="rows">${used.map(r => `
        <div class="row"><span>${esc(r.name)} <span class="muted">×${fmt(r.units)} ${r.price != null ? '@ $' + fmt(r.price) : L('sin precio', 'no price')}</span></span>
        <span class="money">${money(r.income || 0)}</span></div>`).join('')}</div>`
      : `<div class="empty">${L('Coloca fábricas o granjas para ver el ingreso', 'Place factories or farms to see income')}</div>`}
    </div>
    <div class="block">
      <div class="block-title">${L('Avisos', 'Warnings')}</div>
      ${warnings(t, inc).map(w => `<div class="row"><span class="muted">${w}</span></div>`).join('') || `<div class="empty">${L('Todo en orden 🎉', 'All good 🎉')}</div>`}
    </div>`;
}
function warnings(t, inc) {
  const out = [];
  const bad = S.pieces.filter(p => overlapsAny(p));
  if (bad.length) out.push(L(`⚠ ${bad.length} edificio(s) se solapan`, `⚠ ${bad.length} building(s) overlap`));
  if (t.civ > t.civCap) out.push(L(`⚠ Te pasas de ciudadanos (${t.citizens}/${t.civCap})`, `⚠ Over the citizen cap (${t.citizens}/${t.civCap})`));
  if (t.jobs > t.citizens) out.push(L(`⚠ Faltan trabajadores: ${t.jobs} puestos, ${t.citizens} ciudadanos`, `⚠ Not enough workers: ${t.jobs} jobs, ${t.citizens} citizens`));
  if (t.builders > t.builderCap) out.push(L(`⚠ Constructores ${t.builders}/${t.builderCap}`, `⚠ Builders ${t.builders}/${t.builderCap}`));
  if (t.troops > t.troopCap) out.push(L(`⚠ Tropas ${t.troops}/${t.troopCap}`, `⚠ Troops ${t.troops}/${t.troopCap}`));
  if (!S.pieces.length) out.push(L('Añade edificios desde el panel izquierdo', 'Add buildings from the left panel'));
  const st = S.pieces.filter(isStatue);
  if (st.length) {
    let useless = 0;
    for (const s of st) if (!(COV.get(s.id)?.size)) useless++;
    if (useless) out.push(L(`◯ ${useless} estatua(s) no cubren nada`, `◯ ${useless} statue(s) cover nothing`));
  }
  if (inc.unknown) out.push(L('💲 Hay recursos sin precio: edítalos en Ajustes → Precios', '💲 Some resources have no price: edit them in Settings → Prices'));
  return out;
}

/* ---------- estatuas ---------- */
function renderEstatuas() {
  const pane = $('[data-pane="estatuas"]');
  const statues = S.pieces.filter(isStatue);
  if (!statues.length) {
    pane.innerHTML = `<div class="empty">${L('No hay estatuas ni edificios con radio.<br><br>Busca “Statue” en el panel izquierdo o activa <b>Solo con radio</b>.', 'No statues or radius buildings yet.<br><br>Search “Statue” in the left panel or enable <b>Only with radius</b>.')}</div>`;
    return;
  }
  const rows = statues.map(s => {
    const cov = COV.get(s.id) || new Set();
    const r = radiusOf(s.name);
    const b = def(s);
    const inf = INF[s.name];
    const targets = [...cov].map(id => byId(id)).filter(Boolean);
    const mil = targets.filter(isMilitary).length;
    const prod = targets.filter(isProducer).length;
    const pct = Math.min(100, (cov.size / Math.max(1, S.pieces.length - 1)) * 100);
    return `<div class="statue ${S.sel.has(s.id) ? 'on' : ''}" data-statue="${s.id}">
      <div class="statue-head">
        ${b.img ? `<img class="sel-img" style="width:30px;height:30px" src="${esc(b.img)}" alt="" ${b.imgRemote ? `onerror="this.onerror=null;this.src='${esc(b.imgRemote)}'"` : ''}>` : ''}
        <div class="statue-name">${esc(s.name)}</div>
        <span class="tag">r ${r}</span>
      </div>
      <div class="statue-meta">${esc(effectText(s.name))}</div>
      <div class="statue-meta">${L(`Cubre <b>${cov.size}</b> edificios · ${prod} producción · ${mil} militar`, `Covers <b>${cov.size}</b> buildings · ${prod} production · ${mil} military`)}</div>
      <div class="bar"><i style="width:${pct}%"></i></div>
    </div>`;
  }).join('');
  pane.innerHTML = `<div class="block">
      <div class="block-title">${L(`Estatuas colocadas (${statues.length})`, `Placed statues (${statues.length})`)}</div>
      ${rows}
      <div class="small">${L('Haz clic en una estatua para ver su radio en el plano. Los bonus no se acumulan: gana el más fuerte.', 'Click a statue to see its radius on the map. Bonuses do not stack: the strongest one wins.')}</div>
    </div>`;
}
$('[data-pane="estatuas"]').addEventListener('click', e => {
  const card = e.target.closest('[data-statue]'); if (!card) return;
  const id = +card.dataset.statue;
  S.sel.clear(); S.sel.add(id);
  const p = byId(id);
  if (p) focusOn(p);
  refreshSelection(); renderEstatuas();
});

/* ---------- edificios colocados ---------- */
function renderEdificios() {
  const pane = $('[data-pane="edificios"]');
  if (!S.pieces.length) {
    pane.innerHTML = `<div class="empty">${L('Aún no hay edificios.<br>Arrastra alguno desde el panel izquierdo.', 'No buildings yet.<br>Drag one from the left panel.')}</div>`;
    return;
  }
  const inc = income();
  const groups = {};
  for (const p of S.pieces) (groups[p.name] = groups[p.name] || []).push(p);
  let rows = Object.entries(groups).map(([name, list]) => {
    const b = BY.get(name) || {};
    const g = inc.groups[name];
    const price = g ? (S.prices[g.res] != null ? S.prices[g.res] : (b.prod ? b.prod.price : null)) : null;
    const perMin = g && price != null ? g.units * price * inc.mult : 0;
    const badges = badgesFor(list[0]);
    const cost = (b.cost || 0) * list.length;
    const badgesTxt = [
      badges.speed ? `+${badges.speed}% ${L('vel', 'spd')}` : '',
      badges.dmg ? `+${badges.dmg}% ${L('daño', 'damage')}` : '',
      badges.veh ? `+${badges.veh}% ${L('HP veh', 'veh HP')}` : '',
      badges.air ? `+${badges.air}% ${L('HP aire', 'air HP')}` : '',
      badges.mutation ? `${L('mut', 'mut')} ×${badges.mutation === 2 ? 2 : 1}` : ''
    ].filter(Boolean);
    return { name, list, b, g, perMin, cost, badgesTxt };
  }).sort((a, b) => b.perMin - a.perMin || b.list.length - a.list.length || a.name.localeCompare(b.name));

  pane.innerHTML = `<div class="block">
    <div class="block-title">${L(`${S.pieces.length} piezas · ${rows.length} tipos`, `${S.pieces.length} pieces · ${rows.length} types`)}</div>
    <div class="rows">
      ${rows.map(r => `
        <div class="row" data-group="${esc(r.name)}" style="align-items:center;cursor:pointer;gap:8px">
          ${r.b.img ? `<img src="${esc(r.b.img)}" style="width:26px;height:26px;border-radius:6px;object-fit:cover;flex:0 0 auto" alt="" ${r.b.imgRemote ? `onerror="this.onerror=null;this.src='${esc(r.b.imgRemote)}'"` : ''}>` : ''}
          <span style="flex:1;min-width:0">
            <b style="font-size:12.5px">${esc(r.name)}</b> <span class="muted">×${r.list.length}</span><br>
            <span class="small">${r.list[0].w}×${r.list[0].h} · ${money(r.cost)}${r.perMin ? ' · ' + money(r.perMin) + '/min' : ''}</span>
            ${r.badgesTxt.length ? `<br><span class="small" style="color:#9be8a8">${esc(r.badgesTxt.join(' · '))}</span>` : ''}
          </span>
          ${r.g ? `<span class="small num" style="text-align:right">${fmt(r.g.units)}<br>${esc(r.g.res)}/min</span>` : ''}
        </div>`).join('')}
    </div>
    <div class="small" style="margin-top:8px">${L('Haz clic en un tipo para seleccionar todas sus piezas. Los ingresos incluyen bonus, mercado y estatua.', 'Click a type to select all its pieces. Income includes bonuses, market and statues.')}</div>
  </div>`;
}
$('[data-pane="edificios"]').addEventListener('click', e => {
  const row = e.target.closest('[data-group]'); if (!row) return;
  S.sel.clear();
  for (const p of S.pieces) if (p.name === row.dataset.group) S.sel.add(p.id);
  refreshSelection();
  const first = S.pieces.find(p => p.name === row.dataset.group);
  if (first) focusOn(first);
});

function focusOn(p) {  const c = center(p);
  const r = vw();
  S.view.zoom = clamp(1.1, 0.2, 3);
  S.view.x = r.width / 2 - c[0] * CELL * S.view.zoom;
  S.view.y = r.height / 2 - c[1] * CELL * S.view.zoom;
  draw();
}

/* ---------- ajustes ---------- */
function renderAjustes() {
  const pane = $('[data-pane="ajustes"]');
  const st = S.settings;
  const chk = (list, group) => list.map(r => {
    const locked = r.needs && !st[group][r.needs];
    const extra = (group === 'research' && /^auto/.test(r.id)) ? L(' · no modelado en el ingreso', ' · not modeled in income') : '';
    return `<label class="check ${locked ? 'locked' : ''}">
      <input type="checkbox" data-group="${group}" data-id="${r.id}" ${st[group][r.id] ? 'checked' : ''} ${locked ? 'disabled' : ''}>
      <span><span class="ct">${esc(r.name)}</span><span class="cn">${esc(r.note || '')}${extra}${locked ? L(' · requiere ', ' · requires ') + esc((list.find(x => x.id === r.needs) || {}).name || r.needs) : ''}</span></span>
    </label>`;
  }).join('');

  const genSel = (i) => `<select data-gen="${i}">${D.generals.map((g, gi) => `<option value="${gi}" ${st.generals[i] === gi ? 'selected' : ''}>${esc(g[0])}${gi ? L(` (+${g[1]}% dinero, +${g[2]}% vel, +${g[3]} civ)`, ` (+${g[1]}% cash, +${g[2]}% spd, +${g[3]} civ)`) : ''}</option>`).join('')}</select>`;
  const cashSel = D.cash.map((c, i) => `<option value="${i}" ${st.cash === i ? 'selected' : ''}>${esc(c[0])}</option>`).join('');
  const conq = D.conquered.map(c => `<label class="field">${esc(c[1])} ${L(`(máx ${c[2]})`, `(max ${c[2]})`)}<input type="number" min="0" max="${c[2]}" step="1" data-conq="${c[0]}" value="${st.conquered[c[0]] || 0}"></label>`).join('');
  const usedRes = [...new Set(S.pieces.filter(isProducer).map(p => def(p).prod.resKey).filter(Boolean))];
  const prices = usedRes.length ? usedRes.map(k => {
    const defP = D.resources.find(r => r.name === k)?.price;
    const v = S.prices[k] != null ? S.prices[k] : defP;
    return `<label class="field">${esc(k)} ${L('($/u)', '($/ea)')}<input type="number" min="0" step="0.01" data-price="${esc(k)}" value="${v != null ? v : ''}"></label>`;
  }).join('') : `<div class="small">${L('Coloca productores para editar precios.', 'Place producers to edit prices.')}</div>`;

  pane.innerHTML = `
    <div class="block"><div class="block-title">${L('Investigación', 'Research')}</div>${chk(D.research, 'research')}</div>
    <div class="block"><div class="block-title">${L('Clan', 'Clan')}</div>${chk(D.clan, 'clan')}</div>
    <div class="block"><div class="block-title">${L('Caja / pase', 'Cash / pass')}</div>
      <label class="field">${L('Nivel de caja', 'Cash tier')}<select data-cash>${cashSel}</select></label>
    </div>
    <div class="block"><div class="block-title">${L('Generales', 'Generals')}</div>
      <div class="sel-grid">${[0, 1, 2].map(i => `<label class="field">${L('General', 'General')} ${i + 1}${genSel(i)}</label>`).join('')}</div>
    </div>
    <div class="block"><div class="block-title">${L('Territorios conquistados', 'Conquered territories')}</div>
      <div class="sel-grid">${conq}</div>
    </div>
    <div class="block"><div class="block-title">${L('Mercado y trabajadores', 'Market & workers')}</div>
      <div class="sel-grid">
        <label class="field">${L('Mercado %', 'Market %')}<input type="number" min="-50" max="200" step="1" data-market value="${st.market || 0}"></label>
        <label class="field">${L('Super workers', 'Super workers')}<input type="number" min="0" step="1" data-sw value="${st.sw || 0}"></label>
      </div>
    </div>
    <div class="block"><div class="block-title">${L('Precios de recursos', 'Resource prices')}</div>
      <div class="sel-grid">${prices}</div>
      <div class="sel-actions"><button class="mini-btn" data-reset-prices>${L('Precios del wiki', 'Wiki prices')}</button></div>
    </div>
    <div class="block"><div class="block-title">${L('Tamaños', 'Sizes')}</div>
      <div class="small">${L('Los tamaños documentados son los del juego. Los que no, los defines al colocar el edificio y puedes cambiarlos en su tarjeta.', 'Documented sizes come from the game. For the rest, you set them when placing the building and can change them in its card.')}</div>
      <div class="sel-actions"><button class="mini-btn" data-reset-sizes>${L('Restablecer tamaños', 'Reset sizes')}</button></div>
    </div>`;
}

$('[data-pane="ajustes"]').addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.group) {
    S.settings[t.dataset.group][t.dataset.id] = t.checked;
    if (!t.checked) {
      const list = t.dataset.group === 'research' ? D.research : D.clan;
      for (const r of list) if (r.needs === t.dataset.id) S.settings[t.dataset.group][r.id] = false;
    }
    saveSettings(); refreshAll();
  } else if (t.dataset.gen != null) {
    S.settings.generals[+t.dataset.gen] = +t.value; saveSettings(); refreshAll();
  } else if (t.dataset.cash != null) {
    S.settings.cash = +t.value; saveSettings(); refreshAll();
  } else if (t.dataset.conq) {
    S.settings.conquered[t.dataset.conq] = clamp(+t.value || 0, 0, 99); saveSettings(); refreshAll();
  } else if (t.dataset.market != null) {
    S.settings.market = clamp(+t.value || 0, -100, 500); saveSettings(); refreshAll();
  } else if (t.dataset.sw != null) {
    S.settings.sw = Math.max(0, +t.value || 0); saveSettings(); refreshAll();
  } else if (t.dataset.price) {
    S.prices[t.dataset.price] = +t.value; savePrices(); refreshAll();
  }
});
$('[data-pane="ajustes"]').addEventListener('click', e => {
  if (e.target.matches('[data-reset-prices]')) { S.prices = {}; savePrices(); refreshAll(); toast(L('Precios del wiki restaurados', 'Wiki prices restored')); }
  if (e.target.matches('[data-reset-sizes]')) { S.sizes = {}; saveSizes(); refreshAll(); toast(L('Tamaños restablecidos', 'Sizes reset')); }
});

/* ============================== TABS / TOOLBAR ============================== */
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('.tab'); if (!b) return;
  $$('.tab').forEach(x => {
    const on = x === b;
    x.classList.toggle('on', on);
    x.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  $$('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === b.dataset.tab));
});
$('#tabs').addEventListener('keydown', e => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  const tabs = [...$$('.tab')];
  const i = tabs.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
  next.focus();
  next.click();
});

function setTool(t) {
  S.tool = t;
  $$('[data-tool]').forEach(b => {
    const on = b.dataset.tool === t;
    b.classList.toggle('on', on);
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
  board.classList.toggle('pan', t === 'pan');
}
function toggle(k) {
  S[k] = !S[k];
  const b = $(`[data-toggle="${k}"]`);
  if (b) {
    b.classList.toggle('on', S[k]);
    b.setAttribute('aria-pressed', S[k] ? 'true' : 'false');
  }
  if (k === 'mini') mini.style.display = S.mini ? '' : 'none';
  draw();
}

$('.board-tools').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tool) setTool(b.dataset.tool);
  if (b.dataset.toggle) toggle(b.dataset.toggle);
  const a = b.dataset.act;
  const rr = board.getBoundingClientRect();
  const mx = rr.left + rr.width / 2, my = rr.top + rr.height / 2;
  if (a === 'zoomIn') zoomAt(mx, my, 1.18);
  if (a === 'zoomOut') zoomAt(mx, my, 1 / 1.18);
  if (a === 'fit') fit();
  if (a === 'undo') undo();
  if (a === 'redo') redo();
});

$('#search').addEventListener('input', e => { palQuery = e.target.value.trim().toLowerCase(); renderPalette(); });
$('#chips').addEventListener('click', e => {
  const c = e.target.closest('.chip'); if (!c) return;
  palCat = c.dataset.cat; renderChips(); renderPalette();
});
$('#onlyRanges').addEventListener('change', renderPalette);
$('#onlyOwned').addEventListener('change', renderPalette);
$('#openCatalog').addEventListener('click', openCatalog);
$('#toggleFilters').addEventListener('click', () => $('#filters').hidden = !$('#filters').hidden);
$('#planName').addEventListener('input', e => { S.name = e.target.value || 'Sin nombre'; saveCurrent(); });

/* cajones en pantallas estrechas */
const appEl = $('#app');
function syncDrawers() {
  $('#drawerLeft').setAttribute('aria-expanded', appEl.classList.contains('left-open') ? 'true' : 'false');
  $('#drawerRight').setAttribute('aria-expanded', appEl.classList.contains('right-open') ? 'true' : 'false');
}
$('#drawerLeft').addEventListener('click', e => {
  e.stopPropagation();
  appEl.classList.toggle('left-open');
  appEl.classList.remove('right-open');
  syncDrawers();
});
$('#drawerRight').addEventListener('click', e => {
  e.stopPropagation();
  appEl.classList.toggle('right-open');
  appEl.classList.remove('left-open');
  syncDrawers();
});
board.addEventListener('pointerdown', () => { appEl.classList.remove('left-open', 'right-open'); syncDrawers(); });
$('#left').addEventListener('pointerdown', e => e.stopPropagation());
$('#right').addEventListener('pointerdown', e => e.stopPropagation());

/* bienvenida */
$('#welcomeOk').addEventListener('click', () => {
  welcomeClosed = true;
  try { localStorage.setItem('mwpl.welcome', '1'); } catch {}
  $('#welcome').hidden = true;
});
$('#welcomeHelp').addEventListener('click', () => openHelp());

/* ocultar/mostrar paneles para despejar el mapa */
function applyPanels() {
  const rootEl = $('#app');
  rootEl.classList.toggle('hide-left', !!panels.left);
  rootEl.classList.toggle('hide-right', !!panels.right);
  const el = $('#edgeLeft'), er = $('#edgeRight');
  if (el) {
    el.classList.toggle('on', !!panels.left);
    el.textContent = panels.left ? '▶' : '◀';
    el.title = L((panels.left ? 'Mostrar' : 'Ocultar') + ' el panel de edificios ( [ )', (panels.left ? 'Show' : 'Hide') + ' the buildings panel ( [ )');
  }
  if (er) {
    er.classList.toggle('on', !!panels.right);
    er.textContent = panels.right ? '◀' : '▶';
    er.title = L((panels.right ? 'Mostrar' : 'Ocultar') + ' el panel derecho ( ] )', (panels.right ? 'Show' : 'Hide') + ' the right panel ( ] )');
  }
  requestAnimationFrame(() => resize());
}
function togglePanel(side) {
  panels[side] = !panels[side];
  saveJSON(PANELS_KEY, panels);
  applyPanels();
}
$('#edgeLeft').addEventListener('click', e => { e.stopPropagation(); togglePanel('left'); });
$('#edgeRight').addEventListener('click', e => { e.stopPropagation(); togglePanel('right'); });

/* tema e idioma */
function applyTheme() {
  document.documentElement.dataset.theme = THEME;
  const b = $('#themeBtn');
  if (b) {
    b.textContent = THEME === 'light' ? '☀' : '☾';
    b.title = L('Modo día / noche', 'Light / dark mode');
  }
  draw();
}
function applyLang() {
  document.documentElement.lang = LANG;
  document.title = L('MiniWar · Planificador de base', 'MiniWar · Base planner');
  const md = document.querySelector('meta[name="description"]');
  if (md) md.content = L('Planificador de base para Mini War (Roblox): 209 edificios, estatuas con su radio real, rangos en la cuadrícula y calculadora de ingresos.', 'Base planner for Mini War (Roblox): 209 buildings, statues with their real radius, grid ranges and income calculator.');
  $$('[data-es]').forEach(el => { el.textContent = el.dataset[LANG]; });
  $$('[data-es-ph]').forEach(el => { el.placeholder = el.dataset[LANG + 'Ph']; });
  $$('[data-es-t]').forEach(el => {
    const t = el.dataset[LANG + 'T'];
    el.title = t;
    el.setAttribute('aria-label', t);
  });
  const es = $('#langEs'), en = $('#langEn');
  if (es) { es.classList.toggle('on', LANG === 'es'); es.setAttribute('aria-pressed', LANG === 'es' ? 'true' : 'false'); }
  if (en) { en.classList.toggle('on', LANG === 'en'); en.setAttribute('aria-pressed', LANG === 'en' ? 'true' : 'false'); }
  renderChips();
  renderPalette();
  renderSelCard();
  renderResumen();
  renderEstatuas();
  renderEdificios();
  renderAjustes();
  updateStatus();
  applyPanels();
  applyTheme();
}
function setLang(l) {
  if (l !== 'es' && l !== 'en') return;
  LANG = l;
  try { localStorage.setItem('mwpl.lang', l); } catch {}
  applyLang();
}
$('#themeBtn').addEventListener('click', () => {
  THEME = THEME === 'light' ? 'dark' : 'light';
  try { localStorage.setItem('mwpl.theme', THEME); } catch {}
  applyTheme();
});
$('#langEs').addEventListener('click', () => setLang('es'));
$('#langEn').addEventListener('click', () => setLang('en'));

/* ============================== TOPBAR ============================== */
$('#topbar').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'toggleLeft') togglePanel('left');
  if (a === 'toggleRight') togglePanel('right');
  if (a === 'new') newPlan();
  if (a === 'save') savePlan();
  if (a === 'plans') openPlans();
  if (a === 'catalog') openCatalog();
  if (a === 'export') exportJSON();
  if (a === 'import') importJSON();
  if (a === 'png') exportPNG();
  if (a === 'share') shareLink();
  if (a === 'help') openHelp();
});

/* ============================== MODALES ============================== */
const modalRoot = $('#modalRoot');
let lastFocus = null;
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function modal({ title, body, foot, small }) {
  lastFocus = document.activeElement;
  modalRoot.innerHTML = `<div class="modal ${small ? 'small' : ''}" role="dialog" aria-modal="true" aria-labelledby="modalTitle">
    <div class="modal-head"><div class="modal-title" id="modalTitle">${esc(title)}</div><button class="close" data-close aria-label="Cerrar">✕</button></div>
    <div class="modal-body">${body}</div>
    ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
  </div>`;
  modalRoot.classList.add('open');
  modalRoot.onclick = e => { if (e.target === modalRoot || e.target.closest('[data-close]')) closeModal(); };
  modalRoot.onkeydown = e => {
    if (e.key !== 'Tab') return;
    const items = [...modalRoot.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  setTimeout(() => {
    const first = modalRoot.querySelector(FOCUSABLE);
    (first || modalRoot.querySelector('.modal')).focus();
  }, 30);
  return modalRoot;
}
function closeModal() {
  modalRoot.classList.remove('open');
  modalRoot.innerHTML = '';
  if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch {} }
  lastFocus = null;
}

function openHelp() {
  modal({
    title: L('Cómo usar el planificador', 'How to use the planner'),
    body: `<div class="help-grid">
      <div>
        <h4>${L('Colocar y mover', 'Place & move')}</h4>
        <div class="row"><span>${L('Arrastrar desde el panel', 'Drag from the panel')}</span><span class="muted">${L('coloca el edificio', 'places the building')}</span></div>
        <div class="row"><span>${L('Doble clic en el panel', 'Double-click in the panel')}</span><span class="muted">${L('lo coloca en el centro', 'places it in the center')}</span></div>
        <div class="row"><span>${L('Clic / arrastrar en vacío', 'Click / drag on empty space')}</span><span class="muted">${L('seleccionar / caja', 'select / box select')}</span></div>
        <div class="row"><span>Shift + ${L('clic', 'click')}</span><span class="muted">${L('añadir a la selección', 'add to selection')}</span></div>
        <div class="row"><span>${L('Rueda', 'Wheel')}</span><span class="muted">${L('zoom (acercar / alejar)', 'zoom in / out')}</span></div>
        <div class="row"><span>Shift + ${L('rueda', 'wheel')}</span><span class="muted">${L('mover la vista', 'pan the view')}</span></div>
        <div class="row"><span>${L('Espacio + arrastrar', 'Space + drag')}</span><span class="muted">${L('mover la vista', 'pan the view')}</span></div>
        <div class="row"><span><kbd>F</kbd></span><span class="muted">${L('ajustar a la ventana', 'fit to window')}</span></div>
        <div class="row"><span><kbd>[</kbd> <kbd>]</kbd></span><span class="muted">${L('ocultar paneles', 'hide panels')}</span></div>
      </div>
      <div>
        <h4>${L('Editar', 'Edit')}</h4>
        <div class="row"><span><kbd>R</kbd></span><span class="muted">${L('girar', 'rotate')}</span></div>
        <div class="row"><span>${L('Flechas', 'Arrows')}</span><span class="muted">${L('mover 1 celda (Shift = 5)', 'move 1 cell (Shift = 5)')}</span></div>
        <div class="row"><span><kbd>${L('Supr', 'Del')}</kbd></span><span class="muted">${L('borrar', 'delete')}</span></div>
        <div class="row"><span><kbd>Ctrl</kbd>+<kbd>C</kbd>/<kbd>V</kbd>/<kbd>D</kbd></span><span class="muted">${L('copiar / pegar / duplicar', 'copy / paste / duplicate')}</span></div>
        <div class="row"><span><kbd>Ctrl</kbd>+<kbd>Z</kbd>/<kbd>Y</kbd></span><span class="muted">${L('deshacer / rehacer', 'undo / redo')}</span></div>
        <div class="row"><span><kbd>G</kbd> <kbd>E</kbd> <kbd>S</kbd></span><span class="muted">${L('cuadrícula / rangos / snap', 'grid / ranges / snap')}</span></div>
        <div class="row"><span><kbd>Ctrl</kbd>+<kbd>S</kbd></span><span class="muted">${L('guardar', 'save')}</span></div>
        <div class="row"><span><kbd>Esc</kbd></span><span class="muted">${L('deseleccionar / cerrar', 'deselect / close')}</span></div>
      </div>
    </div>
    <div class="block" style="margin-top:14px">
      <div class="block-title">${L('Estatuas y rangos', 'Statues & ranges')}</div>
      <div class="small">${L('Cada estatua dibuja su radio real (el del wiki, ampliado por las investigaciones “Statue Radius”). Al seleccionarla se resaltan los edificios que cubre y la tarjeta muestra los bonus. Los bonus no se acumulan: se aplica el más fuerte de cada tipo.', 'Each statue draws its real radius (from the wiki, increased by the “Statue Radius” research). Selecting it highlights the buildings it covers and the card shows the bonuses. Bonuses do not stack: the strongest of each type applies.')}</div>
    </div>
    <div class="block">
      <div class="block-title">${L('Datos', 'Data')}</div>
      <div class="small">${L('Edificios, stats, radios y precios salen del wiki de Mini War (Module:Json, Module:ToolData y la página Market). Los tamaños documentados son los del juego. Los que el wiki no documenta no se inventan: al colocar el edificio te pide ancho × alto y lo recuerda; puedes cambiarlo luego con W/H o “Tamaño a todas”.', 'Buildings, stats, radii and prices come from the Mini War wiki (Module:Json, Module:ToolData and the Market page). Documented sizes match the game. Sizes the wiki does not document are never invented: when placing the building it asks for width × height and remembers it; you can change it later with W/H or “Size to all”.')}</div>
    </div>`,
    foot: `<button class="btn gold" data-close>${L('Entendido', 'Got it')}</button>`,
    small: false
  });
}

function openCatalog() {
  const groups = ['All', ...Object.keys(GROUP_LABEL).filter(k => k !== 'All')];
  const body = `
    <div class="form-row" style="grid-template-columns:1fr 220px 180px">
      <label class="field">${L('Buscar', 'Search')}<input id="catSearch" placeholder="${L('Nombre del edificio…', 'Building name…')}"></label>
      <label class="field">${L('Grupo', 'Group')}<select id="catGroup">${groups.map(g => `<option value="${g}">${gLabel(g)}</option>`).join('')}</select></label>
      <label class="field">${L('Ordenar', 'Sort')}<select id="catSort">
        <option value="name">${L('Nombre', 'Name')}</option><option value="cost">${L('Coste', 'Cost')}</option>
        <option value="size">${L('Tamaño', 'Size')}</option><option value="rarity">${L('Rareza', 'Rarity')}</option>
      </select></label>
    </div>
    <div class="small" style="margin-bottom:6px">${L('Haz clic en una fila para añadirla al plano.', 'Click a row to add it to the layout.')} <span id="catCount"></span></div>
    <div style="max-height:58vh;overflow:auto"><table class="table"><thead><tr>
      <th></th><th>${L('Edificio', 'Building')}</th><th>${L('Grupo', 'Group')}</th><th>${L('Rareza', 'Rarity')}</th><th>${L('Tamaño', 'Size')}</th><th>${L('Coste', 'Cost')}</th><th>${L('Civ', 'Civ')}</th><th>${L('Trab.', 'Jobs')}</th><th>Slots</th><th>${L('Radio', 'Radius')}</th><th>${L('Efecto / notas', 'Effect / notes')}</th>
    </tr></thead><tbody id="catBody"></tbody></table></div>`;
  modal({ title: L(`Catálogo completo · ${BUILD.length} edificios`, `Full catalog · ${BUILD.length} buildings`), body, foot: `<button class="btn" data-close>${L('Cerrar', 'Close')}</button>` });
  const render = () => {
    const q = ($('#catSearch').value || '').toLowerCase();
    const g = $('#catGroup').value;
    const sort = $('#catSort').value;
    let list = BUILD.filter(b => (g === 'All' || b.group === g) && (!q || b.name.toLowerCase().includes(q)));
    list = list.slice().sort((a, b) => {
      if (sort === 'cost') return (a.cost ?? 1e18) - (b.cost ?? 1e18);
      if (sort === 'size') return (a.w * a.h) - (b.w * b.h);
      if (sort === 'rarity') return RORDER.indexOf(a.rarity) - RORDER.indexOf(b.rarity) || a.name.localeCompare(b.name);
      return a.name.localeCompare(b.name);
    });
    $('#catCount').textContent = L(`${list.length} resultados`, `${list.length} results`);
    $('#catBody').innerHTML = list.map(b => `<tr data-add="${esc(b.name)}" style="cursor:pointer">
      <td>${b.img ? `<img loading="lazy" decoding="async" src="${esc(b.img)}" alt="" ${b.imgRemote ? `onerror="this.onerror=null;this.src='${esc(b.imgRemote)}'"` : 'onerror="this.remove()"'}>` : ''}</td>
      <td class="nm">${esc(b.name)} ${INF[b.name] ? '<span class="pill range">◯</span>' : ''}</td>
      <td class="small">${gLabel(b.group)}</td>
      <td class="small"><span class="dot" style="display:inline-block;background:${(RCOL[b.rarity] || RCOL.Unsorted)[0]}"></span> ${esc(b.rarity)}</td>
      <td class="small">${b.w ? b.w + '×' + b.h : '?'}${b.sizeEstimated ? ' ≈' : ''}</td>
      <td class="small">${esc(b.costText)}</td>
      <td class="small">${b.civ || ''}</td>
      <td class="small">${b.jobs || ''}</td>
      <td class="small">${b.slots || ''}</td>
      <td class="small">${INF[b.name] ? radiusOf(b.name) : ''}</td>
      <td class="small">${esc(b.tagline || (b.obtainable ? b.obtainable + (b.maxText && b.maxText !== '—' ? ' · ' + L('máx ', 'max ') + b.maxText : '') : ''))}</td>
    </tr>`).join('');
  };
  $('#catSearch').oninput = render;
  $('#catGroup').onchange = render;
  $('#catSort').onchange = render;
  $('#catBody').onclick = e => {
    const tr = e.target.closest('[data-add]'); if (!tr) return;
    const [pw, ph] = plotSize();
    addPieceCentered(tr.dataset.add, pw / 2, ph / 2);
    toast(L(tr.dataset.add + ' añadido', tr.dataset.add + ' added'));
  };
  render();
}

function newPlan() {
  if (S.pieces.length && !confirm(L('¿Empezar un plano nuevo? Se guardará el actual si le das a Guardar.', 'Start a new layout? The current one is saved if you press Save.'))) return;
  S.pieces = []; S.sel.clear(); S.name = L('Mi base', 'My base'); S.nextId = 1;
  S.undo = []; S.redo = [];
  refreshAll(); saveCurrent(); fit();
}
function savePlan() {
  if (!STORAGE_OK) {
    toast(L('Este navegador bloquea el guardado local: descargando JSON', 'This browser blocks local storage: downloading JSON'));
    exportJSON();
    return;
  }
  const all = loadJSON(LS_PLANS) || {};
  all[S.name] = { name: S.name, pieces: S.pieces, settings: S.settings, sizes: S.sizes, prices: S.prices, saved: Date.now() };
  saveJSON(LS_PLANS, all);
  saveCurrent();
  toast(L('Plano “' + S.name + '” guardado', 'Layout “' + S.name + '” saved'));
}
function openPlans() {
  const all = loadJSON(LS_PLANS) || {};
  const names = Object.keys(all).sort((a, b) => (all[b].saved || 0) - (all[a].saved || 0));
  const body = names.length ? `<div class="rows">${names.map(n => `
    <div class="row" style="align-items:center">
      <span><b>${esc(n)}</b><br><span class="small">${L(`${all[n].pieces.length} piezas`, `${all[n].pieces.length} pieces`)} · ${new Date(all[n].saved || 0).toLocaleString(LANG === 'en' ? 'en-US' : 'es-MX')}</span></span>
      <span style="display:flex;gap:6px">
        <button class="mini-btn" data-open="${esc(n)}">${L('Abrir', 'Open')}</button>
        <button class="mini-btn" data-dup="${esc(n)}">${L('Duplicar', 'Duplicate')}</button>
        <button class="mini-btn danger" data-del="${esc(n)}">${L('Borrar', 'Delete')}</button>
      </span>
    </div>`).join('')}</div>` : `<div class="empty">${L('Todavía no has guardado ningún plano.<br>Usa “Guardar” arriba.', 'No saved layouts yet.<br>Use “Save” above.')}</div>`;
  modal({ title: L('Mis planos', 'My layouts'), body, foot: `<button class="btn" data-close>${L('Cerrar', 'Close')}</button>`, small: true });
  modalRoot.onclick = e => {
    if (e.target.closest('[data-close]') || e.target === modalRoot) return closeModal();
    const o = e.target.closest('[data-open]'), d = e.target.closest('[data-dup]'), x = e.target.closest('[data-del]');
    if (o) {
      const p = all[o.dataset.open];
      S.name = p.name; S.pieces = p.pieces || []; S.settings = Object.assign(S.settings, p.settings); S.sizes = p.sizes || {}; S.prices = p.prices || {};
      S.nextId = S.pieces.reduce((m, q) => Math.max(m, q.id), 0) + 1;
      S.sel.clear(); S.undo = []; S.redo = [];
      closeModal(); refreshAll(); saveCurrent(); fit(); toast(L('Abierto “' + S.name + '”', 'Opened “' + S.name + '”'));
    }
    if (d) {
      const p = all[d.dataset.dup];
      const nm = p.name + L(' (copia)', ' (copy)');
      all[nm] = { ...p, name: nm, saved: Date.now() };
      saveJSON(LS_PLANS, all); openPlans();
    }
    if (x) {
      if (!confirm(L('¿Borrar el plano “' + x.dataset.del + '”?', 'Delete the layout “' + x.dataset.del + '”?'))) return;
      delete all[x.dataset.del]; saveJSON(LS_PLANS, all); openPlans();
    }
  };
}

/* ---------- export / import ---------- */
function planData() {
  return {
    app: 'miniwars-planner', version: 1, name: S.name,
    plot: plotSize(),
    pieces: S.pieces, settings: S.settings, sizes: S.sizes, prices: S.prices
  };
}
function download(filename, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportJSON() {
  download((S.name || L('plano', 'layout')).replace(/[^\w\-]+/g, '_') + '.json', new Blob([JSON.stringify(planData(), null, 2)], { type: 'application/json' }));
  toast(L('Plano exportado', 'Layout exported'));
}
function importJSON() {
  const inp = document.createElement('input');
  inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = async () => {
    const f = inp.files[0]; if (!f) return;
    try {
      const o = JSON.parse(await f.text());
      if (!o.pieces) throw new Error(L('sin piezas', 'no pieces'));
      S.name = o.name || L('Importado', 'Imported');
      S.pieces = o.pieces.map(p => ({ ...p, id: p.id || 0 }));
      S.nextId = S.pieces.reduce((m, p) => Math.max(m, p.id), 0) + 1;
      S.settings = Object.assign(S.settings, o.settings || {});
      S.sizes = o.sizes || {}; S.prices = o.prices || {};
      S.sel.clear(); S.undo = []; S.redo = [];
      refreshAll(); saveCurrent(); fit();
      toast(L('Plano importado', 'Layout imported'));
    } catch (err) { alert(L('No se pudo leer el archivo: ', 'Could not read the file: ') + err.message); }
  };
  inp.click();
}

function exportPNG() {
  const [pw, ph] = plotSize();
  const scale = 22;
  const C = themeColors();
  const c = document.createElement('canvas');
  c.width = pw * scale + 80; c.height = ph * scale + 80;
  const g = c.getContext('2d');
  g.fillStyle = isLight() ? '#eef3fa' : '#0b111c'; g.fillRect(0, 0, c.width, c.height);
  g.translate(40, 40);
  g.fillStyle = C.board; g.fillRect(0, 0, pw * scale, ph * scale);
  g.strokeStyle = C.grid2; g.lineWidth = 1;
  for (let x = 0; x <= pw; x += 4) { g.beginPath(); g.moveTo(x * scale, 0); g.lineTo(x * scale, ph * scale); g.stroke(); }
  for (let y = 0; y <= ph; y += 4) { g.beginPath(); g.moveTo(0, y * scale); g.lineTo(pw * scale, y * scale); g.stroke(); }
  const sorted = [...S.pieces].sort((a, b) => (a.y + a.h) - (b.y + b.h));
  for (const p of sorted) {
    const b = def(p);
    const rc = RCOL[b.rarity] || RCOL.Unsorted;
    const x = p.x * scale, y = p.y * scale, w = p.w * scale, h = p.h * scale;
    const grad = g.createLinearGradient(0, y, 0, y + h);
    grad.addColorStop(0, rc[0]); grad.addColorStop(1, rc[1]);
    g.fillStyle = grad;
    g.fillRect(x + 1, y + 1, w - 2, h - 2);
    const im = imgs.get(p.name);
    if (im) { try { g.globalAlpha = .8; g.drawImage(im, x + w / 2 - Math.min(w, h) * .4, y + h / 2 - Math.min(w, h) * .4, Math.min(w, h) * .8, Math.min(w, h) * .8); g.globalAlpha = 1; } catch {} }
    if (w > 40 && h > 20) {
      g.fillStyle = '#fff'; g.font = '700 12px "Segoe UI",sans-serif'; g.textAlign = 'center';
      g.fillText((p.label || p.name).slice(0, Math.floor(w / 7)), x + w / 2, y + h - 6);
    }
  }
  g.fillStyle = isLight() ? '#16233a' : '#e7edf9'; g.font = '700 20px "Segoe UI",sans-serif'; g.textAlign = 'left';
  g.fillText(S.name, 40, 26);
  g.fillStyle = isLight() ? '#5b6b85' : '#8ea0bf'; g.font = '12px "Segoe UI",sans-serif';
  g.fillText('MiniWar · ' + L('planificador', 'planner') + ' · ' + new Date().toLocaleDateString(LANG === 'en' ? 'en-US' : 'es-MX'), 40, c.height - 14);
  try {
    c.toBlob(b => download((S.name || L('plano', 'layout')).replace(/[^\w\-]+/g, '_') + '.png', b), 'image/png');
    toast(L('PNG generado', 'PNG generated'));
  } catch (e) {
    alert(L('No se pudo generar el PNG (las imágenes del wiki bloquean el canvas).', 'Could not generate the PNG (wiki images block the canvas).'));
  }
}

function shareLink() {
  const compact = { n: S.name, p: S.pieces.map(p => [p.name, p.x, p.y, p.w, p.h, p.color || '', p.label || '']), s: S.settings, z: S.sizes, r: S.prices };
  const raw = btoa(unescape(encodeURIComponent(JSON.stringify(compact))));
  const url = location.href.split('#')[0] + '#plan=' + raw;
  navigator.clipboard?.writeText(url).then(
    () => toast(L(`Enlace copiado (${url.length} caracteres)`, `Link copied (${url.length} characters)`)),
    () => prompt(L('Copia el enlace:', 'Copy the link:'), url)
  );
}
function applyHash() {
  const m = location.hash.match(/#plan=(.+)$/);
  if (!m) return false;
  try {
    const o = JSON.parse(decodeURIComponent(escape(atob(m[1]))));
    S.name = o.n || L('Plano compartido', 'Shared layout');
    S.pieces = (o.p || []).map((a, i) => ({ id: i + 1, name: a[0], x: a[1], y: a[2], w: a[3], h: a[4], color: a[5], label: a[6] }));
    S.nextId = S.pieces.length + 1;
    S.settings = Object.assign(S.settings, o.s || {});
    S.sizes = o.z || S.sizes; S.prices = o.r || S.prices;
    return true;
  } catch { return false; }
}

/* ============================== TOAST ============================== */
let toastTimer = 0;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 1800);
}

/* ============================== INICIO ============================== */
function boot() {
  document.documentElement.dataset.theme = THEME;
  document.documentElement.lang = LANG;
  renderChips();

  const saved = loadJSON(LS_CUR);
  let restored = false;
  if (saved && saved.pieces) {
    S.name = saved.name || L('Mi base', 'My base');
    S.pieces = saved.pieces.map(p => ({ ...p }));
    S.settings = Object.assign(S.settings, saved.settings || {});
    S.sizes = saved.sizes || S.sizes;
    S.prices = saved.prices || S.prices;
    S.nextId = S.pieces.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    if (saved.view) S.view = saved.view;
    restored = true;
  }
  const fromHash = applyHash();
  S.pieces.forEach(p => loadImg(p.name));
  if (fromHash) { S.sel.clear(); }

  applyPanels();
  resize();
  if (fromHash) fit(); else if (!saved?.view) homeView(); else draw();

  renderPalette();
  refreshAll();
  applyLang();
  $('#zoomLabel').textContent = Math.round(S.view.zoom * 100) + '%';
  setTool('select');
  $$('[data-toggle]').forEach(b => b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false'));
  if (fromHash) toast(L('Plano compartido cargado', 'Shared layout loaded'));
}

boot();

/* API pública mínima (útil para scripts y para depurar) */
window.MiniWarPlanner = {
  state: S, add: addPiece, fit, home: homeView, refresh: refreshAll,
  exportPNG, exportJSON, setTool, undo, redo, def: n => BY.get(n)
};

})();
