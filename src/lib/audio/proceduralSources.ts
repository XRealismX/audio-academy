import type {
  AudioBufferLike,
  AudioBufferSourceNodeLike,
  AudioContextLike,
  AudioNodeLike,
  BiquadFilterNodeLike,
  GainNodeLike,
  OscillatorNodeLike,
} from './audioContext';

export type ProceduralSourceKind =
  | 'bass-vocal-mix'
  | 'dynamic-vocal'
  | 'dry-vocal'
  | 'rhythmic-groove'
  | 'mono-guitar'
  | 'thin-synth-bass'
  | 'drum-fill'
  | 'noisy-guitar'
  | 'master-mix';

export type ReverbPreset = 'small-room' | 'plate' | 'hall' | 'church';

export const RHYTHMIC_GROOVE_BPM = 120;
export const DETUNED_MELODY_BPM = 100;

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

function clampSample(sample: number): number {
  if (!Number.isFinite(sample)) {
    return 0;
  }
  return Math.max(-0.95, Math.min(0.95, sample));
}

function formantTone(t: number, freq: number): number {
  const vibrato = 1 + 0.008 * Math.sin(2 * Math.PI * 5.2 * t);
  const f = freq * vibrato;
  const f1 = Math.sin(2 * Math.PI * f * t);
  const f2 = 0.42 * Math.sin(2 * Math.PI * f * 2 * t + 0.3);
  const f3 = 0.24 * Math.sin(2 * Math.PI * f * 3 * t + 0.9);
  const f4 = 0.1 * Math.sin(2 * Math.PI * f * 4 * t + 0.5);
  return (f1 + f2 + f3 + f4) * 0.52;
}

function pluckedString(localT: number, freq: number, decay: number): number {
  if (localT < 0) return 0;
  const env = Math.exp(-localT * decay) * Math.min(1, localT / 0.004);
  const body =
    Math.sin(2 * Math.PI * freq * localT) +
    0.5 * Math.sin(2 * Math.PI * freq * 2 * localT) * Math.exp(-localT * 2.5) +
    0.25 * Math.sin(2 * Math.PI * freq * 3 * localT) * Math.exp(-localT * 5);
  return env * body * 0.52;
}

function drumHit(localT: number, startFreq: number, endFreq: number, decay: number, noiseAmt: number, noiseVal: number): number {
  if (localT < 0) return 0;
  const env = Math.exp(-localT * decay);
  const sweep = endFreq + (startFreq - endFreq) * Math.exp(-localT * 28);
  const tone = Math.sin(2 * Math.PI * sweep * localT);
  return env * (tone * (1 - noiseAmt) + noiseVal * noiseAmt);
}

const SOURCE_DURATIONS: Record<ProceduralSourceKind, number> = {
  'bass-vocal-mix': 8.0,
  'dynamic-vocal': 8.0,
  'dry-vocal': 8.0,
  'rhythmic-groove': 8.0,
  'mono-guitar': 8.0,
  'thin-synth-bass': 8.0,
  'drum-fill': 8.0,
  'noisy-guitar': 8.0,
  'master-mix': 8.0,
};

