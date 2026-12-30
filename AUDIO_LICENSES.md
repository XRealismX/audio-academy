# Audio Licenses & Provenance Registry

This file documents every bundled **Audio Source** shipped in **Audio Academy**, following [ADR-0006](./docs/adr/0006-licensed-samples-and-synthesis.md) (*Licensed audio samples and Web Audio synthesis for Widget Audio Sources*).

## Policy

- Every bundled real-world musical **Audio Source** is verified **CC0 1.0 Universal**, **Public Domain**, or **CC-BY 4.0** (preferring CC0 / Public Domain whenever studio-quality recordings are available, and strictly excluding `CC-BY-SA`, `CC-BY-NC`, `CC-BY-ND`, or unverified audio).
- All 9 clips live under `public/audio/samples/<slot-id>.ogg` (44.1 kHz Ogg Vorbis `-q:a 6`, 8–16 s seamlessly looping phrases, zero leading/trailing dead silence, peak-normalized cleanly below `0 dBFS`, total bundle size `~1.64 MB` under a `5 MB` cap).
- The app's offline sample loader (`src/lib/audio/sampleLoader.ts`) fetches and decodes clips from `/audio/samples/<slot-id>.ogg` once per `AudioContext`, and falls back automatically to 8-second procedural Web Audio synthesis (`src/lib/audio/proceduralSources.ts`) during unit tests or if decoding fails.
- Every attribution string in this registry is mirrored identically in `src/lib/audio/audioCredits.ts` and surfaced in the in-app **Audio Credits** modal (under **Help / Report**), verified by `src/lib/audio/sampleAssets.test.ts`.
- Pure-tone Foundations **Widgets** (`Oscillator`, `Waveform`, `Loudness`, `Decibels`, `Gain Staging`, `Clipping`) and **Pitch Correction**'s controllable detuned voice remain synthesized per ADR-0006.

## Verified Upstream Sources

- **Julian-br / GuitarJam** — https://huggingface.co/datasets/Julian-br/GuitarJam (`CC0 1.0 Universal`): clean DI Fender Stratocaster electric guitar recordings at 44.1 kHz.
- **Wikimedia Commons (`File:Drums.ogg`)** — https://commons.wikimedia.org/wiki/File:Drums.ogg (`Public Domain`, `imakepitart`): real acoustic drum kit recording.
- **Wikimedia Commons (`File:Dance the Night Away - Silver Wings - United States Air Force Band.mp3`)** — https://commons.wikimedia.org/wiki/File:Dance_the_Night_Away_-_Silver_Wings_-_United_States_Air_Force_Band.mp3 (`Public Domain`, United States Air Force Band, Silver Wings): studio full-band mix.
- **Wikimedia Commons (`File:Singin' in the Rain.mp3`)** — https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3 (`CC-BY 4.0`, Cary Bass-Deschenes): dry human vocal performance.
- **Wikimedia Commons (`File:Bass played with a pick.ogg`)** — https://commons.wikimedia.org/wiki/File:Bass_played_with_a_pick.ogg (`CC-BY 4.0`, Houstonbassdemo): Epiphone electric bass played with a pick.
- **Maqsudjonpolatov / Nullsample Multitrack** — https://huggingface.co/datasets/Maqsudjonpolatov/nullsample-multitrack (`CC-BY 4.0`, Maqsudjonpolatov): multitrack stems (`NULL-0001` time-stretched cleanly to exact 120.0 BPM, `SINE-WAVE7` isolated 808 synth bass stem).

## Bundled Clip Registry

