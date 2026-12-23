import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, toon, patch, rep, height, coastZ, trackZ, trackDir, fbm, smooth, mulberry, RAIL_Y, TRACK_D } from './core.js';
import { NOISE } from './glsl.js';

export const C = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace);
// wind shared by grass, hair, ribbons, leaves (GLSL): gust waves rolling inland from the sea
export const WIND = /* glsl */`
float gustAt(vec2 p){ return uWind*(0.30 + 0.70*pow(0.5 + 0.5*sin(uTime*1.55 - p.y*0.22 + p.x*0.045), 2.0)) * (0.85 + 0.15*sin(uTime*6.3 + p.x*1.7 + p.y*0.9)); }
`;

function groundColor(x, z, h, slope) {
  const d = z - coastZ(x);
  const sand = C(0.94, 0.84, 0.64), rock = C(0.60, 0.50, 0.46), grass = C(0.36, 0.62, 0.20), grass2 = C(0.50, 0.70, 0.24);
  const forest = C(0.16, 0.38, 0.17), mtn = C(0.22, 0.36, 0.30), bed = C(0.47, 0.42, 0.40);
  let c = sand.clone();
  if (d > 10) c.lerp(grass, smooth(10, 18, d));
  c.lerp(grass2, smooth(0.45, 0.75, fbm(x * 0.012, z * 0.012, 3)) * smooth(14, 30, d));
  c.lerp(rock, smooth(0.45, 0.8, slope) * smooth(8, 14, d));
  c.lerp(forest, smooth(90, 260, d) * smooth(0.35, 0.6, fbm(x * 0.004 + 9, z * 0.004, 4) + 0.12));
  c.lerp(mtn, smooth(500, 2600, h));
  c.lerp(bed, 1 - smooth(2.6, 3.6, Math.abs(d - TRACK_D)));
  return c;
}

function terrainMesh(x0, x1, z0, z1, step, drop) {
  const nx = Math.round((x1 - x0) / step) + 1, nz = Math.round((z1 - z0) / step) + 1;
  const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 3);
  const H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * step, z = z0 + j * step;
    H[j * nx + i] = height(x, z) - (drop ? drop(x, z) : 0);
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i, x = x0 + i * step, z = z0 + j * step, h = H[k];
    const hx = H[j * nx + Math.min(i + 1, nx - 1)] - H[j * nx + Math.max(i - 1, 0)];
    const hz = H[Math.min(j + 1, nz - 1) * nx + i] - H[Math.max(j - 1, 0) * nx + i];
    const slope = Math.sqrt(hx * hx + hz * hz) / (2 * step);
    pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
    const c = groundColor(x, z, h, slope);
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6); let o = 0;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx[o++] = a; idx[o++] = c; idx[o++] = b; idx[o++] = b; idx[o++] = c; idx[o++] = d;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  return g;
}