export function createProceduralBuffer(
  ctx: AudioContextLike,
  kind: ProceduralSourceKind,
): AudioBufferLike {
  const sampleRate = Math.max(8000, ctx.sampleRate || 44100);
  const duration = SOURCE_DURATIONS[kind];
  const length = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  const rng = createSeededRng(kind.length * 7919 + 42);
  const fadeSamples = Math.min(Math.floor(sampleRate * 0.005), Math.floor(length / 4));

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const noise = rng() * 2 - 1;
    let sample = 0;

    switch (kind) {
      case 'bass-vocal-mix': {
        // 4-bar warm bassline (100–250 Hz low-mid energy) under an expressive vocal melody
        const bar = Math.floor(t / 2.0) % 4;
        const beatInBar = t % 2.0;
        const bassRoots = [82.41, 65.41, 73.42, 98.0];
        const bassFreq = bassRoots[bar];
        const bassEnv = 0.72 + 0.28 * Math.exp(-(beatInBar % 0.5) * 6);
        const bass =
          (0.45 * Math.sin(2 * Math.PI * bassFreq * t) +
            0.28 * Math.sin(2 * Math.PI * bassFreq * 2 * t) +
            0.14 * Math.sin(2 * Math.PI * bassFreq * 3 * t)) *
          bassEnv;
        const vocalNotes = [329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66, 329.63];
        const vStep = Math.floor(t / 1.0) % vocalNotes.length;
        const vLocal = t % 1.0;
        const vEnv = Math.sin(Math.PI * Math.min(1, vLocal / 0.92)) * (vLocal < 0.92 ? 1 : 0.12);
        sample = bass * 0.62 + formantTone(t, vocalNotes[vStep]) * 0.4 * vEnv;
        break;
      }
      case 'dynamic-vocal': {
        // Bars 1–2 soft/intimate (~0.16), bars 3–4 louder/belted (~0.9) for compression GR contrast
        const bar = Math.floor(t / 2.0) % 4;
        const loud = bar >= 2;
        const notes = [261.63, 293.66, 329.63, 293.66, 392.0, 440.0, 493.88, 392.0];
        const step = Math.floor(t / 1.0) % notes.length;
        const localT = t % 1.0;
        const phraseEnv = Math.sin(Math.PI * Math.min(1, localT / 0.9)) * (localT < 0.9 ? 1 : 0.18);
        const level = loud ? 0.88 : 0.18;
        sample = formantTone(t, notes[step]) * level * phraseEnv + noise * 0.008;
        break;
      }
      case 'dry-vocal': {
        // 4-bar articulated dry sung melody with short natural breaths between phrases
        const notes = [
          261.63, 329.63, 392.0, 349.23, 329.63, 293.66, 261.63, 293.66,
          329.63, 392.0, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63,
        ];
        const step = Math.floor(t / 0.5) % notes.length;
        const localT = t % 0.5;
        const env = localT < 0.42 ? Math.sin(Math.PI * (localT / 0.42)) : 0.04;
        sample = formantTone(t, notes[step]) * env * 0.78;
        break;
      }
      case 'rhythmic-groove': {
        // Exact 120 BPM (0.5 s beat) 4-bar syncopated pluck + light kit with pockets for 250 ms echoes
        const beatIndex = Math.floor(t / 0.5) % 16;
        const beatT = t % 0.5;
        const chordNotes = [
          220.0, 261.63, 329.63, 261.63, 196.0, 246.94, 293.66, 246.94,
          174.61, 220.0, 261.63, 220.0, 196.0, 246.94, 329.63, 293.66,
        ];
        const pluck = pluckedString(beatT, chordNotes[beatIndex], 9.5) * 0.72;
        const kick = beatIndex % 2 === 0 ? drumHit(beatT, 130, 50, 14, 0.08, noise) * 0.42 : 0;
        const hat = drumHit(beatT % 0.25, 340, 180, 38, 0.92, noise) * 0.14;
        sample = pluck + kick + hat;
        break;
      }
      case 'mono-guitar': {
        // 4-bar clean electric-guitar-style arpeggio progression (G - Em - C - D)
        const progressions: readonly (readonly number[])[] = [
          [196.0, 246.94, 293.66, 392.0],
          [164.81, 196.0, 246.94, 329.63],
          [130.81, 196.0, 261.63, 329.63],
          [146.83, 220.0, 293.66, 369.99],
        ];
        const bar = Math.floor(t / 2.0) % 4;
        const barT = t % 2.0;
        const step = Math.floor(barT / 0.25) % 8;
        const chord = progressions[bar];
        const note = chord[step % chord.length];
        const localT = barT % 0.25;
        const sustain = pluckedString(barT % 1.0, chord[0], 2.2) * 0.35;
        const arp = pluckedString(localT, note, 4.4) * 0.62;
        sample = arp + sustain;
        break;
      }
      case 'thin-synth-bass': {
        // 4-bar fundamental-heavy synth bassline (D - F - G - A) ideal for harmonic saturation
        const pattern = [
          73.42, 73.42, 87.31, 73.42, 87.31, 87.31, 98.0, 87.31,
          98.0, 98.0, 110.0, 98.0, 110.0, 98.0, 87.31, 73.42,
        ];
        const step = Math.floor(t / 0.5) % pattern.length;
        const localT = t % 0.5;
        const f = pattern[step];
        const env = Math.exp(-localT * 3.8) * Math.min(1, localT / 0.006);
        sample = (Math.sin(2 * Math.PI * f * t) + 0.14 * Math.sin(4 * Math.PI * f * t)) * env * 0.78;
        break;
      }
      case 'drum-fill': {
        // 4-bar full acoustic kit groove building into a tom/snare/crash fill in bar 4
        const step = Math.floor(t / 0.25) % 32;
        const localT = t % 0.25;
        if (step >= 24) {
          // Bar 4 fill: high/mid/low toms + snare roll + crash accent
          const fillFreqs = [220, 210, 185, 165, 145, 130, 110, 98];
          const f = fillFreqs[step - 24];
          const tom = drumHit(localT, f * 1.45, f * 0.72, 11, 0.28, noise) * 0.75;
          const snare = step % 2 === 1 ? drumHit(localT, 240, 130, 16, 0.7, noise) * 0.45 : 0;
          const crash = step === 28 ? drumHit(t - 7.0, 520, 200, 3.2, 0.88, noise) * 0.55 : 0;
          sample = tom + snare + crash;
        } else {
          const isKick = step % 4 === 0 || (step % 8 === 6);
          const isSnare = step % 4 === 2;
          const kick = isKick ? drumHit(localT, 145, 50, 10, 0.08, noise) * 0.8 : 0;
          const snare = isSnare ? drumHit(localT, 230, 125, 15, 0.68, noise) * 0.72 : 0;
          const hat = drumHit(localT % 0.125, 360, 210, 34, 0.92, noise) * 0.24;
          sample = kick + snare + hat;
        }
        break;
      }
      case 'noisy-guitar': {
        // 4 clean electric-guitar chords separated by pauses with steady 60/120 Hz amp hum (~-30 dBFS RMS)
        const hum =
          0.036 * Math.sin(2 * Math.PI * 60 * t) +
          0.02 * Math.sin(2 * Math.PI * 120 * t) +
          0.012 * noise;
        const chords: readonly { start: number; end: number; freqs: readonly number[] }[] = [
          { start: 0.0, end: 1.05, freqs: [164.81, 246.94, 329.63] },
          { start: 2.0, end: 3.05, freqs: [196.0, 293.66, 392.0] },
          { start: 4.0, end: 5.05, freqs: [146.83, 220.0, 293.66] },
          { start: 6.0, end: 7.05, freqs: [130.81, 196.0, 261.63] },
        ];
        let chord = 0;
        for (const c of chords) {
          if (t >= c.start && t < c.end) {
            const lt = t - c.start;
            chord =
              (pluckedString(lt, c.freqs[0], 2.8) +
                pluckedString(lt, c.freqs[1], 3.1) +
                pluckedString(lt, c.freqs[2], 3.4)) *
              0.62;
            break;
          }
        }
        sample = chord + hum;
        break;
      }
      case 'master-mix': {
        // 4-bar full mix (bass + drums + chord pad + accented crash peaks for brick-wall limiting)
        const bar = Math.floor(t / 2.0) % 4;
        const beatT = t % 0.5;
        const step = Math.floor(t / 0.5) % 16;
        const bassNotes = [65.41, 82.41, 73.42, 98.0];
        const bass = 0.28 * Math.sin(2 * Math.PI * bassNotes[bar] * t) * Math.exp(-beatT * 3.5);
        const kick = step % 2 === 0 ? drumHit(beatT, 135, 48, 12, 0.1, noise) * 0.42 : 0;
        const snare = step % 4 === 2 ? drumHit(beatT, 220, 120, 15, 0.68, noise) * 0.36 : 0;
        const crash =
          step === 0 || step === 8
            ? drumHit(t % 4.0, 480, 175, 3.6, 0.78, noise) * 0.65
            : 0;
        const pad =
          (0.11 * formantTone(t, 261.63) + 0.09 * formantTone(t, 329.63) + 0.08 * formantTone(t, 392.0)) *
          0.9;
        sample = bass + kick + snare + crash + pad;
        break;
      }
    }

    let edgeGain = 1;
    if (fadeSamples > 0) {
      if (i < fadeSamples) {
        edgeGain = 0.5 - 0.5 * Math.cos((Math.PI * i) / fadeSamples);
      } else if (i >= length - fadeSamples) {
        const dist = length - 1 - i;
        edgeGain = 0.5 - 0.5 * Math.cos((Math.PI * dist) / fadeSamples);
      }
    }

    data[i] = clampSample(sample * edgeGain);
  }

  return buffer;
}

