# Contributing to Audio Academy

Thanks for wanting to help improve Audio Academy! Bug fixes, new features, performance improvements, and new learning content (Modules, Lessons, Widgets, and Paths) are all welcome.

## Maintainer Discretion

Opening a pull request does not guarantee it will be merged. The maintainers make the final call on whether to accept, ask for changes on, or decline any pull request — including working bug fixes and well-built features.

This keeps Audio Academy cohesive, reliable, DAW-agnostic, and aligned with the project's vision for Learners. To avoid wasted effort on larger features or new Modules, open an issue first to confirm scope and direction before writing code.

## Reporting Issues & Proposing Ideas

Use the GitHub issue forms (blank issues are disabled):

- **Bug report** — Something is broken or behaving unexpectedly.
- **Feature request** — A new app capability or workflow improvement.
- **New learning content** — A new Module, Lesson, Widget, or Path.
- **Performance issue** — Slow rendering, UI lag, or Web Audio glitches.

New issues start with the `needs-triage` label so maintainers can review and prioritize them.

## Pull Request Workflow

1. Fork the repository and create a branch from `main`.
2. Keep each pull request small and focused on one change.
3. Link the related issue in your pull request description.
4. Add or update automated Vitest coverage for behavior, content, or UI changes.
5. Run the local verification commands below before opening your pull request.
6. Expect review feedback — maintainers may ask for adjustments to fit code quality or design expectations.

## Local Verification

See [`README.md`](README.md) for prerequisites and Windows Visual Studio 2022 (`vcvars64.bat`) setup.

```sh
npm run check   # Svelte + TypeScript checks
npm test        # Vitest suite (unit + component)
npm run build   # Vite production bundle -> dist/
```

If you change anything under `src-tauri/`, also verify the Rust crate and desktop shell:

```sh
cargo fmt --manifest-path src-tauri/Cargo.toml -- --check
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
cargo test --manifest-path src-tauri/Cargo.toml
npx tauri dev
```

GitHub Actions automatically runs only the checks relevant to changed files (for example, documentation-only changes skip frontend, Rust, and installer builds) and reports the overall result via the `CI Gate` check.

## Project Conventions & Architecture

Please match Audio Academy's shared language and architecture decisions:

- [`GLOSSARY.md`](GLOSSARY.md) — Shared terminology (Learner, Module, Lesson, Widget, Audio Source, Knowledge Check, Path, Library, XP, Badge, Progress).
- [`docs/learning-design-framework.md`](docs/learning-design-framework.md) — Learning design framework for authoring consistent Modules, Lessons, Widgets, and Knowledge Checks.
- [`docs/adr/0001-web-audio-api-only.md`](docs/adr/0001-web-audio-api-only.md) — Web Audio API only; no native DSP in v1.
- [`docs/adr/0002-svelte-tauri-stack.md`](docs/adr/0002-svelte-tauri-stack.md) — Tauri v2 + Svelte 5 + TypeScript + Vite stack.
- [`docs/adr/0003-content-as-typed-typescript.md`](docs/adr/0003-content-as-typed-typescript.md) — Learning content authored as typed TypeScript Modules.
- [`docs/adr/0006-licensed-samples-and-synthesis.md`](docs/adr/0006-licensed-samples-and-synthesis.md) — Licensed audio samples and Web Audio synthesis for Widget Audio Sources.

## License

Audio Academy is licensed under the [GNU General Public License v3.0](LICENSE) (`GPL-3.0-only`). By submitting a pull request, you agree that your contribution will be licensed under GPLv3.
