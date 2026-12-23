# Íconos 3D (estilo clay)

Seis íconos PNG de 1024 px con fondo transparente: pin de mapa, taza de café, estrella, bolsa de delivery, campana de notificación y gráfica que sube. Son para el video de la cafetería y los que vengan.

Para regenerarlos: copia `three.module.min.js` como `three.js` y `RoundedBoxGeometry.js` como `rb.js` junto a `iconos.html` (dentro de una carpeta `www/`), y corre `node shot.cjs <carpeta_salida>`.

## v2: estudio basado en Jaksenc/3d-icons (MIT)
De ese repositorio adopté:
- Cámara ortográfica a la altura de los ojos (8°) y giro pequeño.
- Estudio con 4 paneles de luz en el mapa de entorno: luz principal cálida arriba a la izquierda, relleno frío a la derecha, luz de contorno atrás y rebote cálido abajo.
- Cada ícono ocupa el 84 % del cuadro y se apoya en una misma línea de base (al 88 % de la altura).
- Sombra de contacto suave en el piso.
- Se probaron sobre fondo claro (`muestra.png`) y oscuro (`muestra_oscuro.png`).
No se corrió su código: solo se leyeron sus guías y su rig y se aplicaron aquí.