export interface LoopingProceduralSource {
  readonly sourceNode: AudioBufferSourceNodeLike;
  start(): void;
  stop(): void;
}

export function createLoopingProceduralSource(
  ctx: AudioContextLike,
  kind: ProceduralSourceKind,
): LoopingProceduralSource {
  const sourceNode = ctx.createBufferSource();
  sourceNode.buffer = createProceduralBuffer(ctx, kind);
  sourceNode.loop = true;
  let started = false;
  let stopped = false;

  return {
    sourceNode,
    start() {
      if (started || stopped) return;
      started = true;
      sourceNode.start();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      if (started) {
        try {
          sourceNode.stop();
        } catch {
          // Ignore if already ended by audio engine
        }
      }
      sourceNode.disconnect();
    },
  };
}

export interface ImpulseResponseOptions {
  readonly decaySeconds: number;
  readonly roomSize: number;
  readonly preset: ReverbPreset;
}

const PRESET_DAMPING: Record<ReverbPreset, { decayScale: number; density: number; seed: number }> = {
  'small-room': { decayScale: 0.65, density: 0.7, seed: 101 },
  plate: { decayScale: 0.95, density: 1.0, seed: 211 },
  hall: { decayScale: 1.25, density: 0.85, seed: 307 },
  church: { decayScale: 1.65, density: 0.95, seed: 401 },
};

