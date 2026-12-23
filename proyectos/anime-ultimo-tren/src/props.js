import * as THREE from 'three';
import { U, toon, rep, height, trackZ, trackDir, coastZ, RAIL_Y, PLATFORM_Y, patch } from './core.js';
import { C, WIND } from './land.js';

const box = (w, h, d, x, y, z, mat, cast = true) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; return m;
};
const cyl = (r0, r1, h, x, y, z, mat, seg = 12) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
  m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m;
};
// glowing things (windows, lamps, vending machine) brighten with the dusk
function glow(base, emis, k = 1) {
  return toon(base, {
    rim: 0.0, uniforms: { uGlowK: { value: k } },
    frag: (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGlowK;');
      s.fragmentShader = rep(s.fragmentShader, '#include <opaque_fragment>', `outgoingLight += vec3(${emis.r.toFixed(3)}, ${emis.g.toFixed(3)}, ${emis.b.toFixed(3)}) * uGlowK * (0.02 + 0.98*smoothstep(0.25, 0.85, uDusk));\n#include <opaque_fragment>`);
    },
  });
}

function signTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, 512, 160);
  g.fillStyle = '#1d6f8a'; g.fillRect(0, 104, 512, 26);
  g.fillStyle = '#1b1b22'; g.textAlign = 'center';
  g.font = 'bold 64px "Hiragino Sans","Noto Sans CJK JP","Yu Gothic",sans-serif'; g.fillText('うみべ', 256, 72);
  g.font = 'bold 22px sans-serif'; g.fillText('UMIBE', 256, 98);
  g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif';
  g.textAlign = 'left'; g.fillText('◀ なつしま', 14, 124); g.textAlign = 'right'; g.fillText('かぜの ▶', 498, 124);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------------- the station: a single platform on the bluff over the sea ----------------
export function makeStation() {
  const g = new THREE.Group();
  const zt = trackZ(0);
  const z0 = zt + 2.2, z1 = zt + 6.2, py = PLATFORM_Y;
  const conc = toon(C(0.78, 0.76, 0.74), { rim: 0.2 }), dark = toon(C(0.30, 0.28, 0.30), { rim: 0.4 });
  const wood = toon(C(0.55, 0.38, 0.26), { rim: 0.5 }), roof = toon(C(0.30, 0.42, 0.55), { rim: 0.6 });
  const yellow = toon(C(0.95, 0.80, 0.22), { rim: 0.2 }), white = toon(C(0.94, 0.94, 0.92), { rim: 0.6 });
  g.add(box(60, py - 9.7, z1 - z0, 0, (py + 9.7) / 2, (z0 + z1) / 2, conc));
  g.add(box(60, 0.02, 0.3, 0, py + 0.01, z0 + 0.45, yellow, false));
  // shelter
  const sx = -12;
  for (const [x, z] of [[sx - 4, z1 - 0.4], [sx + 4, z1 - 0.4], [sx - 4, z0 + 2.0], [sx + 4, z0 + 2.0]]) g.add(box(0.16, 2.9, 0.16, x, py + 1.45, z, wood));
  const r = box(9.6, 0.14, 3.4, sx, py + 3.0, (z1 + z0 + 1.6) / 2, roof); r.rotation.x = -0.09; g.add(r);
  g.add(box(8.2, 2.0, 0.08, sx, py + 1.0, z1 - 0.35, wood));
  g.add(box(3.2, 0.08, 0.5, sx + 1.2, py + 0.48, z1 - 0.8, wood));
  for (const x of [sx - 0.2, sx + 2.6]) g.add(box(0.08, 0.48, 0.4, x, py + 0.24, z1 - 0.8, dark));
  // station sign
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.81), patch(new THREE.MeshBasicMaterial({ map: signTexture() })));
  sign.position.set(9, py + 1.9, z0 + 1.0); sign.rotation.y = Math.PI; g.add(sign);
  const signB = sign.clone(); signB.rotation.y = 0; signB.position.z += 0.02; g.add(signB);
  g.add(box(2.75, 0.95, 0.04, 9, py + 1.9, z0 + 1.01, white));
  for (const x of [7.75, 10.25]) g.add(box(0.08, 2.4, 0.08, x, py + 1.2, z0 + 1.0, dark));
  // vending machine (lights up at dusk)
  const vmx = -5.2, vmz = z1 - 0.6;
  g.add(box(1.0, 1.85, 0.75, vmx, py + 0.92, vmz, toon(C(0.82, 0.14, 0.16), { rim: 0.6 })));
  const vf = box(0.84, 1.1, 0.02, vmx, py + 1.18, vmz - 0.38, glow(C(0.7, 0.74, 0.8), C(1.6, 1.7, 1.9)), false); g.add(vf);
  // lamp post
  const lx = 3.5, lz = z1 - 0.5;
  g.add(cyl(0.05, 0.07, 3.8, lx, py + 1.9, lz, dark, 8));
  g.add(box(0.7, 0.06, 0.12, lx, py + 3.78, lz - 0.25, dark));
  const bulb = box(0.5, 0.06, 0.12, lx, py + 3.73, lz - 0.45, glow(C(0.85, 0.85, 0.8), C(3.5, 3.0, 2.2)), false); g.add(bulb);
  const lamp = new THREE.PointLight(0xffd9a0, 0, 16, 1.6); lamp.position.set(lx, py + 3.5, lz - 0.45); g.add(lamp);
  const vmLight = new THREE.PointLight(0xcfe3ff, 0, 5, 2); vmLight.position.set(vmx, py + 1.2, vmz - 0.9); g.add(vmLight);
  // fence at the back
  for (let x = -29; x <= 29; x += 2) g.add(box(0.06, 1.1, 0.06, x, py + 0.55, z1 - 0.05, white, false));
  g.add(box(58, 0.06, 0.05, 0, py + 1.0, z1 - 0.05, white, false));
  g.add(box(58, 0.06, 0.05, 0, py + 0.55, z1 - 0.05, white, false));
  return { group: g, lamp, vmLight, platformZ: [z0, z1] };
}

