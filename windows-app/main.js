// Timemoji for Windows: the Retro Clock as a transparent, click-through desktop overlay.
// The overlay window covers the work area of one display; only the clock, its settings and
// the playful emoji layers catch the mouse, everything else passes through to the desktop.
const { app, BrowserWindow, Tray, Menu, ipcMain, screen, powerMonitor, globalShortcut, nativeImage, Notification } = require('electron');
const fs = require('fs');
const path = require('path');
const { normalizeSettings } = require('./settings');

const TOGGLE_SHORTCUT = 'CommandOrControl+Alt+T';
const FOCUS_SHORTCUT = 'CommandOrControl+Alt+F';
const storePath = () => path.join(app.getPath('userData'), 'timemoji.json');

let win = null;
let tray = null;
let store = { settings: normalizeSettings({}), funState: {}, battleState: null, prefs: { alwaysOnTop: true, hidden: false, displayId: null } };
let saveTimer = null;
let quitting = false;
// Mirrors the renderer's focus session, for the tray menu and tooltip.
let focusState = { active: false, endsAt: 0 };

function loadStore() {
  try {
    const raw = JSON.parse(fs.readFileSync(storePath(), 'utf8'));
    store = {
      settings: normalizeSettings(raw.settings),
      funState: raw.funState && typeof raw.funState === 'object' ? raw.funState : {},
      battleState: raw.battleState && typeof raw.battleState === 'object' ? raw.battleState : null,
      prefs: { ...store.prefs, ...(raw.prefs || {}) }
    };
  } catch {
    // First run or unreadable file: keep the defaults.
  }
}

function saveStore() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(storePath()), { recursive: true });
    fs.writeFileSync(storePath(), JSON.stringify(store, null, 2));
  }, 300);
}

function flushStore() {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  fs.writeFileSync(storePath(), JSON.stringify(store, null, 2));
}

// ---------- overlay window ----------
function targetDisplay() {
  const displays = screen.getAllDisplays();
  return displays.find(display => display.id === store.prefs.displayId) || screen.getPrimaryDisplay();
}

function fitToDisplay() {
  if (!win) return;
  win.setBounds(targetDisplay().workArea);
}

function applyAlwaysOnTop() {
  // On Windows only the 'normal' level reliably makes the window topmost.
  win?.setAlwaysOnTop(store.prefs.alwaysOnTop, 'normal');
}

function createWindow() {
  win = new BrowserWindow({
    ...targetDisplay().workArea,
    transparent: true,
    backgroundColor: '#00000000',
    frame: false,
    hasShadow: false,
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: store.prefs.alwaysOnTop,
    show: false,
    title: 'Timemoji',
    icon: path.join(__dirname, 'renderer', 'tray.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Keep the clock ticking and animating while other apps have focus.
      backgroundThrottling: false
    }
  });
  applyAlwaysOnTop();
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => {
    if (store.prefs.hidden) return;
    win.showInactive();
    applyAlwaysOnTop();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', event => event.preventDefault());
  // Alt+F4 on the focused overlay hides the clock instead of leaving only the tray icon.
  win.on('close', event => {
    if (quitting) return;
    event.preventDefault();
    setHidden(true);
  });
  win.on('closed', () => { win = null; });
}

function send(channel, payload) {
  win?.webContents.send(channel, payload);
}

function setHidden(hidden) {
  store.prefs.hidden = hidden;
  saveStore();
  if (!win) return;
  if (hidden) {
    win.hide();
  } else {
    win.setIgnoreMouseEvents(true, { forward: true });
    send('command', 'reset-hit');
    win.showInactive();
    applyAlwaysOnTop();
  }
  buildTrayMenu();
}

function showAndFocus() {
  if (store.prefs.hidden) setHidden(false);
  win?.focus();
}

// ---------- tray ----------
function isPortable() {
  return Boolean(process.env.PORTABLE_EXECUTABLE_FILE);
}

function loginItemOptions(openAtLogin) {
  return isPortable()
    ? { openAtLogin, path: process.env.PORTABLE_EXECUTABLE_FILE }
    : { openAtLogin };
}

function startsWithWindows() {
  return app.getLoginItemSettings(loginItemOptions(false)).openAtLogin;
}

function buildTrayMenu() {
  if (!tray) return;
  const displays = screen.getAllDisplays();
  const template = [
    { label: 'Show clock', type: 'checkbox', checked: !store.prefs.hidden, accelerator: TOGGLE_SHORTCUT, click: item => setHidden(!item.checked) },
    { label: 'Focus mode', type: 'checkbox', checked: focusState.active, accelerator: FOCUS_SHORTCUT, click: () => send('command', 'focus-toggle') },
    { label: 'Settings…', click: () => { showAndFocus(); send('command', 'open-settings'); } },
    { label: 'Play Slingshot', click: () => { showAndFocus(); send('command', 'play'); } },
    { label: 'Mini battle', enabled: !focusState.active, click: () => { if (store.prefs.hidden) setHidden(false); send('command', 'battle'); } },
    { label: 'Emoji burst', click: () => { if (store.prefs.hidden) setHidden(false); send('command', 'burst'); } },
    { type: 'separator' },
    { label: 'Always on top', type: 'checkbox', checked: store.prefs.alwaysOnTop, click: item => {
      store.prefs.alwaysOnTop = item.checked;
      applyAlwaysOnTop();
      saveStore();
    } },
    { label: 'Start with Windows', type: 'checkbox', checked: startsWithWindows(), enabled: app.isPackaged, click: item => {
      app.setLoginItemSettings(loginItemOptions(item.checked));
    } }
  ];
  if (displays.length > 1) {
    template.push({
      label: 'Display',
      submenu: displays.map((display, index) => ({
        label: `Display ${index + 1} (${display.size.width}×${display.size.height})${display.id === screen.getPrimaryDisplay().id ? ' · main' : ''}`,
        type: 'radio',
        checked: display.id === targetDisplay().id,
        click: () => {
          store.prefs.displayId = display.id;
          saveStore();
          fitToDisplay();
        }
      }))
    });
  }
  template.push({ type: 'separator' }, { label: 'Quit Timemoji', click: () => app.quit() });
  tray.setContextMenu(Menu.buildFromTemplate(template));
}

function updateTrayTooltip() {
  const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date());
  let focusText = '';
  if (focusState.active) {
    focusText = focusState.endsAt
      ? ` · Focus, ${Math.max(1, Math.ceil((focusState.endsAt - Date.now()) / 60000))} min left`
      : ' · Focusing';
  }
  tray?.setToolTip('Timemoji · ' + time + focusText);
}