function groundMat() {
  return toon(0xffffff, {
    params: { vertexColors: true }, rim: 0.0,
    frag: (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + NOISE);
      s.fragmentShader = rep(s.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
        { vec2 gp = vAtmoW.xz; float n = fbm2(gp*0.045); float n2 = vn(gp*0.6);
          diffuseColor.rgb *= 0.88 + 0.22*smoothstep(0.3, 0.75, n) + 0.06*(n2 - 0.5);
          // painted strokes: lighter patches drifting with the wind direction
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.12, 1.10, 0.92), smoothstep(0.62, 0.7, vn(gp*vec2(0.08, 0.3) + 3.0))*0.6); }`);
    },
  });
}

export function makeTerrain() {
  const g = new THREE.Group();
  const near = new THREE.Mesh(terrainMesh(-700, 700, -260, 640, 2.5), groundMat());
  near.receiveShadow = true;
  const nx0 = -700, nx1 = 700, nz0 = -260, nz1 = 640;
  const drop = (x, z) => {
    const ix = Math.min(x - nx0, nx1 - x), iz = Math.min(z - nz0, nz1 - z);
    const inside = Math.min(ix, iz);
    if (inside < 0) return 0;
    return 1.2 + smooth(0, 120, inside) * 45;
  };
  const far = new THREE.Mesh(terrainMesh(-12000, 12000, -2000, 14000, 50, drop), groundMat());
  g.add(near, far);
  return g;
}

// ---------------- trees: lumpy cel-shaded crowns on the hills ----------------
export function makeTrees() {
  const parts = [];
  const rnd0 = mulberry(5);
  for (let k = 0; k < 4; k++) {
    let s = new THREE.IcosahedronGeometry(1, 2); s.deleteAttribute('normal'); s.deleteAttribute('uv'); s = mergeVertices(s);
    const ox = (rnd0() - 0.5) * 0.9, oy = k === 0 ? 0 : 0.35 + rnd0() * 0.4, oz = (rnd0() - 0.5) * 0.9, r = k === 0 ? 1 : 0.62;
    s.scale(r, r * 0.85, r); s.translate(ox, oy + 0.9, oz);
    parts.push(s);
  }
  let geo = mergeGeos(parts);
  geo.computeVertexNormals();
  const mat = toon(0xffffff, { rim: 0.6 });
  const rnd = mulberry(11), list = [];
  for (let i = 0; i < 9000 && list.length < 5200; i++) {
    const x = (rnd() - 0.5) * 6000, d = 70 + Math.pow(rnd(), 1.6) * 3200, z = coastZ(x) + d;
    if (x > -140 && x < 70 && d < 120) continue;
    const h = height(x, z);
    if (h > 1100) continue;
    if (fbm(x * 0.004 + 9, z * 0.004, 4) + 0.12 < 0.42 && rnd() < 0.85) continue;
    list.push([x, h, z, 3 + rnd() * 4.5]);
  }
  // a few hero trees near the station
  for (const [x, dz, s] of [[44, 78, 8.5], [62, 66, 5]]) list.push([x, height(x, coastZ(x) + dz), coastZ(x) + dz, s]);
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  list.forEach(([x, y, z, s], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    m.compose(new THREE.Vector3(x, y - s * 0.3, z), q, new THREE.Vector3(s, s * (1.1 + rnd() * 0.4), s));
    im.setMatrixAt(i, m);
    col.setRGB(0.17 + rnd() * 0.07, 0.36 + rnd() * 0.12, 0.13 + rnd() * 0.05, THREE.SRGBColorSpace);
    im.setColorAt(i, col);
  });
  im.castShadow = true; im.receiveShadow = true;
  im.frustumCulled = false;
  return im;
}

export function mergeGeos(gs) {
  let nv = 0, ni = 0; for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  const hasCol = gs.every((g) => g.attributes.color); const col = hasCol ? new Float32Array(nv * 3) : null;
  let vo = 0, io = 0;
  for (const g of gs) {
    pos.set(g.attributes.position.array, vo * 3);
    if (col) col.set(g.attributes.color.array, vo * 3);
    const n = g.index ? g.index.count : g.attributes.position.count;
    for (let i = 0; i < n; i++) idx[io + i] = (g.index ? g.index.array[i] : i) + vo;
    vo += g.attributes.position.count; io += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

// ---------------- summer grass that waves in gusts ----------------
export function makeGrass() {
  const seg = 3, pos = [], col = [], nor = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, w = 0.05 * (1 - t * 0.85);
    if (i < seg) { pos.push(-w, t, 0, w, t, 0); } else pos.push(0, 1, 0);
    const c = C(0.16, 0.40, 0.12).lerp(C(0.50, 0.74, 0.24), Math.pow(t, 0.8));
    const k = i < seg ? 2 : 1;
    for (let j = 0; j < k; j++) { col.push(c.r, c.g, c.b); nor.push(0, 1, 0); }
  }
  for (let i = 0; i < seg - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const a = (seg - 1) * 2; idx.push(a, a + 1, a + 2);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  const mat = toon(0xffffff, {
    params: { vertexColors: true, side: THREE.DoubleSide }, rim: 0.25,
    frag: (s) => { s.fragmentShader = rep(s.fragmentShader, '#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize((viewMatrix*vec4(0.0, 1.0, 0.0, 0.0)).xyz);'); },
    vert: (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind;\n' + WIND);
      s.vertexShader = rep(s.vertexShader, '#include <project_vertex>', /* glsl */`
        vec4 mvPosition = vec4(transformed, 1.0);
        mvPosition = instanceMatrix * mvPosition;
        vec2 ip = instanceMatrix[3].xz;
        float g = gustAt(ip);
        float hh = position.y;
        vec2 wd = normalize(vec2(0.28, 1.0));
        float bend = g * hh*hh * 0.55 * instanceMatrix[1].y;
        mvPosition.xz += wd * bend + vec2(sin(uTime*2.3 + ip.x*3.1), cos(uTime*2.0 + ip.y*2.7)) * 0.03 * hh;
        mvPosition.y -= bend*bend*0.35;
        vColor.rgb *= 1.0 + 0.30*smoothstep(0.55, 1.0, g)*hh;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    },
  });
  const rnd = mulberry(3), list = [];
  const want = 110000;
  // a dense meadow round the station, densest where the close-ups look
  for (let i = 0; list.length < want && i < want * 4; i++) {
    let x, d;
    if (i % 3 === 0) { x = -30 + (rnd() - 0.5) * 50; d = 52 + rnd() * 30; }
    else { x = (rnd() - 0.5) * 220; d = 24 + rnd() * 80; }
    if (Math.abs(d - TRACK_D) < 4.2) continue;
    if (Math.abs(x) < 31 && d > TRACK_D && d < 51.5) continue;
    const z = coastZ(x) + d;
    list.push([x, height(x, z) - 0.05, z]);
  }
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  list.forEach(([x, y, z], i) => {
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28);
    const hgt = 0.35 + rnd() * 0.55;
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1 + rnd(), hgt, 1));
    im.setMatrixAt(i, m);
    const v = 0.72 + rnd() * 0.3; c.setRGB(v * 0.92, v * (0.95 + rnd() * 0.1), v * 0.85);
    im.setColorAt(i, c);
  });
  im.receiveShadow = true; im.frustumCulled = false;
  return im;
}

