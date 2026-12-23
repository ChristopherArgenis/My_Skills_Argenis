// Score and sound, synthesized once with an OfflineAudioContext (skill: "a synthesized score rendered once").
// 60 BPM, 4 s bars, D major, the "royal road" progression (IV–V–iii–vi) that anime themes love. Climax hit at 32 s.
import { LOOP } from './trailer.js';

const SR = 44100;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CH = {
  Dmaj9: { b: 38, t: [57, 61, 64, 66, 69] }, Bm7: { b: 35, t: [54, 57, 59, 62, 66] }, Gmaj7: { b: 43, t: [55, 59, 62, 66, 69] },
  Asus: { b: 45, t: [57, 62, 64, 69, 71] }, A: { b: 45, t: [57, 61, 64, 69, 73] }, Fsm7: { b: 42, t: [54, 57, 61, 64, 69] },
  D: { b: 38, t: [57, 62, 66, 69, 74] }, G: { b: 43, t: [55, 59, 62, 67, 71] },
};
const BARS = ['Dmaj9', 'Bm7', 'Gmaj7', 'Asus', 'Fsm7', 'Bm7', 'Gmaj7', 'A', 'D', 'Bm7', 'G', 'A', 'Dmaj9', 'Dmaj9'];
// melody: [bar, beat, midi, beats]
const MEL = [
  [4, 0, 78, 1], [4, 1, 76, 1], [4, 2, 74, 1], [4, 3, 76, 1],
  [5, 0, 78, 1.5], [5, 1.5, 81, 0.5], [5, 2, 78, 1], [5, 3, 76, 1],
  [6, 0, 74, 1], [6, 1, 76, 1], [6, 2, 78, 1], [6, 3, 71, 1],
  [7, 0, 73, 1], [7, 1, 74, 1], [7, 2, 76, 2],
  [8, 0, 78, 1], [8, 1, 81, 1], [8, 2, 83, 1], [8, 3, 81, 1],
  [9, 0, 78, 2], [9, 2, 76, 1], [9, 3, 74, 1],
  [10, 0, 74, 1], [10, 1, 76, 1], [10, 2, 78, 1], [10, 3, 76, 1],
  [11, 0, 76, 2], [11, 2, 73, 1], [11, 3, 69, 1],
  [12, 0, 74, 4],
];

function noiseBuffer(ctx, sec = 4) {
  const b = ctx.createBuffer(2, SR * sec, SR);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  return b;
}
function impulse(ctx, sec = 2.6) {
  const b = ctx.createBuffer(2, SR * sec, SR);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c);
    for (let i = 0; i < d.length; i++) { const t = i / SR; d[i] = (Math.random() * 2 - 1) * Math.exp(-t * 2.6) * (t < 0.02 ? t / 0.02 : 1); }
  }
  return b;
}

