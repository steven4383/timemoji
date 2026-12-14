# Retro Clock projects

This folder contains three independent projects:

- **Chrome extension:** the files in this folder. In Chrome, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this folder.
- **VS Code extension:** the `vscode-clock` folder. It adds a live clock to the VS Code status bar and a clock panel with display controls.
- **Windows app:** the `windows-app` folder. It shows the same clock as a floating desktop overlay with a tray icon. Run `npm install` and `npm start` there, or `npm run dist` to build an installer and a portable exe. See `windows-app/README.md`.

## Open in VS Code

Open `retro-clock.code-workspace` in VS Code. Select **Run VS Code Clock Extension** in Run and Debug and press **F5**. In the Extension Development Host window, open Explorer and expand **Clock**, run **Retro Clock: Show Clock in Explorer** from the Command Palette, or click the status-bar clock.

The VS Code extension has no external runtime dependencies. Its clock settings are saved by VS Code per user profile.

To install the packaged VS Code extension, open the Extensions view, choose **…** → **Install from VSIX…**, and select `vscode-clock/retro-clock-2.8.0.vsix`. Reload VS Code when prompted, then open Explorer and expand **Clock** below the file list. If it is hidden, use Explorer **…** → **Views** → **Clock**.

To float the clock anywhere on your screen, click the pop-out icon in the Clock view title bar (or run **Retro Clock: Pop Out Floating Clock**). It opens in its own small window that stays on top; resize it to fit the clock. Inside the Explorer pane, drag the card to place it.
