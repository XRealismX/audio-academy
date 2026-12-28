import type { AudioService } from '../audioContext';
import { createEffectController, type EffectController } from '../effectRunner';
import {
  createLoopingProceduralSource,
  createProceduralImpulseResponse,
  type ReverbPreset,
} from '../proceduralSources';
import type { GoalEvaluation } from './eq';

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

export function createReverbController(audioService: AudioService): EffectController<ReverbParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_REVERB_PARAMS,
    buildGraph(ctx, initialParams) {
      const source = createLoopingProceduralSource(ctx, 'dry-vocal');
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
        dryBlend.gain.setValueAtTime(1 - wet * 0.5, now);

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
