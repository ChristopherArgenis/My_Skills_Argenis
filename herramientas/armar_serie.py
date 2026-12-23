"""Arma un video de la serie a partir de la plantilla v2 (proyectos/tiktok-ads en git, commit ad010ff).

Uso: python3 armar_serie.py <carpeta_proyecto> <ajustes.json>
Cambia: paleta (colores del local), gancho del chat, escena de "contenido visual",
una sola voz de apertura (assets/voz_gancho.mp3) y la frase de cierre sobre el anuncio.
"""
import json, re, subprocess, sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
BASE = "ad010ff"  # commit de la v2

proj = Path(sys.argv[1]).resolve()
cfg = json.loads(Path(sys.argv[2]).read_text())
pal = cfg["paleta"]

def base(rel):
    return subprocess.check_output(["git", "-C", str(REPO), "show", f"{BASE}:proyectos/tiktok-ads/{rel}"], text=True)

def rgb(h):
    h = h.lstrip("#"); return ",".join(str(int(h[i:i + 2], 16)) for i in (0, 2, 4))

MAPA = {
    "#7a1f2b": pal["principal"], "#f6efe7": pal["fondo"], "#2a0d12": pal["oscuro"],
    "#ffd9e0": pal["suave"], "#ffc9d3": pal["suave"], "#ffe1e7": pal["suave"],
    "#e6d6c8": pal["puntos"], "#e0566f": pal["acento"], "#c2334b": pal["acento"],
    "#a63446": pal["grad_claro"], "#3d0d14": pal["grad_oscuro"], "#140708": pal["negro"],
}

def recolor(s):
    for a, b in MAPA.items():
        s = re.sub(re.escape(a), b, s, flags=re.I)
    s = s.replace("rgba(60,20,25", f"rgba({rgb(pal['oscuro'])}")
    s = s.replace("rgba(20,7,8", f"rgba({rgb(pal['oscuro'])}")
    return s

# ---- tiempos: la apertura (chat + contenido visual) dura A segundos en vez de 8.6
CH = cfg["fin_chat"]          # fin de la escena del chat
A = cfg["fin_apertura"]       # inicio del anuncio
D = A - 8.6                   # corrimiento de todo lo que sigue
V = cfg["voz"]                # tiempos de palabras de la voz (absolutos)

# ---- chat
s = base("compositions/chat.html")
s = s.replace("La de la tienda de al lado 👀", cfg["chat_nombre"])
s = s.replace("¿Y cuánto te cobró el fotógrafo?", cfg["chat_1"]).replace("¿Cuál fotógrafo? 😏", cfg["chat_2"])
s = s.replace(">😂<", f">{cfg['reaccion']}<").replace(">jajaja<", f">{cfg['remate']}</").replace("</</div>", "</div>")
s = s.replace("font-size: 96px; color", "font-size: 80px; color")
s = s.replace("}, 0.12);", f"}}, {V['linea1']});", 1)
s = s.replace("}, 2.25);", f"}}, {V['linea2']});")
R = V["linea2"] + min(1.25, max(0.5, CH - 1.8 - V["linea2"]))  # reacción: que el remate dure ~1.4 s
s = s.replace("}, 3.6);", f"}}, {R:.2f});").replace("}, 3.7);", f"}}, {R + 0.1:.2f});")
s = s.replace("}, 4.18);", f"}}, {CH - 0.32:.2f});")
(proj / "compositions/chat.html").write_text(recolor(s))

