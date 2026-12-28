import { getVersion as tauriGetVersion } from '@tauri-apps/api/app';
import { isTauri as tauriIsTauri } from '@tauri-apps/api/core';
import packageJson from '../../package.json';

export const FALLBACK_APP_VERSION: string = packageJson.version;

export interface AppVersionDeps {
  readonly isTauri?: () => boolean;
  readonly getVersion?: () => Promise<string>;
}

export function formatAppVersion(version: string): string {
  return `v${version.trim()}`;
}

export async function getAppVersion(deps: AppVersionDeps = {}): Promise<string> {
  const checkIsTauri = deps.isTauri ?? tauriIsTauri;
  if (!checkIsTauri()) {
    return FALLBACK_APP_VERSION;
  }

  const readVersion = deps.getVersion ?? tauriGetVersion;
  try {
    const version = (await readVersion()).trim();
    return version.length > 0 ? version : FALLBACK_APP_VERSION;
  } catch {
    return FALLBACK_APP_VERSION;
  }
}
