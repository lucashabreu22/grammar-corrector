const { contextBridge, ipcRenderer, shell } = require('electron');

contextBridge.exposeInMainWorld('api', {
  checkAuth: () => ipcRenderer.invoke('check-auth'),
  saveApiKey: (key) => ipcRenderer.invoke('save-api-key', key),
  correctText: (text) => ipcRenderer.invoke('correct-text', text),
  logout: () => ipcRenderer.invoke('logout'),
  getShortcut: () => ipcRenderer.invoke('get-shortcut'),
  setShortcut: (shortcut) => ipcRenderer.invoke('set-shortcut', shortcut),
  onFocusInput: (callback) => ipcRenderer.on('focus-input', () => callback()),
  openExternal: (url) => shell.openExternal(url),
});
