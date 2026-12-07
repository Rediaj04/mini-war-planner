// Genera la lista de datos que faltan por medir (PENDIENTES.md + CSV).
import fs from 'node:fs/promises';

const raw = await fs.readFile('app/data.js', 'utf8');
const data = JSON.parse(raw.replace(/^window\.MW_DATA\s*=\s*/, '').replace(/;\s*$/, ''));
const inf = data.influence || {};
const byName = new Map(data.buildings.map(b => [b.name, b]));
const isAura = b => !!inf[b.name] || b.radius != null;

const unknown = data.buildings.filter(b => b.sizeKind === 'unknown');
const auras = unknown.filter(isAura).sort((a, b) => (inf[a.name]?.r || 0) - (inf[b.name]?.r || 0) || a.name.localeCompare(b.name));
const others = unknown.filter(b => !isAura(b)).sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
const ghostAuras = Object.keys(inf).filter(n => !byName.has(n));
const total = unknown.length;

const effect = n => {
  const i = inf[n];
  if (!i) return '';
  if (i.kind === 'speed') return `+${i.val || 0}% velocidad`;
  if (i.kind === 'mil') {
    const p = [];
    if (i.dmg) p.push(`+${i.dmg}% daño`);
    if (i.veh) p.push(`+${i.veh}% HP veh`);
    if (i.air) p.push(`+${i.air}% HP aire`);
    if (i.inf) p.push(`+${i.inf}% infantería`);
    return p.join(' · ');
  }
  if (i.kind === 'lab') return `+${i.mutationPct || 25}% mutación`;
  return 'visual / sin bonus';
};

const esc = s => String(s ?? '').replace(/\|/g, '\\|');
const rowsAura = auras.map(b => {
  const i = inf[b.name];
  return `| ${esc(b.name)} | ${esc(b.group)} | ${i?.r ?? b.radius ?? ''} | ${esc(effect(b.name))} |  |  |`;
}).join('\n');
const rowsOther = others.map(b =>
  `| ${esc(b.name)} | ${esc(b.group)} | ${esc(b.rarity)} |  |  |`
).join('\n');

const md = `# Datos que faltan por medir

Quedan **${total}** tamaños sin documentar. El resto (121 edificios + 22 losetas) ya tiene el tamaño real del juego.

**Cómo medir:** entra a Mini War, selecciona el edificio con el **martillo** y mira cuántas celdas ocupa (ancho × alto). Para los boosts, la ficha del martillo muestra el porcentaje real.

**Cómo enviarlo:**
- Edita \`custom-sizes.json\` con \`"Nombre del edificio": [ancho, alto]\` y haz commit (se aplica solo), o
- pásame la lista y la añado yo.

## Estatuas y auras (${auras.length})

Mide el tamaño y confirma el efecto.

| Edificio | Grupo | Radio | Efecto actual | Tamaño (W×H) | Notas |
|---|---|---|---:|---|---|
${rowsAura}

## Otros edificios sin tamaño (${others.length})

| Edificio | Grupo | Rareza | Tamaño (W×H) | Notas |
|---|---|---|---|---|
${rowsOther}

## Datos dudosos

- **Soldier Statue**: boost **+20%** en la Fandom principal, **+10%** en la secundaria. ¿Cuál es el real?
- **Worker Statue / V2**: +10% / +20% de velocidad (algunas guías lo describen como -10% / -20% de tiempo de producción).
- **Fusion Generator**: el wiki marca el tamaño como “TBD”.
- **Auras en los datos sin ficha de edificio** (${ghostAuras.length}): ${ghostAuras.map(n => '`' + n + '`').join(', ')}. Confirma si siguen existiendo en el juego.

Cuando termines, vuelve a ejecutar \`node gen-pending.mjs\` (o espera al bot) para actualizar esta lista.
`;

const csv = [
  ['Categoria', 'Nombre', 'Grupo', 'Rareza', 'Radio', 'Efecto actual', 'Ancho', 'Alto', 'Metodo', 'Captura', 'Notas'],
  ...auras.map(b => ['Aura', b.name, b.group, b.rarity, inf[b.name]?.r ?? b.radius ?? '', effect(b.name), '', '', '', '', '']),
  ...others.map(b => ['Edificio', b.name, b.group, b.rarity, b.radius ?? '', effect(b.name), '', '', '', '', ''])
];
const escCsv = v => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
await fs.writeFile('PENDIENTES.md', md, 'utf8');
await fs.writeFile('pendientes-tamanos.csv', '\uFEFF' + csv.map(r => r.map(escCsv).join(',')).join('\n'), 'utf8');
console.log(`PENDIENTES.md · ${auras.length} auras + ${others.length} edificios = ${total} pendientes`);
