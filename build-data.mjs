// Genera app/data.js a partir de buildings.json + tool-data.json + precios del Market.
import fs from 'node:fs/promises';
import path from 'node:path';

const API = 'https://mini-war-roblox.fandom.com/api.php';
const UA = { 'User-Agent': 'Mozilla/5.0 (MiniWarPlanner personal tool)' };

const read = async (p) => JSON.parse(await fs.readFile(p, 'utf8'));

const raw = await read('buildings.json');
const tools = await read('tool-data.json');
let customSizes = {};
try { customSizes = JSON.parse(await fs.readFile('custom-sizes.json', 'utf8')); } catch {}

/* ---------- precios base del Market (pagina Market del wiki) ---------- */
const RES_ALIAS = { uraniumore: 'uranore', uranore: 'uranore' };
const MARKET = {
  'Wheat': 14.89, 'Corn': 17.82, 'Coal': 26, 'Wood': 38.1, 'Flour': 47.46,
  'Carrots': 65.79, 'Books': 93.33, 'Oil': 120.72, 'Iron': 120.88,
  'Cement': 171.11, 'Gold': 259.83, 'Coin Bag': 409.62, 'Research': 560.71,
  'Diamonds': 840.65, 'Uran Ore': 1330.61, 'Stable Uran': 2100, 'Robo Head': 2500,
  'Data Cube': 3000, 'Dark Matter': 5000, 'Alien Essence': 20000,
  'Antimatter': 40000, 'Quantum Core': 90000, 'Supernova Charge': 225000,
  'Gamma Ray': 450000, 'Anomaly Core': 675000, 'Fusion Core': 1680000
};
const normRes = (s) => String(s || '').toLowerCase().replace(/[^a-z]/g, '').replace(/s$/, '');
const PRICE_BY_NORM = Object.fromEntries(Object.entries(MARKET).map(([k, v]) => [normRes(k), { name: k, price: v }]));

