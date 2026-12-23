# TikTok: anuncios con IA para marcas (HyperFrames) — v2.0

Video vertical 1080×1920, 31.2 s, en **close loop**: la voz termina con "Y cuando te pregunten…" y el video
vuelve a empezar con "¿Y cuánto te cobró el fotógrafo?". El último cuadro es idéntico al primero.

| Tiempo | Escena | Archivo |
|---|---|---|
| 0–4.5 s | Chat con "la de la tienda de al lado": "¿Y cuánto te cobró el fotógrafo?" / "¿Cuál fotógrafo? 😏" | `compositions/chat.html` |
| 4.5–8.6 s | "Esto lo hice con 2 fotos": polaroids del outfit y del local, "Mira 👇" | `compositions/fotos.html` |
| 8.6–18.6 s | El anuncio con su audio, sin subtítulos; etiqueta "✨ Hecho con IA · ejemplo no oficial" arriba | `index.html` |
| 18.6–26.7 s | "Si tienes una tienda / marca / negocio… Te hago el tuyo." + 3 pasos | `compositions/oferta.html` |
| 26.7–31.2 s | Caja de comentario escribiendo "ANUNCIO", confeti, "y te hago uno de prueba", regreso al chat | `compositions/cta.html` |

Transiciones: barrido vino (4.5 s), zoom + destello (8.6 s), barrido diagonal (18.6 s), iris (26.7 s), deslizamiento al chat (30.7 s).
Tipografías: Bricolage Grotesque 800/600 y Permanent Marker (Google Fonts, OFL) en `assets/fonts/`.

## Audio
- Voz: ElevenLabs, voz "Valentina - Energetic and Radiant" (`j7e3J6ksqsziQcIGyAWI`), modelo `eleven_v4`,
  archivo `assets/voz_take1.mp3` (una sola toma, cortada en 3 partes con `data-media-start`).
- Música y efectos originales: `python3 ../../herramientas/musica_tiktok.py 40 assets/musica_loop.wav assets/sfx --loop`.
  La música del final termina justo donde empieza la del inicio, para que el loop no se note.
- No se suben a git (`*.mp4`, `*.wav`): `assets/ad.mp4` (el anuncio de Gemini), la música y los efectos.

## Comandos
- Revisar: `node ../../.claude/skills/hyperframes/scripts/plugin-cli.mjs check --safe-zone tiktok`
- Render: `node ../../.claude/skills/hyperframes/scripts/plugin-cli.mjs render -q delivery -o renders/tiktok_ads_ia_v2.mp4`

## v3 de la serie (Forever (#1))
Armado con `python3 herramientas/armar_serie.py <carpeta> <carpeta>/serie.json` a partir de la plantilla v2:
- Gancho del chat según el giro del negocio (`chat_1`, `chat_2` en `serie.json`).
- Escena "Con buen contenido visual: fotos, videos y más" en lugar de "2 fotos".
- Paleta tomada del local y su logo (`paleta` en `serie.json`).
- Voz de apertura nueva: `assets/voz_gancho.mp3` (Valentina, eleven_v4). Oferta y cierre: `assets/voz_take1.mp3`.
- Frase de cierre sobre el anuncio: "No hay arrepentimiento cuando el dinero cae suelto."
- 34.2 s, close loop.

## v4: nuevo orden
Gancho (chat) -> anuncio -> explicación ("contenido visual") -> oferta -> Comenta ANUNCIO -> loop. Sin la frase encima del anuncio; el "¡Mira!" de la voz ya no se usa. 33.5 s.
Ojo: `armar_serie.py` arma el orden anterior; este orden se aplicó encima a mano.
