const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  minimizar: () => ipcRenderer.send('minimizar-ventana'),
  proteger: (activo) => ipcRenderer.send('proteger-ventana', activo),
});
