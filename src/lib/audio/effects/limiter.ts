import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { createHardClipCurve, dbToLinear, MIN_DB } from '../levels';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export interface LimiterParams {
  readonly driveDb: number;
  readonly ceilingDb: number;
  readonly releaseMs: number;
}

export interface LimiterMetrics {
  readonly reductionDb: number;
  readonly peakDbfs: number;
}

export const DEFAULT_LIMITER_PARAMS: LimiterParams = {
  driveDb: 0,
  ceilingDb: -0.2,
  releaseMs: 120,
};

export function evaluateLimiterGoal(params: LimiterParams): GoalEvaluation {
  if (params.driveDb >= 8.5) {
    return {
      status: 'warning',
      message:
        'Pushing input drive this hard forces constant heavy limiting — causing audible pumping, flattened transients, and distortion.',
    };
  }

  const safeCeiling = params.ceilingDb <= -0.8 && params.ceilingDb >= -2.5;
  const musicalLoudness = params.driveDb >= 2.0 && params.driveDb <= 6.5;

  if (safeCeiling && musicalLoudness) {
    return {
      status: 'achieved',
      message:
        'Controlled master loudness — sample peaks stay safely below -1 dBFS while transients remain punchy and clean.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Set ceiling around -1.0 dBFS (-0.8 to -2.5 dBFS) and raise input drive gently (+2 to +6.5 dB) without over-limiting.',
  };
}

export const LIMITER_BONUS_GOAL_PROMPT =
  'Pro streaming-master target: set ceiling strictly to -1.0 to -1.5 dBFS, input drive +3.0 to +5.0 dB, and release 80–160 ms for punchy loudness.';

export function evaluateLimiterBonusGoal(params: LimiterParams): GoalEvaluation {
  if (params.driveDb >= 8.5) {
    return {
      status: 'warning',
      message:
        'Pushing input drive this hard forces constant heavy limiting — causing audible pumping, flattened transients, and distortion.',
    };
  }

  const ok =
    params.ceilingDb <= -1.0 &&
    params.ceilingDb >= -1.5 &&
    params.driveDb >= 3.0 &&
    params.driveDb <= 5.0 &&
    params.releaseMs >= 80 &&
    params.releaseMs <= 160;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Streaming-ready loudness — tight -1.0 to -1.5 dBFS ceiling with transparent recovery and punchy transients.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Dial ceiling to -1.0 to -1.5 dBFS, input drive +3.0 to +5.0 dB, and release between 80 and 160 ms.',
  };
}

export function createLimiterController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<LimiterParams, LimiterMetrics> {
  let controllerRef: EffectController<LimiterParams, LimiterMetrics> | null = null;

  const controller = createEffectController<LimiterParams, LimiterMetrics>(audioService, {
    initialParams: DEFAULT_LIMITER_PARAMS,
    initialSourceKind: 'master-mix',
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'master-mix',
        sampleLoader,
      );
      const driveGain = ctx.createGain();
      const compressor = ctx.createDynamicsCompressor();
      const ceilingGain = ctx.createGain();
      const safetyClip = ctx.createWaveShaper();

      compressor.ratio.setValueAtTime(20, ctx.currentTime);
      compressor.knee.setValueAtTime(0, ctx.currentTime);
      compressor.attack.setValueAtTime(0.001, ctx.currentTime);
      safetyClip.curve = createHardClipCurve();

      const applyParams = (p: LimiterParams) => {
        const now = ctx.currentTime;
        const safeCeiling = Math.max(-12, Math.min(0, p.ceilingDb));
        driveGain.gain.setValueAtTime(dbToLinear(p.driveDb), now);
        // Limit at 0 dBFS, then scale cleanly by ceilingDb once (avoiding double attenuation).
        compressor.threshold.setValueAtTime(0, now);
        compressor.release.setValueAtTime(Math.max(0.02, p.releaseMs / 1000), now);
        ceilingGain.gain.setValueAtTime(dbToLinear(safeCeiling), now);
      };

      applyParams(initialParams);

      source.sourceNode.connect(driveGain);
      driveGain.connect(compressor);
      compressor.connect(safetyClip);
      safetyClip.connect(ceilingGain);
      source.start();

      return {
        dryOutput: source.sourceNode,
        wetOutput: ceilingGain,
        sourceOrigin: source.origin,
        updateParams(next) {
          applyParams(next);
        },
        getMetrics() {
          return {
            reductionDb: Math.min(0, compressor.reduction),
            peakDbfs: controllerRef?.getPeakDbfs() ?? MIN_DB,
          };
        },
        stop() {
          source.stop();
          driveGain.disconnect();
          compressor.disconnect();
          safetyClip.disconnect();
          ceilingGain.disconnect();
        },
      };
    },
  });

  controllerRef = controller;
  return controller;
}
