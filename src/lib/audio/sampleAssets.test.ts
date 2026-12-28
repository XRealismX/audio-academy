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

  it('documents verified CC0 provenance on every table row in AUDIO_LICENSES.md', () => {
    expect(existsSync(LICENSES_FILE)).toBe(true);
    const content = readFileSync(LICENSES_FILE, 'utf8');

    expect(content).not.toMatch(/_TBD_/i);
    expect(content).not.toMatch(/Pending curation/i);

    const rows = content
      .split(/\r?\n/)
      .filter((line) => line.startsWith('| `'))
      .map((line) =>
        line
          .split('|')
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );

    expect(rows).toHaveLength(AUDIO_SOURCE_CATALOG.length);

    for (const item of AUDIO_SOURCE_CATALOG) {
      const row = rows.find((cells) => cells[0] === `\`${item.id}\``);
      expect(row, `AUDIO_LICENSES.md missing table row for ${item.id}`).toBeDefined();
      const [, fileCell, , sourceUrlCell, authorCell, licenseCell, attributionCell, bpmCell, statusCell] = row!;

      expect(fileCell).toBe(`\`public/audio/samples/${item.id}.ogg\``);
      expect(sourceUrlCell).toMatch(/https:\/\//);
      expect(authorCell.length).toBeGreaterThan(0);
      expect(licenseCell).toBe('CC0 1.0 Universal');
      expect(attributionCell).toBe('none');
      expect(statusCell).toBe('Verified');
      if (item.id === 'rhythmic-groove') {
        expect(bpmCell).toBe('120');
      }
    }
  });
});
