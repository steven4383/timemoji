// Copies the shared clock assets from the VS Code extension so all versions stay in step.
const fs = require('fs');
const path = require('path');

const from = path.join(__dirname, '..', '..', 'vscode-clock', 'media');
const to = path.join(__dirname, '..', 'renderer');

fs.mkdirSync(path.join(to, 'emoji'), { recursive: true });
for (const file of ['fun.js', 'InterVariable.woff2', 'LICENSE-Inter.txt']) {
  fs.copyFileSync(path.join(from, file), path.join(to, file));
}
for (const file of fs.readdirSync(path.join(from, 'emoji'))) {
  fs.copyFileSync(path.join(from, 'emoji', file), path.join(to, 'emoji', file));
}
fs.copyFileSync(path.join(from, '..', 'icon.png'), path.join(to, 'tray.png'));
console.log('Synced fun.js, font, emoji and tray icon from vscode-clock.');