// ---------------- the railway: ballast, sleepers, rails; utility poles and their sagging wires ----------------
function ribbon(x0, x1, step, off0, off1, y0, y1) {
  const pos = [], idx = []; let n = 0;
  for (let x = x0; x <= x1; x += step) {
    const z = trackZ(x), d = trackDir(x), nx = -d.z, nz = d.x;
    pos.push(x + nx * off0, y0, z + nz * off0, x + nx * off1, y1, z + nz * off1);
    if (n > 0) { const a = (n - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    n++;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function makeRailway() {
  const g = new THREE.Group();
  const bal = new THREE.Mesh(ribbon(-4000, 4000, 4, -1.8, 1.8, 9.86, 9.86), toon(C(0.50, 0.45, 0.42), { rim: 0 }));
  bal.receiveShadow = true; g.add(bal);
  const top = toon(C(0.86, 0.84, 0.82), { rim: 1.2 }), side = toon(C(0.40, 0.26, 0.18), { rim: 0.3 });
  for (const o of [-0.533, 0.533]) {
    const t = new THREE.Mesh(ribbon(-4000, 4000, 3, o - 0.035, o + 0.035, RAIL_Y, RAIL_Y), top);
    const s1 = new THREE.Mesh(ribbon(-4000, 4000, 3, o - 0.035, o - 0.035, RAIL_Y - 0.16, RAIL_Y), side);
    const s2 = new THREE.Mesh(ribbon(-4000, 4000, 3, o + 0.035, o + 0.035, RAIL_Y, RAIL_Y - 0.16), side);
    s1.castShadow = s2.castShadow = true;
    g.add(t, s1, s2);
  }
  const n = Math.floor(1400 / 0.62);
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.14, 2.1), toon(C(0.30, 0.22, 0.18), { rim: 0 }), n);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const x = -700 + i * 0.62, d = trackDir(x);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.atan2(d.z, d.x));
    m.compose(new THREE.Vector3(x, 9.95, trackZ(x)), q, new THREE.Vector3(1, 1, 1));
    sl.setMatrixAt(i, m);
  }
  sl.receiveShadow = true; g.add(sl);
  return g;
}