export function createProceduralImpulseResponse(
  ctx: AudioContextLike,
  options: ImpulseResponseOptions,
): AudioBufferLike {
  const sampleRate = Math.max(8000, ctx.sampleRate || 44100);
  const presetInfo = PRESET_DAMPING[options.preset];
  const clampedDecay = Math.max(0.15, Math.min(5.0, options.decaySeconds));
  const clampedRoom = Math.max(0.1, Math.min(1.0, options.roomSize));
  const effectiveDuration = Math.max(
    0.2,
    Math.min(5.5, clampedDecay * presetInfo.decayScale * (0.6 + clampedRoom * 0.6)),
  );
  const length = Math.max(64, Math.floor(sampleRate * effectiveDuration));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const rng = createSeededRng(presetInfo.seed + Math.round(clampedRoom * 100));

  for (let ch = 0; ch < 2; ch++) {
    const channelData = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const progress = i / length;
      const env = Math.pow(1 - progress, 2.4 + (1 - clampedRoom) * 1.2);
      const raw = (rng() * 2 - 1) * presetInfo.density;
      // Gentle low-pass smoothing mimics air absorption in real spaces
      lp = lp * 0.65 + raw * 0.35;
      channelData[i] = clampSample(lp * env * 0.75);
    }
  }

  return buffer;
}

export interface DetunedVoiceSource {
  readonly output: AudioNodeLike;
  start(): void;
  stop(): void;
  setTargetPitchHz(hz: number, slewSeconds: number, time: number): void;
  setFormantShift(multiplier: number, time: number): void;
}

const BASE_FORMANTS_HZ = [580, 1080, 2450] as const;
const FORMANT_QS = [3.5, 4.0, 5.0] as const;
const FORMANT_GAINS = [0.7, 0.45, 0.22] as const;

export function createDetunedVoiceSource(ctx: AudioContextLike): DetunedVoiceSource {
  const osc: OscillatorNodeLike = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, ctx.currentTime);

  const warmthFilter: BiquadFilterNodeLike = ctx.createBiquadFilter();
  warmthFilter.type = 'lowpass';
  warmthFilter.frequency.setValueAtTime(3200, ctx.currentTime);
  warmthFilter.Q.setValueAtTime(0.7, ctx.currentTime);

  const formants: BiquadFilterNodeLike[] = [];
  const formantGains: GainNodeLike[] = [];

  for (let i = 0; i < BASE_FORMANTS_HZ.length; i++) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(BASE_FORMANTS_HZ[i], ctx.currentTime);
    bp.Q.setValueAtTime(FORMANT_QS[i], ctx.currentTime);

    const g = ctx.createGain();
    g.gain.value = FORMANT_GAINS[i];

    osc.connect(bp);
    bp.connect(g);
    g.connect(warmthFilter);
    formants.push(bp);
    formantGains.push(g);
  }

  const output: GainNodeLike = ctx.createGain();
  output.gain.value = 0.65;
  warmthFilter.connect(output);

  let started = false;
  let stopped = false;

  return {
    output,
    start() {
      if (started || stopped) return;
      started = true;
      osc.start();
    },
    stop() {
      if (stopped) return;
      stopped = true;
      if (started) {
        try {
          osc.stop();
        } catch {
          // Ignore if already stopped
        }
      }
      osc.disconnect();
      for (let i = 0; i < formants.length; i++) {
        formants[i].disconnect();
        formantGains[i].disconnect();
      }
      warmthFilter.disconnect();
      output.disconnect();
    },
    setTargetPitchHz(hz: number, slewSeconds: number, time: number) {
      const safeHz = Math.max(80, Math.min(1200, hz));
      if (slewSeconds <= 0.001) {
        osc.frequency.setValueAtTime(safeHz, time);
      } else {
        osc.frequency.setTargetAtTime(safeHz, time, Math.max(0.004, slewSeconds / 3));
      }
    },
    setFormantShift(multiplier: number, time: number) {
      const safeMult = Math.max(0.6, Math.min(1.6, multiplier));
      for (let i = 0; i < formants.length; i++) {
        formants[i].frequency.setTargetAtTime(BASE_FORMANTS_HZ[i] * safeMult, time, 0.02);
      }
    },
  };
}