export async function renderScore(onProgress) {
  const ctx = new OfflineAudioContext(2, Math.ceil(SR * LOOP), SR);
  const master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
  const verb = ctx.createConvolver(); verb.buffer = impulse(ctx); const wet = ctx.createGain(); wet.gain.value = 0.55; verb.connect(wet); wet.connect(master);
  const music = ctx.createGain(); music.connect(master); music.connect(verb);
  const amb = ctx.createGain(); amb.connect(master);
  const NB = noiseBuffer(ctx);
  // music bus: swell to the climax, ease off for the night, fade under the end card
  const mg = music.gain;
  mg.setValueAtTime(0.0, 0); mg.linearRampToValueAtTime(0.85, 3); mg.linearRampToValueAtTime(1.0, 28); mg.linearRampToValueAtTime(1.15, 32.2);
  mg.linearRampToValueAtTime(0.9, 37); mg.setValueAtTime(0.9, 48); mg.linearRampToValueAtTime(0.0, LOOP - 0.2);

  const piano = (t, m, v, dur) => {
    const f = mtof(m);
    const g = ctx.createGain(); g.connect(music);
    const pan = ctx.createStereoPanner(); pan.pan.value = (m - 66) / 40; pan.connect(g);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006);
    g.gain.setTargetAtTime(v * 0.35, t + 0.006, 0.35); g.gain.setTargetAtTime(0, t + dur, 0.35);
    (v > 0.15 ? [1, 0.42, 0.22, 0.12] : [1, 0.4, 0.16]).forEach((a, k) => {
      const o = ctx.createOscillator(); o.frequency.value = f * (k + 1) * (1 + 0.0004 * (k + 1) * (k + 1));
      const og = ctx.createGain(); og.gain.setValueAtTime(a, t); og.gain.setTargetAtTime(0, t, 1.6 / (k + 1));
      o.connect(og); og.connect(pan); o.start(t + k * 0.0005); o.stop(t + dur + 2.5);
    });
  };
  const strings = (t, m, v, dur, att = 1.4) => {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1700; lp.Q.value = 0.4;
    const g = ctx.createGain(); lp.connect(g); g.connect(music);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + dur); g.gain.linearRampToValueAtTime(0, t + dur + 1.6);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 4.8; const lg = ctx.createGain(); lg.gain.value = 5; lfo.connect(lg); lfo.start(t); lfo.stop(t + dur + 1.7);
    for (const dt of [-8, 0, 7]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = dt; lg.connect(o.detune);
      o.connect(lp); o.start(t + Math.random() * 0.02); o.stop(t + dur + 1.7);
    }
  };
  const bell = (t, m, v) => {
    const g = ctx.createGain(); g.connect(music);
    g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t, 0.9);
    for (const [r, a] of [[1, 1], [2.76, 0.35], [5.4, 0.15]]) { const o = ctx.createOscillator(); o.frequency.value = mtof(m) * r; const og = ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + 4); }
  };
  const boom = (t, v) => {
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(38, t + 0.6);
    const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t + 0.05, 0.4); o.connect(g); g.connect(music); o.start(t); o.stop(t + 3);
  };
  const noiseHit = (t, v, f0, f1, dur, q = 0.8, bus = music, attack = 0.005) => {
    const s = ctx.createBufferSource(); s.buffer = NB; s.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + attack); g.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(bp); bp.connect(g); g.connect(bus); s.start(t, Math.random() * 3); s.stop(t + dur + 0.1);
  };

  // ---- music ----
  BARS.forEach((name, b) => {
    const c = CH[name], t = b * 4;
    if (b >= 13) return;
    const len = b === 12 ? 6 : 4;
    const sv = b < 4 ? 0.05 : b < 8 ? 0.045 : b < 10 ? 0.06 : 0.045;
    for (const m of c.t.slice(0, 4)) strings(t, m, sv, len - 0.6, b === 0 ? 3 : 1.2);
    if (b >= 4) strings(t, c.b + 12, sv * 1.1, len - 0.6, 0.8);
    if (b >= 4) { piano(t, c.b, 0.16, 3.6); piano(t, c.b + 12, 0.08, 3.6); }
    // arpeggio: eighths from bar 2, sixteenths at the climax
    if (b >= 2) {
      const tones = [...c.t, c.t[1] + 12];
      const pat = [0, 2, 1, 3, 2, 4, 3, 5];
      const n = b >= 8 && b <= 10 ? 16 : 8, step = 4 / n;
      for (let i = 0; i < n; i++) {
        const m = tones[pat[i % 8]] + (b >= 8 && b <= 10 && i % 8 >= 4 ? 12 : 0);
        piano(t + i * step + (i % 2 ? 0.012 : 0), m, (b === 12 ? 0.09 : 0.1) * (i % 4 === 0 ? 1.15 : 0.9), step * 1.6);
        if (b === 12 && i >= 5) break;
      }
    } else if (b === 1) piano(t + 2, c.t[3] + 12, 0.07, 2);
  });
  for (const [b, beat, m, d] of MEL) {
    const t = b * 4 + beat;
    piano(t, m, 0.22, d);
    if (b >= 8 && b <= 9) bell(t, m + 12, 0.05);
    if (b >= 8) strings(t, m, 0.022, d * 0.95, 0.15);
  }
  // climax: reverse swell into a boom with a crash on 32 s, soft pulse through the next bar
  noiseHit(29.0, 0.10, 500, 9000, 3.0, 0.5, music, 2.9);
  boom(32, 0.38); noiseHit(32, 0.09, 9000, 3000, 3.5, 0.4);
  for (let i = 1; i < 8; i++) boom(32 + i, 0.10);
  bell(48, 86, 0.06); bell(48.5, 90, 0.04); bell(49, 93, 0.03);

  // ---- ambience: waves, cicadas by day, crickets at night, wind gust, train ----
  const wav = ctx.createBufferSource(); wav.buffer = NB; wav.loop = true;
  const wlp = ctx.createBiquadFilter(); wlp.type = 'lowpass'; wlp.frequency.value = 650;
  const wg = ctx.createGain(); wav.connect(wlp); wlp.connect(wg); wg.connect(amb); wav.start(0);
  const curve = new Float32Array(600);
  for (let i = 0; i < 600; i++) { const t = i / 599 * LOOP; const s = Math.pow(0.5 + 0.5 * Math.sin(t * 0.9 + Math.sin(t * 0.37) * 2), 2); curve[i] = (0.05 + 0.13 * s) * (t > 50 ? (LOOP - t) / 4 : 1); }
  wg.gain.setValueCurveAtTime(curve, 0, LOOP - 0.05);
  // cicadas: band-passed noise, pulsed
  const cic = ctx.createBufferSource(); cic.buffer = NB; cic.loop = true;
  const cbp = ctx.createBiquadFilter(); cbp.type = 'bandpass'; cbp.frequency.value = 5600; cbp.Q.value = 5;
  const cam = ctx.createGain(); cam.gain.value = 0.5;
  const pulse = ctx.createOscillator(); pulse.frequency.value = 38; const pg = ctx.createGain(); pg.gain.value = 0.5; pulse.connect(pg); pg.connect(cam.gain); pulse.start(0);
  const cg = ctx.createGain(); cic.connect(cbp); cbp.connect(cam); cam.connect(cg); cg.connect(amb); cic.start(0);
  cg.gain.setValueAtTime(0, 0); cg.gain.linearRampToValueAtTime(0.10, 2.5); cg.gain.setValueAtTime(0.10, 14); cg.gain.linearRampToValueAtTime(0.06, 20);
  cg.gain.setValueAtTime(0.06, 28); cg.gain.linearRampToValueAtTime(0.0, 36);
  // crickets: chirps from 34 s
  for (let t = 34.3; t < 52; t += 0.62 + (Math.sin(t * 7) * 0.5 + 0.5) * 0.4) {
    for (let k = 0; k < 3; k++) {
      const o = ctx.createOscillator(); o.frequency.value = 4300 + Math.sin(t) * 120; const g = ctx.createGain();
      const tt = t + k * 0.045; const lv = 0.018 * Math.min(1, (t - 34) / 3) * (t > 50 ? (54 - t) / 4 : 1);
      g.gain.setValueAtTime(0, tt); g.gain.linearRampToValueAtTime(lv, tt + 0.008); g.gain.linearRampToValueAtTime(0, tt + 0.03);
      const p = ctx.createStereoPanner(); p.pan.value = Math.sin(t * 3.3) * 0.7;
      o.connect(g); g.connect(p); p.connect(amb); o.start(tt); o.stop(tt + 0.05);
    }
  }
  // wind gust on the close-up of the hat
  noiseHit(27.6, 0.11, 300, 1400, 4.5, 0.7, amb, 1.6);
  noiseHit(12.0, 0.05, 400, 900, 4.0, 0.7, amb, 1.5);
  // the train: horn, rail joints, the pass-by
  const horn = (t, v) => {
    for (const [m, dt] of [[69, 0], [73, 0]]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(v, t + dt + 0.06); g.gain.setValueAtTime(v, t + dt + 0.75); g.gain.linearRampToValueAtTime(0, t + dt + 1.1);
      o.connect(lp); lp.connect(g); g.connect(amb); g.connect(verb); o.start(t + dt); o.stop(t + dt + 1.2);
    }
  };
  horn(20.6, 0.035);
  const clack = (t, v) => { noiseHit(t, v, 1800, 700, 0.07, 1.2, amb); noiseHit(t + 0.13, v * 0.8, 1600, 600, 0.07, 1.2, amb); };
  for (let t = 20.2, i = 0; t < 28.5; i++) { const near = Math.max(0, 1 - Math.abs(t - 25.3) / 3.5); clack(t, 0.03 + 0.11 * near); t += 0.42 - near * 0.18; }
  noiseHit(24.4, 0.16, 250, 2400, 1.0, 0.6, amb, 0.6); noiseHit(25.2, 0.14, 2400, 220, 1.8, 0.6, amb, 0.05);
  for (let t = 40.3; t < 46; t += 0.55) clack(t, 0.010 * (1 - (t - 40) / 6));

  if (onProgress) onProgress(0.6);
  const buf = await ctx.startRendering();
  // peak-normalise (no compressor, per the skill)
  let pk = 0; for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i])); }
  const k = 0.89 / Math.max(pk, 1e-4); for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] *= k; }
  if (onProgress) onProgress(1);
  return buf;
}
