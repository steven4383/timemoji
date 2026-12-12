# Retro Clock for VS Code

Shows the local time in the VS Code status bar and in a **Clock** section below the file list in Explorer. The clock uses the bundled Inter font, white text, a translucent rounded background, and the top-right position within its Explorer section by default. Its gear opens controls for the four clock sizes, digital or analog display, retro styling, date, opacity, and nine positions within the section. Emoji size shows one chosen clock emoji above a solid dark time badge. Its settings let you choose among six emojis. Retro styling is hidden for Emoji size and remains saved for other sizes.

## Run from source

1. Open the `retro-clock.code-workspace` file in the parent project folder.
2. Choose **Run VS Code Clock Extension** from Run and Debug and press **F5**.
3. In the Extension Development Host window, open Explorer and expand **Clock**, click the clock in the status bar, or run **Retro Clock: Show Clock in Explorer**.

## Install in VS Code

Open the Extensions view, choose **…** → **Install from VSIX…**, then select `vscode-clock/retro-clock-1.4.0.vsix` from this project. Reload VS Code when prompted. Open Explorer and expand **Clock** below the file list. Click its gear for settings. If Clock was previously hidden, use the Explorer **…** menu → **Views** → **Clock**, or run **Retro Clock: Show Clock in Explorer** from the Command Palette.

The status bar clock remains visible when Explorer is closed.

The extension uses VS Code's built-in API and has no external runtime dependencies.

