# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development (starts Vite dev server + Electron concurrently)
npm run dev

# Build React renderer for production
npm run build

# Package as macOS .dmg distributable
npm run dist
```

No test runner is configured in this project.

## Architecture

This is a macOS-only menu bar application (Electron + React) that corrects text to British English via OpenAI's GPT-4o mini.

**Process split:**
- `main.js` — Electron main process. Creates the tray icon, manages the frameless HUD window (800×360, vibrancy effect), positions it below the tray on click, hides on blur, and handles all IPC.
- `preload.js` — IPC bridge. Exposes a `window.api` object to the renderer with context isolation enabled (no direct Node access from renderer).
- `src/` — React renderer (Vite). Loads from `http://localhost:5173` in dev, from `dist/renderer/` in production.

**IPC handlers in `main.js`:**
- `check-auth` — reads `~/.codex/auth.json` to verify API key presence
- `save-api-key` — writes API key to `~/.codex/auth.json`
- `correct-text` — calls OpenAI chat completions (GPT-4o mini, temp 0.1) and streams the result back
- `logout` — deletes the auth file

**React flow:**
- `App.jsx` calls `window.api.checkAuth()` on mount and routes between `LoginView` and `MainView`
- `MainView.jsx` — side-by-side text panels; Enter submits, Shift+Enter inserts newline; Copy button clears both panels after copying

**Auth storage:** `~/.codex/auth.json` (plain JSON, API key validated client-side for `sk-` prefix)
