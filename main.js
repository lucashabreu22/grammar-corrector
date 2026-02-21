const { app, BrowserWindow, Tray, nativeImage, ipcMain, screen, globalShortcut } = require('electron');
const path = require('path');
const fs = require('fs');
const { OpenAI } = require('openai');
const { getApiKey, saveApiKey, loadTokens } = require('./auth');

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let tray = null;
let win = null;

const SETTINGS_PATH = path.join(process.env.HOME, '.codex', 'settings.json');
const DEFAULT_SHORTCUT = 'CommandOrControl+Shift+Space';
let currentShortcut = null;

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_PATH)) {
      return JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8'));
    }
  } catch {}
  return {};
}

function saveSettings(settings) {
  const dir = path.dirname(SETTINGS_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(settings, null, 2));
}

function registerShortcut(shortcut) {
  if (currentShortcut) {
    globalShortcut.unregister(currentShortcut);
    currentShortcut = null;
  }
  try {
    const ok = globalShortcut.register(shortcut, () => {
      if (!win) return;
      if (win.isVisible()) {
        win.hide();
      } else {
        positionWindowBelowTray();
        win.show();
        win.focus();
        setTimeout(() => win.webContents.send('focus-input'), 50);
      }
    });
    if (ok) {
      currentShortcut = shortcut;
      return true;
    }
  } catch {}
  return false;
}

function createTray() {
  const iconPath = path.join(__dirname, 'assets', 'tray-icon.png');
  let trayIcon;

  if (fs.existsSync(iconPath)) {
    trayIcon = nativeImage.createFromPath(iconPath);
    trayIcon.setTemplateImage(true);
  } else {
    trayIcon = nativeImage.createEmpty();
  }

  tray = new Tray(trayIcon);
  tray.setToolTip('Grammar Corrector');
  tray.on('click', toggleWindow);
  tray.on('right-click', () => {
    const { Menu } = require('electron');
    const menu = Menu.buildFromTemplate([
      { label: 'Quit Grammar Corrector', click: () => app.quit() },
    ]);
    tray.popUpContextMenu(menu);
  });
}

function createWindow() {
  if (win) return;
  win = new BrowserWindow({
    width: 640,
    height: 288,
    show: false,
    frame: false,
    resizable: false,
    movable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    transparent: true,
    vibrancy: 'hud',
    visualEffectState: 'active',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (isDev) {
    win.loadURL('http://localhost:5173');
  } else {
    win.loadFile(path.join(__dirname, 'dist/renderer/index.html'));
  }

  win.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'Escape') win.hide();
  });


}

function toggleWindow() {
  if (!win) return;
  if (win.isVisible()) {
    win.hide();
    return;
  }
  positionWindowBelowTray();
  win.show();
  win.focus();
}

function positionWindowBelowTray() {
  if (!tray || !win) return;
  const trayBounds = tray.getBounds();
  const winBounds = win.getBounds();
  const { width: screenWidth } = screen.getPrimaryDisplay().workAreaSize;

  let x = Math.round(trayBounds.x + trayBounds.width / 2 - winBounds.width / 2);
  let y = Math.round(trayBounds.y + trayBounds.height + 4);

  if (x + winBounds.width > screenWidth) x = screenWidth - winBounds.width - 4;
  if (x < 0) x = 4;

  win.setPosition(x, y, false);
}

// IPC Handlers
ipcMain.handle('check-auth', async () => {
  return !!getApiKey();
});

ipcMain.handle('save-api-key', async (event, apiKey) => {
  if (!apiKey || !apiKey.startsWith('sk-')) {
    throw new Error('Invalid API key format');
  }
  saveApiKey(apiKey.trim());
});

ipcMain.handle('correct-text', async (event, text) => {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('Not authenticated');

  const openai = new OpenAI({ apiKey });

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      {
        role: 'system',
        content: 'Correct the following text to British English. Use simple, friendly and humanised language suited for professional workplace communication (emails, tickets, Slack messages, internal documents). Adapt anything that sounds overly formal or robotic into something more natural. Do not use em dashes or punctuation that feels unnatural in casual written communication. Return ONLY the corrected text with no explanations, notes or extra formatting.',
      },
      { role: 'user', content: text },
    ],
    temperature: 0.1,
  });

  return response.choices[0].message.content;
});

ipcMain.handle('get-shortcut', () => {
  return currentShortcut || DEFAULT_SHORTCUT;
});

ipcMain.handle('set-shortcut', (event, shortcut) => {
  const ok = registerShortcut(shortcut);
  if (ok) {
    const settings = loadSettings();
    settings.shortcut = shortcut;
    saveSettings(settings);
  }
  return ok;
});

ipcMain.handle('logout', async () => {
  const credPath = path.join(process.env.HOME, '.codex', 'auth.json');
  try {
    if (fs.existsSync(credPath)) fs.unlinkSync(credPath);
  } catch (err) {
    console.error('Logout error:', err);
  }
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.whenReady().then(() => {
    app.dock.hide();
    createTray();
    createWindow();
    const settings = loadSettings();
    registerShortcut(settings.shortcut || DEFAULT_SHORTCUT);
  });
}

app.on('window-all-closed', (e) => e.preventDefault());

app.on('before-quit', () => {
  globalShortcut.unregisterAll();
  if (win) {
    win.removeAllListeners('close');
    win.close();
  }
});
