import { isTauri } from '@tauri-apps/api/core';
import { load } from '@tauri-apps/plugin-store';

export const AUDIO_SETTINGS_SCHEMA_VERSION = 1;
export const DEFAULT_MASTER_VOLUME = 1;
export const DEFAULT_MUTED = false;
export const DEFAULT_CELEBRATION_SOUNDS_ENABLED = true;
export const AUDIO_SETTINGS_STORE_FILE = 'audio-settings.json';
export const AUDIO_SETTINGS_KEY = 'audioSettings';

export interface AudioSettingsRecord {
  readonly schemaVersion: number;
  readonly volume: number;
  readonly muted: boolean;
  readonly celebrationSoundsEnabled: boolean;
}

export interface AudioSettingsStorage {
  loadSettings(): Promise<unknown>;
  saveSettings(settings: AudioSettingsRecord): Promise<void>;
}

export interface MasterGainSource {
  getMultiplier(): number;
  subscribe(listener: (multiplier: number) => void): () => void;
}

export interface AudioSettingsStore extends MasterGainSource {
  readonly volume: number;
  readonly muted: boolean;
  readonly celebrationSoundsEnabled: boolean;
  readonly effectiveGainMultiplier: number;
  hydrate(): Promise<void>;
  setVolume(value: number): Promise<void>;
  toggleMute(): Promise<void>;
  toggleCelebrationSounds(): Promise<void>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function clampMasterVolume(value: number): number {
  if (!Number.isFinite(value)) {
    return DEFAULT_MASTER_VOLUME;
  }
  return Math.min(1, Math.max(0, value));
}

export function createDefaultAudioSettings(): AudioSettingsRecord {
  return {
    schemaVersion: AUDIO_SETTINGS_SCHEMA_VERSION,
    volume: DEFAULT_MASTER_VOLUME,
    muted: DEFAULT_MUTED,
    celebrationSoundsEnabled: DEFAULT_CELEBRATION_SOUNDS_ENABLED,
  };
}

export function parseAudioSettings(raw: unknown): AudioSettingsRecord {
  if (!isRecord(raw) || raw.schemaVersion !== AUDIO_SETTINGS_SCHEMA_VERSION) {
    return createDefaultAudioSettings();
  }

  const volume =
    typeof raw.volume === 'number' ? clampMasterVolume(raw.volume) : DEFAULT_MASTER_VOLUME;
  const muted = typeof raw.muted === 'boolean' ? raw.muted : DEFAULT_MUTED;
  const celebrationSoundsEnabled =
    typeof raw.celebrationSoundsEnabled === 'boolean'
      ? raw.celebrationSoundsEnabled
      : DEFAULT_CELEBRATION_SOUNDS_ENABLED;

  return {
    schemaVersion: AUDIO_SETTINGS_SCHEMA_VERSION,
    volume,
    muted,
    celebrationSoundsEnabled,
  };
}

export function getEffectiveGainMultiplier(settings: AudioSettingsRecord): number {
  return settings.muted ? 0 : clampMasterVolume(settings.volume);
}

async function loadAudioSettingsStore() {
  return await load(AUDIO_SETTINGS_STORE_FILE, { autoSave: false, defaults: {} });
}

export function createLocalAudioSettingsStorage(): AudioSettingsStorage {
  return {
    async loadSettings(): Promise<unknown> {
      if (isTauri()) {
        try {
          const store = await loadAudioSettingsStore();
          return await store.get<unknown>(AUDIO_SETTINGS_KEY);
        } catch (err) {
          console.error('Failed to load audio settings; using defaults', err);
          return null;
        }
      }

      try {
        const raw = globalThis.localStorage?.getItem(AUDIO_SETTINGS_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },

    async saveSettings(settings: AudioSettingsRecord): Promise<void> {
      if (isTauri()) {
        const store = await loadAudioSettingsStore();
        await store.set(AUDIO_SETTINGS_KEY, settings);
        await store.save();
        return;
      }

      try {
        globalThis.localStorage?.setItem(AUDIO_SETTINGS_KEY, JSON.stringify(settings));
      } catch {
        // Ignore browser preview storage errors
      }
    },
  };
}

export function createAudioSettingsStore(storage: AudioSettingsStorage): AudioSettingsStore {
  let settings = $state<AudioSettingsRecord>(createDefaultAudioSettings());
  let mutationVersion = 0;
  let writeQueue: Promise<void> = Promise.resolve();
  const listeners = new Set<(multiplier: number) => void>();

  let effectiveGainMultiplier = $derived(getEffectiveGainMultiplier(settings));

  function notify(): void {
    const multiplier = effectiveGainMultiplier;
    for (const listener of listeners) {
      listener(multiplier);
    }
  }

  function applySettings(next: AudioSettingsRecord): Promise<void> {
    mutationVersion += 1;
    settings = next;
    notify();
    const saveTask = writeQueue.then(
      () => storage.saveSettings(next),
      () => storage.saveSettings(next),
    );
    writeQueue = saveTask.catch(() => {});
    return saveTask;
  }

  return {
    get volume(): number {
      return settings.volume;
    },
    get muted(): boolean {
      return settings.muted;
    },
    get celebrationSoundsEnabled(): boolean {
      return settings.celebrationSoundsEnabled;
    },
    get effectiveGainMultiplier(): number {
      return effectiveGainMultiplier;
    },
    getMultiplier(): number {
      return getEffectiveGainMultiplier(settings);
    },
    subscribe(listener: (multiplier: number) => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    async hydrate(): Promise<void> {
      const startVersion = mutationVersion;
      const raw = await storage.loadSettings();
      if (mutationVersion !== startVersion) {
        return;
      }
      settings = parseAudioSettings(raw);
      notify();
    },
    async setVolume(value: number): Promise<void> {
      await applySettings({ ...settings, volume: clampMasterVolume(value) });
    },
    async toggleMute(): Promise<void> {
      await applySettings({ ...settings, muted: !settings.muted });
    },
    async toggleCelebrationSounds(): Promise<void> {
      await applySettings({
        ...settings,
        celebrationSoundsEnabled: !settings.celebrationSoundsEnabled,
      });
    },
  };
}

export const audioSettingsStore: AudioSettingsStore = createAudioSettingsStore(
  createLocalAudioSettingsStorage(),
);
