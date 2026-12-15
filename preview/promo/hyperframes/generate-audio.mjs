#!/usr/bin/env node
/**
 * 100% Original, License-Free Procedural Soundtrack for KubeDojo & Academy (45s, 118 BPM)
 * Modern Cloud-Native Electronic groove in E minor synced to scene transitions.
 */
import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 48000;
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function writeWav(filePath, left, right) {
  const numSamples = left.length;
  const dataSize = numSamples * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);
  let off = 44;
  for (let i = 0; i < numSamples; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 32767), off);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 32767), off + 2);
    off += 4;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, buf);
}

const duration = 45;
const bpm = 118;
const secPerBeat = 60 / bpm;
const secPerBar = secPerBeat * 4;
const secPerSixteenth = secPerBeat / 4;
const totalSamples = Math.ceil(duration * SAMPLE_RATE);
const left = new Float32Array(totalSamples);
const right = new Float32Array(totalSamples);
const rand = mulberry32(88317);

// Driving Em9 -> Cmaj7 -> G6 -> Dsus4 cloud-native tech progression
const chords = [
  [52, 55, 59, 62],
  [48, 52, 55, 59],
  [55, 59, 62, 64],
  [50, 55, 57, 62],
];
const bassRoots = [40, 36, 43, 38];
const arpSteps = [0, 1, 2, 3, 2, 3, 1, 2];
const sceneCuts = [6, 16, 29, 39];

const numBars = Math.ceil(duration / secPerBar);

// Shimmering stereo synth pad
for (let bar = 0; bar < numBars; bar++) {
  const chord = chords[bar % chords.length];
  const b0 = bar * secPerBar;
  const b1 = Math.min(duration, (bar + 1) * secPerBar);
  const s0 = Math.floor(b0 * SAMPLE_RATE);
  const s1 = Math.min(totalSamples, Math.floor(b1 * SAMPLE_RATE));
  for (let i = s0; i < s1; i++) {
    const t = i / SAMPLE_RATE;
    const env = Math.min(1, (t - b0) / 0.2) * Math.min(1, Math.max(0, (b1 - t) / 0.22));
    const duck = 0.68 + 0.32 * Math.min(1, ((t % secPerBeat) / secPerBeat) / 0.35);
    let sl = 0;
    let sr = 0;
    for (const m of chord) {
      const f = midiToFreq(m);
      sl += Math.sin(2 * Math.PI * f * 0.998 * t) * 0.65 + Math.sin(4 * Math.PI * f * 0.998 * t) * 0.25 + Math.sin(6 * Math.PI * f * 0.998 * t) * 0.1;
      sr += Math.sin(2 * Math.PI * f * 1.002 * t) * 0.65 + Math.sin(4 * Math.PI * f * 1.002 * t) * 0.25 + Math.sin(6 * Math.PI * f * 1.002 * t) * 0.1;
    }
    const g = (0.15 / chord.length) * env * duck;
    left[i] += sl * g;
    right[i] += sr * g;
  }
}

// Pulsing 8th-note sub-bass
const numEighths = Math.floor(duration / (secPerBeat / 2));
for (let step = 0; step < numEighths; step++) {
  const st = step * (secPerBeat / 2);
  if (st >= duration - 1.5) break;
  const bar = Math.floor(st / secPerBar);
  const f = midiToFreq(bassRoots[bar % bassRoots.length]);
  const accent = step % 2 === 0 ? 1.0 : 0.62;
  const len = Math.min(secPerBeat * 0.45, duration - st);
  const s0 = Math.floor(st * SAMPLE_RATE);
  const s1 = Math.min(totalSamples, Math.floor((st + len) * SAMPLE_RATE));
  for (let i = s0; i < s1; i++) {
    const lt = i / SAMPLE_RATE - st;
    const env = Math.min(1, lt / 0.008) * Math.exp(-lt * 5.2);
    const v = (Math.sin(2 * Math.PI * f * lt) * 0.78 + Math.sin(4 * Math.PI * f * lt) * 0.22) * env * accent * 0.24;
    left[i] += v;
    right[i] += v;
  }
}

// Crisp crystalline synth arp on 8th-note syncopation
for (let step = 0; step < numEighths; step++) {
  const st = step * (secPerBeat / 2);
  if (st < secPerBeat || st >= duration - 1.8) continue;
  const bar = Math.floor(st / secPerBar);
  const chord = chords[bar % chords.length];
  const f = midiToFreq(chord[arpSteps[step % arpSteps.length]] + 12);
  const len = Math.min(0.35, duration - st);
  const s0 = Math.floor(st * SAMPLE_RATE);
  const s1 = Math.min(totalSamples, Math.floor((st + len) * SAMPLE_RATE));
  const pan = step % 2 === 0 ? 0.3 : 0.7;
  const gL = Math.cos(pan * Math.PI * 0.5);
  const gR = Math.sin(pan * Math.PI * 0.5);
  for (let i = s0; i < s1; i++) {
    const lt = i / SAMPLE_RATE - st;
    const env = Math.min(1, lt / 0.004) * Math.exp(-lt * 8.5);
    const fm = Math.sin(2 * Math.PI * f * 2 * lt) * Math.exp(-lt * 18) * 0.55;
    const v = Math.sin(2 * Math.PI * f * lt + fm) * env * 0.14;
    left[i] += v * gL;
    right[i] += v * gR;
  }
}

