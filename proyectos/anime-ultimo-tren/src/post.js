import * as THREE from 'three';
import { FSPass, rt } from './core.js';

// Post chain (from the skill, re-tuned for cel animation):
// scene MSAA×4 → ink outlines from depth → oval-bokeh DOF → bloom mip chain → god rays (sky only)
// → anime lens flare + light leak → exposure → filmic curve → grade (cool violet shadows, warm highlights) → vignette → grain.

const LINZ = /* glsl */`
uniform vec2 uNF;
float linZ(float d){ return uNF.x*uNF.y / (uNF.y - d*(uNF.y - uNF.x)); }
`;

export class Post {
  constructor(renderer) {
    this.r = renderer;
    this.w = 2; this.h = 2;
    this.depth = new THREE.DepthTexture(2, 2); this.depth.type = THREE.UnsignedIntType;
    this.scene = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, depthTexture: this.depth, depthBuffer: true });
    this.a = rt(2, 2); this.b = rt(2, 2); this.rays = rt(2, 2);
    this.down = []; this.up = [];
    for (let i = 0; i < 6; i++) { this.down.push(rt(2, 2)); this.up.push(rt(2, 2)); }
    const res = { value: new THREE.Vector2(2, 2) }, nf = { value: new THREE.Vector2(0.5, 80000) };
    this.res = res; this.nf = nf;

    this.outline = new FSPass(LINZ + /* glsl */`
      uniform sampler2D tColor, tDepth; uniform vec2 uRes; uniform float uInk;
      void main(){
        vec3 c = texture(tColor, vUv).rgb;
        float z0 = linZ(texture(tDepth, vUv).r);
        float px = max(1.0, uRes.y/900.0);
        vec2 e = px/uRes;
        float zmin = z0;
        for (int i = 0; i < 8; i++){
          float a = float(i)*0.785398;
          vec2 o = vec2(cos(a), sin(a))*e;
          zmin = min(zmin, linZ(texture(tDepth, vUv + o).r));
        }
        float rel = (z0 - zmin)/max(zmin, 1e-3);
        float line = smoothstep(0.035, 0.11, rel) * (1.0 - smoothstep(90.0, 420.0, zmin)) * uInk;
        vec3 ink = c*vec3(0.20, 0.17, 0.27) + vec3(0.012, 0.008, 0.02);
        o = vec4(mix(c, ink, line*0.92), 1.0);
      }`, { tColor: { value: null }, tDepth: { value: this.depth }, uRes: res, uNF: nf, uInk: { value: 1 } });

    this.dof = new FSPass(LINZ + /* glsl */`
      uniform sampler2D tColor, tDepth; uniform vec2 uRes; uniform vec3 uDof;
      float coc(float z){ return min(uDof.x*abs(1.0/z - 1.0/uDof.y), uDof.z) * uRes.y/1080.0; }
      void main(){
        vec3 c0 = texture(tColor, vUv).rgb;
        if (uDof.x <= 0.0) { o = vec4(c0, 1.0); return; }
        float z0 = linZ(texture(tDepth, vUv).r), k0 = coc(z0);
        float maxR = uDof.z*uRes.y/1080.0;
        vec3 acc = c0; float ws = 1.0;
        for (int i = 1; i < 48; i++){
          float fi = float(i);
          float r = sqrt(fi/48.0)*maxR;
          float a = fi*2.39996;
          vec2 off = vec2(cos(a)*0.72, sin(a))*r/uRes;
          vec2 uv = vUv + off;
          float zs = linZ(texture(tDepth, uv).r);
          float ks = coc(zs);
          if (zs > z0) ks = min(ks, k0*2.0);
          float w = clamp(ks - r + 1.0, 0.0, 1.0);
          acc += texture(tColor, uv).rgb*w; ws += w;
        }
        o = vec4(acc/ws, 1.0);
      }`, { tColor: { value: null }, tDepth: { value: this.depth }, uRes: res, uNF: nf, uDof: { value: new THREE.Vector3(0, 10, 0) } });

    this.bright = new FSPass(/* glsl */`
      uniform sampler2D tColor; uniform vec2 uTex;
      vec3 karis(vec3 c){ return c/(1.0 + max(c.r, max(c.g, c.b))*0.25); }
      void main(){
        vec3 s = vec3(0.0);
        for (int y = -1; y <= 1; y += 2) for (int x = -1; x <= 1; x += 2) s += karis(texture(tColor, vUv + vec2(x, y)*uTex).rgb);
        s *= 0.25;
        float l = max(s.r, max(s.g, s.b));
        float k = smoothstep(0.85, 1.6, l);
        o = vec4(min(s*k, vec3(20.0)), 1.0);
      }`, { tColor: { value: null }, uTex: { value: new THREE.Vector2() } });
    this.downP = new FSPass(/* glsl */`
      uniform sampler2D tColor; uniform vec2 uTex;
      void main(){ vec3 s = texture(tColor, vUv).rgb*0.5;
        s += (texture(tColor, vUv + vec2(-1,-1)*uTex).rgb + texture(tColor, vUv + vec2(1,-1)*uTex).rgb + texture(tColor, vUv + vec2(-1,1)*uTex).rgb + texture(tColor, vUv + vec2(1,1)*uTex).rgb)*0.125;
        o = vec4(s, 1.0); }`, { tColor: { value: null }, uTex: { value: new THREE.Vector2() } });
    this.upP = new FSPass(/* glsl */`
      uniform sampler2D tColor, tPrev; uniform vec2 uTex; uniform float uMix;
      void main(){ vec3 s = vec3(0.0);
        for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(tColor, vUv + vec2(x, y)*uTex).rgb * ((x == 0 ? 2.0 : 1.0)*(y == 0 ? 2.0 : 1.0));
        s /= 16.0;
        o = vec4(texture(tPrev, vUv).rgb + s*uMix, 1.0); }`, { tColor: { value: null }, tPrev: { value: null }, uTex: { value: new THREE.Vector2() }, uMix: { value: 1 } });

    this.raysP = new FSPass(/* glsl */`
      uniform sampler2D tColor, tDepth; uniform vec2 uSun; uniform float uTh;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
      void main(){
        vec2 d = (uSun - vUv)/40.0;
        vec2 uv = vUv + d*h(gl_FragCoord.xy);
        float dec = 1.0; vec3 s = vec3(0.0);
        for (int i = 0; i < 40; i++){
          float sky = step(0.99999, texture(tDepth, uv).r);
          vec3 c = texture(tColor, uv).rgb;
          float l = dot(c, vec3(0.3, 0.5, 0.2));
          s += c*smoothstep(uTh, uTh*2.2, l)*sky*dec;
          dec *= 0.955; uv += d;
        }
        o = vec4(s/40.0, 1.0);
      }`, { tColor: { value: null }, tDepth: { value: this.depth }, uSun: { value: new THREE.Vector2(0.5, 0.5) }, uTh: { value: 1.0 } });

    this.final = new FSPass(/* glsl */`
      uniform sampler2D tColor, tBloom, tRays, tDepth; uniform vec2 uRes, uSun;
      uniform float uExp, uBloom, uRaysK, uFlare, uLeak, uFade, uTime, uSunVis, uGrain, uDusk;
      uniform vec3 uTint, uSunCol;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
      float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
        return mix(mix(h(i), h(i + vec2(1,0)), f.x), mix(h(i + vec2(0,1)), h(i + vec2(1,1)), f.x), f.y); }
      vec3 aces(vec3 x){ return clamp((x*(2.51*x + 0.03))/(x*(2.43*x + 0.59) + 0.14), 0.0, 1.0); }
      float hexd(vec2 p, float r){ p = abs(p); return max(p.x*0.866 + p.y*0.5, p.y) - r; }
      void main(){
        vec2 uv = vUv;
        vec2 p = uv*2.0 - 1.0;
        // a touch of lens: barrel distortion and lateral chromatic aberration
        float r2 = dot(p*vec2(1.0, 0.43), p*vec2(1.0, 0.43));
        vec2 duv = 0.5 + (uv - 0.5)*(1.0 + r2*0.035)/1.046;
        vec2 ca = (uv - 0.5)*r2*0.0035/1.046;
        vec3 c = vec3(texture(tColor, duv + ca).r, texture(tColor, duv).g, texture(tColor, duv - ca).b);
        vec3 bl = texture(tBloom, duv).rgb;
        c += bl*uBloom;
        c += bl*vec3(1.0, 0.45, 0.25)*0.06;               // halation
        c += texture(tRays, duv).rgb*uRaysK*vec3(1.0, 0.86, 0.66);
        // anime flare: hexagonal ghosts on the line through the centre, a soft ring, a thin horizontal streak
        float asp = uRes.x/uRes.y;
        float occ = 0.0;
        for (int i = 0; i < 9; i++){ vec2 o9 = vec2(float(i % 3) - 1.0, float(i / 3) - 1.0)*vec2(0.006/asp*3.0, 0.006*3.0)*0.5; occ += step(0.99999, texture(tDepth, uSun + o9).r); }
        occ /= 9.0;
        if (uFlare > 0.0 && uSunVis*occ > 0.0) {
          vec2 sp = uSun*2.0 - 1.0;
          vec3 fl = vec3(0.0);
          for (int i = 0; i < 6; i++){
            float fi = float(i);
            float t = -0.25 - fi*0.33 + (i > 3 ? 1.2 : 0.0);
            vec2 gp = sp*t;
            float r = 0.035 + 0.05*fract(fi*0.61);
            float d = hexd((p - gp)*vec2(asp, 1.0), r);
            vec3 gc = 0.5 + 0.5*cos(6.2831*(fi*0.17 + vec3(0.0, 0.33, 0.67)));
            fl += gc*(smoothstep(0.012, -0.004, d)*0.10 + smoothstep(0.03, 0.0, abs(d))*0.05);
          }
          vec2 q = (p - sp)*vec2(asp, 1.0);
          float ring = smoothstep(0.03, 0.0, abs(length(q) - 0.42))*0.06;
          fl += vec3(0.7, 0.9, 1.0)*ring;
          fl += uSunCol*exp(-abs(q.y)*90.0)*exp(-abs(q.x)*1.6)*0.35;
          fl += uSunCol*exp(-length(q)*7.0)*0.25;
          c += fl*uFlare*uSunVis*occ;
        }
        // light leak from the sun's side
        vec2 lp = vec2(uSun.x, 1.1);
        c += vec3(1.0, 0.55, 0.30)*exp(-length((uv - lp)*vec2(asp*0.8, 1.6))*2.2)*uLeak;
        c *= uExp * uTint;
        // highlight roll-off and filmic curve
        c = aces(c);
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        // grade: violet-cool shadows, warm highlights, more colour (cel animation is saturated)
        c = mix(c, c*vec3(0.86, 0.90, 1.14) + vec3(0.012, 0.004, 0.03), (1.0 - smoothstep(0.0, 0.40, l))*0.75);
        c *= mix(vec3(1.0), vec3(1.05, 1.0, 0.93), smoothstep(0.35, 0.9, l));
        c = max(mix(vec3(l), c, 1.16), 0.0);
        // vignette
        float v = 1.0 - smoothstep(0.55, 1.45, length(p*vec2(1.0, 0.75)));
        c *= mix(0.70, 1.0, v);
        c = pow(clamp(c, 0.0, 1.0), vec3(1.0/2.2));
        // film grain at 24 fps, densest in the mids
        float f24 = floor(uTime*24.0);
        vec2 gp = gl_FragCoord.xy*(1080.0/uRes.y)/1.4 + vec2(h(vec2(f24, 2.3)), h(vec2(f24, 7.9)))*977.0;
        float g = (gn(gp) + gn(gp*1.93 + 17.0)*0.62 - 0.81)*1.3;
        c += g*uGrain*mix(0.4, 1.0, 4.0*l*(1.0 - l));
        c *= uFade;
        o = vec4(c, 1.0);
      }`, {
      tColor: { value: null }, tBloom: { value: null }, tRays: { value: null }, tDepth: { value: this.depth }, uRes: res,
      uSun: { value: new THREE.Vector2() }, uExp: { value: 1 }, uBloom: { value: 0.12 }, uRaysK: { value: 0 }, uFlare: { value: 0 },
      uLeak: { value: 0 }, uFade: { value: 1 }, uTime: { value: 0 }, uSunVis: { value: 0 }, uGrain: { value: 0.035 }, uDusk: { value: 0 },
      uTint: { value: new THREE.Vector3(1, 1, 1) }, uSunCol: { value: new THREE.Vector3(1, 0.8, 0.6) },
    });
  }
  setSize(w, h) {
    this.w = w; this.h = h;
    this.scene.setSize(w, h); this.a.setSize(w, h); this.b.setSize(w, h);
    this.rays.setSize(w >> 2, h >> 2);
    let dw = w >> 1, dh = h >> 1;
    for (let i = 0; i < 6; i++) { this.down[i].setSize(dw, dh); this.up[i].setSize(dw, dh); dw = Math.max(1, dw >> 1); dh = Math.max(1, dh >> 1); }
    this.res.value.set(w, h);
  }
  render(scene, camera, P) {
    const r = this.r;
    this.nf.value.set(camera.near, camera.far);
    r.setRenderTarget(this.scene); r.clear(); r.render(scene, camera);
    this.outline.u.tColor.value = this.scene.texture; this.outline.u.uInk.value = P.ink ?? 1; this.outline.render(r, this.a);
    this.dof.u.tColor.value = this.a.texture; this.dof.u.uDof.value.set(...(P.dof || [0, 10, 0])); this.dof.render(r, this.b);
    // bloom
    this.bright.u.tColor.value = this.b.texture; this.bright.u.uTex.value.set(0.5 / this.w, 0.5 / this.h); this.bright.render(r, this.down[0]);
    for (let i = 1; i < 6; i++) { const s = this.down[i - 1]; this.downP.u.tColor.value = s.texture; this.downP.u.uTex.value.set(1 / s.width, 1 / s.height); this.downP.render(r, this.down[i]); }
    let prev = this.down[5];
    for (let i = 4; i >= 0; i--) {
      this.upP.u.tColor.value = prev.texture; this.upP.u.tPrev.value = this.down[i].texture; this.upP.u.uTex.value.set(1 / prev.width, 1 / prev.height); this.upP.u.uMix.value = 1;
      this.upP.render(r, this.up[i]); prev = this.up[i];
    }
    // god rays
    const F = this.final.u;
    if ((P.rays || 0) > 0 && P.sunOn) {
      this.raysP.u.tColor.value = this.scene.texture; this.raysP.u.uSun.value.copy(P.sunUV); this.raysP.u.uTh.value = P.rayTh ?? 1.0;
      this.raysP.render(r, this.rays);
      F.uRaysK.value = P.rays;
    } else F.uRaysK.value = 0;
    F.tColor.value = this.b.texture; F.tBloom.value = this.up[0].texture; F.tRays.value = this.rays.texture;
    F.uSun.value.copy(P.sunUV); F.uSunVis.value = P.sunVis; F.uExp.value = P.exp ?? 1; F.uFlare.value = P.flare ?? 0; F.uLeak.value = P.leak ?? 0;
    F.uFade.value = P.fade ?? 1; F.uTime.value = P.T; F.uTint.value.set(...(P.tint || [1, 1, 1])); F.uSunCol.value.copy(P.sunCol); F.uBloom.value = P.bloom ?? 0.12;
    this.final.render(r, null);
  }
}
