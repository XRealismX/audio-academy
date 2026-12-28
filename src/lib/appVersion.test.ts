import { describe, expect, it, vi } from 'vitest';
import packageJson from '../../package.json';
import { FALLBACK_APP_VERSION, formatAppVersion, getAppVersion } from './appVersion';

describe('appVersion', () => {
  it('formats version strings with a v prefix', () => {
    expect(FALLBACK_APP_VERSION).toBe(packageJson.version);
    expect(formatAppVersion('0.1.0')).toBe('v0.1.0');
  });

  it('uses Tauri getVersion when running inside Tauri', async () => {
    const getVersion = vi.fn().mockResolvedValue('0.4.2');
    const version = await getAppVersion({
      isTauri: () => true,
      getVersion,
    });

    expect(getVersion).toHaveBeenCalledOnce();
    expect(version).toBe('0.4.2');
  });

  it('falls back to package version outside Tauri or when Tauri lookup fails/returns blank', async () => {
    const getVersionOutside = vi.fn().mockResolvedValue('9.9.9');
    expect(
      await getAppVersion({ isTauri: () => false, getVersion: getVersionOutside }),
    ).toBe(packageJson.version);
    expect(getVersionOutside).not.toHaveBeenCalled();

    expect(
      await getAppVersion({
        isTauri: () => true,
        getVersion: vi.fn().mockRejectedValue(new Error('IPC unavailable')),
      }),
    ).toBe(packageJson.version);

    expect(
      await getAppVersion({
        isTauri: () => true,
        getVersion: vi.fn().mockResolvedValue('   '),
      }),
    ).toBe(packageJson.version);
  });
});
