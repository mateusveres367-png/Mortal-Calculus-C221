const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('songWorld', {
  onState: f => ipcRenderer.on('state', (_, s) => f(s)),
  art: id => ipcRenderer.invoke('art', String(id)),
  lyrics: song => ipcRenderer.invoke('lyrics', song),
  fullscreen: () => ipcRenderer.send('fullscreen', 'toggle'),
  windowed: () => ipcRenderer.send('fullscreen', false),
  ready: () => ipcRenderer.send('ready')
});
