# Retro Clock projects

This folder contains three independent projects:

- **Chrome extension:** the files in this folder. In Chrome, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this folder.
  - **Focus mode:** start a session from the toolbar popup, the clock's settings or **Alt+Shift+F**. Every tab shows the same countdown and stays quiet until it ends. The toolbar badge counts down the minutes, and Chrome sends a notification when time is up.
  - **Mini battles:** now and then two of Loki, Doom and Thor duel on top of the page clock. You can start a fight with the crossed-swords button on the clock, from its settings or from the popup, and turn them off with **Mini battles**.
    - **Pick or bet:** starting a fight yourself lets you pick a fighter; otherwise you can back one as they walk in. Your win/loss calls and streaks are saved.
    - **Cheer and counter:** click a fighter for a small power boost. When "!" flashes over your fighter, click it or press Space to parry and hit back.
    - **Story mode:** the first fight each day is the next chapter. Rivalries carry over, and yesterday's loser comes back for revenge.
    - **Sky battle:** once a fight, a huge blow smashes one fighter off the clock into the edge of the screen and they bounce off it. Either the attacker catches them for an air juggle, or both fly to the middle of the screen and clash, and the loser is spiked back down onto the clock.
    - **The clock takes damage:** heavy slams crack the card and shake it, lightning makes the time flicker, and a knockout knocks the clock crooked before it settles back.
    - **Grab and throw:** fighters rip the time or date off the clock, or a button, picture or heading off the page, hurl it at each other, and it wobbles back into place. They also pull emojis off the clock and fire them in volleys.
    - **Fighter style:** 16-bit pixel (the default), 8-bit pixel or cartoon. The pixel style uses the sprites in `sprites/` (doom.png, loki.png, thor.png, spiderman.png, 64×64 with a transparent background). Replace them to use your own; if one is missing, a built-in sprite is drawn instead.
    - **Spider-Man:** a fourth fighter. He fires web shots, yanks his rival in on a web line, swings across the screen, and his special is a web storm that wraps the opponent up.
    - **Rage meter:** taking damage fills a red bar under the health bar. When it is full the fighter glows and unlocks a rage finisher: the screen dims, both fighters fly to the centre, "RAGE!" flashes and an eight-hit flurry ends in that hero's own finish (Thor's lightning, Doom's beam, Spider-Man's web, Loki's illusions). Close fights end with bigger finishers.
    - **More moves:** every fighter can also use a flying kick, a roll into an uppercut, and a leap slam, picked at random during a bout. The sprites jump, tuck, roll, crouch and kick, and capes stream behind them as they move.
  - After updating, reload the extension in `chrome://extensions`. It now asks for the notifications permission. Refresh any open tabs to get the new clock.
- **VS Code extension:** the `vscode-clock` folder. It adds a live clock to the VS Code status bar and a clock panel with display controls.
- **Windows app:** the `windows-app` folder. It shows the same clock as a floating desktop overlay with a tray icon. Run `npm install` and `npm start` there, or `npm run dist` to build an installer and a portable exe. See `windows-app/README.md`.

## Open in VS Code

Open `retro-clock.code-workspace` in VS Code. Select **Run VS Code Clock Extension** in Run and Debug and press **F5**. In the Extension Development Host window, open Explorer and expand **Clock**, run **Retro Clock: Show Clock in Explorer** from the Command Palette, or click the status-bar clock.

The VS Code extension has no external runtime dependencies. Its clock settings are saved by VS Code per user profile.

To install the packaged VS Code extension, open the Extensions view, choose **…** → **Install from VSIX…**, and select `vscode-clock/retro-clock-2.8.0.vsix`. Reload VS Code when prompted, then open Explorer and expand **Clock** below the file list. If it is hidden, use Explorer **…** → **Views** → **Clock**.

To float the clock anywhere on your screen, click the pop-out icon in the Clock view title bar (or run **Retro Clock: Pop Out Floating Clock**). It opens in its own small window that stays on top; resize it to fit the clock. Inside the Explorer pane, drag the card to place it.
