import type { AnalyserNodeLike, AudioContextLike, AudioService, GainNodeLike } from '../audioContext';
import { createEffectController, type EffectController, type GoalEvaluation } from '../effectRunner';
import { dbToLinear, linearToDb, MIN_DB } from '../levels';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from '../sampleLoader';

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

const FULL_RANGE_DB = Math.abs(MIN_DB);

function stepRelease(
  currentGainDb: number,
  floorDb: number,
  releaseMs: number,
  dtMs: number,
): { readonly phase: GatePhase; readonly gainDb: number } {
  const step = releaseMs <= 0 ? FULL_RANGE_DB : (Math.abs(floorDb) * dtMs) / releaseMs;
  const nextGain = Math.max(floorDb, currentGainDb - step);
  if (nextGain <= floorDb + 0.01) {
    return { phase: 'closed', gainDb: floorDb };
  }
  return { phase: 'release', gainDb: nextGain };
}

export function stepNoiseGateState(
  prev: NoiseGateState,
  inputDb: number,
  params: NoiseGateParams,
  dtMs: number,
): NoiseGateState {
  const safeDt = Math.max(0, dtMs);
  const floorDb = Math.min(0, Math.max(MIN_DB, params.rangeDb));
  const above = inputDb >= params.thresholdDb;

  let phase: GatePhase = prev.phase;
  let holdElapsedMs = prev.holdElapsedMs;
  let gainDb = Math.max(floorDb, Math.min(0, prev.gainDb));

  if (above) {
    phase = 'open';
    holdElapsedMs = 0;
    const attackStep = params.attackMs <= 0 ? FULL_RANGE_DB : (Math.abs(floorDb) * safeDt) / params.attackMs;
    gainDb = Math.min(0, gainDb + Math.max(attackStep, 0.5));
  } else if (prev.phase === 'open' || prev.phase === 'hold') {
    holdElapsedMs += safeDt;
    if (holdElapsedMs <= params.holdMs) {
      phase = 'hold';
      gainDb = 0;
    } else {
      const released = stepRelease(gainDb, floorDb, params.releaseMs, safeDt);
      phase = released.phase;
      gainDb = released.gainDb;
    }
  } else if (prev.phase === 'release') {
    const released = stepRelease(gainDb, floorDb, params.releaseMs, safeDt);
    phase = released.phase;
    gainDb = released.gainDb;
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

export const NOISE_GATE_BONUS_GOAL_PROMPT =
  'Pro natural-cleanup target: threshold -28 to -22 dB, fast attack ≤ 8 ms, hold 40–120 ms, release 120–240 ms, and moderate range (-22 to -35 dB) so tails breathe.';

export function evaluateNoiseGateBonusGoal(params: NoiseGateParams): GoalEvaluation {
  if (params.releaseMs <= 25 && params.thresholdDb >= -34) {
    return {
      status: 'warning',
      message:
        'Release is too fast — guitar note decays and word endings get chopped unnaturally. Raise release above 80 ms.',
    };
  }

  const ok =
    params.thresholdDb >= -28 &&
    params.thresholdDb <= -22 &&
    params.attackMs <= 8 &&
    params.holdMs >= 40 &&
    params.holdMs <= 120 &&
    params.releaseMs >= 120 &&
    params.releaseMs <= 240 &&
    params.rangeDb <= -22 &&
    params.rangeDb >= -35;

  if (ok) {
    return {
      status: 'achieved',
      message:
        'Natural studio gating — pick attacks stay crisp, chord tails hold smoothly, and hum fades cleanly instead of slamming shut.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Set threshold -28 to -22 dB, attack ≤ 8 ms, hold 40–120 ms, release 120–240 ms, and range between -22 and -35 dB.',
  };
}

export interface NoiseGateController extends EffectController<NoiseGateParams, NoiseGateState> {
  stepEnvelope(dtMs: number): NoiseGateState;
}

export function createNoiseGateController(
  audioService: AudioService,
  sampleLoader: SampleLoader = sharedSampleLoader,
): NoiseGateController {
  let state: NoiseGateState = createInitialGateState(DEFAULT_NOISE_GATE_PARAMS.rangeDb);
  let activeAnalyser: AnalyserNodeLike | null = null;
  let activeGateGain: GainNodeLike | null = null;
  let activeCtx: AudioContextLike | null = null;
  let buildToken = 0;
  const sampleBuf = new Float32Array(new ArrayBuffer(512 * Float32Array.BYTES_PER_ELEMENT));

  const base = createEffectController<NoiseGateParams, NoiseGateState>(audioService, {
    initialParams: DEFAULT_NOISE_GATE_PARAMS,
    initialSourceKind: 'noisy-guitar',
    async buildGraph(ctx, initialParams, sourceKind) {
      const myToken = ++buildToken;
      const source = await createLoopingSampleSource(
        ctx,
        sourceKind ?? 'noisy-guitar',
        sampleLoader,
      );
      if (myToken !== buildToken) {
        // A newer start/source switch superseded this load — return a no-op handle
        source.stop();
        return {
          dryOutput: source.sourceNode,
          wetOutput: source.sourceNode,
          sourceOrigin: source.origin,
          updateParams() {},
          getMetrics() {
            return state;
          },
          stop() {},
        };
      }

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
        sourceOrigin: source.origin,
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
          if (activeAnalyser === detector) {
            activeAnalyser = null;
            activeGateGain = null;
            activeCtx = null;
          }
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
