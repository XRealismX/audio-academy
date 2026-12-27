import { isTauri } from '@tauri-apps/api/core';
import { attachConsole, info } from '@tauri-apps/plugin-log';
import { load } from '@tauri-apps/plugin-store';
import { PROGRESS_STORE_FILE } from './progress/persistence';

export interface PluginStatus {
  readonly ready: boolean;
  readonly error: string | null;
}

export async function initPlugins(): Promise<PluginStatus> {
  if (!isTauri()) {
    return { ready: true, error: null };
  }

  try {
    await attachConsole();
    await load(PROGRESS_STORE_FILE, { autoSave: false, defaults: {} });
    await info('Audio Academy frontend ready');
    return { ready: true, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('Failed to initialize Tauri plugins:', message);
    return { ready: false, error: message };
  }
}