/* ---------- helpers ---------- */
const SUF = { k: 1e3, m: 1e6, b: 1e9, t: 1e12, q: 1e15, qi: 1e18, sx: 1e21 };
const stripTags = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/'''/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').trim();
const num = (s) => {
  const m = /-?\d+(?:[\d,]*\.?\d+)?/.exec(String(s || '').replace(/\s/g, ''));
  return m ? parseFloat(m[0].replace(/,/g, '')) : null;
};
const money = (s) => {
  const t = String(s || '');
  const m = t.replace(/,/g, '').match(/\$\s*([\d.]+)\s*(k|m|b|t|q|qi|sx)?/i);
  if (!m) return null;
  return Math.round(parseFloat(m[1]) * (SUF[(m[2] || '').toLowerCase()] || 1));
};
const timeSec = (s) => {
  const t = String(s || '').toLowerCase();
  if (/instant|immediate|n\/a|—/.test(t)) return 0;
  const m = t.match(/([\d,.]+)\s*(seconds?|secs?|s|minutes?|mins?|m|hours?|hrs?|h|days?|d)\b/);
  if (!m) return null;
  const n = parseFloat(m[1].replace(/,/g, ''));
  const u = m[2][0];
  return Math.round(n * ({ s: 1, m: 60, h: 3600, d: 86400 }[u] || 1));
};
const sizeOf = (s) => {
  const m = String(s || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*[x×*]\s*(\d+(?:\.\d+)?)/i);
  if (!m) return null;
  return [Math.round(parseFloat(m[1])), Math.round(parseFloat(m[2]))];
};
const perSec = (t) => {
  const m = /\(\s*([\d,.]+)\s*\/\s*s\s*\)/i.exec(t || '');
  if (m) return parseFloat(m[1].replace(/,/g, ''));
  const m2 = /([\d,.]+)\s*(?:\/|per)\s*([\d,.]+)\s*(s|sec|m|min|h|hr)?/i.exec(t || '');
  if (m2) {
    const secs = parseFloat(m2[2].replace(/,/g, '')) * ({ s: 1, m: 60, h: 3600 }[(m2[3] || 's')[0].toLowerCase()] || 1);
    if (secs) return parseFloat(m2[1].replace(/,/g, '')) / secs;
  }
  const m3 = /([\d,.]+)\s*\/\s*(s|m|h)\b/i.exec(t || '');
  if (m3) return parseFloat(m3[1].replace(/,/g, '')) / ({ s: 1, m: 60, h: 3600 }[m3[2].toLowerCase()] || 1);
  return null;
};

/* ---------- tamaños: solo lo documentado; lo demás lo define el usuario ---------- */
const TILE_TYPES = /^(path|cosmetic|wall|nature|lighting|lights|sitting|liquids|road)$/i;

/* ---------- imagenes ---------- */
const files = [...new Set(raw.buildings.map((b) => b.image).filter(Boolean))];
const fileUrl = new Map();
for (let i = 0; i < files.length; i += 50) {
  const batch = files.slice(i, i + 50);
  const url = `${API}?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url&titles=${encodeURIComponent(batch.map((f) => 'File:' + f).join('|'))}`;
  const res = await fetch(url, { headers: UA });
  const j = await res.json();
  for (const p of j.query?.pages || []) {
    const u = p.imageinfo?.[0]?.url;
    if (u) fileUrl.set(p.title.replace(/^File:/, '').replace(/_/g, ' '), u);
  }
  console.log('imagenes', Math.min(i + 50, files.length), '/', files.length);
}

const thumb = (u, w = 160) => (u ? u.replace('/revision/latest', `/revision/latest/scale-to-width-down/${w}`) : '');
const lookupUrl = (file) => {
  if (!file) return '';
  for (const [k, v] of fileUrl) if (k.toLowerCase() === file.replace(/_/g, ' ').toLowerCase()) return v;
  return '';
};

/* ---------- taglines de estatuas ---------- */
const statueNames = raw.buildings.filter((b) => /statue/i.test(b.name)).map((b) => b.name);
const taglines = {};
for (const name of statueNames) {
  try {
    const r = await fetch(`${API}?action=parse&page=${encodeURIComponent(name)}&prop=text&format=json&formatversion=2&disablelimitreport=1`, { headers: UA });
    const j = await r.json();
    const html = j.parse?.text || '';
    const t = html.match(/mw-detail-hero-tagline">([\s\S]*?)<\/div>/);
    if (t) taglines[name] = stripTags(t[1]);
  } catch {}
}

/* ---------- construir edificios ---------- */
const buildings = raw.buildings.map((b, idx) => {
  const st = Object.fromEntries((b.stats || []).map(([k, v]) => [k, v]));
  const get = (re) => {
    const k = Object.keys(st).find((x) => re.test(x));
    return k ? st[k] : '';
  };
  const group = b.group === 'BlackMarket' ? 'BlackMarket' : b.group;
  const intro = stripTags(b.intro);
  const civSlots = num(get(/^civilian slots?$/i));
  const isHouse = group === 'Houses';
  const prodLabel = get(/^production$/i);
  const ps = prodLabel ? perSec(prodLabel) : null;

  let resRaw = get(/^produces?$/i);
  if (!resRaw) {
    const m = /\bproduces\s+([A-Za-z ]+?)(?:\.|,|$)/i.exec(intro);
    if (m) resRaw = m[1].trim();
  }
  const resKey = resRaw ? (PRICE_BY_NORM[RES_ALIAS[normRes(resRaw)] || normRes(resRaw)]?.name || null) : null;
  const price = resKey ? PRICE_BY_NORM[normRes(resKey)].price : num(get(/^(sell|base price|price|value)$/i));

  const size = sizeOf(get(/^size$/i));
  const type = stripTags(get(/^type$/i));
  const isTile = !size && TILE_TYPES.test(type);
  const custom = Array.isArray(customSizes[b.name]) ? customSizes[b.name] : null;
  const w = custom ? custom[0] : size ? size[0] : isTile ? 1 : null;
  const h = custom ? custom[1] : size ? size[1] : isTile ? 1 : null;
  const radius = num(get(/^radius$/i));
  const inf = tools.influence?.[b.name] || null;

  return {
    i: idx,
    name: b.name,
    group,
    rarity: b.rarity || 'Unsorted',
    image: b.image || '',
    img: thumb(lookupUrl(b.image)),
    tagline: taglines[b.name] || '',
    cost: money(get(/^cost$/i)),
    costText: stripTags(get(/^cost$/i)) || '—',
    buildSec: timeSec(get(/^build time$/i)),
    buildText: stripTags(get(/^build time$/i)) || '—',
    size,
    sizeEstimated: !size,
    sizeKind: custom ? 'community' : size ? 'documented' : isTile ? 'tile' : 'unknown',
    type,
    w,
    h,
    civ: isHouse ? (civSlots || 0) : (num(get(/^(civilians?|housing|population)$/i)) || 0),
    jobs: isHouse ? 0 : (civSlots || num(get(/^(jobs?|worker slots?)$/i)) || 0),
    slots: num(get(/^military slots?$/i)) || 0,
    strength: num(get(/^strength$/i)) || 0,
    prod: ps ? { perSec: ps, label: stripTags(prodLabel), res: resRaw || '', resKey, price } : null,
    radius,
    inf,
    obtainable: stripTags(get(/^obtainable$/i)) || '',
    maxText: stripTags(get(/^max$/i)) || '',
    chanceText: stripTags(get(/^chance$/i)) || '',
    desc: intro,
    stats: b.stats || []
  };
});

/* ---------- imagenes locales ---------- */
const IMG_DIR = path.join('app', 'img');
await fs.mkdir(IMG_DIR, { recursive: true });
const slugOf = (file, name) => String(file || name).replace(/\.[^.]+$/, '').replace(/[^a-z0-9_-]+/gi, '_').toLowerCase();
let localCount = 0;
async function localImage(b) {
  const remote = b.img;
  if (!remote) return;
  const slug = slugOf(b.image, b.name);
  const rel = `img/${slug}.webp`;
  const abs = path.join(IMG_DIR, `${slug}.webp`);
  b.imgRemote = remote;
  b.img = rel;
  try { await fs.access(abs); localCount++; return; } catch {}
  const src = remote.replace(/scale-to-width-down\/\d+/, 'scale-to-width-down/256');
  try {
    const res = await fetch(src, { headers: { ...UA, Referer: 'https://mini-war-roblox.fandom.com/', Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' } });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    await fs.writeFile(abs, Buffer.from(await res.arrayBuffer()));
    localCount++;
  } catch (e) {
    console.warn('imagen remota:', b.name, e.message);
    b.img = remote;
  }
}
for (let i = 0; i < buildings.length; i += 8) {
  await Promise.all(buildings.slice(i, i + 8).map(localImage));
  if (i % 40 === 0) console.log('imagenes', i, '/', buildings.length);
}
console.log('imagenes locales:', localCount, '/', buildings.length);

/* ---------- influencia (estatuas / laboratorios) ---------- */
const influence = {};
for (const [name, v] of Object.entries(tools.influence || {})) {
  const b = buildings.find((x) => x.name === name);
  const official = b?.radius && b.radius > 0 ? b.radius : null;
  influence[name] = { ...v, r: official || v.r, radiusText: official ?? Math.round(v.r) };
}
// completar estatuas que el planner del wiki no modela
const EXTRA_INFLUENCE = {
  'Halloween Statue': { kind: 'lab', r: 20, mutationPct: 25 },
  'Silver Halloween Statue': { kind: 'lab', r: 20, mutationPct: 100 },
  'Golden Halloween Statue': { kind: 'lab', r: 20, mutationPct: 200, better: 20 },
  'Alien Statue': { kind: 'lab', r: 40, mutationPct: 50, alien: true }
};
for (const [name, v] of Object.entries(EXTRA_INFLUENCE)) {
  // Alien Statue venía como "visual" en ToolData, pero da +50% de mutación ALIEN.
  if (!influence[name] || name === 'Alien Statue') {
    const b = buildings.find((x) => x.name === name);
    if (b) influence[name] = { ...v, radiusText: b.radius ?? v.r };
  }
}

/* ---------- recursos con precio ---------- */
const usedRes = new Set(buildings.filter((b) => b.prod?.resKey).map((b) => b.prod.resKey));
const resources = Object.entries(MARKET).map(([name, price]) => ({ name, price, used: usedRes.has(name) }));

const out = {
  meta: {
    source: 'https://mini-war-roblox.fandom.com',
    generated: raw.updated || '',
    buildings: buildings.length,
    statues: buildings.filter((b) => influence[b.name]).length,
    localImages: localCount,
    note: 'Stats del wiki. Los tamaños no documentados los define el usuario al colocar el edificio.'
  },
  plot: { base: [128, 112], big: [160, 128] },
  rarityColors: {
    Common: ['#7a8599', '#434c5e'], Uncommon: ['#44b064', '#1f6136'],
    Rare: ['#4a8dff', '#1f50ad'], Epic: ['#b062ff', '#6a2aae'],
    Legendary: ['#ffb02e', '#a85d06'], Mythic: ['#ff5a5a', '#8f1d2c'],
    Secret: ['#22c7b3', '#0b6a5f'], Cosmic: ['#7b7dff', '#2f2f94'],
    Titan: ['#ffd24a', '#e0245e'], Divine: ['#fff3b0', '#e6b422'],
    Winter: ['#8fd8ff', '#2b6f9e'], Event: ['#ff8ad4', '#7a1f5c'],
    Unsorted: ['#4d5b78', '#2a3347']
  },
  rarityOrder: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Secret', 'Cosmic', 'Titan', 'Divine', 'Winter', 'Event', 'Unsorted'],
  research: tools.research,
  clan: tools.clan,
  cash: tools.cash,
  generals: tools.plannerGenerals || tools.generals,
  conquered: tools.conquered,
  influence,
  resources,
  buildings
};

await fs.mkdir('app', { recursive: true });
await fs.writeFile('app/data.js', 'window.MW_DATA = ' + JSON.stringify(out) + ';\n', 'utf8');
console.log('OK', out.meta);

