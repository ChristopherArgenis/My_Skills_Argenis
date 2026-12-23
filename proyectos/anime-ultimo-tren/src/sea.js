import * as THREE from 'three';
import { U } from './core.js';
import { UDECL, ATMO, NOISE } from './glsl.js';

// Painted sea: deep blue to turquoise shallows, sky reflection, a sparkling road to the sun, crest strokes, beach foam.
export function makeSea() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...U },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: UDECL + ATMO + NOISE + /* glsl */`
      varying vec3 vW;
      float coastZ(float x){ return -40.0 + 25.0*sin(x/300.0) + 10.0*sin(x/97.0) + 1.5e-4*x*abs(x); }
      void main(){
        vec3 toC = cameraPosition - vW; float dist = length(toC); vec3 V = toC/dist;
        float t = uTime;
        vec2 p = vW.xz;
        float fade = exp(-dist/900.0);
        // waves: two noise layers, normal from finite differences; detail fades with distance
        float e = 0.6 + dist*0.004;
        vec2 q1 = p*vec2(0.035, 0.09) + vec2(t*0.05, t*0.22);
        vec2 q2 = p*vec2(0.11, 0.21) + vec2(-t*0.12, t*0.35);
        float h0 = vn(q1)*1.0 + vn(q2)*0.45;
        float hx = vn(q1 + vec2(e*0.035, 0.0)) + vn(q2 + vec2(e*0.11, 0.0))*0.45;
        float hz = vn(q1 + vec2(0.0, e*0.09)) + vn(q2 + vec2(0.0, e*0.21))*0.45;
        vec3 n = normalize(vec3((h0 - hx)*0.9*(0.25 + 0.75*fade), 1.0, (h0 - hz)*0.9*(0.25 + 0.75*fade)));
        vec3 R = reflect(-V, n); R.y = abs(R.y);
        float fres = 0.04 + 0.96*pow(1.0 - max(dot(n, V), 0.0), 5.0);
        float ds = coastZ(p.x) - p.y;                 // metres out from the beach
        vec3 deep = mix(vec3(0.020, 0.13, 0.30), vec3(0.010, 0.025, 0.07), uDusk);
        vec3 shal = mix(vec3(0.10, 0.52, 0.56), vec3(0.04, 0.10, 0.16), uDusk);
        vec3 water = mix(shal, deep, smoothstep(2.0, 70.0, ds));
        vec3 sky = skyColor(R);
        vec3 c = mix(water, sky, 0.10 + 0.62*fres);
        // glitter road: a broad lobe of sun colour, broken into sparkles that twinkle
        vec3 L = uSunDir;
        float rl = max(dot(R, L), 0.0);
        float lobe = pow(rl, 60.0);
        float wide = pow(rl, 9.0);
        float sp = vn(p*vec2(0.9, 2.6) + vec2(t*0.7, -t*1.3)) * vn(p*vec2(1.7, 4.1) - vec2(t*1.1, t*0.4));
        float spark = smoothstep(0.45, 0.62, sp) * mix(1.0, 0.35, smoothstep(300.0, 4000.0, dist));
        float sunUp = smoothstep(-0.06, 0.02, L.y);
        c += uSunCol * (lobe*0.8 + wide*0.06 + spark*pow(rl, 22.0)*5.0) * sunUp;
        // crest strokes parallel to the shore (painted white lines), near and mid distance
        float cr = vn(vec2(p.x*0.012 + sin(p.y*0.02)*0.6, p.y*0.11 - t*0.25 + vn(p*0.01)*3.0));
        float crest = smoothstep(0.80, 0.86, cr) * (1.0 - smoothstep(80.0, 1400.0, dist));
        c = mix(c, mix(vec3(0.85, 0.92, 1.0), vec3(0.35, 0.32, 0.5), uDusk), crest*0.45);
        // foam: the white edge on the sand and bands washing in
        float band = smoothstep(0.55, 0.75, sin(ds*0.55 - t*1.6 + vn(p*0.08)*4.0)) * exp(-ds/7.0);
        float edge = 1.0 - smoothstep(0.0, 1.6 + 0.8*sin(t*0.9 + p.x*0.05), ds);
        float foam = clamp(band*0.8 + edge, 0.0, 1.0) * step(-1.0, ds);
        c = mix(c, mix(vec3(1.0, 0.98, 0.95), vec3(0.45, 0.42, 0.6), uDusk), foam*0.85);
        c = atmoApply(c, vW, cameraPosition);
        float m = max(c.r, max(c.g, c.b)); c *= min(1.0, 14.0/max(m, 1e-3));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(45000, 96), mat);
  m.rotation.x = -Math.PI / 2;
  m.receiveShadow = false;
  m.frustumCulled = false;
  return m;
}
