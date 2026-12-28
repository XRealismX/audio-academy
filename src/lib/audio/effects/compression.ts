import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController } from '../effectRunner';
import { dbToLinear } from '../levels';
import { createLoopingProceduralSource } from '../proceduralSources';
import type { GoalEvaluation } from './eq';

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

export function createCompressionController(
  audioService: AudioService,
): EffectController<CompressionParams, CompressionMetrics> {
  return createEffectController<CompressionParams, CompressionMetrics>(audioService, {
    initialParams: DEFAULT_COMPRESSION_PARAMS,
    buildGraph(ctx, initialParams) {
      const source = createLoopingProceduralSource(ctx, 'dynamic-vocal');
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
