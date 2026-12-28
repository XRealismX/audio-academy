import type {
  AnalyserNodeLike,
  AudioContextLike,
  AudioNodeLike,
  AudioService,
  GainNodeLike,
} from './audioContext';
import { linearToDb, MIN_DB } from './levels';
import type { ProceduralSourceKind } from './proceduralSources';
import type { SampleSourceOrigin } from './sampleLoader';
import { audioSettingsStore, type MasterGainSource } from './settings.svelte';

const SAFE_OUTPUT_GAIN = 0.25;
const ANALYSER_FFT_SIZE = 2048;

export type FeedbackStatus = 'achieved' | 'adjust' | 'warning';

export interface GoalEvaluation {
  readonly status: FeedbackStatus;
  readonly message: string;
}

export interface EffectGraphHandle<TParams, TMetrics = Record<string, never>> {
  readonly dryOutput: AudioNodeLike;
  readonly wetOutput: AudioNodeLike;
  readonly sourceOrigin?: SampleSourceOrigin;
  updateParams(params: TParams, ctx: AudioContextLike): void;
  getMetrics?(): TMetrics;
  stop(): void;
}

export interface EffectTransportController {
  start(): Promise<void>;
  stop(): void;
  dispose(): void;
  isPlaying(): boolean;
  setBypassed(bypassed: boolean): void;
  isBypassed(): boolean;
  getSourceKind?(): ProceduralSourceKind;
  setSourceKind?(kind: ProceduralSourceKind): Promise<void>;
  getSourceOrigin?(): SampleSourceOrigin | null;
  getWaveformSamples(): Float32Array<ArrayBuffer>;
  getPeakDbfs(): number;
}

export interface EffectController<TParams, TMetrics = Record<string, never>>
  extends EffectTransportController {
  setParams(params: TParams): void;
  getParams(): TParams;
  getMetrics(): TMetrics | null;
}

export interface EffectControllerConfig<TParams, TMetrics = Record<string, never>> {
  readonly initialParams: TParams;
  readonly initialSourceKind?: ProceduralSourceKind;
  readonly masterGain?: MasterGainSource;
  normalizeParams?(params: TParams): TParams;
  buildGraph(
    ctx: AudioContextLike,
    initialParams: TParams,
    sourceKind?: ProceduralSourceKind,
  ): EffectGraphHandle<TParams, TMetrics> | Promise<EffectGraphHandle<TParams, TMetrics>>;
}

function allocateSampleBuffer(length: number): Float32Array<ArrayBuffer> {
  return new Float32Array(new ArrayBuffer(length * Float32Array.BYTES_PER_ELEMENT));
}

