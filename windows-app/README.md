# Timemoji for Windows

The Retro Clock as a Windows desktop app. It has the same clock, emoji, settings and easter eggs as the VS Code extension. Here the clock floats on your desktop instead of in a side bar.

The app is a transparent window over the whole screen. Only the clock, its settings, food, tossed emojis and the slingshot catch the mouse. Everything else clicks through to whatever is underneath.

## Features

- Four sizes: Emoji, Small, Medium and Large. Large shows the time with the date beside it.
- Nine emoji sets, including Auto, which changes with the time of day.
- Hourly celebration, sky tint, progress line, hour trail and the feeding tray.
- Bouncy toss and knock-over physics.
- The Slingshot game. It spawns targets across your desktop. Press Esc to quit.
- **Focus mode** for work sessions: 25, 50 or 90 minutes, or no timer. While it runs, the clock goes quiet: no hourly bursts, no battles and no bobbing emoji. A countdown pill sits by the clock, and Windows shows a notification when time is up. Start it from Settings, the tray menu or **Ctrl+Alt+F**.
- **Mini battles**: every 6 to 18 minutes, two of three tiny cartoon fighters (Loki, Doom and Thor) take over the emoji spot and fight on top of the clock. They walk and run, and land combos, throws, beams and lightning. Defenders block, dodge or jump, and big hits knock fighters down. Each fighter has a health bar and one special move when their health is low, and the fight ends in a KO. You can turn this off in Settings, or start a fight with the crossed-swords button on the clock, from Settings or from the tray.
  - **Pick or bet:** starting a fight yourself lets you pick a fighter; otherwise you can back one as they walk in. Your win/loss calls and streaks are saved.
  - **Cheer and counter:** click a fighter for a small power boost. When "!" flashes over your fighter, click it or press Space to parry and hit back.
  - **Story mode:** the first fight each day is the next chapter. Rivalries carry over, and yesterday's loser comes back for revenge.
  - **Sky battle:** once a fight, a huge blow smashes one fighter off the clock into the edge of the screen and they bounce off it. Either the attacker catches them for an air juggle, or both fly to the middle of the screen and clash, and the loser is spiked back down onto the clock.
  - **The clock takes damage:** heavy slams crack the card and shake it, lightning makes the time flicker, and a knockout knocks the clock crooked before it settles back.
  - **Grab and throw:** fighters rip the time or date off the clock, hurl it at each other, and it wobbles back into place. They also pull emojis off the clock and fire them in volleys.
  - **Fighter style:** 16-bit pixel (the default), 8-bit pixel or cartoon. The pixel style uses the sprites in `renderer/sprites/` (doom.png, loki.png, thor.png, spiderman.png, 64×64 with a transparent background). Replace them to use your own; if one is missing, a built-in sprite is drawn instead.
  - **Spider-Man:** a fourth fighter. He fires web shots, yanks his rival in on a web line, swings across the screen, and his special is a web storm that wraps the opponent up.
  - **Rage meter:** taking damage fills a red bar under the health bar. When it is full the fighter glows and unlocks a rage finisher: the screen dims, both fighters fly to the centre, "RAGE!" flashes and an eight-hit flurry ends in that hero's own finish (Thor's lightning, Doom's beam, Spider-Man's web, Loki's illusions). Close fights end with bigger finishers.
  - **More moves:** every fighter can also use a flying kick, a roll into an uppercut, and a leap slam, picked at random during a bout. The sprites jump, tuck, roll, crouch and kick, and capes stream behind them as they move.
- Nine screen positions. You can also drag the clock anywhere.
- Background opacity control.
- The emojis fall asleep after you have been idle for a while. Any keyboard or mouse use in Windows wakes them, not only use inside the app.
- System tray icon. Its tooltip shows the time. Left-click it to show or hide the clock. Right-click it for these options:
  - Focus mode
  - Settings
  - Play Slingshot
  - Mini battle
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
