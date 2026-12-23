# El último tren del verano (夏の終わりの列車)

Tráiler de anime en tiempo real hecho con three.js (r188) y la skill **«Three.js Cinematic»**
(`threejs-cinematic-scenes`, de Michael Heina, MIT), instalada en `.claude/skills/threejs-cinematic-scenes/`.

Una estación junto al mar al atardecer, cumulonimbos gigantes, un campo de girasoles, una chica con sombrero de paja,
un tren local de dos vagones y la caída a una noche con estrellas fugaces. 46 s de película + 8 s de créditos, 10 planos
cortados a la música (60 BPM, compases de 4 s, clímax en el segundo 32).

![Hoja de contacto](contacto.jpg)

## Qué tomé de la skill y qué adapté al anime
| Skill (live-action) | Aquí (anime) |
|---|---|
| `core.js` con uniforms compartidos `U` y `patch()` en todos los materiales | Igual; además `toon()`: cel shading de 3 tonos + borde de luz a contraluz |
| Cadena de post: MSAA, DOF ovalado, bloom, god rays, film pass, grano | Igual, más **contornos de tinta** desde la profundidad y un **lens flare** hexagonal estilo anime |
| Grade: sombras frías, luces cálidas | Sombras violeta-azul, más saturación, curva ACES con exposición baja para no lavar el color |
| Nubes volumétricas por raymarching | Cumulonimbos de esferas deformadas con bandas de cel shading, oclusión por vértice y "silver lining" |
| Tabla de planos, todo función del tiempo `T`, reloj de audio maestro | Igual (`src/trailer.js`) |
| Música compuesta al corte, sin compresor, normalizada por pico | Partitura sintetizada con WebAudio (piano, cuerdas, campanas, olas, cigarras, grillos, tren) en `src/music.js`, pre-renderizada a `audio/score.mp3` |
| Revisar cada cambio con stills headless (SwiftShader) | `tools/cams.mjs`, `tools/live.mjs`, `tools/audio.mjs` (niveles y agudos por ventana) |

## Archivos
- `index.html` — página (escenario 16:9 con imagen 21:9, pantalla de inicio, barra de control, créditos).
- `src/` — `core.js`, `glsl.js`, `sky.js` (cielo, nubes, estrellas fugaces), `land.js` (terreno, hierba, girasoles, vía, postes),
  `props.js` (estación, chica, tren), `sea.js`, `life.js` (gaviotas, partículas), `post.js`, `trailer.js`, `music.js`, `main.js`.
- `audio/score.mp3` — la música ya renderizada (si no carga, la página la sintetiza).

## Probar en local
```bash
npm install
```
```bash
python3 -m http.server 8000
```
Abrir `http://localhost:8000/`. Stills por tiempo del tráiler: `node tools/cams.mjs /tmp/r/a "4,14,34" 1260 540`.
Parámetros de URL: `?exp=0.8` (exposición), `?px=1` (megapíxeles máximos), `?step=1` (modo de pruebas).
