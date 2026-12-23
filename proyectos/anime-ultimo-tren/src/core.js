import * as THREE from 'three';
import { ATMO, UDECL } from './glsl.js';

// ---- shared uniforms: every material binds these same objects (skill: core.js / patch) ----
export const U = {
  uSunDir: { value: new THREE.Vector3(-0.3, 0.15, -0.94).normalize() },
  uSunCol: { value: new THREE.Vector3(1, 0.72, 0.45) },
  uDusk: { value: 0 },          // 0 golden hour .. 1 night
  uTime: { value: 0 },          // trailer time T (every animated thing is a function of it)
  uWind: { value: 1 },          // per-shot wind strength
  uHaze: { value: 1 },          // per-shot haze multiplier
};

// ---- replace three's fog chunks with one atmosphere (haze toward the sun warm, away cool) ----
export function installAtmosphere() {
  THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying vec3 vAtmoW;\n#endif\n';
  THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\n vAtmoW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n #ifdef USE_INSTANCING\n vAtmoW = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;\n #endif\n#endif\n';
  THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\n varying vec3 vAtmoW;\n' + UDECL + ATMO + '\n#endif\n';
  THREE.ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
  gl_FragColor.rgb = atmoApply(gl_FragColor.rgb, vAtmoW, cameraPosition);
  { float aM = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); gl_FragColor.rgb *= min(1.0, 14.0 / max(aM, 1e-3)); }
#endif
`;
}

let KEY = 0;
export function patch(mat, hook, extra) {
  const key = 'p' + (KEY++);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    if (extra) Object.assign(s.uniforms, extra);
    if (hook) hook(s);
    mat.userData.shader = s;
  };
  mat.customProgramCacheKey = () => key;
  mat.fog = true;
  return mat;
}
export function rep(src, a, b) {
  if (!src.includes(a)) console.warn('shader patch target not found:', a);
  return src.replace(a, b);
}

// ---- cel shading: 3 tones (shadow / mid / lit) + a backlit rim, shadows filled by the cool sky ----
let GRAD = null;
function gradMap() {
  if (GRAD) return GRAD;
  GRAD = new THREE.DataTexture(new Uint8Array([0, 0, 150, 255]), 4, 1, THREE.RedFormat);
  GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter;
  GRAD.needsUpdate = true;
  return GRAD;
}
export const RIM_GLSL = /* glsl */`
  {
    vec3 rV = normalize(vViewPosition);
    vec3 rS = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
    float back = max(dot(-rV, rS), 0.0);
    float fr = 1.0 - abs(dot(normal, rV));
    float rim = smoothstep(0.62, 0.70, fr) * smoothstep(0.05, 0.6, back);
    outgoingLight += uSunCol * rim * RIMK * (1.0 - uDusk * 0.7);
  }
`;
export function toon(color, o = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: gradMap(), ...o.params });
  const rimK = (o.rim ?? 0.55).toFixed(3);
  return patch(m, (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + UDECL);
    if (o.frag) o.frag(s);
    s.fragmentShader = rep(s.fragmentShader, '#include <opaque_fragment>', RIM_GLSL.replace('RIMK', rimK) + '\n#include <opaque_fragment>');
    if (o.vert) o.vert(s);
  }, o.uniforms);
}

// ---- world layout (metres): sea toward -z, the sun low over it, a coast running along x ----
export function coastZ(x) { return -40 + 25 * Math.sin(x / 300) + 10 * Math.sin(x / 97) + 1.5e-4 * x * Math.abs(x); }
export const TRACK_D = 45, RAIL_Y = 10.3, PLATFORM_Y = 11.0;
export function trackZ(x) { return coastZ(x) + TRACK_D; }
export function trackPos(x, y = RAIL_Y) { return new THREE.Vector3(x, y, trackZ(x)); }
export function trackDir(x) { const d = (trackZ(x + 0.5) - trackZ(x - 0.5)); return new THREE.Vector3(1, 0, d).normalize(); }

// value noise + fbm (deterministic)
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, o = 5) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * vnoise(x * f, y * f); f *= 2.03; a *= 0.5; } return s; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function height(x, z) {
  const d = z - coastZ(x);
  if (d < 0) return Math.max(d * 0.12, -9);
  if (d < 14) return d / 14 * 1.6;
  const plateau = 9.6 + (fbm(x * 0.02, z * 0.02, 3) - 0.5) * 1.2 * smooth(55, 80, d);
  let h = 1.6 + smooth(14, 32, d) * (plateau - 1.6);
  // ballast bed: flat at the track
  const bed = 1 - smooth(4, 9, Math.abs(d - TRACK_D));
  h = lerp(h, 9.75, bed);
  // rolling hills behind, then a mountain range far inland
  const hills = (fbm(x * 0.0025 + 3.1, z * 0.0025 + 7.7, 5) - 0.32) * 260 * smooth(70, 600, d);
  const r = 1 - Math.abs(fbm(x * 0.0007 + 11, z * 0.0007 - 4, 5) * 2 - 1);
  const mtn = r * r * 1150 * smooth(900, 4500, d);
  return h + Math.max(hills, 0) + mtn;
}

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- fullscreen pass helper (lifted from the skill's examples) ----
const FS_GEO = new THREE.BufferGeometry();
FS_GEO.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const FS_CAM = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const FS_VERT = 'in vec3 position; out vec2 vUv;\nvoid main(){ vUv = position.xy*0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class FSPass {
  constructor(frag, uniforms = {}, opts = {}) {
    this.mat = new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3, vertexShader: FS_VERT,
      fragmentShader: 'precision highp float;\nprecision highp int;\nprecision highp sampler2D;\nin vec2 vUv;\nlayout(location=0) out vec4 o;\n' + frag,
      uniforms, depthTest: false, depthWrite: false, ...opts,
    });
    this.u = this.mat.uniforms;
    this.mesh = new THREE.Mesh(FS_GEO, this.mat);
    this.mesh.frustumCulled = false;
  }
  render(renderer, target) { renderer.setRenderTarget(target); renderer.render(this.mesh, FS_CAM); }
}
export function rt(w, h, o = {}) {
  return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), {
    type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
    depthBuffer: false, generateMipmaps: false, ...o,
  });
}
