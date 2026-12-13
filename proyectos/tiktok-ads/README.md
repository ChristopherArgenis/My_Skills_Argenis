# TikTok: anuncios con IA para marcas (HyperFrames)

Video vertical 1080×1920, 28 s, para presentar el servicio de anuncios con IA usando el ejemplo de Forever.

| Tiempo | Escena | Archivo |
|---|---|---|
| 0–3 s | Gancho: "Este anuncio no tiene fotógrafo, ni modelo, ni estudio." | `compositions/hook.html` |
| 3–6 s | "Hecho con IA a partir de 2 fotos reales: el outfit + el local" | `compositions/fotos.html` |
| 6–16 s | El anuncio completo con su audio, subtítulos y la etiqueta "Ejemplo no oficial · hecho con IA" | `compositions/anuncio.html` |
| 16–23 s | Oferta: "¿Tienes una tienda...? Te hago el tuyo." + 3 pasos | `compositions/oferta.html` |
| 23–28 s | Llamado: "Comenta ANUNCIO" | `compositions/cta.html` |

## Archivos que no se suben a git (`*.mp4`, `*.wav`)
- `assets/ad.mp4`: el anuncio original de Gemini.
- `assets/musica.wav` y `assets/sfx/*.wav`: se regeneran con
  `python3 ../../herramientas/musica_tiktok.py 28 assets/musica.wav assets/sfx`.

## Comandos
- Revisar: `node ../../.claude/skills/hyperframes/scripts/plugin-cli.mjs check --safe-zone tiktok`
- Render: `node ../../.claude/skills/hyperframes/scripts/plugin-cli.mjs render -q delivery -o renders/tiktok_ads_ia.mp4`
