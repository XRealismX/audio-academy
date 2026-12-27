# Tauri v2 + Svelte 5 + TypeScript + Vite

The app shell is Tauri v2 (latest stable 2.x, pinned at scaffold time) with Svelte 5 + TypeScript + Vite as the frontend. Svelte was chosen over React/Vue/Solid because the UI is many small, highly reactive **Widget** components; Svelte gives the smallest bundle and the least boilerplate for that shape. This is a quarter-scale swap if reversed, hence an ADR.
