import type { AnalyserNodeLike, AudioContextLike, AudioService, GainNodeLike } from '../audioContext';
import { createEffectController, type EffectController } from '../effectRunner';
import { dbToLinear, linearToDb, MIN_DB } from '../levels';
import { createLoopingProceduralSource } from '../proceduralSources';
import type { GoalEvaluation } from './eq';

export type GatePhase = 'closed' | 'open' | 'hold' | 'release';

export interface NoiseGateParams {
  readonly thresholdDb: number;
  readonly attackMs: number;
  readonly holdMs: number;
  readonly releaseMs: number;
  readonly rangeDb: number;
}

export interface NoiseGateState {
  readonly phase: GatePhase;
  readonly holdElapsedMs: number;
  readonly gainDb: number;
  readonly levelDb: number;
}

export const DEFAULT_NOISE_GATE_PARAMS: NoiseGateParams = {
  thresholdDb: -50,
  attackMs: 5,
  holdMs: 80,
  releaseMs: 120,
  rangeDb: -36,
};

export function createInitialGateState(rangeDb = -40): NoiseGateState {
  return {
    phase: 'closed',
    holdElapsedMs: 0,
    gainDb: rangeDb,
    levelDb: MIN_DB,
  };
}

export function stepNoiseGateState(
  prev: NoiseGateState,
  inputDb: number,
  params: NoiseGateParams,
  dtMs: number,
): NoiseGateState {
  const safeDt = Math.max(0, dtMs);
  const floorDb = Math.min(0, Math.max(-60, params.rangeDb));
  const above = inputDb >= params.thresholdDb;

  let phase: GatePhase = prev.phase;
  let holdElapsedMs = prev.holdElapsedMs;
  let gainDb = Math.max(floorDb, Math.min(0, prev.gainDb));

  if (above) {
    phase = 'open';
    holdElapsedMs = 0;
    const attackStep = params.attackMs <= 0 ? 60 : (Math.abs(floorDb) * safeDt) / params.attackMs;
    gainDb = Math.min(0, gainDb + Math.max(attackStep, 0.5));
  } else if (prev.phase === 'open' || prev.phase === 'hold') {
    holdElapsedMs += safeDt;
    if (holdElapsedMs <= params.holdMs) {
      phase = 'hold';
      gainDb = 0;
    } else {
      phase = 'release';
      const releaseStep =
        params.releaseMs <= 0 ? 60 : (Math.abs(floorDb) * safeDt) / params.releaseMs;
      gainDb = Math.max(floorDb, gainDb - releaseStep);
      if (gainDb <= floorDb + 0.01) {
        phase = 'closed';
        gainDb = floorDb;
      }
    }
  } else if (prev.phase === 'release') {
    const releaseStep =
      params.releaseMs <= 0 ? 60 : (Math.abs(floorDb) * safeDt) / params.releaseMs;
    gainDb = Math.max(floorDb, gainDb - releaseStep);
    if (gainDb <= floorDb + 0.01) {
      phase = 'closed';
      gainDb = floorDb;
    }
  } else {
    phase = 'closed';
    gainDb = floorDb;
  }

  return {
    phase,
    holdElapsedMs,
    gainDb,
    levelDb: Math.max(MIN_DB, Math.min(0, inputDb)),
  };
}

export function evaluateNoiseGateGoal(params: NoiseGateParams): GoalEvaluation {
  if (params.releaseMs <= 25 && params.thresholdDb >= -34) {
    return {
      status: 'warning',
      message:
        'Release is too fast — guitar note decays and word endings get chopped unnaturally. Raise release above 80 ms.',
    };
  }

  const catchesHum = params.thresholdDb >= -32 && params.thresholdDb <= -18;
  const naturalRelease = params.releaseMs >= 80 && params.releaseMs <= 300;
  const quietRange = params.rangeDb <= -20;

  if (catchesHum && naturalRelease && quietRange) {
    return {
      status: 'achieved',
      message:
        'Clean silence — background amp hum drops away between chords while played notes ring out naturally.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Set threshold between -32 and -18 dB to mute hum, release between 80–300 ms for smooth tails, and range at -20 dB or deeper.',
  };
}

export interface NoiseGateController extends EffectController<NoiseGateParams, NoiseGateState> {
  stepEnvelope(dtMs: number): NoiseGateState;
}

export function createNoiseGateController(audioService: AudioService): NoiseGateController {
  let state: NoiseGateState = createInitialGateState(DEFAULT_NOISE_GATE_PARAMS.rangeDb);
  let activeAnalyser: AnalyserNodeLike | null = null;
  let activeGateGain: GainNodeLike | null = null;
  let activeCtx: AudioContextLike | null = null;
  const sampleBuf = new Float32Array(new ArrayBuffer(512 * Float32Array.BYTES_PER_ELEMENT));

  const base = createEffectController<NoiseGateParams, NoiseGateState>(audioService, {
    initialParams: DEFAULT_NOISE_GATE_PARAMS,
    buildGraph(ctx, initialParams) {
      const source = createLoopingProceduralSource(ctx, 'noisy-guitar');
      const detector = ctx.createAnalyser();
      detector.fftSize = 512;
      const gateGain = ctx.createGain();
      gateGain.gain.value = dbToLinear(initialParams.rangeDb);
      state = createInitialGateState(initialParams.rangeDb);

      activeAnalyser = detector;
      activeGateGain = gateGain;
      activeCtx = ctx;

      source.sourceNode.connect(detector);
      detector.connect(gateGain);
      source.start();

      return {
        dryOutput: source.sourceNode,
        wetOutput: gateGain,
        updateParams() {
          // Envelope follower reads updated params on next step
        },
        getMetrics() {
          return state;
        },
        stop() {
          source.stop();
          detector.disconnect();
          gateGain.disconnect();
          activeAnalyser = null;
          activeGateGain = null;
          activeCtx = null;
        },
      };
    },
  });

  return {
    ...base,
    stepEnvelope(dtMs: number): NoiseGateState {
      if (!activeAnalyser || !activeGateGain || !activeCtx) {
        return state;
      }
      activeAnalyser.getFloatTimeDomainData(sampleBuf);
      let sumSq = 0;
      for (let i = 0; i < sampleBuf.length; i++) {
        sumSq += sampleBuf[i] * sampleBuf[i];
      }
      const rms = Math.sqrt(sumSq / sampleBuf.length);
      const inputDb = rms > 0 ? Math.max(MIN_DB, linearToDb(rms)) : MIN_DB;
      state = stepNoiseGateState(state, inputDb, base.getParams(), dtMs);
      const linearGain = state.gainDb <= MIN_DB ? 0 : dbToLinear(state.gainDb);
      activeGateGain.gain.setTargetAtTime(linearGain, activeCtx.currentTime, 0.008);
      return state;
    },
  };
}
