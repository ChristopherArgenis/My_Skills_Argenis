# Edits_Videos
Guardar el aprendizaje de Claude sobre Edición y Guion de Videos Reales, y sobre publicación en LinkedIn.

- `NOTAS_EDICION.md` — flujo de edición de video (ffmpeg + HyperFrames + Piper TTS).
- `NOTAS_LINKEDIN.md` — cómo escribir y preparar publicaciones de LinkedIn con las skills `li-*`.
- `.claude/skills/li-*` — 11 skills de LinkedIn (de Jake Schincariol, MIT), en inglés (los posts se publican en inglés).
- `linkedin/` — perfil de voz, registro y plan de publicaciones.
- `proyectos/anime-ultimo-tren/` — prueba de la skill «Three.js Cinematic»: tráiler de anime en tiempo real con three.js.
- `NOTAS_ADS_TIKTOK.md` — oferta de anuncios con IA para marcas: guion del TikTok, descripción y promoción con 100 MXN.

## Skills de video (en `.claude/skills/`)
| Skill | Origen | Licencia |
|---|---|---|
| `remotion-create` (+ `remotion-best-practices`, `remotion-render`, `remotion-captions`, etc.) | github.com/remotion-dev/skills | Remotion: gratis para individuos y empresas pequeñas; empresas más grandes necesitan licencia (`/remotion-license`) |
| `lemo-opuscar` | github.com/lemomo-ai/lemo-opuscar (`plugin/skills`) | Código MIT, docs CC BY-NC 4.0; los videos que hagas son tuyos, también los comerciales (`LICENSE-lemo-opuscar`) |
| `humanizer` | github.com/blader/humanizer | MIT |
| `threejs-cinematic-scenes` («Three.js Cinematic») | github.com/michaelheina/threejs-cinematic-skill-for-agents | MIT (`LICENSE-threejs-cinematic`) |
| `hyperframes` (+ `hyperframes-cli`, `hyperframes-registry`, `media-use`, `reverse-any-video`, etc.) | github.com/heygen-com/hyperframes (`skills/`) | Apache 2.0 (`LICENSE-hyperframes`) |

`lemo-opuscar` descarga su biblioteca de estilos (~250 MB) a `~/lemo-opuscar` la primera vez con
`sh .claude/skills/lemo-opuscar/scripts/setup.sh`.
