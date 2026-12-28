import { sharedAudioService, type AudioService } from './audioContext';
import { audioSettingsStore, type MasterGainSource } from './settings.svelte';

export type ChimeTier = 'lesson' | 'badge';

const CHIME_NOTES: Record<ChimeTier, readonly number[]> = {
  lesson: [523.25, 659.25], // C5 -> E5
  badge: [523.25, 659.25, 783.99], // C5 -> E5 -> G5
};

export async function playCompletionChime(
  tier: ChimeTier,
  audioService: AudioService = sharedAudioService,
  masterGain: MasterGainSource = audioSettingsStore,
): Promise<boolean> {
  const gainMultiplier = masterGain.getMultiplier();
  if (gainMultiplier <= 0) {
    return false;
  }

  try {
    const ctx = await audioService.acquireContext();
    const notes = CHIME_NOTES[tier];
    const startTime = ctx.currentTime;
    const peakGain = 0.14 * gainMultiplier;

    notes.forEach((freq, idx) => {
      const noteStart = startTime + idx * 0.085;
      const noteEnd = noteStart + 0.26;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, noteStart);
      env.gain.setValueAtTime(0.0001, noteStart);
      env.gain.linearRampToValueAtTime(peakGain, noteStart + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, noteEnd);

      osc.connect(env);
      env.connect(ctx.destination);
      osc.start(noteStart);
      osc.stop(noteEnd + 0.02);
    });

    return true;
  } catch {
    return false;
  }
}
