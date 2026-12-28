# Audio Licenses & Provenance Registry

This file documents every bundled audio clip shipped in **Audio Academy**, following [ADR-0005](./docs/adr/0005-hybrid-cc0-samples-and-synthesis.md) (*Hybrid CC0 audio samples and Web Audio synthesis for Widget sound sources*).

## Policy

- Every bundled real-world musical clip is verified **CC0 1.0 Universal** or **Public Domain** with **zero attribution requirements** and zero non-commercial / share-alike restrictions.
- All 9 clips live under `public/audio/samples/<slot-id>.ogg` (44.1 kHz mono Vorbis, zero-click edge fades, peak-normalized to `-1.0 dBFS` pre-encode — `-0.8 dBFS` for `master-mix`, ~±0.1 dB after Vorbis encoding — total bundle size ~235 KB).
- The app's offline sample loader (`src/lib/audio/sampleLoader.ts`) fetches and decodes clips from `/audio/samples/<slot-id>.ogg` once per `AudioContext`, and falls back cleanly to procedural Web Audio synthesis during unit tests or if decoding fails.
- Pure-tone Foundations **Widgets** (`Oscillator`, `Waveform`, `Loudness`, `Decibels`, `Gain Staging`, `Clipping`) and **Pitch Correction**'s controllable detuned voice remain synthesized per ADR-0005.

## Verified Upstream Collections

- **Versilian Community Sample Library (`sgossner/VCSL`)** — https://github.com/sgossner/VCSL (SPDX license: `CC0-1.0`, Sam Gossner & contributors).
- **Portland State University `pdx-cs-sound/wavs`** — https://github.com/pdx-cs-sound/wavs (license: `CC0 1.0 Universal`, Bart Massey, 2024; only CC0 files used — `collectathon.wav` and `hindrance-of-a-fish.wav` were excluded).

## Bundled Clip Registry

| Slot ID | File | Default Widget | Source URL | Author / Collection | License | Attribution | BPM | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `bass-vocal-mix` | `public/audio/samples/bass-vocal-mix.ogg` | EQ | https://github.com/sgossner/VCSL + https://github.com/pdx-cs-sound/wavs | Sam Gossner (`VCSL`: `Bass Drum 1`, `TX81Z/Clavisynth`) & Bart Massey (`voice.wav`, `voice-note.wav`) | CC0 1.0 Universal | none | — | Verified |
| `dynamic-vocal` | `public/audio/samples/dynamic-vocal.ogg` | Compression | https://github.com/pdx-cs-sound/wavs/blob/main/voice.wav (+ `voice-note.wav`) | Bart Massey (`pdx-cs-sound/wavs`) | CC0 1.0 Universal | none | — | Verified |
| `dry-vocal` | `public/audio/samples/dry-vocal.ogg` | Reverb | https://github.com/pdx-cs-sound/wavs/blob/main/voice.wav | Bart Massey (`pdx-cs-sound/wavs`) | CC0 1.0 Universal | none | — | Verified |
| `rhythmic-groove` | `public/audio/samples/rhythmic-groove.ogg` | Delay | https://github.com/sgossner/VCSL (`Bass Drum 1`, `Snare Drum, Modern 1`, `Hi-Hat Cymbal`, `TX81Z/FM Piano`) | Sam Gossner & contributors (`VCSL`) | CC0 1.0 Universal | none | 120 | Verified |
| `mono-guitar` | `public/audio/samples/mono-guitar.ogg` | Chorus | https://github.com/pdx-cs-sound/wavs/blob/main/gc.wav | Bart Massey (`pdx-cs-sound/wavs`) | CC0 1.0 Universal | none | — | Verified |
| `thin-synth-bass` | `public/audio/samples/thin-synth-bass.ogg` | Saturation | https://github.com/sgossner/VCSL (`TX81Z/Clavisynth`) + https://github.com/pdx-cs-sound/wavs/blob/main/synth.wav | Sam Gossner (`VCSL`) & Bart Massey (`pdx-cs-sound/wavs`) | CC0 1.0 Universal | none | — | Verified |
| `drum-fill` | `public/audio/samples/drum-fill.ogg` | Flanger | https://github.com/sgossner/VCSL (`Bass Drum 1`, `Snare Drum, Modern 1`, `Tom 1`, `Tom 2`, `Hi-Hat Cymbal`, `Suspended Cymbal 1`) | Sam Gossner & contributors (`VCSL`) | CC0 1.0 Universal | none | — | Verified |
| `noisy-guitar` | `public/audio/samples/noisy-guitar.ogg` | Noise Gate | https://github.com/pdx-cs-sound/wavs/blob/main/gc.wav (+ `noise.wav`) | Bart Massey (`pdx-cs-sound/wavs`) | CC0 1.0 Universal | none | — | Verified |
| `master-mix` | `public/audio/samples/master-mix.ogg` | Limiter | https://github.com/sgossner/VCSL + https://github.com/pdx-cs-sound/wavs | Sam Gossner (`VCSL`: `Bass Drum 1`, `Snare Drum, Modern 1`, `Hi-Hat Cymbal`, `Suspended Cymbal 1`, `TX81Z/Clavisynth`, `TX81Z/FM Piano`) & Bart Massey (`gc.wav`) | CC0 1.0 Universal | none | — | Verified |

## Exact Upstream Files Used

- `pdx-cs-sound/wavs`: `voice.wav`, `voice-note.wav`, `gc.wav`, `synth.wav`, `noise.wav`
- `sgossner/VCSL`:
  - `Membranophones/Struck Membranophones/Bass Drum 1/BDrumNew_hit_v3_rr1_Sum.wav`
  - `Membranophones/Struck Membranophones/Snare Drum, Modern 1/Snare2_HitNS_v4_rr1_Mid.wav`
  - `Membranophones/Struck Membranophones/Tom 1/Stick/TomH_HitS_v3_rr1_Mid.wav`
  - `Membranophones/Struck Membranophones/Tom 2/TomL_rimS_v2_rr1_Mid.wav`
  - `Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_Close_rr1_Mid.wav`
  - `Idiophones/Struck Idiophones/Hi-Hat Cymbal/HiHat_HitC_v2_rr1_Mid.wav`
  - `Idiophones/Struck Idiophones/Suspended Cymbal 1/susCymb1_bow_13.wav`
  - `Electrophones/TX81Z/Clavisynth/Clavisynth_C1_vl2.wav`, `Clavisynth_E1_vl2.wav`, `Clavisynth_C2_vl2.wav`
  - `Electrophones/TX81Z/FM Piano/FMPiano_C3_vl2.wav`, `FMPiano_E3_vl2.wav`, `FMPiano_C4_vl2.wav`

*(All composite loops were assembled locally at 44.1 kHz, trimmed cleanly with cosine edge fades, peak-normalized, and encoded to Ogg Vorbis `-q:a 5` via FFmpeg.)*
