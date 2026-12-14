// Run with Electron: builds the 256px app icon electron-builder needs from the 128px clock icon.
const { app, nativeImage } = require('electron');
const fs = require('fs');
const path = require('path');

app.whenReady().then(() => {
  const source = nativeImage.createFromPath(path.join(__dirname, '..', '..', 'vscode-clock', 'icon.png'));
  const out = path.join(__dirname, '..', 'build', 'icon.png');
  fs.writeFileSync(out, source.resize({ width: 256, height: 256, quality: 'best' }).toPNG());
  console.log('Wrote build/icon.png');
  app.quit();
});
