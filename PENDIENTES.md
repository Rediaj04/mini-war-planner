# Datos que faltan por medir

Quedan **66** tamaños sin documentar. El resto (121 edificios + 22 losetas) ya tiene el tamaño real del juego.

**Cómo medir:** entra a Mini War, selecciona el edificio con el **martillo** y mira cuántas celdas ocupa (ancho × alto). Para los boosts, la ficha del martillo muestra el porcentaje real.

**Cómo enviarlo:**
- Edita `custom-sizes.json` con `"Nombre del edificio": [ancho, alto]` y haz commit (se aplica solo), o
- pásame la lista y la añado yo.

## Estatuas y auras (20)

Mide el tamaño y confirma el efecto.

| Edificio | Grupo | Radio | Efecto actual | Tamaño (W×H) | Notas |
|---|---|---|---:|---|---|
| Storage Center | Special | 10 | visual / sin bonus |  |  |
| Worker Statue | Special | 10 | +10% velocidad |  |  |
| Golden Pumpkin Boss Statue | Special | 14 | +40% daño · +40% HP veh · +40% HP aire · +40% infantería |  |  |
| Silver Pumpkin Boss Statue | Special | 14 | +20% daño · +20% HP veh · +20% HP aire · +20% infantería |  |  |
| Helicopter Statue | Special | 15 | +10% HP aire |  |  |
| Manager Statue | Special | 15 | +25% velocidad |  |  |
| Minigun Statue | Special | 15 | +35% daño · +35% HP veh · +35% HP aire · +35% infantería |  |  |
| Soldier Statue | Special | 15 | +20% daño |  |  |
| Tank Statue | Special | 15 | +10% HP veh |  |  |
| Golden Halloween Statue | Special | 20 | +200% mutación |  |  |
| Halloween Statue | Special | 20 | +25% mutación |  |  |
| Silver Halloween Statue | Special | 20 | +100% mutación |  |  |
| Super Worker Statue | Special | 20 | visual / sin bonus |  |  |
| Worker Statue V2 | Special | 20 | +20% velocidad |  |  |
| Anomaly Laboratory | Special | 25 | +25% mutación |  |  |
| Big Magnet | BlackMarket | 25 | visual / sin bonus |  |  |
| Drone Research Station | Special | 25 | +25% mutación |  |  |
| UFO Research Lab | Special | 25 | +25% mutación |  |  |
| Logistics Center | BlackMarket | 30 | visual / sin bonus |  |  |
| Alien Statue | Special | 40 | +50% mutación |  |  |

## Otros edificios sin tamaño (46)

| Edificio | Grupo | Rareza | Tamaño (W×H) | Notas |
|---|---|---|---|---|
| Billboard | BlackMarket | Epic |  |  |
| Construction Yard | BlackMarket | Mythic |  |  |
| Ferris Wheel | BlackMarket | Epic |  |  |
| Fireworks Barrel | BlackMarket | Rare |  |  |
| Flag Pole | BlackMarket | Rare |  |  |
| Gem Mine | BlackMarket | Epic |  |  |
| Player Statue | BlackMarket | Legendary |  |  |
| Reflector | BlackMarket | Epic |  |  |
| Research Booster | BlackMarket | Legendary |  |  |
| Transport Pad | BlackMarket | Legendary |  |  |
| Upgraded Workshop | BlackMarket | Secret |  |  |
| Fusion Generator | Factories | Titan |  |  |
| Anomaly Rocket Hangar | Military | Titan |  |  |
| Apocalypse Construction Yard | Military | Titan |  |  |
| Apocalypse Mega Cannon Hangar | Military | Titan |  |  |
| Apocalypse Reinforcements Center | Military | Titan |  |  |
| Arctic Carrier Hangar | Military | Winter |  |  |
| Arctic Mech Factory | Military | Winter |  |  |
| Arctic Rocket Base | Military | Winter |  |  |
| Christmas Tank | Military | Winter |  |  |
| Halloween Spider Base | Military | Titan |  |  |
| Nuclear Mech Yard | Military | Winter |  |  |
| Polar Spider Base | Military | Winter |  |  |
| Pumpkin Boss Facility | Military | Titan |  |  |
| Siege Titan Cannon | Military | Winter |  |  |
| Super Tank Hangar | Military | Titan |  |  |
| Winter Artillery Depot | Military | Winter |  |  |
| Winter Garrison | Military | Winter |  |  |
| Winter Heavy Airfield | Military | Winter |  |  |
| Winter Heavy Hangar | Military | Winter |  |  |
| Winter Heavy Helipad | Military | Winter |  |  |
| Winter Jet Hangar | Military | Winter |  |  |
| Winter Scooter Hangar | Military | Winter |  |  |
| Winter Small Hangar | Military | Winter |  |  |
| Anomaly Builder Workshop | Special | Divine |  |  |
| Builder Control | Special | Mythic |  |  |
| Clans Hub | Special | Legendary |  |  |
| Colossus Workshop | Special | Secret |  |  |
| Command Center | Special | Mythic |  |  |
| Drone Hub | Special | Mythic |  |  |
| General Residence | Special | Legendary |  |  |
| Saluting Statue | Special | Epic |  |  |
| Shopping Center | Special | Legendary |  |  |
| Statue | Special | Legendary |  |  |
| Titan Workshop | Special | Divine |  |  |
| Workshop | Special | Rare |  |  |

## Datos dudosos

- **Soldier Statue**: boost **+20%** en la Fandom principal, **+10%** en la secundaria. ¿Cuál es el real?
- **Worker Statue / V2**: +10% / +20% de velocidad (algunas guías lo describen como -10% / -20% de tiempo de producción).
- **Fusion Generator**: el wiki marca el tamaño como “TBD”.
- **Auras en los datos sin ficha de edificio** (4): `Gold Beast Statue`, `Silver Beast Statue`, `Anomaly Research Center`, `Spider Mech Statue`. Confirma si siguen existiendo en el juego.

Cuando termines, vuelve a ejecutar `node gen-pending.mjs` (o espera al bot) para actualizar esta lista.
