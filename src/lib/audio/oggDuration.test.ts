import { describe, expect, it } from 'vitest';
import { parseOggVorbisDurationSeconds } from './oggDuration';

function buildOggPage(options: {
  serial: number;
  pageSequence: number;
  granulePosition: bigint;
  headerType?: number;
  body: Uint8Array;
}): Uint8Array {
  const { serial, pageSequence, granulePosition, headerType = 0, body } = options;
  const segments: number[] = [];
  let remaining = body.length;
  while (remaining >= 255) {
    segments.push(255);
    remaining -= 255;
  }
  segments.push(remaining);

  const page = new Uint8Array(27 + segments.length + body.length);
  const view = new DataView(page.buffer);
  page[0] = 0x4f; // O
  page[1] = 0x67; // g
  page[2] = 0x67; // g
  page[3] = 0x53; // S
  page[4] = 0; // version
  page[5] = headerType;
  view.setBigUint64(6, granulePosition, true);
  view.setUint32(14, serial, true);
  view.setUint32(18, pageSequence, true);
  view.setUint32(22, 0, true); // CRC ignored by parser
  page[26] = segments.length;
  page.set(segments, 27);
  page.set(body, 27 + segments.length);
  return page;
}

function buildVorbisIdHeader(sampleRate: number, channels = 1): Uint8Array {
  const pkt = new Uint8Array(30);
  const view = new DataView(pkt.buffer);
  pkt[0] = 0x01;
  pkt[1] = 0x76; // v
  pkt[2] = 0x6f; // o
  pkt[3] = 0x72; // r
  pkt[4] = 0x62; // b
  pkt[5] = 0x69; // i
  pkt[6] = 0x73; // s
  view.setUint32(7, 0, true); // vorbis_version
  pkt[11] = channels;
  view.setUint32(12, sampleRate, true);
  return pkt;
}

function concatBytes(...chunks: Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}

describe('parseOggVorbisDurationSeconds', () => {
  it('computes exact duration from Vorbis sample rate and max valid granule position', () => {
    const idPage = buildOggPage({
      serial: 42,
      pageSequence: 0,
      granulePosition: 0n,
      headerType: 0x02,
      body: buildVorbisIdHeader(44100, 1),
    });
    const commentPage = buildOggPage({
      serial: 42,
      pageSequence: 1,
      granulePosition: 0xffffffffffffffffn, // -1 (not yet finished)
      body: new Uint8Array([0x03, 0x76, 0x6f, 0x72, 0x62, 0x69, 0x73]),
    });
    const audioPage = buildOggPage({
      serial: 42,
      pageSequence: 2,
      granulePosition: 441000n, // 10.0 s at 44.1 kHz
      headerType: 0x04,
      body: new Uint8Array([1, 2, 3, 4]),
    });
    const otherStreamPage = buildOggPage({
      serial: 99,
      pageSequence: 0,
      granulePosition: 9999999n,
      body: new Uint8Array([5, 6]),
    });

    const bytes = concatBytes(idPage, commentPage, audioPage, otherStreamPage);
    expect(parseOggVorbisDurationSeconds(bytes)).toBeCloseTo(10.0, 5);
  });

  it('rejects non-Ogg or non-Vorbis byte buffers', () => {
    expect(() => parseOggVorbisDurationSeconds(new Uint8Array([0x52, 0x49, 0x46, 0x46]))).toThrow(
      /Ogg/i,
    );

    const nonVorbis = buildOggPage({
      serial: 7,
      pageSequence: 0,
      granulePosition: 100n,
      body: new Uint8Array([0x4f, 0x70, 0x75, 0x73, 0x48, 0x65, 0x61, 0x64]),
    });
    expect(() => parseOggVorbisDurationSeconds(nonVorbis)).toThrow(/Vorbis/i);
  });
});
