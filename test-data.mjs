// Valida app/data.js antes de publicar (lo usa el workflow y se puede correr a mano).
import fs from 'node:fs/promises';
import path from 'node:path';

const raw = await fs.readFile('app/data.js', 'utf8');
let data;
try {
  data = JSON.parse(raw.replace(/^window\.MW_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
} catch (e) {
  console.error('data.js no es JSON válido:', e.message);
  process.exit(1);
}

const errors = [];
const warnings = [];
const groups = new Set(['Factories', 'Houses', 'Military', 'Special', 'BlackMarket']);
const kinds = new Set(['speed', 'mil', 'lab', 'visual']);
const names = new Set();
const byName = new Map();

if (!Array.isArray(data.buildings)) errors.push('falta buildings[]');
if (data.meta?.buildings !== 209) warnings.push(`meta.buildings = ${data.meta?.buildings} (esperado 209)`);
if (data.plot?.base?.[0] !== 128 || data.plot?.base?.[1] !== 112) errors.push('plot.base debe ser 128×112');
if (data.plot?.big?.[0] !== 160 || data.plot?.big?.[1] !== 128) errors.push('plot.big debe ser 160×128');

for (const b of data.buildings || []) {
  if (!b.name || typeof b.name !== 'string') errors.push('edificio sin nombre');
  if (names.has(b.name)) errors.push(`nombre duplicado: ${b.name}`);
  names.add(b.name);
  byName.set(b.name, b);
  if (!groups.has(b.group)) errors.push(`${b.name}: grupo inválido "${b.group}"`);
  if (!b.rarity) errors.push(`${b.name}: sin rareza`);
  if (!Array.isArray(b.stats) || b.stats.length === 0) warnings.push(`${b.name}: sin stats en el wiki`);
  if (!b.img && !b.imgRemote) errors.push(`${b.name}: sin imagen`);
  if (b.sizeKind === 'documented' && !(Array.isArray(b.size) && b.size[0] > 0 && b.size[1] > 0)) {
    errors.push(`${b.name}: marcado documentado pero sin tamaño`);
  }
  if (b.w != null && (!(b.w > 0) || !(b.h > 0))) errors.push(`${b.name}: w/h inválidos`);
  if (b.img && b.img.startsWith('img/')) {
    try { await fs.access(path.join('app', b.img)); }
    catch { errors.push(`${b.name}: falta la imagen local ${b.img}`); }
  }
}

for (const [name, inf] of Object.entries(data.influence || {})) {
  if (!byName.has(name)) warnings.push(`influence de un edificio que ya no está en el wiki: ${name}`);
  if (!(inf.r > 0)) errors.push(`${name}: radio inválido`);
  if (!kinds.has(inf.kind)) errors.push(`${name}: kind inválido "${inf.kind}"`);
}

const documented = (data.buildings || []).filter(b => b.sizeKind === 'documented').length;
const tile = (data.buildings || []).filter(b => b.sizeKind === 'tile').length;
const unknown = (data.buildings || []).filter(b => b.sizeKind === 'unknown').length;
const community = (data.buildings || []).filter(b => b.sizeKind === 'community').length;
if (documented < 100) errors.push(`solo ${documented} tamaños documentados (posible fallo al parsear "4×4")`);
if (tile < 10) warnings.push(`solo ${tile} losetas 1×1`);
if (unknown + community !== 209 - documented - tile) errors.push('conteo de tamaños inconsistente');

if (!Array.isArray(data.resources) || data.resources.length < 20) errors.push('faltan recursos/precios');
if (!Array.isArray(data.generals) || data.generals.length < 10) errors.push('faltan generales');
if (!Array.isArray(data.research) || data.research.length < 5) errors.push('falta investigación');

console.log(`edificios: ${data.buildings.length} · documentados: ${documented} · losetas: ${tile} · comunidad: ${community} · sin tamaño: ${unknown}`);
console.log(`auras: ${Object.keys(data.influence || {}).length} · recursos: ${data.resources?.length} · generales: ${data.generals?.length}`);
for (const w of warnings) console.log('aviso:', w);
if (errors.length) {
  console.error('\nERRORES:');
  for (const e of errors) console.error(' -', e);
  process.exit(1);
}
console.log('OK: datos válidos');
