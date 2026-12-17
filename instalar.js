// Ejecutar dentro de la carpeta del proyecto: node instalar.js
const fs = require('fs');

if (!fs.existsSync('index.html') || !fs.existsSync('package.json')) {
  console.error('Pon instalar.js en la carpeta TeleprompterVoz y ejecútalo desde ahí.');
  process.exit(1);
}

// 1. Copia de seguridad
const copia = 'copia-' + Date.now();
fs.mkdirSync(copia);
for (const f of ['index.html', 'main.js', 'preload.js', 'extras.js', 'package.json']) {
  if (fs.existsSync(f)) fs.copyFileSync(f, copia + '/' + f);
}

// 2. main.js
fs.writeFileSync('main.js', String.raw`const { app, BrowserWindow, session, ipcMain } = require('electron');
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
`);

// 3. preload.js
fs.writeFileSync('preload.js', String.raw`const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  minimizar: () => ipcRenderer.send('minimizar-ventana'),
  proteger: (activo) => ipcRenderer.send('proteger-ventana', activo),
});
`);

// 4. extras.js: temas y protección al compartir
fs.writeFileSync('extras.js', String.raw`(() => {
  const ORIGINAL = { letra: '#ffffff', fondo: '#000000', boton: '#1f6feb' };
  const TEMAS = {
    'Tiburón azul': { letra: '#e8f4ff', fondo: '#06132b', boton: '#1593ff' },
    'Negro clásico': ORIGINAL,
    'Claro': { letra: '#111111', fondo: '#ffffff', boton: '#1f6feb' },
  };

  const estilo = document.createElement('style');
  estilo.textContent =
    'body:not(.invisible), body:not(.invisible) #viewport { background: var(--fondo); }' +
    'body:not(.invisible) #content { color: var(--letra); }' +
    'html, body.invisible, body.invisible #viewport { background: transparent !important; }' +
    '.tb-btn.principal, .tb-btn.principal:hover, .tb-btn.activo { background: var(--boton); border-color: var(--boton); }' +
    '#panelColor { position: fixed; top: 44px; left: 10px; z-index: 200; background: #1a1a20; color: #fff; border: 1px solid #444; border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px; font-size: 13px; -webkit-app-region: no-drag; }' +
    '#panelColor[hidden], body.invisible #panelColor { display: none; }' +
    '#panelColor label { display: flex; justify-content: space-between; gap: 16px; }';
  document.head.appendChild(estilo);

  let colores = Object.assign({}, ORIGINAL);
  try { Object.assign(colores, JSON.parse(localStorage.getItem('tp_colores'))); } catch (e) {}

  const panel = document.createElement('div');
  panel.id = 'panelColor';
  panel.hidden = true;
  document.body.appendChild(panel);

  function boton(texto, padre, accion) {
    const b = document.createElement('button');
    b.className = 'tb-btn';
    b.textContent = texto;
    b.addEventListener('click', accion);
    padre.appendChild(b);
    return b;
  }

  const entradas = {};
  function aplicar(nuevos) {
    colores = Object.assign({}, nuevos);
    for (const clave in ORIGINAL) {
      document.documentElement.style.setProperty('--' + clave, colores[clave]);
      if (entradas[clave]) entradas[clave].value = colores[clave];
    }
    localStorage.setItem('tp_colores', JSON.stringify(colores));
  }

  boton('✕ Cerrar panel', panel, () => { panel.hidden = true; });
  [['letra', 'Letra'], ['fondo', 'Fondo'], ['boton', 'Botones']].forEach(([clave, nombre]) => {
    const etiqueta = document.createElement('label');
    etiqueta.textContent = nombre;
    const entrada = document.createElement('input');
    entrada.type = 'color';
    entrada.addEventListener('input', () => aplicar(Object.assign({}, colores, { [clave]: entrada.value })));
    etiqueta.appendChild(entrada);
    panel.appendChild(etiqueta);
    entradas[clave] = entrada;
  });
  for (const nombre in TEMAS) boton(nombre, panel, () => aplicar(TEMAS[nombre]));
  boton('Restaurar original', panel, () => aplicar(ORIGINAL));
  aplicar(colores);

  const grupo = document.querySelector('#topbar .tb-group');
  boton('🎨', grupo, () => { panel.hidden = !panel.hidden; });

  let protegido = localStorage.getItem('tp_proteger') === '1';
  const escudo = boton('🛡', grupo, () => {
    protegido = !protegido;
    ponerProteccion();
  });
  function ponerProteccion() {
    escudo.classList.toggle('activo', protegido);
    escudo.title = protegido ? 'Oculto al compartir: activado' : 'Oculto al compartir: desactivado';
    localStorage.setItem('tp_proteger', protegido ? '1' : '0');
    window.api.proteger(protegido);
  }
  ponerProteccion();

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !panel.hidden) {
      e.stopImmediatePropagation();
      panel.hidden = true;
    }
  }, true);
})();
`);

// 5. index.html: una sola línea nueva
let html = fs.readFileSync('index.html', 'utf8');
if (!html.includes('extras.js')) {
  html = html.replace(/<\/body>/, '  <script src="extras.js"></script>\n</body>');
  fs.writeFileSync('index.html', html);
}

// 6. package.json: incluir los archivos en el .exe
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (pkg.build && Array.isArray(pkg.build.files)) {
  for (const f of ['preload.js', 'extras.js']) {
    if (!pkg.build.files.includes(f)) pkg.build.files.push(f);
  }
  fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2));
}

console.log('Listo. Copia de seguridad en la carpeta ' + copia);