export function makePoles() {
  const g = new THREE.Group();
  const shaft = new THREE.CylinderGeometry(0.11, 0.15, 9.6, 8); shaft.translate(0, 4.8, 0);
  const bar1 = new THREE.BoxGeometry(0.12, 0.12, 2.3); bar1.translate(0, 8.9, 0);
  const bar2 = new THREE.BoxGeometry(0.12, 0.12, 1.6); bar2.translate(0, 8.0, 0);
  const ins = []; for (const [y, z] of [[9.02, -1.0], [9.02, 0.0], [9.02, 1.0], [8.12, -0.7], [8.12, 0.7]]) { const c = new THREE.CylinderGeometry(0.05, 0.06, 0.16, 6); c.translate(0, y, z); ins.push(c); }
  const geo = mergeGeos([shaft, bar1, bar2, ...ins].map((x) => x.index ? x : x));
  geo.computeVertexNormals();
  const xs = []; for (let x = -3000; x <= 3000; x += 41) xs.push(x + 7);
  const im = new THREE.InstancedMesh(geo, toon(C(0.56, 0.52, 0.50), { rim: 0.8 }), xs.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), rnd = mulberry(9), heads = [];
  xs.forEach((x, i) => {
    const d = trackDir(x), z = trackZ(x) - 5.2 * d.x, px = x + 5.2 * d.z;
    const yaw = -Math.atan2(d.z, d.x);
    const lean = (rnd() - 0.5) * 0.03;
    q.setFromEuler(new THREE.Euler(lean, yaw, (rnd() - 0.5) * 0.02));
    const p = new THREE.Vector3(px, height(px, z) - 0.2, z);
    m.compose(p, q, new THREE.Vector3(1, 1, 1));
    im.setMatrixAt(i, m);
    heads.push({ m: m.clone() });
  });
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  g.add(im);
  // wires: catenaries between neighbouring poles
  const att = [[9.08, -1.0], [9.08, 0.0], [9.08, 1.0], [8.18, -0.7], [8.18, 0.7]];
  const pts = [];
  const v = new THREE.Vector3(), w = new THREE.Vector3();
  for (let i = 0; i < heads.length - 1; i++) for (const [y, z] of att) {
    v.set(0, y, z).applyMatrix4(heads[i].m); w.set(0, y, z).applyMatrix4(heads[i + 1].m);
    const sag = 0.55 + (y < 8.5 ? 0.15 : 0);
    let px = v.x, py = v.y, pz = v.z;
    for (let k = 1; k <= 12; k++) {
      const t = k / 12, nx = v.x + (w.x - v.x) * t, nz = v.z + (w.z - v.z) * t, ny = v.y + (w.y - v.y) * t - sag * 4 * t * (1 - t);
      pts.push(px, py, pz, nx, ny, nz); px = nx; py = ny; pz = nz;
    }
  }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const wires = new THREE.LineSegments(wg, patch(new THREE.LineBasicMaterial({ color: C(0.10, 0.09, 0.13) })));
  wires.frustumCulled = false;
  g.add(wires);
  return g;
}

