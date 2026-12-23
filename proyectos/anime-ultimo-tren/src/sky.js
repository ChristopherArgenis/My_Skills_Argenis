import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, mulberry } from './core.js';
import { UDECL, SKY, NOISE, ATMO } from './glsl.js';

// ---------------- sky dome: painted gradient, cirrus, stars, a crescent moon, shooting stars ----------------
export const MET_N = 10;
export function makeSky() {
  const uni = { ...U, uMet: { value: Array.from({ length: MET_N }, () => new THREE.Vector4(0, 0, -99, 0)) }, uMoon: { value: new THREE.Vector3(0.55, 0.30, -0.78).normalize() } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, depthWrite: false, side: THREE.BackSide,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){ vDir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: UDECL + SKY + NOISE + /* glsl */`
      uniform vec4 uMet[${MET_N}]; uniform vec3 uMoon;
      varying vec3 vDir;
      float star(vec3 d, float scale, float th){
        vec2 sp = vec2(atan(d.z, d.x), asin(clamp(d.y, -1.0, 1.0)));
        vec2 g = sp*scale; vec2 i = floor(g), f = fract(g);
        float r = h21(i); if (r < th) return 0.0;
        vec2 c = vec2(h21(i + 3.1), h21(i + 7.7))*0.7 + 0.15;
        float dd = length((f - c)*vec2(cos(sp.y), 1.0));
        float tw = 0.65 + 0.35*sin(uTime*(2.0 + r*5.0) + r*40.0);
        return smoothstep(0.09, 0.0, dd) * (r - th)/(1.0 - th) * tw;
      }
      void main(){
        vec3 d = normalize(vDir);
        vec3 c = skyColor(d);
        float el = d.y;
        // cirrus: streaky fibres on a high plane, lit by the sun (pink at dusk)
        if (el > 0.01) {
          vec2 p = d.xz/(el + 0.06)*2.2;
          vec2 q = vec2(p.x*0.35 + p.y*0.94, p.y*0.35 - p.x*0.94);
          float n = fbm2(q*vec2(0.55, 3.2) + vec2(uTime*0.01, 0.0) + fbm2(q*0.4)*1.6);
          float ci = smoothstep(0.56, 0.86, n) * smoothstep(0.01, 0.14, el) * (1.0 - smoothstep(0.55, 0.95, el));
          vec3 ccol = mix(vec3(1.15, 1.05, 1.0), uSunCol*1.25 + vec3(0.25, 0.1, 0.3)*uDusk, 0.55 + 0.45*uDusk);
          c = mix(c, ccol, ci*0.55*(1.0 - uDusk*0.25));
        }
        // stars and the moon come out with the dusk
        float night = smoothstep(0.35, 0.95, uDusk) * smoothstep(0.02, 0.25, el);
        if (night > 0.0) {
          float s = star(d, 260.0, 0.86)*0.9 + star(d, 120.0, 0.93)*2.2 + star(d, 60.0, 0.975)*4.0;
          c += vec3(0.85, 0.9, 1.1) * s * night;
          // a faint milky band
          float mw = exp(-pow(dot(d, normalize(vec3(0.3, 0.5, 0.8))), 2.0)*30.0) * fbm2(vec2(atan(d.z, d.x), d.y)*6.0);
          c += vec3(0.20, 0.18, 0.32) * mw * night * 0.55;
        }
        float mv = smoothstep(0.15, 0.6, uDusk);
        if (mv > 0.0) {
          float md = acos(clamp(dot(d, uMoon), -1.0, 1.0));
          vec3 sh = normalize(uMoon + vec3(0.025, 0.006, 0.0));
          float sd = acos(clamp(dot(d, sh), -1.0, 1.0));
          float disc = smoothstep(0.0115, 0.0105, md) * smoothstep(0.0098, 0.0112, sd);
          c += vec3(1.6, 1.45, 1.15) * disc * mv * 2.0 + vec3(0.30, 0.28, 0.35)*exp(-md*40.0)*mv*0.35;
        }
        // shooting stars: [az, el, t0, angle]
        if (el > 0.0) {
          vec2 sp = vec2(atan(d.x, -d.z), asin(d.y));
          for (int i = 0; i < ${MET_N}; i++) {
            vec4 m = uMet[i];
            float p = (uTime - m.z)/0.9;
            if (p < 0.0 || p > 1.0) continue;
            vec2 dir = vec2(cos(m.w), sin(m.w));
            vec2 head = vec2(m.x, m.y) + dir*0.36*p;
            vec2 tail = head - dir*0.22*smoothstep(0.0, 0.35, p);
            vec2 pa = sp - tail, ba = head - tail;
            float h = clamp(dot(pa, ba)/max(dot(ba, ba), 1e-6), 0.0, 1.0);
            float dist = length(pa - ba*h);
            float fade = sin(p*3.14159);
            c += vec3(0.9, 0.95, 1.2) * (smoothstep(0.0032, 0.0, dist)*10.0 + exp(-dist*350.0)*1.2) * h*h * fade * smoothstep(0.2, 0.7, uDusk);
          }
        }
        // the sun disc (inside the scene pass: the god rays and the flare feed on it)
        float cs = dot(d, uSunDir);
        c += uSunCol * smoothstep(0.99955, 0.99975, cs) * 22.0 * smoothstep(-0.01, 0.0, el);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  return { mesh, uni };
}

// ---------------- towering cel-shaded cumulonimbus (nyūdōgumo) and summer cumulus ----------------
function n3(x, y, z) {
  const s = Math.sin(x * 1.7 + Math.sin(y * 1.3 + z * 0.7)) * Math.cos(z * 1.9 + Math.sin(x * 0.8)) + Math.sin(y * 2.3 + x * 0.5) * 0.5;
  return s * 0.5;
}
function cloudGeometry(spheres, base) {
  const geos = [];
  for (const s of spheres) {
    let g = new THREE.IcosahedronGeometry(1, s.r > 1000 ? 4 : s.r > 160 ? 3 : 2);
    g.deleteAttribute('normal'); g.deleteAttribute('uv');
    g = mergeVertices(g);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.15 * n3(x * 2.4 + s.seed, y * 2.4, z * 2.4) + 0.09 * n3(x * 5.7, y * 5.7 + s.seed, z * 5.7) + 0.05 * Math.abs(n3(x * 11.0 + s.seed, y * 11.0, z * 11.0));
      x = s.x + x * s.r * k * (s.sx || 1); y = s.y + y * s.r * k * (s.sy || 1); z = s.z + z * s.r * k * (s.sx || 1);
      y = Math.max(y, base + (s.y - base) * 0.0);   // flat bottoms
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    // occlusion: how deep a vertex sits inside the cluster
    const ao = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let occ = 0;
      for (const o of spheres) { if (o === s) continue; const dx = x - o.x, dy = y - o.y, dz = z - o.z; const dd = Math.sqrt(dx * dx + dy * dy + dz * dz) / o.r; occ += Math.max(0, 1.45 - dd); }
      ao[i] = Math.exp(-occ * 0.9);
    }
    g.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
    geos.push(g);
  }
  // merge (positions, normals, ao, index)
  let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), ao = new Float32Array(nv), idx = new Uint32Array(ni), bot = new Float32Array(nv);
  let vo = 0, io = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); ao.set(g.attributes.ao.array, vo);
    for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.array[i] + vo;
    vo += g.attributes.position.count; io += g.index.count;
  }
  for (let i = 0; i < nv; i++) bot[i] = base;
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('ao', new THREE.BufferAttribute(ao, 1));
  out.setAttribute('cbase', new THREE.BufferAttribute(bot, 1));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.computeBoundingSphere();
  return out;
}

function tower(rnd, cx, cz, H, R, anvil) {
  const base = 700 + rnd() * 250, sp = [];
  const lv = 9;
  for (let k = 0; k < lv; k++) {
    const t = k / (lv - 1);
    const y = base + t * H * 0.86;
    const r = R * (1.0 - 0.35 * t) * (0.85 + rnd() * 0.3);
    const n = k === lv - 1 ? 4 : 6 + Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) {
      const a = rnd() * Math.PI * 2, o = r * (0.35 + rnd() * 0.55) * (k === 0 ? 1.4 : 1);
      sp.push({ x: cx + Math.cos(a) * o, y: y + rnd() * r * 0.3, z: cz + Math.sin(a) * o, r: r * (0.38 + rnd() * 0.42), seed: rnd() * 50 });
    }
  }
  // cauliflower crown
  for (let j = 0; j < 12; j++) {
    const a = rnd() * Math.PI * 2, o = R * 0.6 * rnd();
    sp.push({ x: cx + Math.cos(a) * o, y: base + H * (0.86 + rnd() * 0.1), z: cz + Math.sin(a) * o, r: R * (0.26 + rnd() * 0.22), seed: rnd() * 50 });
  }
  if (anvil) for (let j = 0; j < 9; j++) {
    const a = rnd() * Math.PI * 2, o = R * (0.4 + rnd() * 1.1);
    sp.push({ x: cx + Math.cos(a) * o * 1.3, y: base + H * 1.0 + rnd() * 200, z: cz + Math.sin(a) * o * 0.8, r: R * (0.45 + rnd() * 0.3), sy: 0.32, seed: rnd() * 50 });
  }
  // lower skirt of small turrets
  for (let j = 0; j < 10; j++) {
    const a = rnd() * Math.PI * 2, o = R * (0.9 + rnd() * 0.7);
    sp.push({ x: cx + Math.cos(a) * o, y: base + rnd() * H * 0.25, z: cz + Math.sin(a) * o, r: R * (0.25 + rnd() * 0.25), seed: rnd() * 50 });
  }
  return cloudGeometry(sp, base);
}
function puff(rnd, cx, cy, cz, R) {
  const sp = [], n = 5 + Math.floor(rnd() * 6);
  for (let j = 0; j < n; j++) {
    const a = rnd() * Math.PI * 2, o = R * rnd() * 1.1;
    sp.push({ x: cx + Math.cos(a) * o * 1.4, y: cy + rnd() * R * 0.5, z: cz + Math.sin(a) * o, r: R * (0.45 + rnd() * 0.45), seed: rnd() * 50 });
  }
  sp.push({ x: cx, y: cy + R * 0.45, z: cz, r: R * 0.8, seed: 3 });
  return cloudGeometry(sp, cy - R * 0.15);
}

export function cloudMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: /* glsl */`
      attribute float ao; attribute float cbase;
      varying vec3 vN, vW; varying float vAo, vH;
      void main(){ vec4 w = modelMatrix*vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix)*normal); vAo = ao; vH = position.y - cbase;
        gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: UDECL + ATMO + /* glsl */`
      varying vec3 vN, vW; varying float vAo, vH;
      void main(){
        vec3 N = normalize(vN), V = normalize(cameraPosition - vW), L = uSunDir;
        float ndl = dot(N, L);
        // cel bands: lit / mid / shadow, a soft edge so the shapes read painted, not polygonal
        float lit = smoothstep(-0.02, 0.10, ndl);
        float mid = smoothstep(-0.42, -0.30, ndl + (vAo - 0.5)*0.3);
        float sunUp = smoothstep(-0.10, 0.03, uSunDir.y);
        vec3 shadowC = mix(vec3(0.22, 0.34, 0.85), vec3(0.20, 0.15, 0.36), uDusk);
        vec3 midC = mix(vec3(0.50, 0.60, 1.0), vec3(0.58, 0.30, 0.52), uDusk);
        vec3 litC = mix(vec3(1.0), uSunCol*0.95, 0.6) * 1.05;
        // after sunset only the tops keep the light
        litC *= mix(1.0, smoothstep(1200.0, 6000.0, vH + vW.y*0.0), uDusk*0.9);
        vec3 c = mix(shadowC, midC, mid);
        c = mix(c, litC, lit * vAo * sunUp + lit*(1.0 - sunUp)*0.25);
        c *= mix(0.62, 1.0, smoothstep(0.0, 900.0, vH));          // darker bellies
        c *= mix(0.75, 1.0, vAo);
        c += uSunCol*vec3(1.0, 0.78, 0.5) * smoothstep(-0.02, 0.06, ndl) * (1.0 - smoothstep(0.06, 0.22, ndl)) * 0.35 * vAo * sunUp;
        // silver lining when the sun is behind the cloud
        float back = pow(max(dot(-V, L), 0.0), 3.0);
        float fr = 1.0 - max(dot(N, V), 0.0);
        c += uSunCol * smoothstep(0.72, 0.90, fr) * back * 1.1 * (0.4 + 0.6*sunUp);
        // clouds round a low sun glow warm through their thin edges (painted sunset)
        float low = 1.0 - smoothstep(0.05, 0.35, uSunDir.y);
        c += uSunCol * vec3(1.0, 0.62, 0.45) * pow(max(dot(-V, L), 0.0), 6.0) * (0.35 + 0.65*(1.0 - vAo)) * 0.35 * low;
        // dusk: lit tops turn pink/orange, the rest cools to violet
        c = mix(c, c*vec3(1.08, 0.86, 1.05), uDusk*0.6);
        // aerial perspective, lighter than for the ground: clouds stay vivid
        vec3 a = atmoApply(c, vW, cameraPosition);
        c = mix(c, a, 0.32);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

export function makeClouds() {
  const g = new THREE.Group(), mat = cloudMaterial(), rnd = mulberry(77);
  // big towers over the sea, fanned round the sun's azimuth (sun lies toward -z, slightly -x)
  const T = [
    [-0.85, 15500, 6800, 1900, true], [-0.42, 11000, 5200, 1500, false], [-0.12, 19000, 8200, 2400, true],
    [0.28, 12500, 6000, 1700, false], [0.62, 16500, 7200, 2100, true], [0.98, 10000, 4200, 1300, false],
    [-1.35, 9000, 3800, 1200, false], [1.45, 13500, 5000, 1500, false],
  ];
  for (const [a, d, H, R, anv] of T) {
    const cx = Math.sin(a) * d - 3000, cz = -Math.cos(a) * d;
    g.add(new THREE.Mesh(tower(rnd, cx, cz, H, R, anv), mat));
  }
  // fair-weather cumulus closer in, scattered over sea and land
  for (let i = 0; i < 46; i++) {
    const a = (rnd() - 0.5) * Math.PI * 1.9, d = 2600 + rnd() * 9000;
    const cx = Math.sin(a) * d, cz = -Math.cos(a) * d * (rnd() < 0.25 ? -0.6 : 1);
    g.add(new THREE.Mesh(puff(rnd, cx, 650 + rnd() * 500, cz, 120 + rnd() * 260), mat));
  }
  g.traverse((o) => { if (o.isMesh) o.frustumCulled = true; });
  return g;
}
