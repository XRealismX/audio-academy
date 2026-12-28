import type { AudioContextLike, AudioService } from './audioContext';
import { createEffectController, type EffectController } from './effectRunner';
import { createHardClipCurve, dbToLinear } from './levels';
import { createProceduralImpulseResponse } from './proceduralSources';
import { createLoopingSampleSource, sharedSampleLoader, type SampleLoader } from './sampleLoader';

export type InlineExamplePreset =
  | 'frequency-octave'
  | 'waveform-harmonics'
  | 'amplitude-level'
  | 'decibels-half'
  | 'gain-staging-headroom'
  | 'clipping-peaks'
  | 'eq-mud-cut'
  | 'compression-vocal'
  | 'reverb-room'
  | 'delay-echo'
  | 'saturation-warmth'
  | 'chorus-width'
  | 'flanger-sweep'
  | 'noise-gate-hum'
  | 'limiter-peaks'
  | 'pitch-correction-snap';

export interface InlineExampleParams {
  readonly after: boolean;
}

function buildOscillatorComparison(
  ctx: AudioContextLike,
  initial: InlineExampleParams,
  apply: (
    osc: ReturnType<AudioContextLike['createOscillator']>,
    gain: ReturnType<AudioContextLike['createGain']>,
    after: boolean,
  ) => void,
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  apply(osc, gain, initial.after);
  osc.connect(gain);
  osc.start();
  return {
    dryOutput: gain,
    wetOutput: gain,
    updateParams(next: InlineExampleParams) {
      apply(osc, gain, next.after);
    },
    stop() {
      osc.stop();
      osc.disconnect();
      gain.disconnect();
    },
  };
}

