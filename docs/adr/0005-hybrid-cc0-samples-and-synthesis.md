# Hybrid CC0 audio samples and Web Audio synthesis for Widget sound sources

Real-world musical **Widget** sources (vocals, drums, bass, electric guitar, and master mixes in audio-effects **Modules**) use short bundled CC0 / public-domain audio clips documented in `AUDIO_LICENSES.md` and decoded via the Web Audio API (`AudioBufferSourceNode`), while pure-tone and controllable-pitch **Widgets** (such as Oscillator, Waveform, Loudness, Decibels, Gain Staging, Clipping, and Pitch Correction's real-time detuned voice) continue using Web Audio synthesis.

## Considered Options

- **Procedural Web Audio synthesis for every source (former ADR-0004):** We did this first to stay zero-asset and deterministic, and dropped it for real-world musical sources because listening to the installed app showed synthesized vocal/guitar/drum phrases sounded too artificial to connect mixing concepts to real audio. Procedural synthesis remains the fallback for tests and offline/tone-theory **Widgets**.
