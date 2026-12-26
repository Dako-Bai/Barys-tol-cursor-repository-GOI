const {
  app,
  BrowserWindow,
  Tray,
  Menu,
  screen,
  globalShortcut,
  ipcMain,
  nativeImage,
} = require('electron');
const path = require('path');
const fs = require('fs');

let overlayWindow = null;
let studioWindow = null;
let tray = null;
let cursorTimer = null;
let overlayEnabled = true;

function resolveWebIndexPath() {
  const bundled = path.join(__dirname, 'web', 'index.html');
  if (fs.existsSync(bundled)) return bundled;
  return path.join(__dirname, '..', 'dist', 'index.html');
}

function createTrayIcon() {
  const iconPng = path.join(__dirname, 'web', 'icon-192.png');
  const fallbackPng = path.join(__dirname, '..', 'dist', 'icon-192.png');
  const iconPath = fs.existsSync(iconPng) ? iconPng : fallbackPng;
  if (fs.existsSync(iconPath)) {
    const img = nativeImage.createFromPath(iconPath);
    if (!img.isEmpty()) {
      return img.resize({ width: 18, height: 18 });
    }
  }
  return nativeImage.createEmpty();
}

function createOverlayWindow() {
  const primary = screen.getPrimaryDisplay();
  const { x, y, width, height } = primary.bounds;

  overlayWindow = new BrowserWindow({
    x,
    y,
    width,
    height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
    },
  });

  overlayWindow.setIgnoreMouseEvents(true, { forward: true });
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

  const indexPath = resolveWebIndexPath();
  overlayWindow.loadFile(indexPath, { hash: 'overlay' });

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });

  startCursorPolling();
}

function startCursorPolling() {
  if (cursorTimer) clearInterval(cursorTimer);
  cursorTimer = setInterval(() => {
    if (!overlayWindow || overlayWindow.isDestroyed() || !overlayEnabled) return;
    try {
      const primary = screen.getPrimaryDisplay();
      const pt = screen.getCursorScreenPoint();
      overlayWindow.webContents.send('cursor-move', {
        x: pt.x - primary.bounds.x,
        y: pt.y - primary.bounds.y,
      });
    } catch {
      // ignore restricted cursor reads
    }
  }, 16);
}

function createStudioWindow() {
  if (studioWindow && !studioWindow.isDestroyed()) {
    studioWindow.show();
    studioWindow.focus();
    return;
  }

  studioWindow = new BrowserWindow({
    width: 1120,
    height: 780,
    minWidth: 760,
    minHeight: 560,
    title: 'Barys & Tól Studio',
    backgroundColor: '#F2F2F4',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const indexPath = resolveWebIndexPath();
  studioWindow.loadFile(indexPath, { hash: 'studio' });

  studioWindow.on('closed', () => {
    studioWindow = null;
  });
}

function toggleOverlay() {
  overlayEnabled = !overlayEnabled;
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('overlay-toggled', overlayEnabled);
    if (overlayEnabled) {
      overlayWindow.showInactive();
    } else {
      overlayWindow.hide();
    }
  }
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  const menu = Menu.buildFromTemplate([
    {
      label: 'Open Barys & Tól Studio',
      click: () => createStudioWindow(),
    },
    {
      label: overlayEnabled ? 'Hide Overlay Pet' : 'Show Overlay Pet',
      accelerator: process.platform === 'darwin' ? 'CommandOrControl+Shift+C' : 'Alt+Shift+C',
      click: () => toggleOverlay(),
    },
    { type: 'separator' },
    {
      label: 'Quit Barys & Tól',
      click: () => {
        app.isQuitting = true;
        app.quit();
      },
    },
  ]);
  tray.setContextMenu(menu);
}

function setupTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Barys & Tól Cursor');
  tray.on('double-click', () => createStudioWindow());
  updateTrayMenu();
}

function registerHotkey() {
  const shortcut =
    process.platform === 'darwin' ? 'CommandOrControl+Shift+C' : 'Alt+Shift+C';
  try {
    globalShortcut.register(shortcut, () => toggleOverlay());
  } catch {
    // Graceful fallback if OS restricts global shortcuts
  }
}

ipcMain.on('style-sync', (_event, style) => {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('style-sync', style);
  }
});

ipcMain.on('toggle-overlay', () => toggleOverlay());
ipcMain.on('open-studio', () => createStudioWindow());
ipcMain.on('quit-app', () => {
  app.isQuitting = true;
  app.quit();
});

app.whenReady().then(() => {
  createOverlayWindow();
  createStudioWindow();
  setupTray();
  registerHotkey();

  screen.on('display-metrics-changed', () => {
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      const { x, y, width, height } = screen.getPrimaryDisplay().bounds;
      overlayWindow.setBounds({ x, y, width, height });
    }
  });
});

app.on('will-quit', () => {
  if (cursorTimer) clearInterval(cursorTimer);
  try {
    globalShortcut.unregisterAll();
  } catch {
    // ignore
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && app.isQuitting) {
    app.quit();
  }
});
