import { describe, expect, it, vi } from 'vitest';
import {
  AUDIO_SETTINGS_SCHEMA_VERSION,
  clampMasterVolume,
  createAudioSettingsStore,
  DEFAULT_CELEBRATION_SOUNDS_ENABLED,
  DEFAULT_MASTER_VOLUME,
  DEFAULT_MUTED,
  getEffectiveGainMultiplier,
  parseAudioSettings,
  type AudioSettingsRecord,
  type AudioSettingsStorage,
} from './settings.svelte';

function createMemoryAudioStorage(initial: unknown = null): AudioSettingsStorage {
  let rawJson: string | null = initial === null ? null : JSON.stringify(initial);
  return {
    async loadSettings() {
      return rawJson ? JSON.parse(rawJson) : null;
    },
    async saveSettings(settings: AudioSettingsRecord) {
      rawJson = JSON.stringify(settings);
    },
  };
}

describe('audio settings helpers', () => {
  it('clamps volume safely to [0, 1] and defaults invalid values to 1', () => {
    expect(clampMasterVolume(0.45)).toBe(0.45);
    expect(clampMasterVolume(-0.2)).toBe(0);
    expect(clampMasterVolume(1.8)).toBe(1);
    expect(clampMasterVolume(Number.NaN)).toBe(DEFAULT_MASTER_VOLUME);
    expect(clampMasterVolume(Number.POSITIVE_INFINITY)).toBe(DEFAULT_MASTER_VOLUME);
  });

  it('parses stored settings and falls back cleanly on missing or bad schemaVersion', () => {
    expect(parseAudioSettings(null)).toEqual({
      schemaVersion: AUDIO_SETTINGS_SCHEMA_VERSION,
      volume: DEFAULT_MASTER_VOLUME,
      muted: DEFAULT_MUTED,
      celebrationSoundsEnabled: DEFAULT_CELEBRATION_SOUNDS_ENABLED,
    });
    expect(
      parseAudioSettings({ schemaVersion: 99, volume: 0.3, muted: true }),
    ).toEqual({
      schemaVersion: AUDIO_SETTINGS_SCHEMA_VERSION,
      volume: DEFAULT_MASTER_VOLUME,
      muted: DEFAULT_MUTED,
      celebrationSoundsEnabled: DEFAULT_CELEBRATION_SOUNDS_ENABLED,
    });
    expect(
      parseAudioSettings({ schemaVersion: 1, volume: 1.5, muted: true }),
    ).toEqual({
      schemaVersion: AUDIO_SETTINGS_SCHEMA_VERSION,
      volume: 1,
      muted: true,
      celebrationSoundsEnabled: DEFAULT_CELEBRATION_SOUNDS_ENABLED,
    });
  });

  it('computes effective gain multiplier as 0 when muted and volume otherwise', () => {
    expect(
      getEffectiveGainMultiplier({
        schemaVersion: 1,
        volume: 0.6,
        muted: false,
        celebrationSoundsEnabled: true,
      }),
    ).toBe(0.6);
    expect(
      getEffectiveGainMultiplier({
        schemaVersion: 1,
        volume: 0.6,
        muted: true,
        celebrationSoundsEnabled: true,
      }),
    ).toBe(0);
  });
});

describe('createAudioSettingsStore', () => {
  it('persists volume and mute, restores previous volume on unmute, and notifies subscribers', async () => {
    const storage = createMemoryAudioStorage();
    const store = createAudioSettingsStore(storage);
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);

    await store.setVolume(0.4);
    expect(store.volume).toBe(0.4);
    expect(store.muted).toBe(false);
    expect(store.getMultiplier()).toBe(0.4);
    expect(listener).toHaveBeenLastCalledWith(0.4);

    await store.toggleMute();
    expect(store.muted).toBe(true);
    expect(store.volume).toBe(0.4);
    expect(store.getMultiplier()).toBe(0);
    expect(listener).toHaveBeenLastCalledWith(0);

    await store.toggleMute();
    expect(store.muted).toBe(false);
    expect(store.volume).toBe(0.4);
    expect(store.getMultiplier()).toBe(0.4);
    expect(listener).toHaveBeenLastCalledWith(0.4);

    unsubscribe();
    listener.mockClear();
    await store.setVolume(0.7);
    expect(listener).not.toHaveBeenCalled();

    expect(store.celebrationSoundsEnabled).toBe(true);
    await store.toggleCelebrationSounds();
    expect(store.celebrationSoundsEnabled).toBe(false);

    // Fresh store hydrates persisted state independently of ProgressProfile
    const restarted = createAudioSettingsStore(storage);
    await restarted.hydrate();
    expect(restarted.volume).toBe(0.7);
    expect(restarted.muted).toBe(false);
    expect(restarted.celebrationSoundsEnabled).toBe(false);
    expect(restarted.getMultiplier()).toBe(0.7);
  });

  it('ignores stale hydration results when the Learner adjusts volume before hydrate resolves', async () => {
    let resolveLoad!: (value: unknown) => void;
    const storage: AudioSettingsStorage = {
      loadSettings: () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
      saveSettings: async () => {},
    };

    const store = createAudioSettingsStore(storage);
    const hydratePromise = store.hydrate();
    await store.setVolume(0.25);

    resolveLoad({ schemaVersion: 1, volume: 0.9, muted: true });
    await hydratePromise;

    expect(store.volume).toBe(0.25);
    expect(store.muted).toBe(false);
  });
});
