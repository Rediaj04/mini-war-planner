# MiniWar · Planificador de base

Página web propia (offline, sin cuentas) para diseñar tu base de **Mini War (Roblox)** con datos reales del wiki: todos los edificios, estatuas con su radio real, rangos dibujados, bonus, ingresos y límites.

- Repo: https://github.com/Rediaj04/mini-war-planner
- App: abre `app/index.html` (o publica `dist/`).

## Cómo abrirla

1. Abre `app/index.html` con doble clic (Chrome, Edge o Firefox).
2. No hace falta instalar nada. Las miniaturas se cargan del wiki; sin internet se ven igual con el color de su rareza.

Si tu navegador bloquea el almacenamiento local (por ejemplo dentro de un previsualizador), usa **Exportar** para guardar el plano en JSON.

## Qué incluye

- **209 edificios** en 5 grupos: Fábricas, Casas, Militar, Especial y Mercado Negro.
- **21 auras** (estatuas y laboratorios) con su **radio real** y su efecto.
- **Rangos dibujados** y resaltado de los edificios que cubre cada estatua. Los bonus no se acumulan: gana el más fuerte.
- **Regla real de cobertura**: el buff aplica si al menos la **mitad** del edificio está dentro del círculo; los radios son los documentados por el juego (10–40 studs).
- **Cuadrícula real**: 128 × 112, o 160 × 128 con *Bigger Plot*.
- Editor: arrastrar, mover, girar, duplicar, copiar/pegar, selección múltiple y por caja, deshacer/rehacer, snap, minimapa.
- **Sin bordes** en el mapa: los edificios se dibujan limpios; la selección es un halo y el solapamiento un tinte rojo.
- **Avisos** de solapamiento y de límites (ciudadanos, trabajadores, tropas, constructores, cohetes).
- **Resumen** e **ingreso estimado** con precios reales del Market, investigación, generales, caja, mercado, conquistados y super workers.
- **Ajustes** completos (investigaciones, clan, caja, generales, territorios, precios).
- **Catálogo** de los 209 edificios, buscable y ordenable.
- **Guardar planos**, exportar/importar JSON, PNG y enlace para compartir.
- **Paneles ocultables** (`◀` / `▶` en los bordes, o `[` y `]`) para despejar el mapa.
- **Multi idioma**: Español e Inglés con banderas (estructura lista para más idiomas).
- **Modo día / noche** con botón en la barra superior.

## Tamaños: regla de oro

- **121 edificios** tienen tamaño documentado en el wiki → se usa tal cual.
- **22 decoraciones** (camino, agua, pared, árbol…) → 1×1 por su tipo (`Path`, `Cosmetic`, `Wall`, `Nature`…).
- **66 sin documentar** (estatuas, hubs, invierno, Mercado Negro) → **no se inventan**: al colocarlos te pide ancho × alto y lo recuerda. Se puede cambiar con W/H o “Tamaño a todas”.

## Atajos

| Acción | Tecla |
|---|---|
| Zoom | rueda del mouse, o `+` / `−` |
| Mover vista | Shift + rueda, o Espacio + arrastrar |
| Ajustar a ventana | `F` |
| Ocultar / mostrar paneles | `[` y `]` |
| Girar | `R` |
| Mover 1 / 5 celdas | flechas / Shift + flechas |
| Copiar / pegar / duplicar | Ctrl+C / Ctrl+V / Ctrl+D |
| Deshacer / rehacer | Ctrl+Z / Ctrl+Y |
| Borrar | Supr |
| Cuadrícula / rangos / snap | `G` / `E` / `S` |
| Guardar | Ctrl+S |

## Publicar (Cloudflare Pages)

La carpeta **`dist/`** ya está lista para subir tal cual (`index.html`, `styles.css`, `app.js`, `data.js`).

### Con GitHub (auto-deploy)

El repo ya está publicado en GitHub. Cada push a `master` puede redesplegar solo:

1. `dash.cloudflare.com` → **Workers & Pages → Create → Pages → Connect to Git**.
2. Elige `Rediaj04/mini-war-planner`.
3. Framework preset: **None** · Build command: **vacío** · Build output directory: **`dist`**.
4. **Save and Deploy**.

### Sin GitHub

**Upload assets** y arrastra la carpeta `dist` (o un zip con su contenido).

Alternativas: Netlify Drop (más fácil, pero 300 créditos/mes en 2026 ≈ 15 GB) y GitHub Pages.

## Datos

- `Module:Json` → edificios, stats, rarezas, imágenes.
- `Module:ToolData` → auras/radios, investigaciones, clan, generales, conquistados, caja.
- Página `Market` → precios base de los 26 recursos.

Las **209 miniaturas** están descargadas en `app/img` (webp, ~2.6 MB) y se copian a `dist/img`. La app usa primero la imagen local y, si falta, cae al URL del wiki (`imgRemote`).