// Tight electronic kick, crisp clap, 16th hi-hats
const numBeats = Math.floor(duration / secPerBeat);
for (let beat = 0; beat < numBeats; beat++) {
  const st = beat * secPerBeat;
  if (st >= duration - 1.6) break;
  const ks0 = Math.floor(st * SAMPLE_RATE);
  const ks1 = Math.min(totalSamples, Math.floor((st + 0.14) * SAMPLE_RATE));
  let phase = 0;
  for (let i = ks0; i < ks1; i++) {
    const lt = i / SAMPLE_RATE - st;
    phase += (2 * Math.PI * (45 + 110 * Math.exp(-lt * 36))) / SAMPLE_RATE;
    const v = Math.sin(phase) * Math.min(1, lt / 0.003) * Math.exp(-lt * 18) * 0.42;
    left[i] += v;
    right[i] += v;
  }
  if (beat % 2 === 1 && beat >= 2) {
    const ss0 = Math.floor(st * SAMPLE_RATE);
    const ss1 = Math.min(totalSamples, Math.floor((st + 0.11) * SAMPLE_RATE));
    let lp = 0;
    for (let i = ss0; i < ss1; i++) {
      const lt = i / SAMPLE_RATE - st;
      lp = lp * 0.52 + (rand() * 2 - 1) * 0.48;
      const body = Math.sin(2 * Math.PI * 200 * lt) * Math.exp(-lt * 42) * 0.4;
      const v = (lp * 0.6 + body) * Math.exp(-lt * 26) * 0.18;
      left[i] += v;
      right[i] += v;
    }
  }
  for (let s = 0; s < 4; s++) {
    const ht = st + s * secPerSixteenth;
    if (ht >= duration - 1.6 || s === 0) continue;
    const hs0 = Math.floor(ht * SAMPLE_RATE);
    const hs1 = Math.min(totalSamples, Math.floor((ht + 0.04) * SAMPLE_RATE));
    let prev = 0;
    const acc = s === 2 ? 0.075 : 0.032;
    for (let i = hs0; i < hs1; i++) {
      const lt = i / SAMPLE_RATE - ht;
      const n = rand() * 2 - 1;
      const hp = n - prev * 0.85;
      prev = n;
      const v = hp * Math.exp(-lt * 72) * acc;
      left[i] += v * 0.92;
      right[i] += v * 1.08;
    }
  }
}

// Scene transition swells
for (const cut of sceneCuts) {
  const s0 = Math.floor(Math.max(0, cut - 0.35) * SAMPLE_RATE);
  const s1 = Math.min(totalSamples, Math.floor(Math.min(duration, cut + 0.25) * SAMPLE_RATE));
  let lp = 0;
  for (let i = s0; i < s1; i++) {
    const dist = Math.abs(i / SAMPLE_RATE - cut);
    lp = lp * 0.82 + (rand() * 2 - 1) * 0.18;
    const v = lp * Math.exp(-dist * 9) * 0.14;
    left[i] += v * 0.85;
    right[i] += v * 1.15;
  }
}

const dL = Math.floor(secPerBeat * 0.75 * SAMPLE_RATE);
const dR = Math.floor(secPerBeat * 0.5 * SAMPLE_RATE);
for (let i = Math.max(dL, dR); i < totalSamples; i++) {
  left[i] += right[i - dL] * 0.15;
  right[i] += left[i - dR] * 0.15;
}

const fadeIn = Math.floor(0.25 * SAMPLE_RATE);
const fadeOut = Math.floor(2.0 * SAMPLE_RATE);
for (let i = 0; i < totalSamples; i++) {
  let g = 1.0;
  if (i < fadeIn) g = i / fadeIn;
  else if (i > totalSamples - fadeOut) g = Math.max(0, (totalSamples - i) / fadeOut);
  left[i] = Math.tanh(left[i] * g * 1.15) * 0.88;
  right[i] = Math.tanh(right[i] * g * 1.15) * 0.88;
}

const out = process.argv[2] || 'assets/soundtrack.wav';
writeWav(out, left, right);
console.log(`Generated original KubeDojo soundtrack: ${out}`);
