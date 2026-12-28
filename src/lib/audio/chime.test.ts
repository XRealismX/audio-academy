import { describe, expect, it } from 'vitest';
import { playCompletionChime } from './chime';
import { createFakeAudioRig } from './testAudioFake';

describe('playCompletionChime', () => {
  it('plays a 2-note chime for Lessons and 3-note arpeggio for Badge unlocks', async () => {
    const rig = createFakeAudioRig();
    const playedLesson = await playCompletionChime('lesson', rig.audioService, {
      getMultiplier: () => 0.8,
      subscribe: () => () => {},
    });
    expect(playedLesson).toBe(true);
    expect(rig.oscillators).toHaveLength(2);

    const playedBadge = await playCompletionChime('badge', rig.audioService, {
      getMultiplier: () => 0.8,
      subscribe: () => () => {},
    });
    expect(playedBadge).toBe(true);
    expect(rig.oscillators).toHaveLength(5);
  });

  it('skips audio playback when master gain multiplier is 0 (muted)', async () => {
    const rig = createFakeAudioRig();
    const played = await playCompletionChime('badge', rig.audioService, {
      getMultiplier: () => 0,
      subscribe: () => () => {},
    });
    expect(played).toBe(false);
    expect(rig.createContext).not.toHaveBeenCalled();
  });
});
