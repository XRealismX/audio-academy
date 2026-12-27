# Web Audio API only; no native DSP in v1

All sound generation and analysis in learning content runs on the Web Audio API inside the Tauri webview. Native Rust DSP (cpal, custom synthesis) was considered and rejected for v1: teaching demos don't need low latency, and staying in the webview keeps every **Widget** cross-platform and cheap to build. Revisit only if a future feature (e.g. ear training) proves the webview's audio insufficient.