# ---- contenido visual (reemplaza "2 fotos")
F = A - CH
rel = lambda k: round(V[k] - CH, 2)
s = base("compositions/fotos.html")
s = re.sub(r"#ft-l1 \{[^}]*\}", "#ft-l1 { position: absolute; left: 130px; top: 300px; width: 760px; font-weight: 800; font-size: 84px; line-height: 1; }", s)
s = re.sub(r"#ft-l2 \{[^}]*\}", "#ft-l2 { position: absolute; left: 130px; top: 400px; width: 800px; font-weight: 800; font-size: 120px; line-height: 1; color: " + pal["suave"] + "; }", s)
s = s.replace(".ft-pol { position: absolute; top: 680px;", ".ft-pol { position: absolute; top: 690px;")
s = s.replace("#ft-p2 { left: 470px; top: 700px; }", "#ft-p2 { left: 470px; top: 705px; }")
s = re.sub(r"#ft-mira \{[^}]*\}", "#ft-mira { position: absolute; left: 130px; top: 1160px; width: 640px; font-family: \"Marker\", cursive; font-size: 80px; color: #fff; }\n    #ft-l3 { position: absolute; left: 130px; top: 1078px; width: 640px; font-family: \"Marker\", cursive; font-size: 64px; color: " + pal["suave"] + "; }", s)
s = s.replace('<div id="ft-l1">Esto lo hice con</div>', '<div id="ft-l1">Con buen</div>')
s = s.replace('<div id="ft-l2">2 fotos</div>', '<div id="ft-l2">contenido<br>visual</div>')
s = re.sub(r'<svg id="ft-circle".*?</svg>', "", s, flags=re.S)
CAM = '<rect x="12" y="30" width="76" height="52" rx="10"/><circle cx="50" cy="56" r="15"/><path d="M36 30l6-10h16l6 10"/>'
PLAY = '<rect x="12" y="22" width="76" height="56" rx="12"/><path d="M43 38v24l20-12z"/>'
s = re.sub(r'(<div id="ft-p1".*?<svg[^>]*>).*?(</svg>).*?<div class="ft-cap">[^<]*</div>', r"\g<1>" + CAM + r'\g<2></div><div class="ft-cap">fotos</div>', s, flags=re.S)
s = re.sub(r'(<div id="ft-p2".*?<svg[^>]*>).*?(</svg>).*?<div class="ft-cap">[^<]*</div>', r"\g<1>" + PLAY + r'\g<2></div><div class="ft-cap">videos</div>', s, flags=re.S)
s = s.replace('<div id="ft-mira">Mira 👇</div>', '<div id="ft-l3">y más…</div>\n      <div id="ft-mira">Mira 👇</div>')
js = f'''    tl.fromTo("#ft-bg", {{ scale: 1 }}, {{ scale: 1.1, duration: {F}, ease: "none" }}, 0);
    tl.fromTo("#ft-wrap", {{ y: 420, opacity: 0 }}, {{ y: 0, opacity: 1, duration: 0.32, ease: "power3.out" }}, 0);
    tl.fromTo("#ft-l2", {{ opacity: 0, scale: 0.5, transformOrigin: "0% 50%" }}, {{ opacity: 1, scale: 1, duration: 0.35, ease: "back.out(2.4)" }}, {rel('contenido')});
    tl.fromTo("#ft-p1", {{ opacity: 0, y: 260, rotation: -20 }}, {{ opacity: 1, y: 0, rotation: -6, duration: 0.4, ease: "back.out(1.8)" }}, {rel('fotos')});
    tl.fromTo("#ft-p2", {{ opacity: 0, y: 260, rotation: 20 }}, {{ opacity: 1, y: 0, rotation: 5, duration: 0.4, ease: "back.out(1.8)" }}, {rel('videos')});
    tl.fromTo("#ft-l3", {{ opacity: 0, scale: 0.4, transformOrigin: "0% 50%" }}, {{ opacity: 1, scale: 1, duration: 0.3, ease: "back.out(2.5)" }}, {rel('mas')});
    tl.fromTo("#ft-p1", {{ rotation: -6 }}, {{ rotation: -9, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }}, {rel('mas') + 0.6:.2f});
    tl.fromTo("#ft-p2", {{ rotation: 5 }}, {{ rotation: 8, duration: 0.3, yoyo: true, repeat: 3, ease: "sine.inOut", immediateRender: false }}, {rel('mas') + 0.75:.2f});
    tl.fromTo("#ft-mira", {{ opacity: 0, scale: 0.4, transformOrigin: "0% 50%" }}, {{ opacity: 1, scale: 1, duration: 0.22, ease: "back.out(2.5)" }}, {rel('mira')});
    tl.fromTo("#ft-wrap", {{ scale: 1 }}, {{ scale: 3.2, opacity: 0, duration: 0.26, ease: "power3.in", immediateRender: false }}, {F - 0.26:.2f});
    tl.fromTo("#ft-flash", {{ opacity: 0 }}, {{ opacity: 1, duration: 0.12, ease: "none" }}, {F - 0.12:.2f});
'''
s = re.sub(r'    tl\.fromTo\("#ft-bg".*?(    window\.__timelines)', js + r"\1", s, flags=re.S)
(proj / "compositions/fotos.html").write_text(recolor(s))

