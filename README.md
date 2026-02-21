# Grammar Corrector

A macOS menu bar app that corrects English text to British English using GPT-4o mini. Paste text, press Enter, get the corrected version back.

## What it does

- Lives in the macOS menu bar — no Dock icon
- Side-by-side layout: original text on the left, corrected text on the right
- Corrects to British English with a natural, workplace-friendly tone (emails, Slack, tickets, docs)
- Press Enter to correct, Shift+Enter for a new line
- Copy button clears both panels after copying
- Dark/light mode follows the system

## Tech stack

- [Electron](https://www.electronjs.org/) — menu bar window and native APIs
- [React](https://react.dev/) + [Vite](https://vitejs.dev/) — renderer
- [openai](https://www.npmjs.com/package/openai) — GPT-4o mini via Chat Completions API

## Requirements

- macOS
- Node.js 18+
- An OpenAI API key with credits — get one at [platform.openai.com/api-keys](https://platform.openai.com/api-keys)

## Getting started

```bash
# Install dependencies
npm install

# Run in development mode
npm run dev
```

On first launch, click the menu bar icon and paste your OpenAI API key. It's saved to `~/.codex/auth.json` and only needs to be entered once.

## Build a distributable

```bash
npm run dist
```

Outputs a `.dmg` to `dist/`. Open it, drag the app to `/Applications`, and launch from there.

## Project structure

```
├── main.js              # Electron main process: Tray, window, IPC handlers
├── auth.js              # API key storage (~/.codex/auth.json)
├── preload.js           # contextBridge between main and renderer
├── vite.config.js       # Renderer build config
├── src/
│   ├── index.html
│   ├── index.jsx        # React entry point
│   ├── App.jsx          # Auth check, routes to LoginView or MainView
│   ├── LoginView.jsx    # API key input screen
│   └── MainView.jsx     # Main correction UI
├── assets/
│   └── tray-icon.png    # 16x16 menu bar icon
└── electron-builder.yml # macOS packaging config
```
