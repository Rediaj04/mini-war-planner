# MiniWar · Planificador de base

**Web:** https://mini-war-planner.pages.dev
**Repo:** https://github.com/Rediaj04/mini-war-planner

Planificador para **Mini War (Roblox)**: 209 edificios, estatuas con su radio real, cobertura al 50 %, ingresos, catálogo, ES/EN y modo día/noche. Funciona online o abriendo `app/index.html`.

## Qué tiene

- **209 edificios** (Fábricas, Casas, Militar, Especial, Mercado Negro) y **21 auras** con radios de 10–40.
- Editor: arrastrar, girar, copiar/pegar, deshacer, snap, caja de selección y minimapa.
- **Rangos de estatuas** dibujados; el buff aplica si al menos la mitad del edificio está dentro del círculo.
- Resumen, ingresos estimados y avisos de límites/solapamientos.
- Catálogo completo, guardar/cargar planos, exportar JSON/PNG y enlace para compartir.
- **Español/Inglés** con banderas y **modo día/noche**.
- **Móvil**: toque para colocar, arrastre táctil y pinch zoom; teclado y ARIA para accesibilidad.
- Imágenes locales en `app/img` (no depende de Fandom para verse).

## Tamaños

- **121** tamaños documentados exactos y **22** losetas 1×1 por su tipo.
- **66** sin documentar: se miden con el **martillo** en el juego y se guardan en `custom-sizes.json`.
- Lista para medir: **[PENDIENTES.md](PENDIENTES.md)** (o `pendientes-tamanos.csv`).

## Actualizar y publicar

Cloudflare Pages está conectado al repo: cada push a `master` despliega solo. El bot semanal (lunes 06:00 UTC) scrapea el wiki, pasa los tests y commitea si hay cambios.

```bash
node scrape.mjs        # wiki -> buildings.json + tool-data.json
node build-data.mjs    # -> app/data.js + imágenes
node test-data.mjs     # valida los 209 edificios
node gen-pending.mjs   # actualiza la lista de pendientes
node sync-dist.mjs     # copia todo a dist/
```

## Estructura

```
app/            fuente (index.html, styles.css, app.js, data.js, img/)
dist/           lo que se publica
custom-sizes.json   tamaños medidos por la comunidad
PENDIENTES.md   lista de tamaños por medir
FORMULARIO.md   formulario para que la comunidad los reporte
.github/workflows/update-data.yml
```

## Pendiente

- Tamaños de estatuas/hubs → [PENDIENTES.md](PENDIENTES.md).
- Formulario para que la comunidad los reporte → [FORMULARIO.md](FORMULARIO.md) · **https://mini-war-planner.pages.dev/go/**
- Para compartir bases se usa **Exportar / Importar** (JSON).
