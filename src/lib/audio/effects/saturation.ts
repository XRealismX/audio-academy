import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { dbToLinear } from '../levels';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export type SaturationMode = 'tape' | 'tube' | 'transistor';

export interface SaturationParams {
  readonly mode: SaturationMode;
  readonly drive: number;
  readonly makeupGainDb: number;
  readonly wetMix: number;
}

export const SATURATION_MODES: readonly { readonly id: SaturationMode; readonly label: string }[] = [
  { id: 'tape', label: 'Tape' },
  { id: 'tube', label: 'Tube' },
  { id: 'transistor', label: 'Transistor' },
];

export const DEFAULT_SATURATION_PARAMS: SaturationParams = {
  mode: 'tape',
  drive: 1.0,
  makeupGainDb: 0,
  wetMix: 0.35,
};

export function createSaturationCurve(
  mode: SaturationMode,
  drive: number,
  samples = 1025,
): Float32Array<ArrayBuffer> {
  const safeDrive = Math.max(1, Math.min(10, drive));
  const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));

  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    let y = 0;
    if (mode === 'tape') {
      y = Math.tanh(x * safeDrive) / Math.tanh(safeDrive);
    } else if (mode === 'tube') {
      const biased = x + 0.16 * x * x;
      y = Math.tanh(biased * safeDrive * 0.9) / Math.tanh(1.16 * safeDrive * 0.9);
    } else {
      const scaled = x * safeDrive * 1.45;
      y = scaled / (1 + Math.abs(scaled));
      y = Math.tanh(y * 1.8) / Math.tanh(1.8);
    }
    curve[i] = Math.max(-1, Math.min(1, y));
  }

  return curve;
}

export function evaluateSaturationGoal(params: SaturationParams): GoalEvaluation {
  if (params.drive >= 7.5 && params.wetMix >= 0.6) {
    return {
      status: 'warning',
      message:
        'Heavy drive crosses from warm saturation into audible fuzz and harshness. Pull drive down to keep low-end definition intact.',
    };
  }

  const warmDrive = params.drive >= 2.2 && params.drive <= 6.0;
  const balancedMix = params.wetMix >= 0.25 && params.wetMix <= 0.75;

  if (warmDrive && balancedMix) {
    return {
      status: 'achieved',
      message:
        'Warm harmonic body — the synth bass gains presence and thickness while staying smooth and musical.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Raise drive into 2.2–6.0× and keep wet/dry mix between 25% and 75% to hear subtle harmonic warmth without harsh fuzz.',
  };
}

export const SATURATION_BONUS_GOAL_PROMPT =
  'Pro parallel-bass target: use Tube mode, drive 3.0–4.8×, wet/dry mix 35%–55%, and pull output makeup to -3 to 0 dB so loudness stays matched.';

export function evaluateSaturationBonusGoal(params: SaturationParams): GoalEvaluation {
  if (params.drive >= 7.5 && params.wetMix >= 0.6) {
    return {
      status: 'warning',
      message:
        'Heavy drive crosses from warm saturation into audible fuzz and harshness. Pull drive down to keep low-end definition intact.',
    };
  }

  const ok =
    params.mode === 'tube' &&
    params.drive >= 3.0 &&
    params.drive <= 4.8 &&
    params.wetMix >= 0.35 &&
    params.wetMix <= 0.55 &&
    params.makeupGainDb >= -3 &&
    params.makeupGainDb <= 0;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Gain-matched tube warmth — parallel harmonics thicken the bass cleanly without tricking your ears with extra volume.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Switch to Tube mode, set drive 3.0–4.8×, wet/dry mix 35%–55%, and output makeup between -3 and 0 dB.',
  };
}

export function createSaturationController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<SaturationParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_SATURATION_PARAMS,
    initialSourceKind: 'thin-synth-bass',
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'thin-synth-bass',
        sampleLoader,
      );
      const driveGain = ctx.createGain();
      const shaper = ctx.createWaveShaper();
      const makeupGain = ctx.createGain();
      const dryBlend = ctx.createGain();
      const wetBlend = ctx.createGain();
      const mixOut = ctx.createGain();

      let lastMode: SaturationMode | null = null;
      const applyParams = (p: SaturationParams) => {
        const now = ctx.currentTime;
        const safeDrive = Math.max(1, Math.min(10, p.drive));
        driveGain.gain.setValueAtTime(safeDrive, now);
        if (p.mode !== lastMode) {
          lastMode = p.mode;
          shaper.curve = createSaturationCurve(p.mode, 1.8);
        }
        makeupGain.gain.setValueAtTime(dbToLinear(p.makeupGainDb), now);
        const wet = Math.max(0, Math.min(1, p.wetMix));
        wetBlend.gain.setValueAtTime(wet, now);
        dryBlend.gain.setValueAtTime(1 - wet, now);
      };

      applyParams(initialParams);

      source.sourceNode.connect(dryBlend);
      dryBlend.connect(mixOut);
      source.sourceNode.connect(driveGain);
      driveGain.connect(shaper);
      shaper.connect(makeupGain);
      makeupGain.connect(wetBlend);
      wetBlend.connect(mixOut);
      source.start();

      return {
        dryOutput: source.sourceNode,
        wetOutput: mixOut,
        sourceOrigin: source.origin,
        updateParams(next) {
          applyParams(next);
        },
        stop() {
          source.stop();
          driveGain.disconnect();
          shaper.disconnect();
          makeupGain.disconnect();
          dryBlend.disconnect();
          wetBlend.disconnect();
          mixOut.disconnect();
        },
      };
    },
  });
}
