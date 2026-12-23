// Shared GLSL: one sky model used by the sky dome, the haze on every material, the sea and the clouds.

export const UDECL = /* glsl */`
#ifndef ATMO_U
#define ATMO_U
uniform vec3 uSunDir; uniform vec3 uSunCol; uniform float uDusk; uniform float uTime; uniform float uWind; uniform float uHaze;
#endif
`;

// Painted anime sky: deep blue zenith, a warm band toward the sun, lavender away from it; at dusk a magenta belt.
export const SKY = /* glsl */`
#ifndef SKY_FN
#define SKY_FN
vec3 skyColor(vec3 d){
  float el = max(d.y, 0.0);
  vec2 hz = normalize(d.xz + 1e-5), sz = normalize(uSunDir.xz + 1e-5);
  float sa = dot(hz, sz)*0.5 + 0.5;
  float cs = dot(d, uSunDir);
  vec3 zenG = vec3(0.02, 0.15, 0.70), zenD = vec3(0.012, 0.022, 0.075);
  vec3 horAwayG = vec3(0.30, 0.54, 0.95), horSunG = vec3(1.0, 0.62, 0.40);
  vec3 horAwayD = vec3(0.16, 0.13, 0.30), horSunD = vec3(1.05, 0.36, 0.26);
  vec3 zen = mix(zenG, zenD, uDusk);
  vec3 hor = mix(mix(horAwayG, horSunG, pow(sa, 7.0)), mix(horAwayD, horSunD, pow(sa, 4.0)), uDusk);
  float h = pow(el, mix(0.36, 0.33, uDusk));
  vec3 c = mix(hor, zen, smoothstep(0.0, 1.0, h));
  // the pink "belt" above the warm horizon at dusk
  c += vec3(0.55, 0.16, 0.35) * uDusk * exp(-el*9.0) * (0.35 + 0.65*sa) * smoothstep(0.0, 0.02, el + 0.01);
  // glow round the sun (two lobes), dimmed once the sun has set
  float up = smoothstep(-0.12, 0.02, uSunDir.y);
  c += uSunCol * (0.45*pow(max(cs, 0.0), 12.0) + 0.16*pow(max(cs, 0.0), 3.0)*(1.0 - h)) * up;
  return c;
}
#endif
`;

// Haze on every surface: amount from distance and height, colour from the same sky at the horizon.
export const ATMO = SKY + /* glsl */`
vec3 atmoApply(vec3 col, vec3 pW, vec3 camW){
  vec3 v = pW - camW; float d = length(v);
  vec3 dir = v / max(d, 1e-3);
  float hAvg = max(0.5*(pW.y + camW.y), 0.0);
  float dens = 0.45e-4 * uHaze * exp(-hAvg/900.0) + 0.06e-4;
  float f = 1.0 - exp(-d * dens);
  vec3 hz = skyColor(normalize(vec3(dir.x, max(dir.y, 0.0)*0.6 + 0.015, dir.z)));
  return mix(col, hz, f);
}
`;

// Small hash/noise for fragment shaders
export const NOISE = /* glsl */`
#ifndef NOISE_FN
#define NOISE_FN
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f);
  return mix(mix(h21(i), h21(i + vec2(1,0)), f.x), mix(h21(i + vec2(0,1)), h21(i + vec2(1,1)), f.x), f.y); }
float fbm2(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
#endif
`;
