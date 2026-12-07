# Formulario para reportar tamaños

## ✅ Formulario creado

- **Responder:** https://mini-war-planner.pages.dev/go/ (redirige al formulario)
- Largo: https://docs.google.com/forms/d/e/1FAIpQLSe3o0-j7CDKCcakcUB2s3TIxaodmmlN4lPgOp3NjKVxjWrvDA/viewform
- **Editar:** https://docs.google.com/forms/d/1FLUOiWnZWawVuJhiH-kzEK3AWvicb6MYdcGv0C5flYU/edit
- **Respuestas:** https://docs.google.com/spreadsheets/d/1GUJ3O2I1q2KPoArDpYKkxAl4PdXXOzT4ZkzD8dypyXc/edit

El formulario es público (“cualquier usuario de Internet con el enlace puede responder”) y las respuestas caen en la hoja de cálculo.

Objetivo: que la gente del Discord reporte el **tamaño (ancho × alto en celdas)** de las 20 estatuas/auras y los 46 edificios que faltan, sin tener que explicar nada.

Web para probar: **https://mini-war-planner.pages.dev**

---

## Opción A — Google Forms (recomendada)

1. Entra a **https://forms.new** con tu cuenta de Google.
2. Título y descripción (copia el texto de abajo).
3. Crea las preguntas en el orden indicado.
4. En la pregunta 2 (tipo de reporte) usa **“Ir a la sección según la respuesta”**:
   - *Statue / aura* → Sección 2
   - *Other building* → Sección 3
5. Ajustes: **no** recopilar correos, **no** limitar a una respuesta.
6. Pestaña **Respuestas → Vincular a Hojas de cálculo** (así todo cae en un Sheet).
7. **Enviar → enlace** y pégalo en `#questions` o `#base-gallery`.

### Texto para copiar

**Título:**
```
Mini War Planner — Statue & building size report
```

**Descripción:**
```
I'm building a free base planner for Mini War: https://mini-war-planner.pages.dev

I'm missing the footprint size (W×H in tiles) of some statues and buildings. Please only report what you checked with the in-game hammer (or a screenshot). Memory guesses are welcome too, but mark them as guesses.

Thanks! Your name will be credited in the planner.
```

**Sección 1 — About you**
1. Discord username — *Respuesta corta* — obligatoria.
2. What are you reporting? — *Opción múltiple*:
   - Statue / aura
   - Other building

**Sección 2 — Statue**
3. Statue name — *Desplegable* (lista de abajo) — obligatoria.
4. Width (tiles) — *Respuesta corta, número 1–30* — obligatoria.
5. Height (tiles) — *Respuesta corta, número 1–30* — obligatoria.
6. How did you check it? — *Opción múltiple*:
   - Hammer in-game
   - Screenshot
   - From memory (guess)
7. Screenshot link (optional) — *Respuesta corta* — “Upload to imgur/Discord and paste the link.”
8. Soldier Statue damage bonus — *Opción múltiple*: +10% / +20% / Not sure.
9. Worker Statue effect — *Opción múltiple*: +10% speed / −10% production time / Not sure.
10. Notes — *Párrafo*.

**Sección 3 — Other building**
11. Building name — *Desplegable* (lista de abajo).
12. Width (tiles) — número.
13. Height (tiles) — número.
14. How did you check it? — Hammer / Screenshot / Memory.
15. Screenshot link + Notes.

---

## Lista para el desplegable de estatuas (20)

```
Storage Center
Worker Statue
Silver Pumpkin Boss Statue
Golden Pumpkin Boss Statue
Helicopter Statue
Manager Statue
Minigun Statue
Soldier Statue
Tank Statue
Halloween Statue
Silver Halloween Statue
Golden Halloween Statue
Super Worker Statue
Worker Statue V2
Anomaly Laboratory
Big Magnet
Drone Research Station
UFO Research Lab
Logistics Center
Alien Statue
```

## Lista para el desplegable de otros edificios (46)

```
Billboard
Construction Yard
Ferris Wheel
Fireworks Barrel
Flag Pole
Gem Mine
Player Statue
Reflector
Research Booster
Transport Pad
Upgraded Workshop
Fusion Generator
Anomaly Rocket Hangar
Apocalypse Construction Yard
Apocalypse Mega Cannon Hangar
Apocalypse Reinforcements Center
Arctic Carrier Hangar
Arctic Mech Factory
Arctic Rocket Base
Christmas Tank
Halloween Spider Base
Nuclear Mech Yard
Polar Spider Base
Pumpkin Boss Facility
Siege Titan Cannon
Super Tank Hangar
Winter Artillery Depot
Winter Garrison
Winter Heavy Airfield
Winter Heavy Hangar
Winter Heavy Helipad
Winter Jet Hangar
Winter Scooter Hangar
Winter Small Hangar
Anomaly Builder Workshop
Builder Control
Clans Hub
Colossus Workshop
Command Center
Drone Hub
General Residence
Saluting Statue
Shopping Center
Statue
Titan Workshop
Workshop
```

---

## Opción B — Google Sheets (más rápido si no quieres Forms)

1. Sube **`pendientes-tamanos.csv`** a Google Drive y ábrelo con Hojas de cálculo, o impórtalo.
2. Comparte el enlace con **“Cualquiera con el enlace puede comentar”** (no editar, para evitar destrozos).
3. Pídeles que rellenen **Ancho**, **Alto**, **Metodo** y **Captura**.
4. Cuando haya respuestas: **Archivo → Descargar → CSV** y me lo pasas.

Ese CSV ya viene con los 66 nombres, grupo, radio y efecto actual; solo faltan las columnas de tamaño.

---

## Cómo me pasas los datos

- Exporta el CSV de las respuestas (o comparte la hoja) y pásamelo.
- Yo lo convierto a `custom-sizes.json`, regenero `PENDIENTES.md` y se despliega solo.
- Si dos personas coinciden en una medida, la fijo como definitiva.

## Criterio de aceptación

- **Válido:** “Hammer in-game” o “Screenshot”.
- **Provisional:** “From memory” (se guarda, pero marcado como sin confirmar).
- Para el **Soldier Statue**, el martillo muestra el % real; con eso resolvemos el +10 % vs +20 %.
- Para el **Worker Statue**, el martillo dice si es +10 % de velocidad o −10 % de tiempo.

## Plantilla de mensaje para el Discord

```
I made a free Mini War base planner: https://mini-war-planner.pages.dev
I'm missing some statue/building footprint sizes. If you can check one with the hammer, please fill this 30-second form: [LINK]
Thanks!
```
