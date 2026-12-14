// The only bridge between the clock page and the Windows side.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('timemoji', {
  initial: ipcRenderer.sendSync('initial'),
  saveSettings: settings => ipcRenderer.send('settings', settings),
  saveFunState: state => ipcRenderer.send('funState', state),
  setInteractive: on => ipcRenderer.send('interactive', Boolean(on)),
  focus: () => ipcRenderer.send('focus'),
  hide: () => ipcRenderer.send('hide'),
  onCommand: callback => ipcRenderer.on('command', (_event, command) => callback(command))
});
