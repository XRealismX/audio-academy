import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export interface ChorusParams {
  readonly rateHz: number;
  readonly depthMs: number;
  readonly delayMs: number;
  readonly wetMix: number;
}

export const DEFAULT_CHORUS_PARAMS: ChorusParams = {
  rateHz: 0.4,
  depthMs: 1.0,
  delayMs: 20,
  wetMix: 0.15,
};

export function evaluateChorusGoal(params: ChorusParams): GoalEvaluation {
  if (params.depthMs >= 6.5 || (params.rateHz >= 3.0 && params.depthMs >= 4.0)) {
    return {
      status: 'warning',
      message:
        'Excessive modulation depth or fast rate causes obvious pitch wobble and detuning. Ease depth back toward 1.5–4.5 ms.',
    };
  }

  const subtleRate = params.rateHz >= 0.4 && params.rateHz <= 2.2;
  const smoothDepth = params.depthMs >= 1.5 && params.depthMs <= 4.8;
  const balancedMix = params.wetMix >= 0.25 && params.wetMix <= 0.65;

  if (subtleRate && smoothDepth && balancedMix) {
    return {
      status: 'achieved',
      message:
        'Lush stereo width — the mono guitar now sounds thicker and wider without distracting pitch wobble.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Set rate around 0.4–2.2 Hz, depth between 1.5 and 4.8 ms, and wet/dry mix between 25% and 65% for subtle widening.',
  };
}

export const CHORUS_BONUS_GOAL_PROMPT =
  'Pro studio-double target: keep rate slow (0.5–1.2 Hz), depth gentle (2.0–3.5 ms), base delay 18–26 ms, and wet/dry mix 30%–45% for invisible width.';

export function evaluateChorusBonusGoal(params: ChorusParams): GoalEvaluation {
  if (params.depthMs >= 6.5 || (params.rateHz >= 3.0 && params.depthMs >= 4.0)) {
    return {
      status: 'warning',
      message:
        'Excessive modulation depth or fast rate causes obvious pitch wobble and detuning. Ease depth back toward 1.5–4.5 ms.',
    };
  }

  const ok =
    params.rateHz >= 0.5 &&
    params.rateHz <= 1.2 &&
    params.depthMs >= 2.0 &&
    params.depthMs <= 3.5 &&
    params.delayMs >= 18 &&
    params.delayMs <= 26 &&
    params.wetMix >= 0.3 &&
    params.wetMix <= 0.45;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Transparent studio doubling — stereo width locks around the center guitar with zero audible wobble.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Dial rate 0.5–1.2 Hz, depth 2.0–3.5 ms, base delay 18–26 ms, and wet/dry mix 30%–45%.',
  };
}

export function createChorusController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<ChorusParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_CHORUS_PARAMS,
    initialSourceKind: 'mono-guitar',
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'mono-guitar',
        sampleLoader,
      );
      const delayL = ctx.createDelay(0.1);
      const delayR = ctx.createDelay(0.1);
      const lfoL = ctx.createOscillator();
      const lfoR = ctx.createOscillator();
      const depthL = ctx.createGain();
      const depthR = ctx.createGain();
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      const dryBlend = ctx.createGain();
      const wetBlend = ctx.createGain();
      const mixOut = ctx.createGain();

      lfoL.type = 'sine';
      lfoR.type = 'sine';
      panL.pan.setValueAtTime(-0.8, ctx.currentTime);
      panR.pan.setValueAtTime(0.8, ctx.currentTime);

      const applyParams = (p: ChorusParams) => {
        const now = ctx.currentTime;
        const baseSec = Math.max(0.015, Math.min(0.035, p.delayMs / 1000));
        const depthSec = Math.max(0, Math.min(0.01, p.depthMs / 1000));
        delayL.delayTime.setValueAtTime(baseSec, now);
        delayR.delayTime.setValueAtTime(baseSec + 0.004, now);
        lfoL.frequency.setValueAtTime(Math.max(0.1, Math.min(5, p.rateHz)), now);
        lfoR.frequency.setValueAtTime(Math.max(0.1, Math.min(5, p.rateHz * 1.15)), now);
        depthL.gain.setValueAtTime(depthSec, now);
        depthR.gain.setValueAtTime(depthSec, now);
        const wet = Math.max(0, Math.min(1, p.wetMix));
        wetBlend.gain.setValueAtTime(wet, now);
        dryBlend.gain.setValueAtTime(1 - wet, now);
      };

      applyParams(initialParams);

      source.sourceNode.connect(dryBlend);
      dryBlend.connect(mixOut);

      source.sourceNode.connect(delayL);
      source.sourceNode.connect(delayR);
      lfoL.connect(depthL);
      lfoR.connect(depthR);
      depthL.connect(delayL.delayTime);
      depthR.connect(delayR.delayTime);
      delayL.connect(panL);
      delayR.connect(panR);
      panL.connect(wetBlend);
      panR.connect(wetBlend);
      wetBlend.connect(mixOut);

      lfoL.start();
      lfoR.start();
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
          lfoL.stop();
          lfoR.stop();
          lfoL.disconnect();
          lfoR.disconnect();
          depthL.disconnect();
          depthR.disconnect();
          delayL.disconnect();
          delayR.disconnect();
          panL.disconnect();
          panR.disconnect();
          dryBlend.disconnect();
          wetBlend.disconnect();
          mixOut.disconnect();
        },
      };
    },
  });
}
