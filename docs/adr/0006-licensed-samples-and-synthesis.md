# Licensed audio samples and Web Audio synthesis for Widget Audio Sources

Real-world musical **Widget** **Audio Sources** (vocals, drums, bass, electric guitar, and master mixes in audio-effects **Modules**) use bundled 8–16 second seamlessly looping audio recordings licensed under **CC0 1.0 Universal**, **Public Domain**, or **CC-BY 4.0** (preferring CC0 / Public Domain when studio-quality recordings are available), documented in `AUDIO_LICENSES.md` and surfaced in an in-app **Audio Credits** modal. Pure-tone and controllable-pitch **Widgets** (Oscillator, Waveform, Loudness, Decibels, Gain Staging, Clipping, and Pitch Correction's detuned voice) remain Web Audio synthesis, and procedural synthesis also serves as the automatic fallback for tests and decoding failures.

## Considered Options

- **Strict CC0 / Public Domain only (former ADR-0005):** We tried requiring zero-attribution CC0 clips for every slot and dropped it because genuinely musical, dry/dynamic sung vocal phrases and clean electric guitar stems were too scarce under pure CC0, resulting in spoken test clips, mislabeled acoustic guitar, and choppy 2-second one-shot stitches.
- **Procedural Web Audio synthesis for every source (former ADR-0004):** We did this first to stay zero-asset and deterministic, and dropped it for real-world musical sources because synthesized vocal, guitar, and drum phrases sounded too artificial to connect mixing concepts to real audio.
