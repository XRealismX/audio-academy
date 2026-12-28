import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { RHYTHMIC_GROOVE_BPM } from '../proceduralSources';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export type DelayDivision = 'slapback' | 'quarter' | 'eighth' | 'dotted-eighth';

export interface DelayParams {
  readonly mode: 'manual' | 'sync';
  readonly division: DelayDivision;
  readonly delayMs: number;
  readonly feedback: number;
  readonly wetMix: number;
  readonly pingPong: boolean;
}

export const MAX_SAFE_FEEDBACK = 0.88;

export const DELAY_DIVISIONS: readonly { readonly id: DelayDivision; readonly label: string }[] = [
  { id: 'slapback', label: 'Slapback' },
  { id: 'quarter', label: '1/4 note' },
  { id: 'eighth', label: '1/8 note' },
  { id: 'dotted-eighth', label: 'Dotted 1/8' },
];

export const DEFAULT_DELAY_PARAMS: DelayParams = {
  mode: 'manual',
  division: 'quarter',
  delayMs: 320,
  feedback: 0.25,
  wetMix: 0.25,
  pingPong: false,
};

export function computeSyncedDelayMs(bpm: number, division: DelayDivision): number {
  const safeBpm = Math.max(40, Math.min(240, bpm));
  const quarterMs = 60000 / safeBpm;
  switch (division) {
    case 'slapback':
      return 95;
    case 'quarter':
      return quarterMs;
    case 'eighth':
      return quarterMs / 2;
    case 'dotted-eighth':
      return quarterMs * 0.75;
  }
}

export function clampDelayParams(params: DelayParams): DelayParams {
  return {
    ...params,
    delayMs: Math.max(40, Math.min(900, Math.round(params.delayMs))),
    feedback: Math.max(0, Math.min(MAX_SAFE_FEEDBACK, params.feedback)),
    wetMix: Math.max(0, Math.min(1, params.wetMix)),
  };
}

export function evaluateDelayGoal(params: DelayParams): GoalEvaluation {
  if (params.feedback >= 0.75) {
    return {
      status: 'warning',
      message:
        'High feedback builds long, near-runaway echo tails that can swamp the track. Pull feedback back below 70% for controlled repeats.',
    };
  }

  const syncedEighth =
    params.mode === 'sync' && params.division === 'eighth' && Math.abs(params.delayMs - 250) <= 10;
  const musicalRepeat = params.feedback >= 0.2 && params.feedback <= 0.65;
  const audibleMix = params.wetMix >= 0.2 && params.wetMix <= 0.55;

  if (syncedEighth && musicalRepeat && audibleMix) {
    return {
      status: 'achieved',
      message:
        'Locked to the groove — eighth-note echoes at 120 BPM (250 ms) bounce cleanly without runaway feedback.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Select the 1/8 note tempo-sync division (250 ms at 120 BPM), keep feedback between 20% and 65%, and wet/dry mix between 20% and 55%.',
  };
}

export const DELAY_BONUS_GOAL_PROMPT =
  'Pro stereo-groove target: sync to Dotted 1/8 (375 ms at 120 BPM), enable stereo ping-pong, set feedback 30%–50%, and mix 25%–40%.';

export function evaluateDelayBonusGoal(params: DelayParams): GoalEvaluation {
  if (params.feedback >= 0.75) {
    return {
      status: 'warning',
      message:
        'High feedback builds long, near-runaway echo tails that can swamp the track. Pull feedback back below 70% for controlled repeats.',
    };
  }

  const ok =
    params.mode === 'sync' &&
    params.division === 'dotted-eighth' &&
    Math.abs(params.delayMs - 375) <= 10 &&
    params.pingPong &&
    params.feedback >= 0.3 &&
    params.feedback <= 0.5 &&
    params.wetMix >= 0.25 &&
    params.wetMix <= 0.4;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Wide dotted-eighth pocket — stereo ping-pong echoes dance across the bars with clean, musical decay.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Sync to Dotted 1/8 (375 ms), enable Ping-Pong, keep feedback between 30% and 50%, and wet/dry mix between 25% and 40%.',
  };
}

export function createDelayController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<DelayParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_DELAY_PARAMS,
    initialSourceKind: 'rhythmic-groove',
    normalizeParams: clampDelayParams,
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'rhythmic-groove',
        sampleLoader,
      );
      const delayL = ctx.createDelay(1.5);
      const delayR = ctx.createDelay(1.5);
      const fbL = ctx.createGain();
      const fbR = ctx.createGain();
      const panL = ctx.createStereoPanner();
      const panR = ctx.createStereoPanner();
      const dryBlend = ctx.createGain();
      const wetBlend = ctx.createGain();
      const mixOut = ctx.createGain();

      let currentPingPong = initialParams.pingPong;

      const wireRouting = (pingPong: boolean) => {
        delayL.disconnect();
        delayR.disconnect();
        fbL.disconnect();
        fbR.disconnect();

        delayL.connect(panL);
        delayR.connect(panR);
        panL.connect(wetBlend);
        panR.connect(wetBlend);

        if (pingPong) {
          delayL.connect(fbL);
          fbL.connect(delayR);
          delayR.connect(fbR);
          fbR.connect(delayL);
          panL.pan.setValueAtTime(-0.75, ctx.currentTime);
          panR.pan.setValueAtTime(0.75, ctx.currentTime);
        } else {
          delayL.connect(fbL);
          fbL.connect(delayL);
          panL.pan.setValueAtTime(0, ctx.currentTime);
          panR.pan.setValueAtTime(0, ctx.currentTime);
        }
      };

      const applyParams = (raw: DelayParams) => {
        const p = clampDelayParams(raw);
        const now = ctx.currentTime;
        const sec = p.delayMs / 1000;
        delayL.delayTime.setValueAtTime(sec, now);
        delayR.delayTime.setValueAtTime(sec, now);
        fbL.gain.setValueAtTime(p.feedback, now);
        fbR.gain.setValueAtTime(p.pingPong ? p.feedback : 0, now);
        wetBlend.gain.setValueAtTime(p.wetMix, now);
        dryBlend.gain.setValueAtTime(1 - p.wetMix, now);

        if (p.pingPong !== currentPingPong) {
          currentPingPong = p.pingPong;
          wireRouting(p.pingPong);
        }
      };

      source.sourceNode.connect(dryBlend);
      dryBlend.connect(mixOut);
      source.sourceNode.connect(delayL);
      wetBlend.connect(mixOut);
      wireRouting(initialParams.pingPong);
      applyParams(initialParams);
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
          delayL.disconnect();
          delayR.disconnect();
          fbL.disconnect();
          fbR.disconnect();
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

export const DELAY_SOURCE_BPM = RHYTHMIC_GROOVE_BPM;
