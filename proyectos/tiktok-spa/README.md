# TikTok #2 de la serie: Letty's Spa

Misma plantilla que `../tiktok-ads` (v2): chat de gancho, fotos, anuncio, oferta, "Comenta ANUNCIO" y close loop.

Cambios frente al v2:
- Gancho: "¿Y cuánto le pagaste a la influencer?" / "¿Cuál influencer? 😏" (la del salón de enfrente).
- Escena de fotos: "Esto lo hice con fotos del local" (la fachada, el letrero).
- Voz nueva de la apertura: `assets/voz_spa.mp3` (ElevenLabs, Valentina, eleven_v4). La oferta y el cierre reusan `assets/voz_take1.mp3`.
- Frase de cierre sobre el anuncio (15.6 a 18.6 s): "No hay arrepentimiento cuando el dinero cae suelto."
- `assets/ad.mp4` (no se sube a git): video de Gemini del spa.

Render: `renders/tiktok_spa.mp4` (31.2 s, 1080x1920).

## v3 de la serie (Letty's Spa (#2))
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
