import * as THREE from 'three';
import { U, installAtmosphere, lerp, smooth, trackZ } from './core.js';
import { makeSky, makeClouds, MET_N } from './sky.js';
import { makeTerrain, makeTrees, makeGrass, makeRailway, makePoles, makeSunflowers } from './land.js';
import { makeStation, makeGirl, makeTrain } from './props.js';
import { makeSea } from './sea.js';
import { makeBirds, makeMotes } from './life.js';
import { Post } from './post.js';
import { SHOTS, FILM, LOOP, shotAt, sunColor, SUN_AZ } from './trailer.js';
import { renderScore } from './music.js';

installAtmosphere();
const Q = new URLSearchParams(location.search);
const STEP = Q.has('step');
const $ = (id) => document.getElementById(id);

// ---------------- renderer, scene ----------------
const canvas = $('view');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: STEP });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.autoClear = false;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0, 1, 2);   // switches on USE_FOG; the chunk itself is our atmosphere
const camera = new THREE.PerspectiveCamera(40, 21 / 9, 0.5, 80000);

const sun = new THREE.DirectionalLight(0xffffff, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 900 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const hemi = new THREE.HemisphereLight(0x8899ff, 0x665566, 1.0);
scene.add(hemi);

const sky = makeSky(); scene.add(sky.mesh);
scene.add(makeClouds());
scene.add(makeSea());
scene.add(makeTerrain(), makeTrees(), makeGrass(), makeRailway(), makePoles(), makeSunflowers());
const station = makeStation(); scene.add(station.group);
const girl = makeGirl(); girl.position.set(2, 11.0, 8.6); girl.rotation.y = 0.3; scene.add(girl);
const train = makeTrain(); scene.add(train.group);
const birds = makeBirds(); scene.add(birds.mesh);
const motes = makeMotes(); scene.add(motes.points);
const post = new Post(renderer);

// ---------------- layout: 21:9 picture inside a 16:9 stage ----------------
let W = 2, H = 2, capK = 1;
function layout() {
  const vw = innerWidth, vh = innerHeight;
  let sw = vw, sh = vw * 9 / 16; if (sh > vh) { sh = vh; sw = vh * 16 / 9; }
  if (vw < vh) { sw = vw; sh = vh; }        // portrait phone: use the whole screen
  const st = $('stage'); st.style.width = sw + 'px'; st.style.height = sh + 'px';
  let fw = sw, fh = sw * 9 / 21; if (fh > sh) { fh = sh; fw = sh * 21 / 9; }
  const fr = $('frame'); fr.style.width = fw + 'px'; fr.style.height = fh + 'px';
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let pw = fw * dpr, ph = fh * dpr;
  const cap = (Q.has('px') ? +Q.get('px') * 1e6 : 2.2e6) * capK;
  if (pw * ph > cap) { const k = Math.sqrt(cap / (pw * ph)); pw *= k; ph *= k; }
  W = Math.round(pw); H = Math.round(ph);
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  canvas.style.width = fw + 'px'; canvas.style.height = fh + 'px';
  post.setSize(W, H);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  motes.mat.uniforms.uPx.value = H / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
addEventListener('resize', layout);
layout();

// ---------------- the world at trailer time T ----------------
const tmpV = new THREE.Vector3(), sunDir = new THREE.Vector3();
const hand = (T, k) => new THREE.Vector3(Math.sin(T * 0.71) * 0.6 + Math.sin(T * 1.93 + 1) * 0.3 + Math.sin(T * 13.1) * 0.03, Math.sin(T * 0.53 + 2) * 0.5 + Math.sin(T * 2.21) * 0.25, Math.sin(T * 0.37 + 4) * 0.4).multiplyScalar(0.05 * k);
let lastShot = -1;
function setWorld(T) {
  const tt = Math.min(T, FILM - 1e-3);
  const [s, si, u] = shotAt(tt);
  U.uTime.value = T;
  // time of day
  const el = lerp(s.sunEl[0], s.sunEl[1], u), dusk = lerp(s.dusk[0], s.dusk[1], u);
  const er = THREE.MathUtils.degToRad(el);
  sunDir.set(Math.sin(SUN_AZ) * Math.cos(er), Math.sin(er), -Math.cos(SUN_AZ) * Math.cos(er));
  U.uSunDir.value.copy(sunDir);
  const sc = sunColor(el); U.uSunCol.value.copy(sc);
  U.uDusk.value = dusk;
  U.uWind.value = s.wind ?? 1;
  U.uHaze.value = s.haze ?? 1;
  sky.uni.uMoon.value.set(Math.sin(SUN_AZ + 0.42), Math.sin(0.30), -Math.cos(SUN_AZ + 0.42)).normalize();
  // lights
  const up = smooth(-3, 1, el);
  sun.color.setRGB(sc.x, sc.y, sc.z); sun.intensity = 2.5 * up;
  const skyC = new THREE.Color(0.42, 0.52, 1.0).lerp(new THREE.Color(0.10, 0.10, 0.30), dusk);
  const grC = new THREE.Color(0.48, 0.38, 0.45).lerp(new THREE.Color(0.10, 0.06, 0.12), dusk);
  hemi.color.copy(skyC); hemi.groundColor.copy(grC); hemi.intensity = lerp(1.15, 0.9, dusk);
  const night = smooth(0.35, 0.85, dusk);
  station.lamp.intensity = 14 * night; station.vmLight.intensity = 5 * night;
  // camera
  const c = s.cam(u);
  const hk = s.hand ?? 0.5;
  camera.position.copy(c.p).add(hand(T, hk));
  camera.up.set(0, 1, 0);
  camera.lookAt(c.l.clone().add(hand(T + 7.3, hk * 0.42 * c.p.distanceTo(c.l) * 0.02)));
  camera.rotateZ(Math.sin(T * 0.43) * 0.0035 * hk);
  const fov = lerp(s.fov[0], s.fov[1], u);
  const fb = s.dof && s.dof[0] > 0 ? 1 - 0.12 / s.dof[1] : 1;   // focus breathing
  camera.fov = fov * fb; camera.updateProjectionMatrix();
  // shadows follow what the camera looks at near the station
  const focus = new THREE.Vector3(camera.position.x, 10, camera.position.z).lerp(new THREE.Vector3(0, 10, 8), 0.5);
  if (camera.position.distanceTo(focus) > 200) focus.set(0, 10, 8);
  sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sunDir, 400);
  // train
  if (s.train) { const [x, d] = s.train(u); train.group.visible = true; train.place(x, d); train.light.intensity = 40 * night; }
  else train.group.visible = false;
  train.group.traverse((o) => { if (o.material && o.material.userData.shader && o.material.userData.shader.uniforms.uGlowK) o.material.userData.shader.uniforms.uGlowK.value = 1; });
  birds.update(T); birds.mesh.visible = dusk < 0.5;
  motes.mat.uniforms.uLeaves.value = s.leaves ?? 0;
  // shooting stars, in shot-local seconds
  const M = sky.uni.uMet.value;
  for (let i = 0; i < MET_N; i++) {
    const m = s.meteors && s.meteors[i];
    if (m) M[i].set(SUN_AZ + Math.PI * 0 + m[1], m[2], s.t0 + m[0], m[3] + Math.PI); else M[i].set(0, 0, -99, 0);
  }
  if (si !== lastShot) lastShot = si;
  // post parameters for this frame
  tmpV.copy(camera.position).addScaledVector(sunDir, 20000).project(camera);
  const onScreen = tmpV.z < 1 && Math.abs(tmpV.x) < 1.15 && Math.abs(tmpV.y) < 1.2 ? 1 : 0;
  const fadeIn = s === SHOTS[0] ? smooth(0, 1.6, T) : 1;
  const fadeOut = s.fadeOut ? 1 - smooth(s.fadeOut[0], s.fadeOut[1], (T - s.t0)) : 1;
  return {
    T, dof: s.dof, exp: s.exp * (+(Q.get('exp') || 1)), rays: lerp(s.rays[0], s.rays[1], u), rayTh: s.rayTh, flare: s.flare, leak: s.leak, tint: s.tint, ink: s.ink,
    sunUV: new THREE.Vector2(tmpV.x * 0.5 + 0.5, tmpV.y * 0.5 + 0.5), sunOn: onScreen && el > -1, sunVis: onScreen * smooth(-0.6, 0.8, el),
    sunCol: sc, fade: T >= FILM ? 0 : fadeIn * fadeOut,
  };
}

// ---------------- clock: the audio clock is the master clock when sound is on ----------------
let audio = null, src = null, startAt = 0, offset = 5.5, playing = false, wall0 = performance.now(), T = 0, sound = false;
function now() {
  if (playing && sound && audio) return ((audio.currentTime - (audio.outputLatency || 0) - startAt + offset) % LOOP + LOOP) % LOOP;
  if (playing) return (offset + (performance.now() - wall0) / 1000) % LOOP;
  return offset;
}
function startSource(at) {
  if (!audio || !scoreBuf || !sound) return;
  if (src) { try { src.stop(); } catch (e) { } }
  src = audio.createBufferSource(); src.buffer = scoreBuf; src.loop = true; src.connect(audio.destination);
  startAt = audio.currentTime + 0.05; offset = at;
  src.start(startAt, at);
}
function seek(t) {
  t = ((t % LOOP) + LOOP) % LOOP;
  offset = t; wall0 = performance.now();
  if (playing && sound) startSource(t);
}
function setPlaying(p) {
  const t = now(); playing = p; offset = t; wall0 = performance.now();
  if (p && sound) startSource(t); else if (src) { try { src.stop(); } catch (e) { } src = null; }
  $('bPlay').textContent = p ? 'Pausa' : 'Reproducir';
}

// ---------------- end card ----------------
function endcard(T) {
  const e = $('endcard'), k = T - FILM;
  if (k < 0) { e.style.visibility = 'hidden'; return; }
  e.style.visibility = 'visible';
  const a = (t0, d) => smooth(t0, t0 + d, k) * (1 - smooth(ENDF - 1.2, ENDF - 0.2, k));
  e.querySelector('.t').style.opacity = a(0.3, 1.8);
  e.querySelector('.jp').style.opacity = a(1.4, 1.4);
  e.querySelector('.by').style.opacity = a(2.6, 1.2);
  e.querySelector('.tech').style.opacity = a(3.4, 1.2);
}
const ENDF = LOOP - FILM;

// ---------------- frame ----------------
let shotTicks = false;
function frame() {
  T = now();
  const P = setWorld(T);
  post.render(scene, camera, P);
  endcard(T);
  $('prog').style.transform = `scaleX(${T / LOOP})`;
  const [s] = shotAt(Math.min(T, FILM - 1e-3));
  if (!shotTicks) { $('ticks').innerHTML = SHOTS.map((x) => `<i style="left:${(x.t0 / LOOP * 100).toFixed(2)}%"></i>`).join('') + `<i style="left:${(FILM / LOOP * 100).toFixed(2)}%"></i>`; shotTicks = true; }
}
// adaptive resolution: if frames are slow, lower the pixel budget (applied at the next cut)
let fAcc = 0, fN = 0, fLast = performance.now(), pendingCap = false, cutShot = -1;
function adapt() {
  const t = performance.now(), dt = t - fLast; fLast = t;
  if (dt < 250) { fAcc += dt; fN++; }
  if (fN >= 90) { const avg = fAcc / fN; fAcc = 0; fN = 0; if (avg > 36 && capK > 0.3) { capK *= 0.75; pendingCap = true; } }
  const [, si] = shotAt(Math.min(T, FILM - 1e-3));
  if (pendingCap && si !== cutShot) { pendingCap = false; layout(); }
  cutShot = si;
}
function loop() { frame(); adapt(); requestAnimationFrame(loop); }

// ---------------- UI ----------------
let scoreBuf = null, wantSound = false;
async function prepareScore() {
  $('load').textContent = 'Cargando la música…';
  try {
    // the score ships pre-rendered (audio/score.mp3); synthesize it here only if that file cannot be read
    const r = await fetch('audio/score.mp3'); if (!r.ok) throw new Error(r.status);
    scoreBuf = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(await r.arrayBuffer());
  } catch (e) { try { scoreBuf = await renderScore(); } catch (e2) { console.warn(e2); } }
  $('load').textContent = '';
  if (wantSound && audio) { sound = true; $('bSound').textContent = 'Sonido: sí'; if (playing) startSource(now()); }
}
$('bStart').addEventListener('click', async () => {
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); await Promise.race([audio.resume(), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { audio = null; }
  wantSound = true; sound = !!(audio && scoreBuf);
  $('start').hidden = true; $('bSound').textContent = sound ? 'Sonido: sí' : (audio ? 'Sonido: cargando…' : 'Sonido: no');
  offset = 0; setPlaying(true);
});
$('bSilent').addEventListener('click', () => { sound = false; $('start').hidden = true; $('bSound').textContent = 'Sonido: no'; offset = 0; setPlaying(true); });
$('bPlay').addEventListener('click', () => setPlaying(!playing));
$('bSound').addEventListener('click', async () => {
  const t = now();
  if (!audio) { try { audio = new AudioContext(); await audio.resume(); } catch (e) { return; } }
  wantSound = !sound; sound = wantSound && !!scoreBuf; $('bSound').textContent = sound ? 'Sonido: sí' : (wantSound ? 'Sonido: cargando…' : 'Sonido: no');
  offset = t; wall0 = performance.now();
  if (sound && playing) startSource(t); else if (src) { try { src.stop(); } catch (e) { } src = null; }
});
$('bFull').addEventListener('click', () => { const s = $('stage'); try { if (document.fullscreenElement) document.exitFullscreen(); else s.requestFullscreen(); } catch (e) { } });
const seekEl = $('seek');
function seekFrom(e) { const r = seekEl.getBoundingClientRect(); seek(Math.min(0.999, Math.max(0, (e.clientX - r.left) / r.width)) * LOOP); }
seekEl.addEventListener('pointerdown', (e) => { seekEl.setPointerCapture(e.pointerId); seekEl.classList.add('drag'); seekFrom(e); });
seekEl.addEventListener('pointermove', (e) => { if (seekEl.classList.contains('drag')) seekFrom(e); });
seekEl.addEventListener('pointerup', () => seekEl.classList.remove('drag'));
let idle; const st = $('stage');
st.addEventListener('pointermove', () => { $('bar').classList.add('on'); clearTimeout(idle); idle = setTimeout(() => $('bar').classList.remove('on'), 2200); });
addEventListener('keydown', (e) => {
  if (e.code === 'Space') { e.preventDefault(); if (!$('start').hidden) return; setPlaying(!playing); }
  if (e.code === 'ArrowRight') seek(now() + 4); if (e.code === 'ArrowLeft') seek(now() - 4);
});

// ---------------- test hooks (skill §7: headless stills by trailer time) ----------------
window.__seek = (t) => { offset = t; playing = false; };
window.__step = () => frame();
window.__cam = null;

try {
  frame();
  if (STEP) { window.__shotReady = true; console.log('tris', renderer.info.render.triangles, 'calls', renderer.info.render.calls); }
  else { prepareScore(); loop(); }
} catch (e) { window.__shotError = String(e && e.stack || e); throw e; }
