// Scraper del Country Planner (Mini War Roblox Wiki)
// Fuente: API de MediaWiki del wiki -> modulo Lua Json y ToolData (los mismos datos que usa el planner).
import fs from 'node:fs/promises';

const API = 'https://mini-war-roblox.fandom.com/api.php';

async function expand(wikitext) {
  const url = `${API}?action=expandtemplates&text=${encodeURIComponent(wikitext)}&prop=wikitext&format=json&formatversion=2`;
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (scrape script)' } });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const j = await r.json();
  return JSON.parse(j.expandtemplates.wikitext);
}

const data = await expand('{{#invoke:Json|all}}');
const tools = await expand('{{#invoke:ToolData|all}}');

await fs.writeFile('buildings.json', JSON.stringify(data, null, 2));
await fs.writeFile('tool-data.json', JSON.stringify(tools, null, 2));

// --- CSV ancho: una fila por edificio, una columna por estadistica ---
const labels = [];
const seen = new Set();
for (const b of data.buildings) {
  for (const [k] of b.stats || []) {
    if (!seen.has(k)) { seen.add(k); labels.push(k); }
  }
}
const esc = (v) => {
  const s = v === undefined || v === null ? '' : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const head = ['Name', 'Group', 'Rarity', 'Image', ...labels];
const rows = data.buildings.map((b) => {
  const m = new Map((b.stats || []).map(([k, v]) => [k, v]));
  return [b.name, b.group, b.rarity, b.image, ...labels.map((l) => m.get(l) ?? '')];
});
const csv = [head, ...rows].map((r) => r.map(esc).join(',')).join('\r\n');
await fs.writeFile('buildings.csv', '\uFEFF' + csv, 'utf8');

// --- CSV largo: comodo para filtrar/analizar ---
const longRows = [['Name', 'Group', 'Rarity', 'Stat', 'Value']];
for (const b of data.buildings) {
  for (const [k, v] of b.stats || []) longRows.push([b.name, b.group, b.rarity, k, v]);
}
await fs.writeFile(
  'buildings-long.csv',
  '\uFEFF' + longRows.map((r) => r.map(esc).join(',')).join('\r\n'),
  'utf8'
);

// --- CSV de items (mercado negro / recursos) ---
const itemKeys = new Set();
for (const it of data.items || []) Object.keys(it).forEach((k) => itemKeys.add(k));
const ik = [...itemKeys];
const itemCsv = [ik, ...(data.items || []).map((it) => ik.map((k) => {
  const v = it[k];
  return typeof v === 'object' ? JSON.stringify(v) : v;
}))].map((r) => r.map(esc).join(',')).join('\r\n');
await fs.writeFile('items.csv', '\uFEFF' + itemCsv, 'utf8');

console.log(JSON.stringify({
  buildings: data.buildings.length,
  items: (data.items || []).length,
  statColumns: labels.length,
  groups: [...new Set(data.buildings.map((b) => b.group))],
  rarities: [...new Set(data.buildings.map((b) => b.rarity))],
}, null, 2));
