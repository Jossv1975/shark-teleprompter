const { app, BrowserWindow, session, ipcMain } = require('electron');
const path = require('path');

app.setPath('userData', path.join(app.getPath('appData'), 'SharkTeleprompter'));

let win = null;
const unica = app.requestSingleInstanceLock();
if (!unica) app.quit();

app.on('second-instance', () => {
  if (!win) return;
  win.restore();
  win.focus();
});

ipcMain.on('minimizar-ventana', () => win && win.minimize());
ipcMain.on('proteger-ventana', (e, activo) => win && win.setContentProtection(!!activo));

app.whenReady().then(() => {
  if (!unica) return;
  session.defaultSession.setPermissionRequestHandler((wc, permiso, callback) => {
    callback(permiso === 'media' || permiso === 'audioCapture');
  });
  session.defaultSession.setPermissionCheckHandler((wc, permiso) => {
    return permiso === 'media' || permiso === 'audioCapture';
  });

  win = new BrowserWindow({
    width: 1000,
    height: 680,
    minWidth: 400,
    minHeight: 260,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    hasShadow: false,
    autoHideMenuBar: true,
    title: 'Shark Teleprompter',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, 'preload.js'),
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.loadFile('index.html');
});

app.on('window-all-closed', () => app.quit());
