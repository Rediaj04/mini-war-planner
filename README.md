# Planificador de base — Mini War (Roblox)

Página propia (offline, sin cuentas ni servidores) para diseñar tu base de **Mini War** con los datos reales del wiki: todos los edificios, estatuas con su radio real, rangos dibujados en la cuadrícula, bonus, ingresos y límites.

## Cómo abrirla

1. Abre `app/index.html` con doble clic (Chrome, Edge o Firefox).
2. Ya está: no hace falta internet ni instalar nada. Solo las miniaturas de los edificios se cargan del wiki; si no hay conexión, se muestran igualmente con el color de su rareza.

> Si tu navegador bloquea el almacenamiento local (por ejemplo al abrirla dentro de un previsualizador), usa **Exportar** para guardar el plano en JSON.

## Qué incluye

- **209 edificios** en 5 grupos: Fábricas, Casas, Militar, Especial y Mercado Negro. La página del wiki solo muestra 3 grupos y por eso “no aparecían las estatuas”.
- **21 auras** (estatuas y laboratorios) con su **radio real** y su efecto: velocidad de trabajadores, daño/HP militar, mutación de granjas.
- **Rangos dibujados**: al colocar o seleccionar una estatua se pinta su círculo, se resaltan los edificios que cubre y se muestra el radio.
- **Bonus no acumulables**: se aplica el más fuerte de cada tipo, igual que en el juego.
- **Cuadrícula real**: 128 × 112 celdas, o 160 × 128 con la investigación “Bigger Plot”.
- **Arrastrar y colocar**, mover, girar, duplicar, copiar/pegar, selección múltiple y por caja, deshacer/rehacer.
- **Detección de solapamientos** y avisos de límites (ciudadanos, trabajadores, tropas, constructores, cohetes).
- **Resumen**: ciudadanos, trabajadores, casas, tropas, poder, coste total, celdas usadas…
- **Ingreso estimado** por minuto/hora con precios reales del Market, estatua de velocidad, investigación, generales, caja, mercado, conquistados y super workers.
- **Ajustes completos**: investigaciones, clan, caja, 3 generales, territorios conquistados, mercado, super workers y precios de recursos editables.
- **Catálogo** con los 209 edificios y todas sus stats, buscable y ordenable.
- **Guardar planos** en el navegador, exportar/importar JSON, generar PNG y compartir por enlace.
- **Tamaños reales**: los 121 edificios que el wiki documenta usan su tamaño exacto. Para los que no lo documentan (estatuas, hubs, parte del Mercado Negro) no se inventa nada: al colocarlos te pide **ancho × alto** y lo recuerda para las siguientes copias; se puede cambiar con W/H o “Tamaño a todas”. Las losetas de decoración (camino, agua, pared…) son 1×1 por su tipo.
- **Paneles que se ocultan**: botones `◧` / `◨` en la barra superior (o `[` y `]`) para despejar el mapa y dejar solo la cuadrícula.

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

## Datos

Todo se genera desde el wiki de Mini War:

- `Module:Json` → edificios, stats, rarezas, imágenes.
- `Module:ToolData` → auras/radios, investigaciones, clan, generales, conquistados, caja.
- Página `Market` → precios base de los 26 recursos.

Para regenerar `app/data.js` cuando el wiki cambie:

```bash
node scrape.mjs        # descarga buildings.json + tool-data.json
node build-data.mjs    # genera app/data.js (imágenes, precios, tamaños)
```

`buildings.csv`, `buildings-long.csv` e `items.csv` son exportaciones de los mismos datos por si quieres analizarlos en Excel.

## Publicarla online (opcional)

La carpeta **`dist/`** ya está lista para subir tal cual: contiene `index.html`, `styles.css`, `app.js` y `data.js` en la raíz, sin nada más.

La opción recomendada es **Cloudflare Pages** (gratis, sin tarjeta y sin límite de tráfico para sitios estáticos).

### Opción A — con GitHub (se actualiza solo con cada push)

El repo ya está inicializado y con el primer commit hecho. Solo falta crear el repo en GitHub y subirlo:

```bash
git remote add origin https://github.com/TU-USUARIO/mini-war-planner.git
git branch -M main
git push -u origin main
```

Luego, en Cloudflare:

1. `dash.cloudflare.com` → **Workers & Pages → Create → Pages → Connect to Git**.
2. Elige el repo `mini-war-planner`.
3. Framework preset: **None** · Build command: **vacío** · Build output directory: **`dist`**.
4. **Save and Deploy**.

Cada `git push` a `main` vuelve a publicar el sitio. Para actualizar los datos del wiki: `node scrape.mjs`, `node build-data.mjs`, copia a `dist` y push.

### Opción B — sin GitHub (arrastrar y soltar)

1. `dash.cloudflare.com` → **Workers & Pages → Create → Pages → Upload assets**.
2. Nombre del proyecto (por ejemplo `miniwar-planner`).
3. Arrastra la carpeta **`dist`** (o un .zip con su contenido) y pulsa **Deploy**.
4. Te queda una URL tipo `https://miniwar-planner.pages.dev`.

Para actualizar, vuelve a subir `dist`. Alternativas: **Netlify Drop** (lo más rápido, pero el plan nuevo de 2026 da 300 créditos/mes ≈ 15 GB y pausa el sitio si te pasas) y **GitHub Pages** (si quieres el código en un repo público y despliegues con git).

## Estructura

```
mini-war-planner/
├─ app/
│  ├─ index.html     ← abre esto
│  ├─ styles.css
│  ├─ app.js
│  └─ data.js        ← datos del wiki (209 edificios)
├─ dist/             ← esta carpeta se sube al hosting
├─ scrape.mjs
├─ build-data.mjs
├─ buildings.json
├─ tool-data.json
└─ *.csv
```

Los tamaños documentados son los del juego. Si un edificio aparece con “?”, el wiki no lo documenta: al colocarlo defines su ancho × alto y se guarda para las siguientes copias.
