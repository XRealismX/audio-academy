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
  const f1 = Math.sin(2 * Math.PI * freq * t);
  const f2 = 0.45 * Math.sin(2 * Math.PI * freq * 2 * t + 0.3);
  const f3 = 0.28 * Math.sin(2 * Math.PI * freq * 3 * t + 0.9);
  const f4 = 0.14 * Math.sin(2 * Math.PI * freq * 5 * t);
  return (f1 + f2 + f3 + f4) * 0.55;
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
  'bass-vocal-mix': 2.0,
  'dynamic-vocal': 2.4,
  'dry-vocal': 1.8,
  'rhythmic-groove': 2.0,
  'mono-guitar': 2.0,
  'thin-synth-bass': 2.0,
  'drum-fill': 2.0,
  'noisy-guitar': 2.4,
  'master-mix': 2.4,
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

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    const noise = rng() * 2 - 1;
    let sample = 0;

    switch (kind) {
      case 'bass-vocal-mix': {
        // Muddy low-mid bass around 110–160 Hz layered with a thinner vocal melody
        const bassNote = t < 1.0 ? 82.4 : 110;
        const bass =
          0.42 * Math.sin(2 * Math.PI * bassNote * t) +
          0.26 * Math.sin(2 * Math.PI * bassNote * 2 * t) +
          0.12 * Math.sin(2 * Math.PI * 150 * t);
        const vocalNote = t < 0.65 ? 330 : t < 1.3 ? 392 : 440;
        const vocalEnv = 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.5 * t);
        sample = bass * 0.72 + formantTone(t, vocalNote) * 0.34 * vocalEnv;
        break;
      }
      case 'dynamic-vocal': {
        // Whisper phrase (quiet) followed by a louder belted phrase
        const loud = t >= 1.15 && t < 1.95;
        const env = loud
          ? 0.92 * Math.sin(Math.PI * ((t - 1.15) / 0.8))
          : 0.16 * (0.65 + 0.35 * Math.sin(2 * Math.PI * 2.5 * t));
        const freq = loud ? 392 : 293.66;
        sample = formantTone(t, freq) * env + noise * 0.015;
        break;
      }
      case 'dry-vocal': {
        const step = Math.floor(t / 0.45);
        const localT = t - step * 0.45;
        const notes = [261.63, 329.63, 392.0, 349.23];
        const env = localT < 0.28 ? Math.sin(Math.PI * (localT / 0.28)) : 0;
        sample = formantTone(t, notes[step % notes.length]) * env * 0.82;
        break;
      }
      case 'rhythmic-groove': {
        // Syncopated 120 BPM pluck pattern (beat = 0.5s) leaving space for echoes
        const beatT = t % 0.5;
        const notes = [220, 261.63, 329.63, 293.66];
        const note = notes[Math.floor(t / 0.5) % notes.length];
        sample = pluckedString(beatT, note, 11) * 0.9;
        break;
      }
      case 'mono-guitar': {
        const notes = [196, 246.94, 293.66, 392];
        const step = Math.floor(t / 0.5);
        const localT = t - step * 0.5;
        sample =
          pluckedString(localT, notes[step % notes.length], 4.2) +
          pluckedString(localT, notes[step % notes.length] * 1.498, 4.8) * 0.35;
        break;
      }
      case 'thin-synth-bass': {
        const notes = [73.42, 73.42, 98, 82.41];
        const step = Math.floor(t / 0.5);
        const localT = t - step * 0.5;
        const env = Math.exp(-localT * 4.5) * Math.min(1, localT / 0.005);
        sample = (Math.sin(2 * Math.PI * notes[step % notes.length] * t) + 0.12 * Math.sin(4 * Math.PI * notes[step % notes.length] * t)) * env * 0.72;
        break;
      }
      case 'drum-fill': {
        const step = Math.floor(t / 0.25);
        const localT = t - step * 0.25;
        if (step % 4 === 0) {
          sample = drumHit(localT, 140, 52, 10, 0.08, noise) * 0.9;
        } else if (step % 4 === 2) {
          sample = drumHit(localT, 220, 120, 16, 0.65, noise) * 0.85;
        } else {
          sample = drumHit(localT, 180, 90, 22, 0.78, noise) * 0.58;
        }
        break;
      }
      case 'noisy-guitar': {
        // Two electric guitar chords separated by audible 60/120 Hz hum + hiss (~-33 dBFS RMS)
        const hum =
          0.028 * Math.sin(2 * Math.PI * 60 * t) +
          0.015 * Math.sin(2 * Math.PI * 120 * t) +
          0.01 * noise;
        let chord = 0;
        if (t >= 0.1 && t < 0.95) {
          const lt = t - 0.1;
          chord =
            (pluckedString(lt, 164.81, 3.2) +
              pluckedString(lt, 246.94, 3.5) +
              pluckedString(lt, 329.63, 3.8)) *
            0.65;
        } else if (t >= 1.3 && t < 2.15) {
          const lt = t - 1.3;
          chord =
            (pluckedString(lt, 196.0, 3.2) +
              pluckedString(lt, 293.66, 3.5) +
              pluckedString(lt, 392.0, 3.8)) *
            0.65;
        }
        sample = chord + hum;
        break;
      }
      case 'master-mix': {
        // Steady groove plus one sudden loud drum crash peak for Limiter testing
        const beatT = t % 0.6;
        const bass = 0.28 * Math.sin(2 * Math.PI * 65.41 * t) * Math.exp(-beatT * 4);
        const kick = drumHit(beatT, 130, 48, 12, 0.1, noise) * 0.42;
        const crash = t >= 1.2 ? drumHit(t - 1.2, 420, 160, 3.8, 0.72, noise) * 0.78 : 0;
        const pad = 0.14 * formantTone(t, 261.63);
        sample = bass + kick + crash + pad;
        break;
      }
    }

    data[i] = clampSample(sample);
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

const BASE_FORMANTS_HZ = [730, 1090] as const;

export function createDetunedVoiceSource(ctx: AudioContextLike): DetunedVoiceSource {
  const osc: OscillatorNodeLike = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(220, ctx.currentTime);

  const formant1: BiquadFilterNodeLike = ctx.createBiquadFilter();
  formant1.type = 'bandpass';
  formant1.frequency.setValueAtTime(BASE_FORMANTS_HZ[0], ctx.currentTime);
  formant1.Q.setValueAtTime(4.5, ctx.currentTime);

  const formant2: BiquadFilterNodeLike = ctx.createBiquadFilter();
  formant2.type = 'bandpass';
  formant2.frequency.setValueAtTime(BASE_FORMANTS_HZ[1], ctx.currentTime);
  formant2.Q.setValueAtTime(5.0, ctx.currentTime);

  const output: GainNodeLike = ctx.createGain();
  output.gain.value = 0.65;

  osc.connect(formant1);
  osc.connect(formant2);
  formant1.connect(output);
  formant2.connect(output);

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
      formant1.disconnect();
      formant2.disconnect();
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
      formant1.frequency.setTargetAtTime(BASE_FORMANTS_HZ[0] * safeMult, time, 0.02);
      formant2.frequency.setTargetAtTime(BASE_FORMANTS_HZ[1] * safeMult, time, 0.02);
    },
  };
}
