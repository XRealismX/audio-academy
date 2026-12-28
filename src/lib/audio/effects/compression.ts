import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { dbToLinear } from '../levels';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export interface CompressionParams {
  readonly thresholdDb: number;
  readonly ratio: number;
  readonly attackMs: number;
  readonly releaseMs: number;
  readonly makeupGainDb: number;
}

export interface CompressionMetrics {
  readonly reductionDb: number;
}

export const DEFAULT_COMPRESSION_PARAMS: CompressionParams = {
  thresholdDb: -6,
  ratio: 2,
  attackMs: 15,
  releaseMs: 140,
  makeupGainDb: 0,
};

export function evaluateCompressionGoal(params: CompressionParams): GoalEvaluation {
  if (params.thresholdDb <= -32 && params.ratio >= 8) {
    return {
      status: 'warning',
      message:
        'Heavy over-compression is squashing the vocal dynamics. Raise the threshold or lower the ratio to keep the performance lively.',
    };
  }
  if (params.attackMs <= 3 && params.ratio >= 6) {
    return {
      status: 'warning',
      message:
        'Very fast attack with high ratio clamps initial transients and can dull vocal punch. Try lengthening attack above 8 ms.',
    };
  }

  const controlsPeaks =
    params.thresholdDb >= -30 &&
    params.thresholdDb <= -14 &&
    params.ratio >= 2.5 &&
    params.ratio <= 6;
  const keepsTransients = params.attackMs >= 8 && params.attackMs <= 45;
  const restoresLevel = params.makeupGainDb >= 2 && params.makeupGainDb <= 8;

  if (controlsPeaks && keepsTransients && restoresLevel) {
    return {
      status: 'achieved',
      message:
        'Balanced control — loud peaks are tamed smoothly, initial consonants stay intact, and makeup gain brings quiet words forward.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Lower threshold into -30 to -14 dB, set ratio around 3:1–5:1 with attack ≥ 8 ms, then add +2 to +8 dB makeup gain.',
  };
}

export const COMPRESSION_BONUS_GOAL_PROMPT =
  'Pro vocal target: dial threshold (-24 to -18 dB), ratio (3:1–4.5:1), attack (12–28 ms), release (80–180 ms), and makeup gain (+3 to +6 dB) for transparent control.';

export function evaluateCompressionBonusGoal(params: CompressionParams): GoalEvaluation {
  if (params.thresholdDb <= -32 && params.ratio >= 8) {
    return {
      status: 'warning',
      message:
        'Heavy over-compression is squashing the vocal dynamics. Raise the threshold or lower the ratio to keep the performance lively.',
    };
  }
  if (params.attackMs <= 3 && params.ratio >= 6) {
    return {
      status: 'warning',
      message:
        'Very fast attack with high ratio clamps initial transients and can dull vocal punch. Try lengthening attack above 8 ms.',
    };
  }

  const ok =
    params.thresholdDb >= -24 &&
    params.thresholdDb <= -18 &&
    params.ratio >= 3 &&
    params.ratio <= 4.5 &&
    params.attackMs >= 12 &&
    params.attackMs <= 28 &&
    params.releaseMs >= 80 &&
    params.releaseMs <= 180 &&
    params.makeupGainDb >= 3 &&
    params.makeupGainDb <= 6;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Studio vocal polish — controlled peaks, snappy consonants, smooth release recovery, and honest makeup level.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Aim for threshold -24 to -18 dB, ratio 3:1–4.5:1, attack 12–28 ms, release 80–180 ms, and makeup gain +3 to +6 dB.',
  };
}

export function createCompressionController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<CompressionParams, CompressionMetrics> {
  return createEffectController<CompressionParams, CompressionMetrics>(audioService, {
    initialParams: DEFAULT_COMPRESSION_PARAMS,
    initialSourceKind: 'dynamic-vocal',
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'dynamic-vocal',
        sampleLoader,
      );
      const compressor = ctx.createDynamicsCompressor();
      const makeupGain = ctx.createGain();
      compressor.knee.setValueAtTime(12, ctx.currentTime);

      const applyParams = (p: CompressionParams) => {
        const now = ctx.currentTime;
        compressor.threshold.setValueAtTime(p.thresholdDb, now);
        compressor.ratio.setValueAtTime(p.ratio, now);
        compressor.attack.setValueAtTime(p.attackMs / 1000, now);
        compressor.release.setValueAtTime(p.releaseMs / 1000, now);
        makeupGain.gain.setValueAtTime(dbToLinear(p.makeupGainDb), now);
      };

      applyParams(initialParams);
      source.sourceNode.connect(compressor);
      compressor.connect(makeupGain);
      source.start();

      return {
        dryOutput: source.sourceNode,
        wetOutput: makeupGain,
        sourceOrigin: source.origin,
        updateParams(next) {
          applyParams(next);
        },
        getMetrics() {
          return { reductionDb: Math.min(0, compressor.reduction) };
        },
        stop() {
          source.stop();
          compressor.disconnect();
          makeupGain.disconnect();
        },
      };
    },
  });
}