export function createEffectController<TParams, TMetrics = Record<string, never>>(
  audioService: AudioService,
  config: EffectControllerConfig<TParams, TMetrics>,
): EffectController<TParams, TMetrics> {
  const masterGain = config.masterGain ?? audioSettingsStore;

  let params = config.initialParams;
  let sourceKind = config.initialSourceKind;
  let sourceOrigin: SampleSourceOrigin | null = null;
  let bypassed = false;
  let playing = false;
  let starting = false;
  let generation = 0;

  let context: AudioContextLike | null = null;
  let graph: EffectGraphHandle<TParams, TMetrics> | null = null;
  let dryGate: GainNodeLike | null = null;
  let wetGate: GainNodeLike | null = null;
  let analyser: AnalyserNodeLike | null = null;
  let outputGain: GainNodeLike | null = null;
  let unsubscribeMasterGain: (() => void) | null = null;
  let waveformBuffer = allocateSampleBuffer(ANALYSER_FFT_SIZE);

  function applyBypassGains(): void {
    if (!context || !dryGate || !wetGate) return;
    const dryVal = bypassed ? 1 : 0;
    const wetVal = bypassed ? 0 : 1;
    dryGate.gain.value = dryVal;
    dryGate.gain.setValueAtTime(dryVal, context.currentTime);
    wetGate.gain.value = wetVal;
    wetGate.gain.setValueAtTime(wetVal, context.currentTime);
  }

  function stop(): void {
    generation += 1;
    starting = false;

    if (unsubscribeMasterGain) {
      unsubscribeMasterGain();
      unsubscribeMasterGain = null;
    }

    if (graph) {
      graph.stop();
      graph = null;
    }

    if (dryGate) {
      dryGate.disconnect();
      dryGate = null;
    }

    if (wetGate) {
      wetGate.disconnect();
      wetGate = null;
    }

    if (analyser) {
      analyser.disconnect();
      analyser = null;
    }

    if (outputGain) {
      outputGain.disconnect();
      outputGain = null;
    }

    playing = false;
    sourceOrigin = null;
    waveformBuffer.fill(0);
  }

  function getWaveformSamples(): Float32Array<ArrayBuffer> {
    if (!playing || !analyser) {
      waveformBuffer.fill(0);
      return waveformBuffer;
    }
    analyser.getFloatTimeDomainData(waveformBuffer);
    return waveformBuffer;
  }

  async function start(): Promise<void> {
    if (playing || starting) return;

    starting = true;
    const startGeneration = generation;
    const requestedSource = sourceKind;

    try {
      const ctx = await audioService.acquireContext();
      if (startGeneration !== generation) {
        return;
      }

      context = ctx;
      const builtGraph = await config.buildGraph(ctx, params, requestedSource);
      if (startGeneration !== generation) {
        builtGraph.stop();
        return;
      }

      // Apply any parameter updates made while async sample loading was in flight
      builtGraph.updateParams(params, ctx);

      graph = builtGraph;
      sourceOrigin = builtGraph.sourceOrigin ?? null;

      const dryNode = ctx.createGain();
      dryGate = dryNode;
      const wetNode = ctx.createGain();
      wetGate = wetNode;
      const analyserNode = ctx.createAnalyser();
      analyser = analyserNode;
      analyserNode.fftSize = ANALYSER_FFT_SIZE;

      const outNode = ctx.createGain();
      outputGain = outNode;
      const applyOutputGain = (multiplier: number) => {
        const scaled = SAFE_OUTPUT_GAIN * multiplier;
        outNode.gain.value = scaled;
        outNode.gain.setValueAtTime(scaled, ctx.currentTime);
      };
      applyOutputGain(masterGain.getMultiplier());

      unsubscribeMasterGain = masterGain.subscribe((multiplier) => {
        if (outputGain && context) {
          applyOutputGain(multiplier);
        }
      });

      builtGraph.dryOutput.connect(dryNode);
      builtGraph.wetOutput.connect(wetNode);
      dryNode.connect(analyserNode);
      wetNode.connect(analyserNode);
      analyserNode.connect(outNode);
      outNode.connect(ctx.destination);

      applyBypassGains();

      if (waveformBuffer.length !== analyserNode.fftSize) {
        waveformBuffer = allocateSampleBuffer(analyserNode.fftSize);
      }

      playing = true;
    } catch (err) {
      if (startGeneration === generation) {
        stop();
      }
      throw err;
    } finally {
      if (startGeneration === generation) {
        starting = false;
      }
    }
  }

  const controller: EffectController<TParams, TMetrics> = {
    start,

    stop,

    dispose(): void {
      stop();
      context = null;
    },

    isPlaying(): boolean {
      return playing;
    },

    setBypassed(nextBypassed: boolean): void {
      bypassed = nextBypassed;
      applyBypassGains();
    },

    isBypassed(): boolean {
      return bypassed;
    },

    setParams(nextParams: TParams): void {
      const normalized = config.normalizeParams ? config.normalizeParams(nextParams) : nextParams;
      params = normalized;
      if (graph && context) {
        graph.updateParams(normalized, context);
      }
    },

    getParams(): TParams {
      return params;
    },

    getMetrics(): TMetrics | null {
      return graph?.getMetrics?.() ?? null;
    },

    getWaveformSamples,

    getPeakDbfs(): number {
      const samples = getWaveformSamples();
      let maxAbs = 0;
      for (let i = 0; i < samples.length; i++) {
        const abs = Math.abs(samples[i]);
        if (abs > maxAbs) maxAbs = abs;
      }
      if (maxAbs <= 0) return MIN_DB;
      return Math.max(MIN_DB, linearToDb(maxAbs));
    },
  };

  const initialSourceKind = config.initialSourceKind;
  if (initialSourceKind !== undefined) {
    return {
      ...controller,
      getSourceKind(): ProceduralSourceKind {
        return sourceKind ?? initialSourceKind;
      },
      getSourceOrigin(): SampleSourceOrigin | null {
        return sourceOrigin;
      },
      async setSourceKind(nextKind: ProceduralSourceKind): Promise<void> {
        const wasActive = playing || starting;
        sourceKind = nextKind;
        if (!wasActive) {
          return;
        }
        stop();
        await start();
      },
    };
  }

  return controller;
}
