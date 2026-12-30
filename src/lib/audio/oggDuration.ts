const OGG_CAPTURE_PATTERN = [0x4f, 0x67, 0x67, 0x53] as const; // "OggS"
const VORBIS_ID_HEADER = [0x01, 0x76, 0x6f, 0x72, 0x62, 0x69, 0x73] as const; // "\x01vorbis"
const INVALID_GRANULE = 0xffffffffffffffffn;

function hasBytesAt(bytes: Uint8Array, offset: number, pattern: readonly number[]): boolean {
  if (offset < 0 || offset + pattern.length > bytes.length) {
    return false;
  }
  for (let i = 0; i < pattern.length; i++) {
    if (bytes[offset + i] !== pattern[i]) {
      return false;
    }
  }
  return true;
}

/**
 * Parses an Ogg Vorbis bitstream in pure TypeScript (no external binaries)
 * and returns its duration in seconds from the Vorbis identification header
 * sample rate and the maximum valid granule position of that logical stream.
 */
export function parseOggVorbisDurationSeconds(bytes: Uint8Array): number {
  if (bytes.length < 27 || !hasBytesAt(bytes, 0, OGG_CAPTURE_PATTERN)) {
    throw new Error('Invalid Ogg stream: missing leading OggS capture pattern.');
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;
  let vorbisSerial: number | null = null;
  let sampleRate = 0;
  let maxGranule = 0n;

  while (offset + 27 <= bytes.length) {
    if (!hasBytesAt(bytes, offset, OGG_CAPTURE_PATTERN)) {
      throw new Error(`Invalid Ogg stream: expected OggS page header at byte offset ${offset}.`);
    }

    const granule = view.getBigUint64(offset + 6, true);
    const serial = view.getUint32(offset + 14, true);
    const pageSegments = bytes[offset + 26];
    const headerEnd = offset + 27 + pageSegments;
    if (headerEnd > bytes.length) {
      throw new Error(`Invalid Ogg stream: truncated segment table at byte offset ${offset}.`);
    }

    let bodyLength = 0;
    for (let i = 0; i < pageSegments; i++) {
      bodyLength += bytes[offset + 27 + i];
    }
    const bodyStart = headerEnd;
    const bodyEnd = bodyStart + bodyLength;
    if (bodyEnd > bytes.length) {
      throw new Error(`Invalid Ogg stream: truncated page body at byte offset ${offset}.`);
    }

    if (vorbisSerial === null && bodyLength >= 16 && hasBytesAt(bytes, bodyStart, VORBIS_ID_HEADER)) {
      vorbisSerial = serial;
      sampleRate = view.getUint32(bodyStart + 12, true);
      if (sampleRate <= 0) {
        throw new Error(`Invalid Ogg Vorbis header: sample rate must be positive (got ${sampleRate}).`);
      }
    }

    if (vorbisSerial !== null && serial === vorbisSerial && granule !== INVALID_GRANULE && granule > maxGranule) {
      maxGranule = granule;
    }

    offset = bodyEnd;
  }

  if (vorbisSerial === null || sampleRate <= 0) {
    throw new Error('Invalid Ogg Vorbis stream: missing Vorbis identification header.');
  }

  return Number(maxGranule) / sampleRate;
}
