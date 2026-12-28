# Audio Academy

Audio Academy is a DAW-agnostic interactive desktop app for learning audio engineering fundamentals through independently authored **Modules** assembled into guided **Paths**.

Built with **Tauri v2**, **Svelte 5**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and the **Web Audio API**.

## MVP Scope

### Included in v1

- **Guided Path (`Foundations`)**: Ordered progression from **What is Sound?** to **Gain & Decibels**, unlocking the **Pathfinder** Badge once every Module in the Path is complete.
- **Two self-contained Modules (6 Lessons, 6 interactive Web Audio Widgets)**:
  - **What is Sound?** (*Sound Foundations* Badge, +100 XP)
    1. *Frequency & Pitch* — *Oscillator & Waveform Visualizer* Widget
    2. *Waveforms & Timbre* — *Waveform Switcher* Widget
    3. *Amplitude & Loudness* — *Amplitude & Loudness Control* Widget
  - **Gain & Decibels** (*Level Headed* Badge, +100 XP)
    1. *Decibels* — *Decibel Scale Explorer* Widget
    2. *Gain Staging* — *Gain Staging Meter* Widget
    3. *Clipping & Headroom* — *Clean vs. Clipped Signal* Widget
- **Lesson flow**: Each Lesson presents its explainer, interactive Widgets, and Knowledge Checks in order, following the [`Learning Design Framework`](docs/learning-design-framework.md) (prior-knowledge prompts, DAW-agnostic 5W's + H, depth extensions, reflection/transfer, and misconception-specific Knowledge Check feedback).
- **In-app terminology tooltips**: Underlined audio terms in Lesson explainers and Widget descriptions open keyboard-accessible definition popovers with direct `"Go to Lesson →"` links (omitted from Knowledge Checks so answers are never spoiled).
- **Knowledge Check shuffling & Lesson navigation**: Options shuffle on incomplete Lessons (deterministic order on completed Lessons), and bottom Previous/Next navigation spans across Modules.
- **Library**: Free-browse view of every Module and Lesson, ignoring Path unlock order. Completing a Lesson from Library awards the same XP and Badges.
- **Local Progress**:
  - Persists locally on disk via `tauri-plugin-store` in `progress.json` (key `profile`, `schemaVersion: 1`). When running outside Tauri (such as `npm run dev`), it falls back to `localStorage`.
  - **XP**: Awarded on Lesson completion — `10 XP` per Knowledge Check plus `40 XP` completion bonus, plus Module completion bonuses (`+100 XP` each).
  - **Badges**: *First Steps* (first completed Lesson), *Sound Foundations*, *Level Headed*, and *Pathfinder*.
  - **Profile view**: Displays earned XP, completed Lessons, Badges, and a **Reset progress** action.
- **Master Volume & Mute**: Live output gain control persisted separately in `audio-settings.json` (`localStorage` fallback outside Tauri).
- **Dark-only desktop shell** with real-time Web Audio API synthesis and visualization (no native DSP), plus a persistent sidebar footer showing the app version and a **Help / Report** menu linking to the GitHub issue forms.
- **Windows NSIS installer** packaging.

### Out of Scope for v1

- Accounts, sign-in, or cloud sync (Progress is local only).
- Native Rust DSP or low-latency audio engines.
- Runtime-loaded JSON/MDX content packs (Modules are typed TypeScript objects compiled into the app).
- Light theme toggle.

## Prerequisites

- **Node.js** 24+ (matching `@types/node`) and **npm**
- **Rust** pinned to `1.101.0` via [`rust-toolchain.toml`](rust-toolchain.toml) (managed automatically by `rustup`)
- **Windows**:
  - Visual Studio 2022 (Community or Build Tools) with the **Desktop development with C++** workload (so `vcvars64.bat` / MSVC linker is available)
  - Microsoft Edge WebView2 Runtime
- **macOS / Linux**: Standard Tauri v2 system prerequisites for your platform.

## Run & Build

Install JavaScript dependencies:

```sh
npm install
```

### Verification & web build

```sh
npm run dev     # Frontend-only Vite dev server (uses localStorage fallback)
npm run check   # Svelte + TypeScript checks
npm test        # Vitest suite (unit + component)
npm run build   # Vite production bundle -> dist/
```

### Development desktop app

```sh
npx tauri dev
```

On Windows, run `cargo` / `tauri` commands inside a Visual Studio 2022 x64 `cmd.exe` environment if `link.exe` is not already on your `PATH` (adjust the `vcvars64.bat` path if using Build Tools under `C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\`):

```bat
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul && npx tauri dev
```

### Windows NSIS installer build

`src-tauri/tauri.conf.json` keeps `"targets": "all"`; pass `--bundles nsis` to build only the Windows NSIS installer:

```bat
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul && npx tauri build --bundles nsis
```

The installer is written to:

```text
src-tauri/target/release/bundle/nsis/Audio Academy_0.1.0_x64-setup.exe
```

## Installed App Data & Logs (Windows)

- **Progress store**: `%APPDATA%\com.audioacademy.desktop\progress.json`
- **Audio settings store**: `%APPDATA%\com.audioacademy.desktop\audio-settings.json`
- **Logs**: `%LOCALAPPDATA%\com.audioacademy.desktop\logs\Audio Academy.log`

## Architecture & Terminology

- [`GLOSSARY.md`](GLOSSARY.md) — Shared domain language (Learner, Module, Lesson, Widget, Knowledge Check, Path, Library, XP, Badge, Progress).
- [`docs/learning-design-framework.md`](docs/learning-design-framework.md) — Learning design framework for authoring consistent Modules, Lessons, Widgets, and Knowledge Checks.
- [`docs/adr/0001-web-audio-api-only.md`](docs/adr/0001-web-audio-api-only.md) — Web Audio API only; no native DSP in v1.
- [`docs/adr/0002-svelte-tauri-stack.md`](docs/adr/0002-svelte-tauri-stack.md) — Tauri v2 + Svelte 5 + TypeScript + Vite stack.
- [`docs/adr/0003-content-as-typed-typescript.md`](docs/adr/0003-content-as-typed-typescript.md) — Learning content authored as typed TypeScript Modules.

## Contributing

Contributions are welcome — see [`CONTRIBUTING.md`](CONTRIBUTING.md) for how to report issues, propose changes, and submit pull requests.

## License

Licensed under the [GNU General Public License v3.0](LICENSE) (`GPL-3.0-only`).