| Slot ID | File | Default Widget | Source URL | Author / Collection | License | Attribution | BPM | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `bass-vocal-mix` | `public/audio/samples/bass-vocal-mix.ogg` | EQ | https://commons.wikimedia.org/wiki/File:Bass_played_with_a_pick.ogg ; https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3 | Houstonbassdemo & Cary Bass-Deschenes (Wikimedia Commons) | CC-BY 4.0 | Electric bass by Houstonbassdemo & vocals by Cary Bass-Deschenes (CC-BY 4.0, Wikimedia Commons; edited and mixed) | — | Verified |
| `dynamic-vocal` | `public/audio/samples/dynamic-vocal.ogg` | Compression | https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3 | Cary Bass-Deschenes (Wikimedia Commons) | CC-BY 4.0 | Vocals by Cary Bass-Deschenes (CC-BY 4.0, Wikimedia Commons; excerpted and level-contoured) | — | Verified |
| `dry-vocal` | `public/audio/samples/dry-vocal.ogg` | Reverb | https://commons.wikimedia.org/wiki/File:Singin%27_in_the_Rain.mp3 | Cary Bass-Deschenes (Wikimedia Commons) | CC-BY 4.0 | Vocals by Cary Bass-Deschenes (CC-BY 4.0, Wikimedia Commons; excerpted) | — | Verified |
| `rhythmic-groove` | `public/audio/samples/rhythmic-groove.ogg` | Delay | https://huggingface.co/datasets/Maqsudjonpolatov/nullsample-multitrack | Maqsudjonpolatov (Nullsample Multitrack) | CC-BY 4.0 | Nullsample Multitrack stems (NULL-0001) by Maqsudjonpolatov (CC-BY 4.0; time-stretched to 120 BPM) | 120 | Verified |
| `mono-guitar` | `public/audio/samples/mono-guitar.ogg` | Chorus | https://huggingface.co/datasets/Julian-br/GuitarJam | Julian-br (GuitarJam) | CC0 1.0 Universal | none | — | Verified |
| `thin-synth-bass` | `public/audio/samples/thin-synth-bass.ogg` | Saturation | https://huggingface.co/datasets/Maqsudjonpolatov/nullsample-multitrack | Maqsudjonpolatov (Nullsample Multitrack) | CC-BY 4.0 | Nullsample Multitrack 808 bass stem (SINE-WAVE7) by Maqsudjonpolatov (CC-BY 4.0; excerpted and low-passed) | — | Verified |
| `drum-fill` | `public/audio/samples/drum-fill.ogg` | Flanger | https://commons.wikimedia.org/wiki/File:Drums.ogg | imakepitart (Wikimedia Commons) | Public Domain | none | — | Verified |
| `noisy-guitar` | `public/audio/samples/noisy-guitar.ogg` | Noise Gate | https://huggingface.co/datasets/Julian-br/GuitarJam | Julian-br (GuitarJam) | CC0 1.0 Universal | none | — | Verified |
| `master-mix` | `public/audio/samples/master-mix.ogg` | Limiter | https://commons.wikimedia.org/wiki/File:Dance_the_Night_Away_-_Silver_Wings_-_United_States_Air_Force_Band.mp3 | Silver Wings, United States Air Force Band | Public Domain | none | — | Verified |

## Mastering Notes

- `bass-vocal-mix.ogg`: 12.00 s mono mix of `File:Bass played with a pick.ogg` (2.5–14.56 s) + `File:Singin' in the Rain.mp3` (5.8–17.86 s) with 60 ms equal-power loop crossfade.
- `dynamic-vocal.ogg`: 12.00 s mono excerpt of `File:Singin' in the Rain.mp3` (19.45–31.51 s) with a smooth raised-cosine soft-to-loud dynamic contour.
- `dry-vocal.ogg`: 11.99 s mono excerpt of `File:Singin' in the Rain.mp3` (0.15–12.20 s) high-passed at 80 Hz.
- `rhythmic-groove.ogg`: exact 16.000 s stereo loop (8 bars at 120.000 BPM) from `NULL-0001` (`drums`, `pads`, `bass808` stems) starting at downbeat 8 (`12.3871 s`, 155 BPM → 120 BPM via `atempo`).
- `mono-guitar.ogg`: 12.00 s mono excerpt of `GuitarJam` `guitar_jam/test/061.wav` (7.0–19.06 s) high-passed at 75 Hz.
- `thin-synth-bass.ogg`: 12.01 s mono excerpt of `SINE-WAVE7` `bass808` stem (12.4–24.46 s) low-passed at 320 Hz.
- `drum-fill.ogg`: 12.00 s stereo excerpt of `File:Drums.ogg` (1.0–13.06 s) with 60 ms equal-power loop crossfade.
- `noisy-guitar.ogg`: 12.00 s mono arrangement of 4 clean phrases from `GuitarJam` `guitar_jam/test/059.wav` separated by 1.25 s pauses containing steady synthesized 60/120/180 Hz amp hum and gentle preamp hiss.
- `master-mix.ogg`: 14.00 s stereo excerpt of `Dance the Night Away` (60.0–74.08 s) preserving high transient crest factor for brick-wall limiting.
