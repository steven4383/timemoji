# Timemoji for Windows

The Retro Clock as a Windows desktop app. It has the same clock, emoji, settings and easter eggs as the VS Code extension. Here the clock floats on your desktop instead of in a side bar.

The app is a transparent window over the whole screen. Only the clock, its settings, food, tossed emojis and the slingshot catch the mouse. Everything else clicks through to whatever is underneath.

## Features

- Four sizes: Emoji, Small, Medium and Large. Large shows the time with the date beside it.
- Nine emoji sets, including Auto, which changes with the time of day.
- Hourly celebration, sky tint, progress line, hour trail and the feeding tray.
- Bouncy toss and knock-over physics.
- The Slingshot game. It spawns targets across your desktop. Press Esc to quit.
- Nine screen positions. You can also drag the clock anywhere.
- Background opacity control.
- The emojis fall asleep after you have been idle for a while. Any keyboard or mouse use in Windows wakes them, not only use inside the app.
- System tray icon. Its tooltip shows the time. Left-click it to show or hide the clock. Right-click it for these options:
  - Settings
  - Play Slingshot
  - Emoji burst
  - Always on top
  - Start with Windows
  - Display picker, when you have more than one monitor
  - Quit
- **Ctrl+Alt+T** shows or hides the clock from anywhere.
- Settings and feeding state are saved to `%APPDATA%\Timemoji\timemoji.json`.

## Run from source

```
npm install
npm start
```

## Build the installer

```
npm run dist
```

The build writes two files to `dist/`:

- `Timemoji Setup 1.0.0.exe`: the installer. It adds Start menu and desktop shortcuts and an uninstaller.
- `Timemoji-1.0.0-portable.exe`: a single exe that needs no installation.

The builds are unsigned, so Windows SmartScreen may warn on first launch. Choose **More info → Run anyway**.

If the build fails with `Cannot create symbolic link`, extract electron-builder's winCodeSign archive by hand into `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0`, skipping the `darwin` folder. Alternatively, run the build from an elevated terminal or with Windows Developer Mode on.

## Shared code

`renderer/fun.js`, the emoji and the font are copies from `../vscode-clock/media`. After you change them there, run `npm run sync` to bring this app up to date.
