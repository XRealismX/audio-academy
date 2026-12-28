import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import {
  createProceduralImpulseResponse,
  type ReverbPreset,
} from '../proceduralSources';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

export interface ReverbParams {
  readonly preset: ReverbPreset;
  readonly decaySeconds: number;
  readonly predelayMs: number;
  readonly wetMix: number;
  readonly roomSize: number;
}

export const REVERB_PRESETS: Record<
  ReverbPreset,
  { readonly label: string; readonly decaySeconds: number; readonly roomSize: number }
> = {
  'small-room': { label: 'Small Room', decaySeconds: 0.6, roomSize: 0.3 },
  plate: { label: 'Plate', decaySeconds: 1.4, roomSize: 0.55 },
  hall: { label: 'Hall', decaySeconds: 2.0, roomSize: 0.72 },
  church: { label: 'Church', decaySeconds: 3.6, roomSize: 0.92 },
};

export const DEFAULT_REVERB_PARAMS: ReverbParams = {
  preset: 'small-room',
  decaySeconds: 0.6,
  predelayMs: 0,
  wetMix: 0.15,
  roomSize: 0.3,
};

export function evaluateReverbGoal(params: ReverbParams): GoalEvaluation {
  if (params.wetMix >= 0.65 && params.decaySeconds >= 2.2) {
    return {
      status: 'warning',
      message:
        'Long decay mixed heavily washes out vocal clarity. Lower wet/dry mix or add predelay so words remain intelligible.',
    };
  }

  const spacious = params.decaySeconds >= 1.2 && params.decaySeconds <= 2.8 && params.roomSize >= 0.5;
  const clearSeparation = params.predelayMs >= 15 && params.predelayMs <= 70;
  const balancedMix = params.wetMix >= 0.2 && params.wetMix <= 0.45;

  if (spacious && clearSeparation && balancedMix) {
    return {
      status: 'achieved',
      message:
        'Great sense of space — predelay separates the dry vocal from the decaying tail so the hall feels wide without muddying words.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Pick a Plate or Hall space (decay 1.2–2.8 s), add 15–70 ms of predelay, and blend wet/dry mix between 20% and 45%.',
  };
}

export const REVERB_BONUS_GOAL_PROMPT =
  'Pro vocal-space target: use Plate or Hall (decay 1.4–2.2 s, room size ≥ 0.55), set predelay tightly to 25–45 ms, and blend wet/dry mix at 22%–35%.';

export function evaluateReverbBonusGoal(params: ReverbParams): GoalEvaluation {
  if (params.wetMix >= 0.65 && params.decaySeconds >= 2.2) {
    return {
      status: 'warning',
      message:
        'Long decay mixed heavily washes out vocal clarity. Lower wet/dry mix or add predelay so words remain intelligible.',
    };
  }

  const ok =
    (params.preset === 'plate' || params.preset === 'hall') &&
    params.decaySeconds >= 1.4 &&
    params.decaySeconds <= 2.2 &&
    params.roomSize >= 0.55 &&
    params.predelayMs >= 25 &&
    params.predelayMs <= 45 &&
    params.wetMix >= 0.22 &&
    params.wetMix <= 0.35;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Lush upfront vocal depth — Plate/Hall tail blooms smoothly right after each consonant without blurring lyrics.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Choose Plate or Hall with decay 1.4–2.2 s, room size ≥ 0.55, predelay 25–45 ms, and wet/dry mix 22%–35%.',
  };
}

export function createReverbController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<ReverbParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_REVERB_PARAMS,
    initialSourceKind: 'dry-vocal',
    async buildGraph(ctx, initialParams, sourceKind) {
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'dry-vocal',
        sampleLoader,
      );
      const predelay = ctx.createDelay(0.25);
      const convolver = ctx.createConvolver();
      const dryBlend = ctx.createGain();
      const wetBlend = ctx.createGain();
      const mixOut = ctx.createGain();

      let lastIrKey = '';
      const applyParams = (p: ReverbParams) => {
        const now = ctx.currentTime;
        predelay.delayTime.setValueAtTime(Math.max(0, Math.min(0.2, p.predelayMs / 1000)), now);
        const wet = Math.max(0, Math.min(1, p.wetMix));
        wetBlend.gain.setValueAtTime(wet, now);
        dryBlend.gain.setValueAtTime(1 - wet, now);

        const irKey = `${p.preset}:${p.decaySeconds.toFixed(1)}:${p.roomSize.toFixed(2)}`;
        if (irKey !== lastIrKey) {
          lastIrKey = irKey;
          convolver.buffer = createProceduralImpulseResponse(ctx, {
            preset: p.preset,
            decaySeconds: p.decaySeconds,
            roomSize: p.roomSize,
          });
        }
      };

      applyParams(initialParams);

      source.sourceNode.connect(dryBlend);
      dryBlend.connect(mixOut);
      source.sourceNode.connect(predelay);
      predelay.connect(convolver);
      convolver.connect(wetBlend);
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
          predelay.disconnect();
          convolver.disconnect();
          dryBlend.disconnect();
          wetBlend.disconnect();
          mixOut.disconnect();
        },
      };
    },
  });
}