# ---- oferta y cierre
(proj / "compositions/oferta.html").write_text(recolor(base("compositions/oferta.html")))
s = base("compositions/cta.html").replace("La de la tienda de al lado 👀", cfg["chat_nombre"])
(proj / "compositions/cta.html").write_text(recolor(s))

# ---- index
s = base("index.html")
def corre(m):
    t = float(m.group(2))
    return f'{m.group(1)}{t + D:g}"' if t >= 8.6 else m.group(0)
s = re.sub(r'(data-start=")([\d.]+)"', corre, s)
s = s.replace('data-composition-id="main" data-start="0" data-duration="31.2"', f'data-composition-id="main" data-start="0" data-duration="{31.2 + D:g}"')
s = s.replace('data-composition-src="compositions/chat.html" data-track-kind="graphics"\n        data-start="0" data-duration="4.5"', f'data-composition-src="compositions/chat.html" data-track-kind="graphics"\n        data-start="0" data-duration="{CH}"')
s = s.replace('data-start="4.5" data-duration="4.1"', f'data-start="{CH}" data-duration="{F:g}"')
s = s.replace('data-start="4.5" data-duration="14.1"', f'data-start="{CH}" data-duration="{A + 10 - CH:g}"')
s = s.replace('id="wipe1" class="clip" data-start="4.3"', f'id="wipe1" class="clip" data-start="{CH - 0.2:.2f}"')
s = re.sub(r'<audio id="voz-1" [^>]*></audio>', f'<audio id="voz-1" class="clip" src="assets/voz_gancho.mp3" data-start="0" data-duration="{A}" data-media-start="0" data-volume="1" data-track-index="5"></audio>', s)
s = s.replace('data-start="0" data-duration="8.6" data-media-start="14.6"', f'data-start="0" data-duration="{A}" data-media-start="{14.6 - D:.2f}"')
for sid, t in (("sx-pop1", V["linea1"]), ("sx-pop2", V["linea2"]), ("sx-pop3", V["linea2"] + min(1.25, max(0.5, CH - 1.8 - V["linea2"]))), ("sx-wh1", CH - 0.3),
               ("sx-pop4", V["fotos"]), ("sx-pop5", V["videos"]), ("sx-wh2", A - 0.3)):
    s = re.sub(rf'(id="{sid}" [^>]*data-start=")[\d.]+"', rf'\g<1>{t:.2f}"', s)
s = s.replace('}, 4.3);\n      // T2', f'}}, {CH - 0.2:.2f});\n      // T2').replace("}, 8.6);", f"}}, {A});")
s = s.replace('ease: "power3.out" }, 4.7);', f'ease: "power3.out" }}, {CH + 0.2:.2f});').replace("}, 18.35);", f"}}, {18.35 + D:.2f});")
SLOGAN = cfg["frase"]
s = s.replace("      #wipe1 {", f"      #slogan {{ position: absolute; left: 120px; top: 900px; width: 660px; padding: 30px 36px; border-radius: 34px; background: rgba({rgb(pal['principal'])},.9); color: #fff; font-family: \"Bricolage\", sans-serif; font-weight: 800; font-size: 54px; line-height: 1.08; }}\n      #wipe1 {{")
s = s.replace('      <div id="wipe1" class="clip"', f'      <div id="slogan" class="clip" data-start="{A + 7:g}" data-duration="3" data-track-index="3" style="z-index:8">{SLOGAN}</div>\n      <div id="wipe1" class="clip"')
s = s.replace('      window.__timelines["main"] = tl;', f'      tl.fromTo("#slogan", {{ opacity: 0, y: 60, scale: 0.9 }}, {{ opacity: 1, y: 0, scale: 1, duration: 0.4, ease: "back.out(2)" }}, {A + 7:g});\n      window.__timelines["main"] = tl;')
(proj / "index.html").write_text(recolor(s))
print("listo:", proj.name, "duración", 31.2 + D)
