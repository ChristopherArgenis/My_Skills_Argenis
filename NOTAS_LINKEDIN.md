# Notas: publicar en LinkedIn con Claude

Aprendizajes de la skill pack **linkedin-agent-skill** de Jake Schincariol
(github.com/Jakeschincariol/linkedin-agent-skill, licencia MIT, commit `add2c23`).
Las 11 skills están copiadas en `.claude/skills/li-*`, así que funcionan solas en
cualquier sesión de Claude Code abierta en este repo (`/li-post`, `/li-human`, etc.).

## Regla de oro
**Las skills escriben, tú publicas.** No hay API oficial para publicar en un perfil
personal, y automatizar LinkedIn (navegador, bots, secuencias de DMs) viola su
User Agreement y restringe la cuenta. Todo termina en un bloque listo para copiar y pegar.
Tampoco se inventan números: si falta un dato, aparece `{{tu número}}`.

## Las 11 skills

| comando | para qué |
| --- | --- |
| `/li-post` | Una idea → 3 ganchos (de 21 fórmulas en `hooks.json`) → 1 borrador humanizado |
| `/li-human` | Limpia el texto (rayas, muletillas de IA, caracteres invisibles) y lo califica 0-100 |
| `/li-carousel` | Carrusel/documento PDF 1080×1350, 8-12 diapositivas |
| `/li-repurpose` | Un video/transcripción → una semana de posts independientes |
| `/li-plan` | Plan semanal: 4 posts + 10 personas con quien interactuar → `linkedin/plan.md` |
| `/li-comment` | Comentarios en posts ajenos (9 tipos; nunca "¡Gran post!") |
| `/li-reply` | Responder comentarios en tus posts, ordenados por valor |
| `/li-profile` | Califica el perfil sobre 100 (`rubric.json`) y reescribe lo que pierde puntos |
| `/li-dm` | Nota de invitación (≤200 caracteres), primer mensaje y 2 seguimientos |
| `/li-inbox` | Clasifica mensajes: lead / reclutador / colega / petición / spam |
| `/li-audit` | Analiza lo ya publicado por tasa de interacción, no por impresiones |

## Forma de un post de texto
```
Línea 1   el gancho, sola. Debe sobrevivir al corte de "ver más" (~140 caracteres en móvil, ~210 en escritorio).
Línea 2   la recompensa de la línea 1, no preparación.
Cuerpo    párrafos de 1-3 líneas con línea en blanco entre cada uno.
Giro      una línea que reencuadra lo anterior.
Cierre    UNA pregunta específica o UNA instrucción. Nunca ambas.
```
- Largo ideal: **900-1,300 caracteres**. Menos de 400 es un pensamiento, no un post.
- Una idea por post. Números en vez de adjetivos ("$4,200" > "mucho").
- **Sin enlaces en el cuerpo** (LinkedIn los castiga): el link va en el primer comentario.
- Máximo 3 hashtags, al final. Nada de "¿Qué opinan?" / "¿Están de acuerdo?".

## Ganchos más útiles (de los 21 en `.claude/skills/li-post/hooks.json`)
- **#1 Contrarian**: "Todos dicen X. Después de Y, creo que se equivocan." (más comentarios)
- **#3 Error confesado**: "{Costo concreto} es lo que me costó {un error}." (confianza)
- **#5 Lista**: "N cosas que me hubiera gustado saber antes de…" (más guardados; N ≤ 10)
- **#9 Diálogo en frío**: abrir con una cita real. (más tiempo de lectura)
- **#17 Ancla de tiempo**: "X me tomaba 5 horas. Ahora toma 20 minutos." (mejor para "cómo lo hice")
- **#21 Valor directo**: "Aquí está el {artefacto} exacto que usé para… Tómalo." (regálalo en el post)

## Calendario y alcance
- 4 posts por semana > 7. Mezcla: prueba (con número), opinión, enseñanza, historia, oferta.
- Audiencia B2B en una zona horaria: martes a jueves, 7:30-9:30 am **de la audiencia**.
  Pero el día y la hora importan mucho menos que la primera línea.
- 20 minutos diarios comentando **antes** de publicar: 5 de alcance, 3 colegas, 2 compradores.
  Comenta antes de que el post tenga 20 comentarios o nadie lo ve.
- Comentarios: 2-4 frases, una idea, nunca repetir el post, sin emoji al inicio.
- DMs: máximo 20 invitaciones al día; 2 seguimientos (+4 días con algo nuevo, +10 días cierre) y parar.
- Carruseles: portada de ≤6 palabras, numerar diapositivas (3/10), letra ≥28 px, tu usuario en cada una.

## El humanizador (`/li-human`) — en español
Se agregó en este repo `slop_es.json` (léxico propio en español) y soporte de español en `detect.py`
(acentos, pronombres en español, sin la señal de contracciones del inglés).

```bash
S=.claude/skills/li-human
python3 $S/humanize.py borrador.txt --lexicon $S/slop_es.json -o limpio.txt --report
python3 $S/detect.py borrador.txt limpio.txt --lexicon $S/slop_es.json
```
- Arregla solo: caracteres invisibles, raya (—) → coma, comillas curvas, y muletillas
  ("en el mundo acelerado de hoy", "cabe destacar que", "innovador", "sinergia", "potenciar"…).
- Solo **marca** (hay que reescribir a mano): "No es solo X, es Y", tríadas, "¿El resultado?",
  muros de hashtags, cebo de interacción, frases de largo uniforme.
- Veredicto: 60% promedio + 40% la peor de las 5 pruebas. **PASS** = ≥70 y ninguna <55.
- Son heurísticas locales, no GPTZero/Turnitin. Nunca prometer "indetectable".

Prueba hecha: un borrador lleno de muletillas pasó de 30.9 a 46.0 solo con el script;
el resto (VOICE y BURSTINESS) exige reescribir a mano las frases marcadas y variar el largo.

## Archivos de trabajo (persisten en el repo)
- `linkedin/voice.md` — perfil de voz. **Llenarlo primero** (o pegar 3 posts y pedir que lo genere).
- `linkedin/log.md` — historial de posts publicados (lo usa `/li-audit`).
- `linkedin/plan.md` — se crea con `/li-plan`.
- `linkedin/voice.template.en.md` — plantilla original en inglés.

Los SKILL.md originales apuntaban a `~/.claude/linkedin/`; aquí se cambiaron a `linkedin/`
porque el contenedor de la nube se borra y el repo no.

## Conexión con el flujo de video (`NOTAS_EDICION.md`)
- Un video terminado → transcribir con `faster-whisper` → `/li-repurpose` para sacar 4-6 posts.
- Para LinkedIn, el video nativo se sube a mano; el texto arriba del video sigue siendo el gancho.
- Carruseles: mismo truco de HTML → PDF (Chromium headless `--print-to-pdf`), 1080×1350.
