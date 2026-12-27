import { isTauri } from '@tauri-apps/api/core';
import { load } from '@tauri-apps/plugin-store';
import type { ProgressProfile } from './engine';

export const PROGRESS_STORE_FILE = 'progress.json';
export const PROGRESS_PROFILE_KEY = 'profile';

export interface ProgressStorage {
  loadProfile(): Promise<unknown>;
  saveProfile(profile: ProgressProfile): Promise<void>;
  clearProfile(): Promise<void>;
}

export function createTauriProgressStorage(): ProgressStorage {
  return {
    async loadProfile(): Promise<unknown> {
      if (isTauri()) {
        const store = await load(PROGRESS_STORE_FILE, { autoSave: false, defaults: {} });
        return await store.get<unknown>(PROGRESS_PROFILE_KEY);
      }

      try {
        const raw = globalThis.localStorage?.getItem(PROGRESS_PROFILE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    },

    async saveProfile(profile: ProgressProfile): Promise<void> {
      if (isTauri()) {
        const store = await load(PROGRESS_STORE_FILE, { autoSave: false, defaults: {} });
        await store.set(PROGRESS_PROFILE_KEY, profile);
        await store.save();
        return;
      }

      globalThis.localStorage?.setItem(PROGRESS_PROFILE_KEY, JSON.stringify(profile));
    },

    async clearProfile(): Promise<void> {
      if (isTauri()) {
        const store = await load(PROGRESS_STORE_FILE, { autoSave: false, defaults: {} });
        await store.delete(PROGRESS_PROFILE_KEY);
        await store.save();
        return;
      }

      globalThis.localStorage?.removeItem(PROGRESS_PROFILE_KEY);
    },
  };
}
