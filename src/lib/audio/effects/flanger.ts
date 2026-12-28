import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export interface FlangerParams {
  readonly rateHz: number;
  readonly depthMs: number;
  readonly feedback: number;
  readonly wetMix: number;
}

export const MAX_FLANGER_FEEDBACK = 0.85;

export const DEFAULT_FLANGER_PARAMS: FlangerParams = {
  rateHz: 0.2,
  depthMs: 1.0,
  feedback: 0.15,
  wetMix: 0.2,
};

export function clampFlangerParams(params: FlangerParams): FlangerParams {
  return {
    rateHz: Math.max(0.05, Math.min(2.5, params.rateHz)),
    depthMs: Math.max(0.2, Math.min(4.8, params.depthMs)),
    feedback: Math.max(0, Math.min(MAX_FLANGER_FEEDBACK, params.feedback)),
    wetMix: Math.max(0, Math.min(1, params.wetMix)),
  };
}

export function evaluateFlangerGoal(params: FlangerParams): GoalEvaluation {
  if (params.feedback >= 0.72) {
    return {
      status: 'warning',
      message:
        'High feedback produces harsh metallic ringing and screaming peaks. Pull feedback back below 65% for a musical sweep.',
    };
  }

  const musicalSweep = params.rateHz >= 0.15 && params.rateHz <= 1.2 && params.depthMs >= 2.0;
  const musicalFeedback = params.feedback >= 0.25 && params.feedback <= 0.65;
  const audibleMix = params.wetMix >= 0.3 && params.wetMix <= 0.75;

  if (musicalSweep && musicalFeedback && audibleMix) {
    return {
      status: 'achieved',
      message:
        'Classic jet-plane sweep — comb-filtering notches glide musically across the drum fill without metallic harshness.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Set depth ≥ 2.0 ms, rate 0.15–1.2 Hz, feedback 25–65%, and wet/dry mix 30–75% to hear a clean flanger sweep.',
  };
}

export const FLANGER_BONUS_GOAL_PROMPT =
  'Pro jet-transition target: keep rate slow (0.2–0.5 Hz), depth deep (2.8–4.4 ms), feedback balanced (40%–58%), and wet/dry mix 45%–60%.';

export function evaluateFlangerBonusGoal(params: FlangerParams): GoalEvaluation {
  if (params.feedback >= 0.72) {
    return {
      status: 'warning',
      message:
        'High feedback produces harsh metallic ringing and screaming peaks. Pull feedback back below 65% for a musical sweep.',
    };
  }

  const ok =
    params.rateHz >= 0.2 &&
    params.rateHz <= 0.5 &&
    params.depthMs >= 2.8 &&
    params.depthMs <= 4.4 &&
    params.feedback >= 0.4 &&
    params.feedback <= 0.58 &&
    params.wetMix >= 0.45 &&
    params.wetMix <= 0.6;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Seamless jet-plane sweep — wide, slow comb motion accentuates the fill without metallic whistle.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Aim for rate 0.2–0.5 Hz, depth 2.8–4.4 ms, feedback 40%–58%, and wet/dry mix 45%–60%.',
  };
}

export function createFlangerController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<FlangerParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_FLANGER_PARAMS,
    initialSourceKind: 'drum-fill',
    normalizeParams: clampFlangerParams,
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'drum-fill',
        sampleLoader,
      );
      const delay = ctx.createDelay(0.05);
      const lfo = ctx.createOscillator();
      const depthGain = ctx.createGain();
      const feedbackGain = ctx.createGain();
      const panner = ctx.createStereoPanner();
      const panLfo = ctx.createOscillator();
      const panDepth = ctx.createGain();
      const dryBlend = ctx.createGain();
      const wetBlend = ctx.createGain();
      const mixOut = ctx.createGain();

      lfo.type = 'sine';
      panLfo.type = 'sine';
      panDepth.gain.setValueAtTime(0.55, ctx.currentTime);

      const applyParams = (raw: FlangerParams) => {
        const p = clampFlangerParams(raw);
        const now = ctx.currentTime;
        const baseDelaySec = 0.0052;
        delay.delayTime.setValueAtTime(baseDelaySec, now);
        lfo.frequency.setValueAtTime(p.rateHz, now);
        panLfo.frequency.setValueAtTime(p.rateHz * 0.5, now);
        depthGain.gain.setValueAtTime(p.depthMs / 1000, now);
        feedbackGain.gain.setValueAtTime(p.feedback, now);
        wetBlend.gain.setValueAtTime(p.wetMix, now);
        dryBlend.gain.setValueAtTime(1 - p.wetMix, now);
      };

      applyParams(initialParams);

      source.sourceNode.connect(dryBlend);
      dryBlend.connect(mixOut);

      source.sourceNode.connect(delay);
      lfo.connect(depthGain);
      depthGain.connect(delay.delayTime);
      delay.connect(feedbackGain);
      feedbackGain.connect(delay);

      panLfo.connect(panDepth);
      panDepth.connect(panner.pan);
      delay.connect(panner);
      panner.connect(wetBlend);
      wetBlend.connect(mixOut);

      lfo.start();
      panLfo.start();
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
          lfo.stop();
          panLfo.stop();
          lfo.disconnect();
          panLfo.disconnect();
          depthGain.disconnect();
          panDepth.disconnect();
          feedbackGain.disconnect();
          delay.disconnect();
          panner.disconnect();
          dryBlend.disconnect();
          wetBlend.disconnect();
          mixOut.disconnect();
        },
      };
    },
  });
}
