/// <reference types="node" />
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AUDIO_SOURCE_CATALOG } from './sampleLoader';

const SAMPLES_DIR = resolve(process.cwd(), 'public/audio/samples');
const LICENSES_FILE = resolve(process.cwd(), 'AUDIO_LICENSES.md');
const MAX_TOTAL_BYTES = 2 * 1024 * 1024; // 2 MB cap for offline desktop packaging

describe('bundled CC0 audio assets and provenance registry', () => {
  it('bundles valid Ogg Vorbis clips for every catalog slot under the 2 MB budget', () => {
    let totalBytes = 0;

    for (const item of AUDIO_SOURCE_CATALOG) {
      const filePath = resolve(SAMPLES_DIR, `${item.id}.ogg`);
      expect(existsSync(filePath), `missing ${item.id}.ogg`).toBe(true);

      const stat = statSync(filePath);
      expect(stat.size, `${item.id}.ogg should be non-trivial`).toBeGreaterThan(4096);
      totalBytes += stat.size;

      const magic = readFileSync(filePath).subarray(0, 4).toString('ascii');
      expect(magic, `${item.id}.ogg should have OggS header`).toBe('OggS');
    }

    expect(totalBytes).toBeLessThan(MAX_TOTAL_BYTES);
  });

  it('documents verified CC0 provenance for every bundled clip in AUDIO_LICENSES.md', () => {
    expect(existsSync(LICENSES_FILE)).toBe(true);
    const content = readFileSync(LICENSES_FILE, 'utf8');

    expect(content).not.toMatch(/_TBD_/i);
    expect(content).not.toMatch(/Pending curation/i);
    expect(content).toContain('CC0 1.0 Universal');

    for (const item of AUDIO_SOURCE_CATALOG) {
      expect(content, `AUDIO_LICENSES.md missing ${item.id}`).toContain(item.id);
      expect(content, `AUDIO_LICENSES.md missing ${item.id}.ogg`).toContain(`${item.id}.ogg`);
    }
    expect(content).toContain('120');
  });
});