Regenerar a mano:

```bash
node scrape.mjs
node build-data.mjs
node test-data.mjs
node sync-dist.mjs
```

`buildings.csv`, `buildings-long.csv` e `items.csv` son exportaciones de los mismos datos.

## Actualización automática

`.github/workflows/update-data.yml` corre **cada lunes a las 06:00 UTC** (y a mano desde *Actions → Update wiki data → Run workflow*):

1. Descarga `Module:Json` y `Module:ToolData`.
2. Genera `data.js` y baja las imágenes que falten.
3. Copia todo a `dist/`.
4. Si hay cambios, hace commit como `github-actions[bot]`.
5. Cloudflare detecta el push y **vuelve a desplegar solo**.

Si el runner no puede bajar alguna imagen nueva, esa imagen usa el URL del wiki y el resto sigue funcionando.

## Fuentes consultadas

- **Fandom principal** (`mini-war-roblox.fandom.com`): `Module:Json`, `Module:ToolData`, `Module:Planner`, `Market`, `Base Layouts`.
- **Fandom secundaria** (`miniwar-roblox.fandom.com`) y `roblox-mini-war.fandom.com`.
- **MiniWars.art** (codex): da un “Footprint” 0–100, no celdas.
- **MiniWarRoblox.wiki**: sus tamaños de casas no coinciden con el juego (5×5 donde el real es 8×6); no se usó para tamaños.
- **Trello** del wiki (`Mini War Wiki – Dev Log`).
- **Reddit** `r/MiniWar`.
- **Guías**: AllThingsHow, TechWiser, Deltia, Sportskeeda, ProGameGuides, Fans First Booyah.
- **GitHub**: no existe el planner de `miniwar.deezajo.com` ni una tabla pública de tamaños.

## Tamaños de la comunidad

`custom-sizes.json` es la lista de tamaños medidos por jugadores. Formato:

```json
{
  "Soldier Statue": [4, 4],
  "Player Statue": [2, 2]
}
```

`build-data.mjs` lo aplica solo a los edificios que el wiki no documenta, y la app los muestra como “tamaño aportado por la comunidad”. Para enviar uno, usa la plantilla de issue **“Reportar tamaño de edificio”**.

## Pendiente para que quede perfecta

- [ ] **Tamaños sin documentar**: revisé los módulos del wiki (`BuildingData/Special`, `BuildingData/BlackMarket`, `ItemData/Decorations`, `Planner`), el codex `miniwars.art` (solo da un “Footprint” 0–100, no celdas), `miniwarroblox.wiki` (sus tamaños de casas no coinciden con el juego: 5×5 donde el wiki dice 8×6), el Trello del wiki y r/MiniWar. **Nadie publica el footprint**. Hay que medirlo en el juego y añadirlo a `custom-sizes.json` (o enviarlo con la plantilla de issue).
- [x] **Modo día**: contraste revisado en catálogo y ayuda (teclas `kbd`, textos y cabeceras legibles sobre blanco).
- [ ] **Idiomas**: añadir portugués (BR) y francés; revisar textos en inglés y plurales.
- [x] **Tests**: `test-data.mjs` valida edificios, tamaños, auras, imágenes y precios antes de publicar.
- [x] **Publicar** el sitio en Cloudflare Pages y conectar el repo para auto-deploy.
- [x] **Imágenes locales**: las 209 miniaturas viven en `app/img` y `dist/img`.
- [x] **Actualización automática** semanal por GitHub Actions.
- [ ] **Enlace de compartir**: funciona al estar publicado; en local usar Exportar JSON.
- [ ] **Presets de bases** (economía, turtling, rush) y exportar HTML autónomo.
- [ ] **Móvil**: probar arrastre táctil y tamaños de panel.
- [ ] **Accesibilidad**: foco visible, navegación por teclado en modales, `aria-label` en iconos.
- [ ] **Datos en inglés/español**: los nombres de edificios se quedan en inglés porque así están en el juego; valorar traducción opcional.

## Estructura

```
mini-war-planner/
├─ app/              ← fuente (abre app/index.html)
│  ├─ index.html
│  ├─ styles.css
│  ├─ app.js
│  ├─ data.js        ← datos del wiki (209 edificios)
│  └─ img/           ← 209 miniaturas locales (webp)
├─ dist/             ← se sube al hosting (incluye img/)
├─ custom-sizes.json ← tamaños medidos por la comunidad
├─ .github/workflows/update-data.yml
├─ scrape.mjs
├─ build-data.mjs
├─ test-data.mjs
├─ sync-dist.mjs
├─ buildings.json
├─ tool-data.json
└─ *.csv
```

Los tamaños documentados son los del juego. Si un edificio aparece con “?”, el wiki no lo documenta: al colocarlo defines su ancho × alto y se guarda para las siguientes copias.
