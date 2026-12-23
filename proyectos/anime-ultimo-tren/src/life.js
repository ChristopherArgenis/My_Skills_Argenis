import * as THREE from 'three';
import { U, toon, rep, mulberry, height, coastZ } from './core.js';
import { C } from './land.js';

// ---------------- seagulls: small V shapes, wings flapping, on loops that are functions of T ----------------
export function makeBirds() {
  const pos = [0, 0, -0.25, 0, 0.05, 0.35, -0.09, 0, 0,   0.09, 0, 0, 0, 0.05, 0.35, 0, 0, -0.25,
    -0.09, 0, 0, -0.55, 0.0, 0.05, -0.05, 0.02, 0.18,   0.09, 0, 0, 0.05, 0.02, 0.18, 0.55, 0.0, 0.05,
    -0.55, 0.0, 0.05, -0.95, -0.05, -0.1, -0.5, 0.0, 0.15,   0.55, 0.0, 0.05, 0.5, 0.0, 0.15, 0.95, -0.05, -0.1];
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const mat = toon(C(0.96, 0.96, 0.98), {
    rim: 1.2, params: { side: THREE.DoubleSide },
    vert: (s) => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;');
      s.vertexShader = rep(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>
        float ph = instanceMatrix[3].x*0.37 + instanceMatrix[3].z*0.21;
        float ax = abs(transformed.x);
        transformed.y += sin(uTime*7.5 + ph)*smoothstep(0.08, 0.95, ax)*ax*0.75;`);
    },
  });
  const N = 14, im = new THREE.InstancedMesh(g, mat, N);
  im.frustumCulled = false; im.castShadow = false;
  const rnd = mulberry(21), birds = [];
  for (let i = 0; i < N; i++) birds.push({ c: new THREE.Vector3(-40 + rnd() * 80, 26 + rnd() * 18, -40 - rnd() * 70), r: 14 + rnd() * 26, w: (0.18 + rnd() * 0.15) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * 6.28, s: 1.2 + rnd() * 0.5, bob: rnd() * 6 });
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  function update(T) {
    birds.forEach((b, i) => {
      const a = b.ph + T * b.w;
      const p = new THREE.Vector3(b.c.x + Math.cos(a) * b.r, b.c.y + Math.sin(T * 0.7 + b.bob) * 2, b.c.z + Math.sin(a) * b.r * 0.6);
      const vx = -Math.sin(a) * b.w, vz = Math.cos(a) * b.w * 0.6;   // heading along the loop (nose is +z)
      e.set(0, Math.atan2(vx, vz), Math.sign(b.w) * 0.25);
      q.setFromEuler(e);
      m.compose(p, q, new THREE.Vector3(b.s, b.s, b.s));
      im.setMatrixAt(i, m);
    });
    im.instanceMatrix.needsUpdate = true;
  }
  return { mesh: im, update };
}

// ---------------- light motes, wind-blown leaves, fireflies at dusk ----------------
export function makeMotes() {
  const N = 2600, rnd = mulberry(8);
  const base = new Float32Array(N * 3), kind = new Float32Array(N), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const k = i < 1400 ? 0 : i < 2000 ? 1 : 2;
    kind[i] = k; seed[i] = rnd();
    const x = -70 + rnd() * 140, d = k === 2 ? 52 + rnd() * 40 : 20 + rnd() * 80, z = coastZ(x) + d;
    base[i * 3] = x; base[i * 3 + 1] = (k === 2 ? 10.2 : 10.5) + rnd() * (k === 0 ? 14 : k === 1 ? 6 : 2.2); base[i * 3 + 2] = z;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(base, 3));
  g.setAttribute('kind', new THREE.BufferAttribute(kind, 1));
  g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U, uPx: { value: 800 }, uLeaves: { value: 0 } },
    transparent: true, depthWrite: false,
    vertexShader: /* glsl */`
      attribute float kind; attribute float seed;
      uniform float uTime, uWind, uDusk, uPx, uLeaves;
      varying float vK, vA, vRot; varying vec3 vC;
      void main(){
        vec3 p = position;
        float t = uTime;
        // drift inland with the wind, wrapped in a box so it is a pure function of time
        vec3 drift = vec3(0.9, 0.0, 2.6) * (kind == 1.0 ? 3.2*uWind : 0.35);
        p += drift*t;
        p.x = -70.0 + mod(p.x + 70.0, 140.0);
        p.z = -20.0 + mod(p.z + 20.0, 100.0);
        p.y += sin(t*(0.6 + seed) + seed*30.0)*(kind == 1.0 ? 1.2 : 0.5) + (kind == 1.0 ? sin(t*3.1 + seed*9.0)*0.4 : 0.0);
        p.x += sin(t*0.8 + seed*17.0)*0.8;
        vec4 mv = viewMatrix*vec4(p, 1.0);
        gl_Position = projectionMatrix*mv;
        float sz = kind == 0.0 ? 0.05 : kind == 1.0 ? 0.11 : 0.06;
        gl_PointSize = clamp(sz*uPx/(-mv.z), 1.0, 28.0);
        vK = kind; vRot = t*(2.0 + seed*4.0) + seed*20.0;
        float a = 1.0;
        if (kind == 0.0) a = (1.0 - uDusk)*(0.35 + 0.65*pow(0.5 + 0.5*sin(t*1.3 + seed*40.0), 2.0));
        if (kind == 1.0) a = uLeaves*(1.0 - uDusk*0.6);
        if (kind == 2.0) a = smoothstep(0.55, 0.9, uDusk)*pow(max(sin(t*(1.2 + seed) + seed*60.0), 0.0), 3.0);
        vA = a * smoothstep(1.5, 4.0, -mv.z);
        vC = kind == 0.0 ? vec3(1.4, 1.15, 0.8) : kind == 1.0 ? mix(vec3(0.24, 0.52, 0.16), vec3(0.6, 0.78, 0.3), seed) : vec3(1.6, 2.4, 0.9);
      }`,
    fragmentShader: /* glsl */`
      varying float vK, vA, vRot; varying vec3 vC;
      void main(){
        vec2 q = gl_PointCoord*2.0 - 1.0;
        float a;
        if (vK == 1.0) {
          float c = cos(vRot), s = sin(vRot);
          q = mat2(c, -s, s, c)*q;
          a = step(abs(q.y), 0.45*(1.0 - q.x*q.x)) * step(abs(q.x), 1.0);
          gl_FragColor = vec4(vC*a*vA, a*vA);
        } else {
          float d = length(q);
          a = exp(-d*d*4.0)*(vK == 2.0 ? 1.0 : 0.8);
          gl_FragColor = vec4(vC*a*vA*2.0, 0.0);
        }
        if (vK != 1.0) gl_FragColor.a = 0.0;
      }`,
  });
  // motes and fireflies add light; leaves are opaque cut-outs: premultiplied blending does both
  mat.blending = THREE.CustomBlending;
  mat.blendSrc = THREE.OneFactor; mat.blendDst = THREE.OneMinusSrcAlphaFactor;
  mat.premultipliedAlpha = true;
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  pts.renderOrder = 5;
  return { points: pts, mat };
}
