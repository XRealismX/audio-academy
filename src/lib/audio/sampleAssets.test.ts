/// <reference types="node" />
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ALLOWED_AUDIO_LICENSES, AUDIO_CREDITS, CC_BY_4_DEED_URL } from './audioCredits';
import { parseOggVorbisDurationSeconds } from './oggDuration';
import { AUDIO_SOURCE_CATALOG } from './sampleLoader';

const SAMPLES_DIR = resolve(process.cwd(), 'public/audio/samples');
const LICENSES_FILE = resolve(process.cwd(), 'AUDIO_LICENSES.md');
const MAX_TOTAL_BYTES = 5 * 1024 * 1024; // 5 MB cap for offline desktop packaging
const MIN_DURATION_SECONDS = 7.5;
const MAX_DURATION_SECONDS = 20.0;

describe('bundled Audio Sources and provenance registry', () => {
  it('bundles valid 7.5–20 s Ogg Vorbis Audio Sources for every catalog slot under the 5 MB budget', () => {
    let totalBytes = 0;

    for (const item of AUDIO_SOURCE_CATALOG) {
      const filePath = resolve(SAMPLES_DIR, `${item.id}.ogg`);
      expect(existsSync(filePath), `missing ${item.id}.ogg`).toBe(true);

      const stat = statSync(filePath);
      expect(stat.size, `${item.id}.ogg should be non-trivial`).toBeGreaterThan(4096);
      totalBytes += stat.size;

      const bytes = readFileSync(filePath);
      const magic = bytes.subarray(0, 4).toString('ascii');
      expect(magic, `${item.id}.ogg should have OggS header`).toBe('OggS');

      const durationSeconds = parseOggVorbisDurationSeconds(bytes);
      expect(durationSeconds, `${item.id}.ogg duration (${durationSeconds.toFixed(2)}s)`).toBeGreaterThanOrEqual(
        MIN_DURATION_SECONDS,
      );
      expect(durationSeconds, `${item.id}.ogg duration (${durationSeconds.toFixed(2)}s)`).toBeLessThanOrEqual(
        MAX_DURATION_SECONDS,
      );
    }

    expect(totalBytes).toBeLessThanOrEqual(MAX_TOTAL_BYTES);
  });

  it('keeps AUDIO_LICENSES.md verified and in sync with the in-app Audio Credits registry', () => {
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
    expect(AUDIO_CREDITS).toHaveLength(AUDIO_SOURCE_CATALOG.length);

    for (const item of AUDIO_SOURCE_CATALOG) {
      const row = rows.find((cells) => cells[0] === `\`${item.id}\``);
      expect(row, `AUDIO_LICENSES.md missing table row for ${item.id}`).toBeDefined();
      const [
        ,
        fileCell,
        defaultWidgetCell,
        sourceUrlCell,
        authorCell,
        licenseCell,
        attributionCell,
        bpmCell,
        statusCell,
      ] = row!;

      const credit = AUDIO_CREDITS.find((entry) => entry.id === item.id);
      expect(credit, `AUDIO_CREDITS missing entry for ${item.id}`).toBeDefined();

      const parsedUrls = sourceUrlCell
        .split(/\s*;\s*/)
        .map((u) => u.trim())
        .filter(Boolean);
      expect(parsedUrls.length, `${item.id} needs at least one source URL`).toBeGreaterThanOrEqual(1);
      for (const u of parsedUrls) {
        expect(u).toMatch(/^https:\/\//);
      }

      expect(fileCell).toBe(`\`public/audio/samples/${item.id}.ogg\``);
      expect(authorCell.length).toBeGreaterThan(0);
      expect(ALLOWED_AUDIO_LICENSES).toContain(licenseCell);
      expect(statusCell).toBe('Verified');

      if (licenseCell === 'CC-BY 4.0') {
        expect(attributionCell.length, `${item.id} CC-BY 4.0 requires attribution`).toBeGreaterThan(0);
        expect(attributionCell.toLowerCase(), `${item.id} CC-BY 4.0 attribution cannot be "none"`).not.toBe('none');
        expect(credit!.attribution).toBe(attributionCell);
        expect(credit!.licenseUrl).toBe(CC_BY_4_DEED_URL);
      } else {
        expect(attributionCell).toBe('none');
        expect(credit!.attribution).toBeNull();
        expect(credit!.licenseUrl).toBeNull();
      }

      if (item.id === 'rhythmic-groove') {
        expect(bpmCell).toBe('120');
      }

      expect(credit!.label).toBe(item.label);
      expect(credit!.file).toBe(`public/audio/samples/${item.id}.ogg`);
      expect(credit!.defaultWidget).toBe(defaultWidgetCell);
      expect(credit!.author).toBe(authorCell);
      expect(credit!.license).toBe(licenseCell);
      expect(credit!.sourceUrls).toEqual(parsedUrls);
    }
  });
});
