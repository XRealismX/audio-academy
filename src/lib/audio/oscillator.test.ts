import { describe, expect, it } from 'vitest';
import {
  createOscillatorController,
  DEFAULT_FREQUENCY_HZ,
  MAX_FREQUENCY_HZ,
  MIN_FREQUENCY_HZ,
} from './oscillator';
import { createFakeAudioRig } from './testAudioFake';

describe('createOscillatorController', () => {
  it('starts stopped at default frequency without touching AudioContext', () => {
    const rig = createFakeAudioRig();
    const controller = createOscillatorController(rig.audioService);

    expect(controller.isPlaying()).toBe(false);
    expect(controller.getFrequency()).toBe(DEFAULT_FREQUENCY_HZ);
    expect(rig.createContext).not.toHaveBeenCalled();
  });

  it('connects oscillator -> gain -> analyser -> destination and starts playback on start()', async () => {
    const rig = createFakeAudioRig();
    const controller = createOscillatorController(rig.audioService);

    await controller.start();

    expect(rig.createContext).toHaveBeenCalledTimes(1);
    expect(rig.oscillators).toHaveLength(1);
    expect(rig.gains).toHaveLength(1);
    expect(rig.analysers).toHaveLength(1);

    const osc = rig.oscillators[0];
    const gain = rig.gains[0];
    const analyser = rig.analysers[0];

    expect(osc.type).toBe('sine');
    expect(osc.frequency.setValueAtTime).toHaveBeenCalledWith(440, rig.context.currentTime);
    expect(gain.gain.value).toBe(0.25);
    expect(analyser.fftSize).toBe(2048);
    expect(osc.connections).toEqual([analyser, gain]);
    expect(gain.connections).toEqual([rig.context.destination]);
    expect(analyser.connections).toEqual([]);
    expect(osc.start).toHaveBeenCalledTimes(1);
    expect(controller.isPlaying()).toBe(true);
  });

  it('updates live oscillator frequency and clamps out-of-range values', async () => {
    const rig = createFakeAudioRig();
    const controller = createOscillatorController(rig.audioService);

    await controller.start();
    controller.setFrequency(880);

    expect(controller.getFrequency()).toBe(880);
    expect(rig.oscillators[0].frequency.setValueAtTime).toHaveBeenLastCalledWith(
      880,
      rig.context.currentTime,
    );

    controller.setFrequency(20);
    expect(controller.getFrequency()).toBe(MIN_FREQUENCY_HZ);

    controller.setFrequency(10000);
    expect(controller.getFrequency()).toBe(MAX_FREQUENCY_HZ);
  });

  it('stores frequency changes while stopped without creating an AudioContext', async () => {
    const rig = createFakeAudioRig();
    const controller = createOscillatorController(rig.audioService);

    controller.setFrequency(220);
    expect(controller.getFrequency()).toBe(220);
    expect(rig.createContext).not.toHaveBeenCalled();

    await controller.start();
    expect(rig.oscillators[0].frequency.setValueAtTime).toHaveBeenCalledWith(
      220,
      rig.context.currentTime,
    );
  });

  it('returns live time-domain samples while playing and zeroed samples when stopped', async () => {
    const rig = createFakeAudioRig();
    rig.setTimeDomainWave([0, 0.5, 1, 0.5, 0, -0.5, -1, -0.5]);
    const controller = createOscillatorController(rig.audioService);

    const stoppedSamples = controller.getWaveformSamples();
    expect(stoppedSamples.every((sample) => sample === 0)).toBe(true);

    await controller.start();
    const liveSamples = controller.getWaveformSamples();
    expect(liveSamples[1]).toBe(0.5);
    expect(liveSamples[2]).toBe(1);
    expect(liveSamples[6]).toBe(-1);

    controller.stop();
    const afterStop = controller.getWaveformSamples();
    expect(afterStop.every((sample) => sample === 0)).toBe(true);
  });

  it('stops and disconnects nodes cleanly and is idempotent across stop() and dispose()', async () => {
    const rig = createFakeAudioRig();
    const controller = createOscillatorController(rig.audioService);

    await controller.start();
    controller.stop();
    controller.stop();
    controller.dispose();

    expect(controller.isPlaying()).toBe(false);
    expect(rig.oscillators[0].stop).toHaveBeenCalledTimes(1);
    expect(rig.oscillators[0].disconnect).toHaveBeenCalledTimes(1);
    expect(rig.gains[0].disconnect).toHaveBeenCalledTimes(1);
    expect(rig.analysers[0].disconnect).toHaveBeenCalledTimes(1);
  });

  it('prevents orphaned oscillators when start() is called concurrently or cancelled mid-resume', async () => {
    const rig = createFakeAudioRig();
    let resolveResume!: () => void;
    rig.context.resume = () =>
      new Promise<void>((resolve) => {
        resolveResume = resolve;
      });

    const controller = createOscillatorController(rig.audioService);

    const firstStart = controller.start();
    const secondStart = controller.start();
    resolveResume();
    await Promise.all([firstStart, secondStart]);

    expect(rig.oscillators).toHaveLength(1);
    controller.stop();

    // Cancel a pending start() via dispose() before acquireContext resolves
    const cancelledStart = controller.start();
    controller.dispose();
    resolveResume();
    await cancelledStart;

    expect(rig.oscillators).toHaveLength(1);
    expect(controller.isPlaying()).toBe(false);
  });
});