export function createInlineExampleController(
  audioService: AudioService,
  preset: InlineExamplePreset,
  sampleLoader: SampleLoader = sharedSampleLoader,
): EffectController<InlineExampleParams> {
  return createEffectController(audioService, {
    initialParams: { after: false },
    async buildGraph(ctx, initial) {
      const now = () => ctx.currentTime;
      switch (preset) {
        case 'frequency-octave':
          return buildOscillatorComparison(ctx, initial, (osc, gain, after) => {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(after ? 440 : 220, now());
            gain.gain.setValueAtTime(0.65, now());
          });
        case 'waveform-harmonics':
          return buildOscillatorComparison(ctx, initial, (osc, gain, after) => {
            osc.type = after ? 'sawtooth' : 'sine';
            osc.frequency.setValueAtTime(220, now());
            gain.gain.setValueAtTime(after ? 0.45 : 0.65, now());
          });
        case 'amplitude-level':
          return buildOscillatorComparison(ctx, initial, (osc, gain, after) => {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now());
            gain.gain.setValueAtTime(after ? 0.85 : 0.25, now());
          });
        case 'decibels-half':
          return buildOscillatorComparison(ctx, initial, (osc, gain, after) => {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(440, now());
            gain.gain.setValueAtTime(after ? dbToLinear(-6) : 1.0, now());
          });
        case 'gain-staging-headroom':
          return buildOscillatorComparison(ctx, initial, (osc, gain, after) => {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(330, now());
            gain.gain.setValueAtTime(after ? dbToLinear(-12) : dbToLinear(-30), now());
          });
        case 'clipping-peaks': {
          const osc = ctx.createOscillator();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(220, now());
          const drive = ctx.createGain();
          const shaper = ctx.createWaveShaper();
          shaper.curve = createHardClipCurve();
          const apply = (after: boolean) =>
            drive.gain.setValueAtTime(after ? dbToLinear(9) : dbToLinear(-6), now());
          apply(initial.after);
          osc.connect(drive);
          drive.connect(shaper);
          osc.start();
          return {
            dryOutput: shaper,
            wetOutput: shaper,
            updateParams: (next) => apply(next.after),
            stop() {
              osc.stop();
              osc.disconnect();
              drive.disconnect();
              shaper.disconnect();
            },
          };
        }
        case 'eq-mud-cut': {
          const source = await createLoopingSampleSource(ctx, 'bass-vocal-mix', sampleLoader);
          const filter = ctx.createBiquadFilter();
          filter.type = 'peaking';
          filter.frequency.setValueAtTime(180, now());
          filter.Q.setValueAtTime(1.5, now());
          const apply = (after: boolean) => filter.gain.setValueAtTime(after ? -6 : 0, now());
          apply(initial.after);
          source.sourceNode.connect(filter);
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: filter,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              filter.disconnect();
            },
          };
        }
        case 'compression-vocal': {
          const source = await createLoopingSampleSource(ctx, 'dynamic-vocal', sampleLoader);
          const comp = ctx.createDynamicsCompressor();
          const makeup = ctx.createGain();
          const apply = (after: boolean) => {
            comp.threshold.setValueAtTime(after ? -24 : 0, now());
            comp.ratio.setValueAtTime(after ? 5 : 1, now());
            makeup.gain.setValueAtTime(after ? dbToLinear(5) : 1, now());
          };
          apply(initial.after);
          source.sourceNode.connect(comp);
          comp.connect(makeup);
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: makeup,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              comp.disconnect();
              makeup.disconnect();
            },
          };
        }
        case 'reverb-room': {
          const source = await createLoopingSampleSource(ctx, 'dry-vocal', sampleLoader);
          const convolver = ctx.createConvolver();
          convolver.buffer = createProceduralImpulseResponse(ctx, {
            preset: 'hall',
            decaySeconds: 1.8,
            roomSize: 0.7,
          });
          const wet = ctx.createGain();
          const dry = ctx.createGain();
          const out = ctx.createGain();
          const apply = (after: boolean) => {
            wet.gain.setValueAtTime(after ? 0.45 : 0, now());
            dry.gain.setValueAtTime(after ? 0.65 : 1, now());
          };
          apply(initial.after);
          source.sourceNode.connect(dry);
          dry.connect(out);
          source.sourceNode.connect(convolver);
          convolver.connect(wet);
          wet.connect(out);
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: out,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              convolver.disconnect();
              wet.disconnect();
              dry.disconnect();
              out.disconnect();
            },
          };
        }
        case 'delay-echo': {
          const source = await createLoopingSampleSource(ctx, 'rhythmic-groove', sampleLoader);
          const delay = ctx.createDelay(0.6);
          delay.delayTime.setValueAtTime(0.25, now());
          const fb = ctx.createGain();
          fb.gain.setValueAtTime(0.45, now());
          const wet = ctx.createGain();
          const out = ctx.createGain();
          const apply = (after: boolean) => wet.gain.setValueAtTime(after ? 0.5 : 0, now());
          apply(initial.after);
          source.sourceNode.connect(out);
          source.sourceNode.connect(delay);
          delay.connect(fb);
          fb.connect(delay);
          delay.connect(wet);
          wet.connect(out);
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: out,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              delay.disconnect();
              fb.disconnect();
              wet.disconnect();
              out.disconnect();
            },
          };
        }
        case 'saturation-warmth': {
          const source = await createLoopingSampleSource(ctx, 'thin-synth-bass', sampleLoader);
          const drive = ctx.createGain();
          const shaper = ctx.createWaveShaper();
          const curve = new Float32Array(new ArrayBuffer(257 * Float32Array.BYTES_PER_ELEMENT));
          for (let i = 0; i < curve.length; i++) {
            const x = (i * 2) / 256 - 1;
            curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2);
          }
          shaper.curve = curve;
          const apply = (after: boolean) => drive.gain.setValueAtTime(after ? 3.5 : 0.8, now());
          apply(initial.after);
          source.sourceNode.connect(drive);
          drive.connect(shaper);
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: shaper,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              drive.disconnect();
              shaper.disconnect();
            },
          };
        }
        case 'chorus-width': {
          const source = await createLoopingSampleSource(ctx, 'mono-guitar', sampleLoader);
          const delay = ctx.createDelay(0.08);
          delay.delayTime.setValueAtTime(0.022, now());
          const lfo = ctx.createOscillator();
          lfo.frequency.setValueAtTime(1.1, now());
          const depth = ctx.createGain();
          depth.gain.setValueAtTime(0.003, now());
          const wet = ctx.createGain();
          const out = ctx.createGain();
          const apply = (after: boolean) => wet.gain.setValueAtTime(after ? 0.6 : 0, now());
          apply(initial.after);
          source.sourceNode.connect(out);
          source.sourceNode.connect(delay);
          lfo.connect(depth);
          depth.connect(delay.delayTime);
          delay.connect(wet);
          wet.connect(out);
          lfo.start();
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: out,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              lfo.stop();
              lfo.disconnect();
              depth.disconnect();
              delay.disconnect();
              wet.disconnect();
              out.disconnect();
            },
          };
        }
        case 'flanger-sweep': {
          const source = await createLoopingSampleSource(ctx, 'drum-fill', sampleLoader);
          const delay = ctx.createDelay(0.04);
          delay.delayTime.setValueAtTime(0.005, now());
          const lfo = ctx.createOscillator();
          lfo.frequency.setValueAtTime(0.4, now());
          const depth = ctx.createGain();
          depth.gain.setValueAtTime(0.003, now());
          const fb = ctx.createGain();
          fb.gain.setValueAtTime(0.55, now());
          const wet = ctx.createGain();
          const out = ctx.createGain();
          const apply = (after: boolean) => wet.gain.setValueAtTime(after ? 0.65 : 0, now());
          apply(initial.after);
          source.sourceNode.connect(out);
          source.sourceNode.connect(delay);
          lfo.connect(depth);
          depth.connect(delay.delayTime);
          delay.connect(fb);
          fb.connect(delay);
          delay.connect(wet);
          wet.connect(out);
          lfo.start();
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: out,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              lfo.stop();
              lfo.disconnect();
              depth.disconnect();
              fb.disconnect();
              delay.disconnect();
              wet.disconnect();
              out.disconnect();
            },
          };
        }
        case 'noise-gate-hum': {
          const source = await createLoopingSampleSource(ctx, 'noisy-guitar', sampleLoader);
          const gate = ctx.createGain();
          const lfo = ctx.createOscillator();
          lfo.type = 'square';
          lfo.frequency.setValueAtTime(0.5, now());
          const lfoDepth = ctx.createGain();
          const apply = (after: boolean) => {
            gate.gain.setValueAtTime(after ? 0.52 : 1, now());
            lfoDepth.gain.setValueAtTime(after ? 0.48 : 0, now());
          };
          apply(initial.after);
          lfo.connect(lfoDepth);
          lfoDepth.connect(gate.gain);
          source.sourceNode.connect(gate);
          lfo.start();
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: gate,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              lfo.stop();
              lfo.disconnect();
              lfoDepth.disconnect();
              gate.disconnect();
            },
          };
        }
        case 'limiter-peaks': {
          const source = await createLoopingSampleSource(ctx, 'master-mix', sampleLoader);
          const drive = ctx.createGain();
          const comp = ctx.createDynamicsCompressor();
          comp.ratio.setValueAtTime(20, now());
          comp.threshold.setValueAtTime(0, now());
          const ceiling = ctx.createGain();
          const apply = (after: boolean) => {
            drive.gain.setValueAtTime(after ? dbToLinear(4) : 1, now());
            ceiling.gain.setValueAtTime(after ? dbToLinear(-1) : 1, now());
          };
          apply(initial.after);
          source.sourceNode.connect(drive);
          drive.connect(comp);
          comp.connect(ceiling);
          source.start();
          return {
            dryOutput: source.sourceNode,
            wetOutput: ceiling,
            updateParams: (next) => apply(next.after),
            stop() {
              source.stop();
              drive.disconnect();
              comp.disconnect();
              ceiling.disconnect();
            },
          };
        }
        case 'pitch-correction-snap':
          return buildOscillatorComparison(ctx, initial, (osc, gain, after) => {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(after ? 261.63 : 254, now());
            gain.gain.setValueAtTime(0.6, now());
          });
      }
    },
  });
}
