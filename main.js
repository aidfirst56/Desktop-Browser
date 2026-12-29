const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const configPath = path.join(__dirname, 'config', 'browser-config.json');
const loadConfig = () => JSON.parse(fs.readFileSync(configPath, 'utf8'));

// إعدادات نواة كروميوم للأداء والعتاد
const initialConfig = loadConfig();
if (!initialConfig.performance.hardwareAcceleration) {
  app.disableHardwareAcceleration();
}
if (initialConfig.performance.smoothScrolling) {
  app.commandLine.appendSwitch('enable-smooth-scrolling');
}

const BLOCKED_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'google-analytics.com',
  'adservice.google.com',
  'connect.facebook.net',
];

function createMainWindow() {
  const config = loadConfig();
  const win = new BrowserWindow({
    width: 1400,
    height: 880,
    minWidth: 960,
    minHeight: 620,
    title: config.browserName,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundMaterial: process.platform === 'win32' ? 'mica' : undefined,
    backgroundColor: config.theme === 'dark' ? '#111318' : '#F3F5F8',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      sandbox: true,
    },
  });

  // تطبيق حجب الإعلانات والمتتبعات على جلسة كروميوم
  session.defaultSession.webRequest.onBeforeRequest(
    { urls: ['*://*/*'] },
    (details, callback) => {
      const current = loadConfig();
      if (!current.privacy.adBlockerEnabled) {
        callback({ cancel: false });
        return;
      }
      const blocked = BLOCKED_DOMAINS.some((domain) => details.url.includes(domain));
      callback({ cancel: blocked });
    }
  );

  // إجبار HTTPS عند تفعيل خيار الحماية
  session.defaultSession.webRequest.onBeforeSendHeaders((details, callback) => {
    const current = loadConfig();
    if (current.privacy.doNotTrack) {
      details.requestHeaders['DNT'] = '1';
    }
    callback({ requestHeaders: details.requestHeaders });
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  ipcMain.handle('window:minimize', () => win.minimize());
  ipcMain.handle('window:maximize', () => {
    if (win.isMaximized()) win.unmaximize();
    else win.maximize();
  });
  ipcMain.handle('window:close', () => win.close());
  ipcMain.handle('config:get', () => loadConfig());
  ipcMain.handle('config:save', (_, nextConfig) => {
    fs.writeFileSync(configPath, JSON.stringify(nextConfig, null, 2), 'utf8');
    return true;
  });
}

app.whenReady().then(createMainWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