function createTray() {
  const icon = nativeImage.createFromPath(path.join(__dirname, 'renderer', 'tray.png')).resize({ width: 16, height: 16, quality: 'best' });
  tray = new Tray(icon);
  tray.on('click', () => setHidden(!store.prefs.hidden));
  buildTrayMenu();
  updateTrayTooltip();
  setInterval(updateTrayTooltip, 10 * 1000);
}

// ---------- renderer messages ----------
ipcMain.on('initial', event => {
  event.returnValue = { settings: store.settings, funState: store.funState, battleState: store.battleState };
});
ipcMain.on('settings', (_event, settings) => {
  store.settings = normalizeSettings(settings);
  saveStore();
});
ipcMain.on('funState', (_event, state) => {
  if (state && typeof state === 'object') {
    store.funState = state;
    saveStore();
  }
});
// Battle record: wins, rivalries, your picks and the story chapter.
ipcMain.on('battleState', (_event, state) => {
  if (state && typeof state === 'object') {
    store.battleState = state;
    saveStore();
  }
});
ipcMain.on('interactive', (_event, on) => {
  win?.setIgnoreMouseEvents(!on, { forward: true });
});
ipcMain.on('focus', () => win?.focus());
ipcMain.on('hide', () => setHidden(true));
ipcMain.on('focusState', (_event, state) => {
  focusState = { active: Boolean(state?.active), endsAt: Number(state?.endsAt) || 0 };
  buildTrayMenu();
  updateTrayTooltip();
});
ipcMain.on('notify', (_event, message) => {
  if (!Notification.isSupported()) return;
  new Notification({
    title: String(message?.title || 'Timemoji'),
    body: String(message?.body || ''),
    icon: path.join(__dirname, 'renderer', 'tray.png')
  }).show();
});

// The VS Code version keeps the emojis awake while you type in the editor; here any
// keyboard or mouse use anywhere in Windows counts.
let lastActivityPost = 0;
function watchActivity() {
  setInterval(() => {
    const now = Date.now();
    if (!win || store.prefs.hidden || now - lastActivityPost < 5000) return;
    if (powerMonitor.getSystemIdleTime() < 3) {
      lastActivityPost = now;
      send('command', 'activity');
    }
  }, 2000);
}

// ---------- app lifecycle ----------
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.setAppUserModelId('com.skyloom.timemoji');
  app.on('second-instance', () => showAndFocus());

  app.whenReady().then(() => {
    loadStore();
    createWindow();
    createTray();
    watchActivity();
    globalShortcut.register(TOGGLE_SHORTCUT, () => setHidden(!store.prefs.hidden));
    globalShortcut.register(FOCUS_SHORTCUT, () => send('command', 'focus-toggle'));
    for (const eventName of ['display-added', 'display-removed', 'display-metrics-changed']) {
      screen.on(eventName, () => { fitToDisplay(); buildTrayMenu(); });
    }
  });

  // A tray app stays alive without visible windows.
  app.on('window-all-closed', () => {});
  app.on('before-quit', () => { quitting = true; });
  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    flushStore();
  });
}
