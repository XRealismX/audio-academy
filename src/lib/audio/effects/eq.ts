import type { AudioService, BiquadFilterNodeLike } from '../audioContext';
import { createEffectController, type EffectController } from '../effectRunner';
import { createLoopingProceduralSource } from '../proceduralSources';

export interface EqParams {
  readonly lowShelfFreqHz: number;
  readonly lowShelfGainDb: number;
  readonly lowMidFreqHz: number;
  readonly lowMidGainDb: number;
  readonly lowMidQ: number;
  readonly midFreqHz: number;
  readonly midGainDb: number;
  readonly midQ: number;
  readonly highShelfFreqHz: number;
  readonly highShelfGainDb: number;
}

export const DEFAULT_EQ_PARAMS: EqParams = {
  lowShelfFreqHz: 90,
  lowShelfGainDb: 0,
  lowMidFreqHz: 180,
  lowMidGainDb: 0,
  lowMidQ: 1.5,
  midFreqHz: 2800,
  midGainDb: 0,
  midQ: 1.2,
  highShelfFreqHz: 8500,
  highShelfGainDb: 0,
};

export const EQ_RESPONSE_FREQUENCIES = new Float32Array(
  Array.from({ length: 48 }, (_, index) => {
    const t = index / 47;
    return 20 * Math.pow(1000, t);
  }),
);

export function computeEqCurveDb(
  filters: readonly BiquadFilterNodeLike[],
  frequencies: Float32Array<ArrayBuffer>,
): Float32Array<ArrayBuffer> {
  const totalDb = new Float32Array(new ArrayBuffer(frequencies.length * Float32Array.BYTES_PER_ELEMENT));
  const mag = new Float32Array(new ArrayBuffer(frequencies.length * Float32Array.BYTES_PER_ELEMENT));
  const phase = new Float32Array(new ArrayBuffer(frequencies.length * Float32Array.BYTES_PER_ELEMENT));

  for (const filter of filters) {
    filter.getFrequencyResponse(frequencies, mag, phase);
    for (let i = 0; i < frequencies.length; i++) {
      const m = Math.max(1e-6, mag[i]);
      totalDb[i] += 20 * Math.log10(m);
    }
  }
  return totalDb;
}

export function previewEqCurveDb(
  params: EqParams,
  frequencies: Float32Array<ArrayBuffer> = EQ_RESPONSE_FREQUENCIES,
): readonly number[] {
  const bands: Array<{ type: BiquadFilterType; freq: number; gain: number; q: number }> = [
    { type: 'lowshelf', freq: params.lowShelfFreqHz, gain: params.lowShelfGainDb, q: 0.7 },
    { type: 'peaking', freq: params.lowMidFreqHz, gain: params.lowMidGainDb, q: params.lowMidQ },
    { type: 'peaking', freq: params.midFreqHz, gain: params.midGainDb, q: params.midQ },
    { type: 'highshelf', freq: params.highShelfFreqHz, gain: params.highShelfGainDb, q: 0.7 },
  ];

  const out: number[] = [];
  for (let i = 0; i < frequencies.length; i++) {
    const freq = Math.max(10, frequencies[i]);
    let db = 0;
    for (const band of bands) {
      const logRatio = Math.log2(freq / Math.max(10, band.freq));
      if (band.type === 'peaking') {
        const bw = Math.max(0.15, 1.5 / Math.max(0.2, band.q));
        db += band.gain * Math.exp(-((logRatio / bw) ** 2));
      } else if (band.type === 'lowshelf') {
        db += band.gain * (1 / (1 + Math.exp(logRatio * 3)));
      } else {
        db += band.gain * (1 / (1 + Math.exp(-logRatio * 3)));
      }
    }
    out.push(Math.max(-18, Math.min(18, db)));
  }
  return out;
}

export interface GoalEvaluation {
  readonly status: 'achieved' | 'adjust' | 'warning';
  readonly message: string;
}

export function evaluateEqGoal(params: EqParams): GoalEvaluation {
  if ((params.midGainDb >= 9 && params.midQ >= 3.5) || (params.lowMidGainDb >= 9 && params.lowMidQ >= 3.5)) {
    return {
      status: 'warning',
      message:
        'A narrow +9 dB or larger boost creates piercing resonance. Pull the gain back or widen Q for a smoother tone.',
    };
  }

  const cutMud = params.lowMidFreqHz >= 100 && params.lowMidFreqHz <= 320 && params.lowMidGainDb <= -3;
  const clarifiedVocal = params.midFreqHz >= 1500 && params.midFreqHz <= 5000 && params.midGainDb >= 1.5 && params.midGainDb <= 7;

  if (cutMud && clarifiedVocal) {
    return {
      status: 'achieved',
      message:
        'Nice separation — cutting low-mid mud around 100–320 Hz while gently lifting vocal presence lets both sit clearly.',
    };
  }

  if (cutMud) {
    return {
      status: 'adjust',
      message:
        'Good mud cut on the low-mid band. Try a gentle +2 to +5 dB lift in the high-mid band (1.5–5 kHz) to bring the vocal forward.',
    };
  }

  return {
    status: 'adjust',
    message:
      'Cut the low-mid band between 100–320 Hz by at least -3 dB to clear room for the vocal, then lift vocal clarity gently.',
  };
}

export function createEqController(audioService: AudioService): EffectController<EqParams> {
  return createEffectController(audioService, {
    initialParams: DEFAULT_EQ_PARAMS,
    buildGraph(ctx, initialParams) {
      const source = createLoopingProceduralSource(ctx, 'bass-vocal-mix');
      const lowShelf = ctx.createBiquadFilter();
      const lowMid = ctx.createBiquadFilter();
      const mid = ctx.createBiquadFilter();
      const highShelf = ctx.createBiquadFilter();

      lowShelf.type = 'lowshelf';
      lowMid.type = 'peaking';
      mid.type = 'peaking';
      highShelf.type = 'highshelf';

      const applyParams = (p: EqParams) => {
        const now = ctx.currentTime;
        lowShelf.frequency.setValueAtTime(p.lowShelfFreqHz, now);
        lowShelf.gain.setValueAtTime(p.lowShelfGainDb, now);
        lowMid.frequency.setValueAtTime(p.lowMidFreqHz, now);
        lowMid.gain.setValueAtTime(p.lowMidGainDb, now);
        lowMid.Q.setValueAtTime(p.lowMidQ, now);
        mid.frequency.setValueAtTime(p.midFreqHz, now);
        mid.gain.setValueAtTime(p.midGainDb, now);
        mid.Q.setValueAtTime(p.midQ, now);
        highShelf.frequency.setValueAtTime(p.highShelfFreqHz, now);
        highShelf.gain.setValueAtTime(p.highShelfGainDb, now);
      };

      applyParams(initialParams);

      source.sourceNode.connect(lowShelf);
      lowShelf.connect(lowMid);
      lowMid.connect(mid);
      mid.connect(highShelf);
      source.start();

      return {
        dryOutput: source.sourceNode,
        wetOutput: highShelf,
        updateParams(next) {
          applyParams(next);
        },
        stop() {
          source.stop();
          lowShelf.disconnect();
          lowMid.disconnect();
          mid.disconnect();
          highShelf.disconnect();
        },
      };
    },
  });
}
