// The only bridge between the clock page and the Windows side.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('timemoji', {
  initial: ipcRenderer.sendSync('initial'),
  saveSettings: settings => ipcRenderer.send('settings', settings),
  saveFunState: state => ipcRenderer.send('funState', state),
  saveBattleState: state => ipcRenderer.send('battleState', state),
  setInteractive: on => ipcRenderer.send('interactive', Boolean(on)),
  focus: () => ipcRenderer.send('focus'),
  hide: () => ipcRenderer.send('hide'),
  setFocusState: state => ipcRenderer.send('focusState', state),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  onCommand: callback => ipcRenderer.on('command', (_event, command) => callback(command))
});
