import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import {
  DETUNED_MELODY_BPM,
  createDetunedVoiceSource,
  type DetunedVoiceSource,
} from '../proceduralSources';

export type MusicalKey = 'C' | 'D' | 'G' | 'A';
export type ScaleType = 'major' | 'minor';

export interface PitchCorrectionParams {
  readonly key: MusicalKey;
  readonly scale: ScaleType;
  readonly retuneSpeedMs: number;
  readonly formantShift: number;
  readonly mode: 'natural' | 'hard';
}

export interface PitchCorrectionMetrics {
  readonly inputHz: number;
  readonly targetHz: number;
  readonly outputHz: number;
}

export const MUSICAL_KEYS: readonly MusicalKey[] = ['C', 'D', 'G', 'A'];
export const SCALE_TYPES: readonly ScaleType[] = ['major', 'minor'];

const KEY_ROOT_MIDI: Record<MusicalKey, number> = {
  C: 60,
  D: 62,
  G: 55,
  A: 57,
};

const SCALE_INTERVALS: Record<ScaleType, readonly number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

export const DEFAULT_PITCH_CORRECTION_PARAMS: PitchCorrectionParams = {
  key: 'D',
  scale: 'minor',
  retuneSpeedMs: 180,
  formantShift: 1.0,
  mode: 'natural',
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function hzToMidi(hz: number): number {
  return 69 + 12 * Math.log2(Math.max(20, hz) / 440);
}

export function snapFrequencyToScale(hz: number, key: MusicalKey, scale: ScaleType): number {
  const inputMidi = hzToMidi(hz);
  const rootPitchClass = KEY_ROOT_MIDI[key] % 12;
  const allowed = SCALE_INTERVALS[scale];

  let bestMidi = Math.round(inputMidi);
  let bestDist = Infinity;

  const baseOctaveMidi = Math.floor(inputMidi / 12) * 12;
  for (let octOffset = -1; octOffset <= 1; octOffset++) {
    for (const interval of allowed) {
      const candidate = baseOctaveMidi + octOffset * 12 + ((rootPitchClass + interval) % 12);
      const dist = Math.abs(candidate - inputMidi);
      if (dist < bestDist) {
        bestDist = dist;
        bestMidi = candidate;
      }
    }
  }

  return midiToHz(bestMidi);
}

export function computeRetunedFrequency(
  inputHz: number,
  targetHz: number,
  retuneSpeedMs: number,
  dtMs: number,
): number {
  if (retuneSpeedMs <= 1) {
    return targetHz;
  }
  const alpha = 1 - Math.exp(-Math.max(0, dtMs) / Math.max(1, retuneSpeedMs));
  return inputHz + (targetHz - inputHz) * alpha;
}

export function evaluatePitchCorrectionGoal(params: PitchCorrectionParams): GoalEvaluation {
  if (params.mode === 'hard' || params.retuneSpeedMs <= 8) {
    return {
      status: 'warning',
      message:
        'Instant/zero retune speed creates a robotic pitch-snap effect. Raise retune speed into 40–130 ms for natural transparent correction.',
    };
  }

  const matchesSongKey = params.key === 'C' && params.scale === 'major';
  const naturalSpeed = params.retuneSpeedMs >= 35 && params.retuneSpeedMs <= 130;

  if (matchesSongKey && naturalSpeed) {
    return {
      status: 'achieved',
      message:
        'Transparent pitch correction — flat notes glide smoothly into C Major while preserving natural human phrasing.',
    };
  }

  if (!matchesSongKey) {
    return {
      status: 'adjust',
      message:
        'The phrase sits in C Major — switch Key to C and Scale to Major so notes snap to the right pitches.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Set Retune Speed between 35 and 130 ms (Natural mode) so correction feels smooth instead of sluggish or robotic.',
  };
}

export const PITCH_CORRECTION_BONUS_GOAL_PROMPT =
  'Pro transparent-vocal target: lock to C Major in Natural mode with Retune Speed 55–90 ms and Formant Shift between 0.95× and 1.05×.';

export function evaluatePitchCorrectionBonusGoal(params: PitchCorrectionParams): GoalEvaluation {
  if (params.mode === 'hard' || params.retuneSpeedMs <= 8) {
    return {
      status: 'warning',
      message:
        'Instant/zero retune speed creates a robotic pitch-snap effect. Raise retune speed into 40–130 ms for natural transparent correction.',
    };
  }

  const ok =
    params.key === 'C' &&
    params.scale === 'major' &&
    params.mode === 'natural' &&
    params.retuneSpeedMs >= 55 &&
    params.retuneSpeedMs <= 90 &&
    params.formantShift >= 0.95 &&
    params.formantShift <= 1.05;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Invisible vocal tuning — notes settle naturally into C Major with authentic vocal formant character.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Use Key C, Scale Major, Natural mode, Retune Speed 55–90 ms, and Formant Shift between 0.95× and 1.05×.',
  };
}

// Slightly flat C Major melody (Hz: C4, D4, E4, B4, A4, G4 — each ~35-42c flat)
// B4 (483 Hz) differentiates C Major (snaps to B4 = 493.88 Hz) from D Minor (snaps to Bb4 = 466.16 Hz)
export const DETUNED_PHRASE_HZ = [256, 287, 322, 483, 430, 384] as const;
const STEP_DURATION_MS = (60000 / DETUNED_MELODY_BPM) * 0.85;

export interface PitchCorrectionController
  extends EffectController<PitchCorrectionParams, PitchCorrectionMetrics> {
  stepPhrase(dtMs: number): PitchCorrectionMetrics;
}

export function createPitchCorrectionController(
  audioService: AudioService,
): PitchCorrectionController {
  let elapsedMs = 0;
  let activeVoice: DetunedVoiceSource | null = null;
  let activeCtx: { readonly currentTime: number } | null = null;
  let currentOutputHz: number = DETUNED_PHRASE_HZ[0];
  let metrics: PitchCorrectionMetrics = {
    inputHz: DETUNED_PHRASE_HZ[0],
    targetHz: snapFrequencyToScale(
      DETUNED_PHRASE_HZ[0],
      DEFAULT_PITCH_CORRECTION_PARAMS.key,
      DEFAULT_PITCH_CORRECTION_PARAMS.scale,
    ),
    outputHz: DETUNED_PHRASE_HZ[0],
  };

  const base = createEffectController<PitchCorrectionParams, PitchCorrectionMetrics>(audioService, {
    initialParams: DEFAULT_PITCH_CORRECTION_PARAMS,
    buildGraph(ctx, initialParams) {
      const voice = createDetunedVoiceSource(ctx);
      activeVoice = voice;
      activeCtx = ctx;
      elapsedMs = 0;
      currentOutputHz = DETUNED_PHRASE_HZ[0];

      voice.setFormantShift(initialParams.formantShift, ctx.currentTime);
      voice.setTargetPitchHz(currentOutputHz, 0.05, ctx.currentTime);
      voice.start();

      return {
        dryOutput: voice.output,
        wetOutput: voice.output,
        updateParams(next) {
          voice.setFormantShift(next.formantShift, ctx.currentTime);
        },
        getMetrics() {
          return metrics;
        },
        stop() {
          voice.stop();
          activeVoice = null;
          activeCtx = null;
        },
      };
    },
  });

  return {
    ...base,
    stepPhrase(dtMs: number): PitchCorrectionMetrics {
      elapsedMs += Math.max(0, dtMs);
      const stepIdx = Math.floor(elapsedMs / STEP_DURATION_MS) % DETUNED_PHRASE_HZ.length;
      const inputHz = DETUNED_PHRASE_HZ[stepIdx];
      const p = base.getParams();
      const targetHz = snapFrequencyToScale(inputHz, p.key, p.scale);
      const effectiveSpeed = p.mode === 'hard' ? 0 : p.retuneSpeedMs;
      const nextHz = base.isBypassed()
        ? inputHz
        : computeRetunedFrequency(currentOutputHz, targetHz, effectiveSpeed, Math.max(16, dtMs));

      currentOutputHz = nextHz;
      metrics = { inputHz, targetHz, outputHz: nextHz };

      if (activeVoice && activeCtx) {
        // Apply immediate setValueAtTime because computeRetunedFrequency already performs the slew
        activeVoice.setTargetPitchHz(nextHz, 0, activeCtx.currentTime);
      }
      return metrics;
    },
  };
}