// ---------------- sunflowers (himawari) behind the station, swaying in the gusts ----------------
export function makeSunflowers() {
  const parts = [], col = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const stem = new THREE.CylinderGeometry(0.018, 0.026, 1, 6); stem.translate(0, 0.5, 0); parts.push(col(stem, C(0.24, 0.48, 0.16)));
  for (const [y, a] of [[0.45, 0.4], [0.68, 2.6], [0.3, 4.3]]) {
    const lf = new THREE.SphereGeometry(1, 8, 4); lf.scale(0.13, 0.012, 0.075); lf.translate(0.12, 0, 0); lf.rotateZ(-0.55); lf.rotateY(a); lf.translate(0, y, 0);
    parts.push(col(lf, C(0.13, 0.34, 0.10)));
  }
  // head facing +x (tilted later to face the viewer side): a brown disc and a ring of petals
  const disc = new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16); disc.rotateZ(Math.PI / 2); disc.translate(0.03, 1.0, 0); parts.push(col(disc, C(0.32, 0.18, 0.08)));
  for (let r = 0; r < 2; r++) for (let i = 0; i < 14; i++) {
    const a = (i + r * 0.5) / 14 * Math.PI * 2;
    const p = new THREE.SphereGeometry(1, 6, 4); p.scale(0.012, 0.06, 0.026); p.translate(0, 0.075 + 0.05, 0); p.rotateX(a); p.rotateZ(0); p.translate(0.02 - r * 0.006, 1.0, 0);
    parts.push(col(p, r ? C(1.0, 0.70, 0.05) : C(1.0, 0.82, 0.10)));
  }
  const ip = parts.map((g) => { g.deleteAttribute('normal'); g.deleteAttribute('uv'); return g.index ? g : g; });
  const geo = mergeGeos(ip); geo.computeVertexNormals();
  const mat = toon(0xffffff, {
    params: { vertexColors: true }, rim: 1.0,
    frag: (s) => { s.fragmentShader = rep(s.fragmentShader, '#include <opaque_fragment>', '{ float yel = smoothstep(0.25, 0.6, diffuseColor.r - diffuseColor.b); outgoingLight += diffuseColor.rgb*uSunCol*yel*0.55*(1.0 - uDusk); }\n#include <opaque_fragment>'); },
    vert: (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; uniform float uWind;\n' + WIND);
      s.vertexShader = rep(s.vertexShader, '#include <project_vertex>', /* glsl */`
        vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
        vec2 ip = instanceMatrix[3].xz;
        float g = gustAt(ip);
        float hh = clamp(position.y, 0.0, 1.1);
        mvPosition.xz += normalize(vec2(0.28, 1.0)) * g * hh*hh * 0.22 * instanceMatrix[1].y;
        mvPosition.x += sin(uTime*1.7 + ip.x*0.7)*0.03*hh*hh*instanceMatrix[1].y;
        mvPosition = modelViewMatrix * mvPosition;
        gl_Position = projectionMatrix * mvPosition;`);
    },
  });
  const rnd = mulberry(31), list = [];
  for (let i = 0; i < 2400 && list.length < 900; i++) {
    const x = -78 + rnd() * 44, d = 55 + rnd() * 26;
    if (d < 52) continue;
    const z = coastZ(x) + d; list.push([x, height(x, z) - 0.05, z]);
  }
  const im = new THREE.InstancedMesh(geo, mat, list.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  list.forEach(([x, y, z], i) => {
    // heads turn toward the south-west (toward the sun and the sea), with some scatter
    e.set((rnd() - 0.5) * 0.12, -Math.PI / 2 + 0.35 + (rnd() - 0.5) * 0.9, 0.25 + (rnd() - 0.5) * 0.2);
    q.setFromEuler(e);
    const h = 1.5 + rnd() * 0.7;
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(h, h, h));
    im.setMatrixAt(i, m);
  });
  im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false;
  return im;
}