// ---------------- the girl in a straw hat: simple shapes, wind in the hair, ribbon and hem ----------------
function windMat(color, amp, rim = 0.8, axis = 'y') {
  return toon(color, {
    rim, params: { side: THREE.DoubleSide },
    vert: (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind;\n' + WIND);
      s.vertexShader = rep(s.vertexShader, '#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        { float k = clamp(-transformed.y / ${amp.len.toFixed(3)}, 0.0, 1.0); k = k*k;
          vec3 wp = (modelMatrix*vec4(0.0,0.0,0.0,1.0)).xyz;
          float g = gustAt(wp.xz);
          vec3 wd = normalize(inverse(mat3(modelMatrix))*vec3(0.28, 0.0, 1.0));
          float fl = sin(uTime*${amp.freq.toFixed(2)} - k*5.0 + transformed.x*3.0);
          transformed += wd * k * (${amp.push.toFixed(3)}*g + ${amp.flap.toFixed(3)}*fl*g);
          transformed.y += k * ${amp.lift.toFixed(3)} * g;
          transformed.x += k * ${amp.side.toFixed(3)} * fl * g; }`);
    },
  });
}

export function makeGirl() {
  const g = new THREE.Group();
  const skin = toon(C(1.0, 0.84, 0.74), { rim: 0.8 }), dress = C(0.97, 0.97, 0.99), hairC = C(0.24, 0.15, 0.17);
  const dressM = toon(dress, { rim: 1.0 }), shoe = toon(C(0.40, 0.25, 0.20), { rim: 0.3 });
  const straw = toon(C(0.96, 0.84, 0.56), { rim: 1.0 }), red = C(0.86, 0.12, 0.16);
  // legs
  for (const x of [-0.065, 0.065]) { g.add(cyl(0.035, 0.03, 0.62, x, 0.33, 0, skin, 8)); g.add(box(0.07, 0.05, 0.16, x, 0.025, -0.03, shoe)); }
  // skirt: a cone whose hem flutters
  const sk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.30, 0.55, 24, 6, true), windMat(dress, { len: 0.55, push: 0.08, flap: 0.05, lift: 0.04, side: 0.02, freq: 7.0 }, 1.0));
  sk.geometry.translate(0, -0.275, 0); sk.position.set(0, 0.98, 0); sk.castShadow = true; g.add(sk);
  // torso, arms, head
  { const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.10, 0.24, 6, 14), dressM); t.position.set(0, 1.19, 0); t.scale.set(1, 1, 0.78); g.add(t); }
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.44, 4, 8), skin); a.position.set(s * 0.14, 1.12, 0.0); a.rotation.z = s * 0.10; g.add(a);
    const sl = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.06, 4, 10), dressM); sl.position.set(s * 0.125, 1.32, 0); sl.rotation.z = s * 0.35; g.add(sl);
  }
  g.add(cyl(0.035, 0.04, 0.08, 0, 1.41, 0, skin, 8));
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 16), skin); head.position.set(0, 1.53, 0); head.scale.set(1, 1.08, 1); head.castShadow = true; g.add(head);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.115, 24, 16), toon(hairC, { rim: 1.4 })); hair.position.set(0, 1.545, 0.012); hair.scale.set(1.02, 1.06, 1.04); hair.castShadow = true; g.add(hair);
  // long hair down the back (+z is behind her: she faces -z, the sea)
  const lhG = new THREE.SphereGeometry(1, 20, 18); lhG.scale(0.135, 0.29, 0.075); lhG.translate(0, -0.27, 0);
  const lh = new THREE.Mesh(lhG, windMat(hairC, { len: 0.5, push: 0.10, flap: 0.05, lift: 0.03, side: 0.03, freq: 5.0 }, 1.4));
  lh.position.set(0, 1.6, 0.07); lh.rotation.x = -0.05; lh.castShadow = true; g.add(lh);
  // straw hat with a red band and two ribbon tails
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.012, 32), straw); brim.position.set(0, 1.62, 0); brim.rotation.x = 0.12; brim.castShadow = true; g.add(brim);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.125, 0.09, 24), straw); crown.position.set(0, 1.67, -0.005); crown.rotation.x = 0.12; g.add(crown);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.127, 0.127, 0.03, 24), toon(red, { rim: 0.8 })); band.position.set(0, 1.645, -0.003); band.rotation.x = 0.12; g.add(band);
  for (const s of [-1, 1]) {
    const rb = new THREE.Mesh(new THREE.PlaneGeometry(0.045, 0.42, 1, 12), windMat(red, { len: 0.42, push: 0.22, flap: 0.10, lift: 0.10, side: 0.05, freq: 9.0 + s }, 1.0));
    rb.geometry.translate(0, -0.21, 0); rb.position.set(s * 0.03, 1.64, 0.125); rb.rotation.z = s * 0.15; rb.castShadow = true; g.add(rb);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------- a one-man local train: two cream and teal cars ----------------
export function makeTrain() {
  const g = new THREE.Group(), cars = [];
  const cream = toon(C(0.96, 0.92, 0.80), { rim: 0.9 }), teal = toon(C(0.12, 0.50, 0.56), { rim: 0.6 });
  const red = toon(C(0.80, 0.16, 0.16), { rim: 0.4 }), grey = toon(C(0.46, 0.47, 0.50), { rim: 0.6 }), black = toon(C(0.12, 0.12, 0.14), { rim: 0.2 });
  const win = glow(C(0.16, 0.24, 0.38), C(2.4, 1.8, 1.05)), head = glow(C(1, 1, 0.9), C(9, 8, 6));
  const tail = glow(C(0.6, 0.1, 0.1), C(6, 0.5, 0.4));
  const L = 17.5;
  for (let k = 0; k < 2; k++) {
    const c = new THREE.Group();
    c.add(box(L, 1.35, 2.85, 0, 1.15 + 0.675, 0, teal));
    c.add(box(L, 1.55, 2.85, 0, 2.5 + 0.775, 0, cream));
    c.add(box(L, 0.12, 2.87, 0, 2.5, 0, red, false));
    const rf = box(L - 0.2, 0.3, 2.6, 0, 4.17, 0, grey); c.add(rf);
    c.add(box(2.2, 0.4, 1.2, -L * 0.25, 4.45, 0, grey));
    for (let i = 0; i < 7; i++) {
      const x = -L / 2 + 1.8 + i * 2.3;
      for (const s of [-1, 1]) c.add(box(1.6, 0.85, 0.03, x, 3.1, s * 1.44, win, false));
    }
    for (const s of [-1, 1]) for (const x of [-L / 2 + 0.8, L / 2 - 0.8]) c.add(box(0.75, 1.75, 0.03, x, 2.45, s * 1.44, grey, false));
    for (const x of [-L * 0.32, L * 0.32]) c.add(box(2.6, 0.7, 2.3, x, 0.75, 0, black));
    // cab ends
    const front = k === 0 ? 1 : -1;
    c.add(box(0.03, 0.9, 1.9, front * L / 2, 3.15, 0, win, false));
    for (const s of [-0.9, 0.9]) c.add(box(0.05, 0.16, 0.3, front * L / 2, 1.75, s, k === 0 ? head : tail, false));
    c.traverse((o) => { if (o.isMesh) { o.castShadow = true; } });
    g.add(c); cars.push(c);
  }
  const light = new THREE.SpotLight(0xfff1d0, 0, 140, 0.32, 0.6, 1.2);
  g.add(light, light.target);
  // place along the track: x of the front, heading +1 (east) or −1 (west)
  function place(x, dir) {
    for (let k = 0; k < 2; k++) {
      const cx = x - dir * (L / 2 + k * (L + 0.6));
      const p = new THREE.Vector3(cx, RAIL_Y - 0.25, trackZ(cx));
      const d = trackDir(cx).multiplyScalar(dir);
      cars[k].position.copy(p);
      cars[k].rotation.set(0, -Math.atan2(d.z, d.x), 0);
      // car 0 faces the direction of travel: its front (+x local) must point along d
    }
    const f = new THREE.Vector3(x, RAIL_Y + 1.6, trackZ(x)), d = trackDir(x).multiplyScalar(dir);
    light.position.copy(f); light.target.position.copy(f).addScaledVector(d, 30).add(new THREE.Vector3(0, -2.2, 0));
  }
  return { group: g, place, light };
}

