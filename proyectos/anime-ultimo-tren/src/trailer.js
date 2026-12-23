import * as THREE from 'three';
import { trackZ, height, coastZ, lerp, smooth } from './core.js';

// Shot table (skill §5): every shot is a pure function of its local time u ∈ [0,1].
// Cut to the score: 60 BPM, 4 s bars. Climax hit at 32 s.
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mixV = (a, b, t) => a.clone().lerp(b, t);
const ease = (t) => t * t * (3 - 2 * t);
const GIRL = V(2, 11.0, 8.6);

export const SHOTS = [
  { name: 'Costa', dur: 8, sunEl: [9.5, 9.0], dusk: [0, 0], fov: [40, 37], dof: [6, 900, 3], exp: 0.68, rays: [0.6, 0.9], flare: 0.5, leak: 0.25, hand: 0.4,
    cam: (u) => ({ p: mixV(V(300, 46, 70), V(270, 42, 58), u), l: mixV(V(-520, -30, -560), V(-520, -26, -560), u) }) },
  { name: 'Postes', dur: 4, sunEl: [9.0, 8.7], dusk: [0, 0], fov: [52, 52], dof: [0, 10, 0], exp: 0.68, rays: [0.8, 1.0], flare: 0.6, leak: 0.3, hand: 0.8,
    cam: (u) => { const x = lerp(-70, -95, u); return { p: V(x, 11.2, trackZ(x) - 9.5), l: V(x - 60, 21, trackZ(x - 60) - 30) }; } },
  { name: 'Girasoles', dur: 4, sunEl: [8.7, 8.4], dusk: [0, 0], fov: [34, 34], dof: [26, 3.2, 18], exp: 0.68, wind: 1.4, leaves: 0.6, rays: [0, 0], flare: 0.3, leak: 0.3, hand: 0.6,
    cam: (u) => { const x = lerp(-44, -50, u), z = coastZ(x) + 58; const y = height(x, z) + 1.25; return { p: V(x, y, z), l: V(x - 16, y + 3.2, z - 30) }; } },
  { name: 'Ella', dur: 4, sunEl: [8.4, 8.0], dusk: [0, 0], fov: [30, 28], dof: [20, 5.2, 12], exp: 0.68, rays: [0.6, 0.8], flare: 0.8, leak: 0.35, hand: 0.5,
    cam: (u) => ({ p: mixV(V(2.9, 12.45, 11.0), V(2.75, 12.42, 10.6), ease(u)), l: V(-4.5, 12.1, -20) }) },
  { name: 'Tren lejos', dur: 4, sunEl: [8.0, 7.6], dusk: [0, 0], fov: [6.5, 6.0], dof: [30, 200, 6], exp: 0.68, rays: [0, 0], flare: 0, leak: 0.15, hand: 0.3,
    train: (u) => [lerp(250, 175, u), -1],
    cam: (u) => ({ p: V(-27, 12.4, trackZ(-27) + 2.6), l: V(lerp(250, 175, u) + 8, 12.0, trackZ(lerp(250, 175, u))) }) },
  { name: 'Paso', dur: 4, sunEl: [7.6, 7.2], dusk: [0, 0], fov: [40, 40], dof: [0, 10, 0], exp: 0.68, wind: 1.6, leaves: 0.8, rays: [0, 0], flare: 0.4, leak: 0.2, hand: 1.2,
    train: (u) => [lerp(40, -90, u), -1],
    cam: (u) => ({ p: V(-36, 11.7, trackZ(-36) - 3.8), l: V(lerp(-8, -24, u), 12.4, trackZ(-16) + 1.0) }) },
  { name: 'Viento', dur: 4, sunEl: [7.2, 6.0], dusk: [0, 0.05], fov: [26, 25], dof: [26, 1.9, 14], exp: 0.68, wind: 2.2, leaves: 1.0, rays: [0.8, 1.2], flare: 1.0, leak: 0.45, hand: 0.6,
    cam: (u) => ({ p: mixV(V(3.05, 12.52, 9.95), V(2.9, 12.5, 9.7), u), l: V(1.2, 12.35, 6.0) }) },
  { name: 'Cielo', dur: 4, sunEl: [3.5, 1.0], dusk: [0.02, 0.18], fov: [42, 34], dof: [0, 10, 0], exp: 0.68, rays: [0.5, 1.1], rayTh: 1.0, flare: 0.8, leak: 0.25, hand: 0.3,
    cam: (u) => { const e = ease(u); return { p: mixV(V(3.2, 12.4, 13.5), V(14, 52, 34), e), l: mixV(V(1.0, 12.3, 4), V(-300, 230, -700), e) }; } },
  { name: 'Estrellas', dur: 4, sunEl: [-2.5, -3.5], dusk: [0.65, 0.78], fov: [50, 50], dof: [0, 10, 0], exp: 0.85, rays: [0, 0], flare: 0, leak: 0.1, hand: 0.2,
    meteors: [[0.8, 0.62, 0.3, -0.5], [2.5, 0.35, 0.5, -0.65], [3.1, 1.1, 0.45, -0.4]],
    cam: (u) => ({ p: V(7, 11.8, 12.6), l: mixV(V(-10, 40, -30), V(-12, 46, -30), u) }) },
  { name: 'Final', dur: 6, sunEl: [-4, -4.6], dusk: [0.86, 0.92], fov: [40, 37], dof: [6, 900, 3], exp: 0.9, rays: [0, 0], flare: 0, leak: 0.1, hand: 0.15, fadeOut: [4.4, 6.0],
    train: (u) => [lerp(-70, -330, u), -1],
    meteors: [[0.3, -0.15, 0.36, -0.6], [1.0, -0.5, 0.30, -0.75], [1.6, 0.05, 0.40, -0.5], [2.2, -0.75, 0.33, -0.7], [2.7, -0.3, 0.42, -0.6], [3.1, 0.15, 0.31, -0.55], [3.5, -0.6, 0.38, -0.8], [3.8, -0.1, 0.28, -0.65], [4.1, -0.4, 0.35, -0.6], [4.4, 0.1, 0.41, -0.7]],
    cam: (u) => ({ p: mixV(V(26, 30, 52), V(22, 31, 56), u), l: V(-460, 62, -330) }) },
];
let t = 0; for (const s of SHOTS) { s.t0 = t; t += s.dur; }
export const FILM = t;               // 46 s of picture
export const ENDCARD = 8;
export const LOOP = FILM + ENDCARD;  // 54 s

export function shotAt(T) {
  for (let i = 0; i < SHOTS.length; i++) { const s = SHOTS[i]; if (T < s.t0 + s.dur) return [s, i, (T - s.t0) / s.dur]; }
  const s = SHOTS[SHOTS.length - 1]; return [s, SHOTS.length - 1, 1];
}

// sun colour from elevation (warm and dim near the horizon), deg → linear RGB × intensity
export function sunColor(el) {
  if (el >= 0) {
    const t = smooth(0, 14, el);
    const c = new THREE.Vector3(lerp(1.0, 1.0, t), lerp(0.46, 0.80, t), lerp(0.24, 0.56, t));
    return c.multiplyScalar(lerp(1.0, 1.2, t));
  }
  const t = smooth(0, -6, el);
  return new THREE.Vector3(lerp(1.0, 0.55, t), lerp(0.46, 0.22, t), lerp(0.30, 0.50, t)).multiplyScalar(lerp(0.9, 0.22, t));
}
export const SUN_AZ = -0.62;
