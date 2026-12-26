const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('barysDesktop', {
  isElectron: true,
  platform: process.platform,
  onCursorMove: (cb) => {
    const handler = (_event, pos) => cb(pos);
    ipcRenderer.on('cursor-move', handler);
    return () => ipcRenderer.removeListener('cursor-move', handler);
  },
  onToggleOverlay: (cb) => {
    const handler = (_event, active) => cb(active);
    ipcRenderer.on('overlay-toggled', handler);
    return () => ipcRenderer.removeListener('overlay-toggled', handler);
  },
  onStyleSync: (cb) => {
    const handler = (_event, style) => cb(style);
    ipcRenderer.on('style-sync', handler);
    return () => ipcRenderer.removeListener('style-sync', handler);
  },
  syncStyle: (style) => {
    ipcRenderer.send('style-sync', style);
  },
  toggleOverlay: () => {
    ipcRenderer.send('toggle-overlay');
  },
  openStudio: () => {
    ipcRenderer.send('open-studio');
  },
  quit: () => {
    ipcRenderer.send('quit-app');
  },
});
