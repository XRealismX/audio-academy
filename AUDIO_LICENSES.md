# Audio Licenses & Provenance Registry

This file documents every bundled audio clip shipped in **Audio Academy**, following [ADR-0005](./docs/adr/0005-hybrid-cc0-samples-and-synthesis.md) (*Hybrid CC0 audio samples and Web Audio synthesis for Widget sound sources*).

## Policy

- Every bundled real-world musical clip must be verified **CC0 1.0 Universal** or **Public Domain** with **zero attribution requirements** and zero non-commercial / share-alike restrictions.
- Drop verified clips into `public/audio/samples/<slot-id>.ogg` (compact, peak-normalized near `-1 dBFS`, cleanly looping 2–6 s phrases).
- The app's offline sample loader (`src/lib/audio/sampleLoader.ts`) fetches and decodes clips from `/audio/samples/<slot-id>.ogg` once per `AudioContext`, and falls back automatically to procedural Web Audio synthesis whenever a clip is absent (or during unit tests).
- Pure-tone Foundations **Widgets** (`Oscillator`, `Waveform`, `Loudness`, `Decibels`, `Gain Staging`, `Clipping`) and **Pitch Correction**'s controllable detuned voice intentionally remain synthesized per ADR-0005.

## Bundled Clip Registry (`#47`)

| Slot ID | File | Default Widget | Source URL | Author / Collection | License | Attribution | BPM | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `bass-vocal-mix` | `public/audio/samples/bass-vocal-mix.ogg` | EQ | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `dynamic-vocal` | `public/audio/samples/dynamic-vocal.ogg` | Compression | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `dry-vocal` | `public/audio/samples/dry-vocal.ogg` | Reverb | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `rhythmic-groove` | `public/audio/samples/rhythmic-groove.ogg` | Delay | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | 120 | Pending curation (`#47`) |
| `mono-guitar` | `public/audio/samples/mono-guitar.ogg` | Chorus | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `thin-synth-bass` | `public/audio/samples/thin-synth-bass.ogg` | Saturation | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `drum-fill` | `public/audio/samples/drum-fill.ogg` | Flanger | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `noisy-guitar` | `public/audio/samples/noisy-guitar.ogg` | Noise Gate | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |
| `master-mix` | `public/audio/samples/master-mix.ogg` | Limiter | _TBD_ | _TBD_ | _TBD (CC0 / PD)_ | none | — | Pending curation (`#47`) |

## Human Curation Checklist (`#47`)

1. Source candidates filtered strictly to **CC0 / Public Domain** (e.g., [Freesound CC0 search](https://freesound.org/search/?q=&f=license:%22Creative+Commons+0%22), [OpenGameArt](https://opengameart.org/), or your own original recordings dedicated to CC0).
2. Confirm on each source page that the license badge reads **CC0 1.0** or **Public Domain** (not `CC-BY`, `CC-BY-NC`, or `CC-BY-SA`).
3. Trim to clean loop boundaries (2–6 s), encode as mono/stereo `.ogg`, peak-normalize near `-1 dBFS`, and save to the matching `public/audio/samples/<slot-id>.ogg` path above.
4. For `rhythmic-groove.ogg`, use a **120 BPM** loop so synced `1/8` (250 ms) and `dotted 1/8` (375 ms) Delay goals lock on the grid.
5. Audition each clip directly inside the matching Audio Effects **Widget** (and via the **Audio Source** switcher, checking the badge reads `CC0 Sample`).
6. Fill in the provenance columns above and mark each row `Verified`.
