// Shared playful behaviour for the clock card: used by the Chrome page clock, the Chrome
// popup preview and the VS Code Explorer clock. The VS Code copy lives at
// vscode-clock/media/fun.js; keep the two files identical.
(() => {
  if (window.ClockFun) return;

  // Each set is [big lead emoji, supporting emoji]; image names match the emoji folder.
  const EMOJI_SETS = {
    smile: ['rofl', 'smiley'],
    cool: ['cool', 'starstruck'],
    party: ['party', 'popper'],
    love: ['hearteyes', 'heart'],
    coffee: ['coffee', 'sparkles'],
    rocket: ['rocket', 'star'],
    clock: ['alarm', 'stopwatch'],
    sleepy: ['sleepy', 'zzz']
  };
  const SET_LABELS = {
    auto: 'Auto (time of day)', smile: 'Smiles', cool: 'Cool', party: 'Party', love: 'Love',
    coffee: 'Coffee', rocket: 'Rocket', clock: 'Clocks', sleepy: 'Sleepy'
  };

  function setFor(key, hour) {
    if (key !== 'auto') return EMOJI_SETS[key] || EMOJI_SETS.smile;
    if (hour >= 5 && hour < 11) return EMOJI_SETS.coffee;
    if (hour >= 11 && hour < 17) return EMOJI_SETS.smile;
    if (hour >= 17 && hour < 22) return EMOJI_SETS.party;
    return EMOJI_SETS.sleepy;
  }

  const IDLE_MS = 10 * 60 * 1000;
  const HOLD_MS = 1500;
  const TRAVEL_MS = 8000;
  const TRAVEL_YEARS = [1972, 1979, 1985, 1991, 1996, 1999];
  // Monochrome "old emoji" shown in the cluster slots while time travelling (e1..e5).
  const OLD_GLYPHS = ['\u263A\uFE0E', '\u2605\uFE0E', '\u2665\uFE0E', '\u263B\uFE0E', '\u263A\uFE0E'];
  const RAIN = [
    '\u263A\uFE0E', '\u263B\uFE0E', '\u2665\uFE0E', '\u2605\uFE0E', '\u2600\uFE0E', '\u2602\uFE0E',
    '\u260E\uFE0E', '\u2708\uFE0E', '\u266A\uFE0E', '\u273F\uFE0E', '\u231B\uFE0E', '\u2709\uFE0E',
    ':-)', ';-)', ':-D', '<3', '^_^', ':-P', 'B-)', ':-O', '=)'
  ];
  // Sky tint stops: [hour, r, g, b, alpha]. Night blue, sunrise orange, clear day, sunset purple.
  const SKY = [
    [0, 70, 100, 210, .16], [5, 70, 100, 210, .16], [6.5, 255, 150, 80, .2], [8.5, 255, 190, 120, 0],
    [16.5, 255, 190, 120, 0], [18, 175, 95, 210, .18], [20.5, 70, 100, 210, .16], [24, 70, 100, 210, .16]
  ];
  const GRAIN = "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

  const CSS = `
    .cf-card .e { transition: transform .25s ease-out, scale .2s ease, rotate .2s ease; -webkit-user-drag: none; user-select: none; }
    .cf-card .emoji-cluster { user-select: none; -webkit-tap-highlight-color: transparent; touch-action: none; }
    .cf-card.cf-no-progress .cf-progress { display: none; }
    .cf-d { display: inline-block; }
    .cf-d.cf-flip { animation: cf-flip .45s cubic-bezier(.2,.8,.2,1); }
    @keyframes cf-flip { from { transform: perspective(160px) rotateX(-85deg) translateY(-25%); opacity: 0; } to { transform: none; opacity: 1; } }
    .cf-secs { display: none; margin-left: 1px; font-size: .5em; opacity: .55; letter-spacing: 0; }
    .cf-card:hover .cf-secs { display: inline; }
    .cf-card:hover .ampm { display: none; }

    .cf-progress { position: absolute; z-index: 3; left: 10px; right: 10px; bottom: 4px; height: 2px; border-radius: 1px; overflow: hidden; pointer-events: none; }
    .cf-progress::before, .cf-progress::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: currentColor; }
    .cf-progress::before { opacity: .1; }
    .cf-progress::after { opacity: .45; transform-origin: left center; transform: scaleX(var(--p, 0)); transition: transform 1s linear; }
    .cf-card.size-emoji .cf-progress { top: 75px; bottom: auto; left: 18px; right: auto; width: 101px; }

    .cf-card:not(.size-emoji) { background-image: var(--cf-sky, none); }
    .cf-card.size-emoji::before { background-image: var(--cf-sky, none); }

    .cf-trail { display: none; }
    .cf-card.size-emoji.cf-has-trail, .cf-card.size-emoji.cf-has-tray { height: auto !important; min-height: 80px; padding-top: 84px !important; }
    .cf-tray { display: none; }
    .cf-card.size-emoji.cf-has-tray .cf-tray { display: flex; align-items: center; gap: 7px; width: fit-content; margin: 0 0 5px 10px; padding: 3px 8px; border-radius: 999px; background: rgba(128,128,128,.16); }
    .cf-food { width: 16px; height: 16px; cursor: grab; transition: scale .15s ease, rotate .15s ease; -webkit-user-drag: none; user-select: none; touch-action: none; }
    .cf-food:hover { scale: 1.25; rotate: -10deg; }
    .cf-dragfood { z-index: 3; cursor: grabbing; }
    .cf-card .e.cf-target { scale: 1.3 !important; }
    .cf-chew { animation: cf-chew .3s ease-in-out 3 !important; }
    @keyframes cf-chew { 50% { scale: 1.12 .86; } }
    .cf-card .e.cf-hungry { animation: cf-hungry 1.6s ease-in-out infinite; }
    @keyframes cf-hungry { 0%, 100% { rotate: 0deg; } 25% { rotate: -8deg; } 75% { rotate: 8deg; } }

    .cf-card.size-emoji.cf-has-trail .cf-trail { display: flex; flex-wrap: wrap; gap: 2px; box-sizing: border-box; width: 117px; margin-left: 10px; padding: 0 5px; }
    .cf-trail img { width: 7px; height: 7px; animation: cf-trail-in .4s ease backwards; }
    .cf-trail img:last-child { animation: cf-trail-in .4s ease backwards, cf-now 2s ease-in-out .4s infinite; }
    @keyframes cf-trail-in { from { opacity: 0; scale: .2; } }
    @keyframes cf-now { 50% { scale: 1.45; } }

    .cf-card.cf-pop { animation: cf-pop .35s ease; }
    @keyframes cf-pop { 40% { scale: 1.06; } }
    .cf-burst { position: absolute; z-index: 5; width: 22px; height: 22px; pointer-events: none; animation: cf-burst .9s cubic-bezier(.2,.7,.3,1) forwards; }
    @keyframes cf-burst { 0% { opacity: 1; transform: translate(0,0) scale(.4) rotate(0); } 70% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--dx),var(--dy)) scale(1) rotate(var(--r)); } }

    .cf-dizzy .e { animation: cf-spin .9s linear infinite !important; }
    @keyframes cf-spin { to { rotate: 360deg; } }
    .cf-dizzy .cf-d { animation: cf-wobble .5s ease-in-out infinite; animation-delay: calc(var(--i) * .07s); }
    @keyframes cf-wobble { 25% { transform: rotate(-10deg); } 75% { transform: rotate(10deg); } }

    .cf-asleep .e1, .cf-asleep .e4, .cf-asleep .e5 { animation: cf-doze 4s ease-in-out infinite !important; filter: brightness(.85) saturate(.8); }
    @keyframes cf-doze { 0%, 100% { translate: 0 2px; rotate: -6deg; } 50% { translate: 0 5px; rotate: 4deg; } }
    .cf-asleep .e2, .cf-asleep .e3 { animation: cf-zzz 3s ease-in-out infinite !important; }
    .cf-asleep .e3 { animation-delay: -1.5s !important; }
    @keyframes cf-zzz { 0% { translate: 0 6px; opacity: 0; scale: .6; } 40% { opacity: 1; } 100% { translate: 6px -10px; opacity: 0; scale: 1.1; } }
    .cf-asleep .face { opacity: .6; transition: opacity 1s; }
    .cf-waking .e { animation: cf-stretch .9s cubic-bezier(.3,1.6,.5,1) !important; }
    @keyframes cf-stretch { 30% { scale: .85 1.3; } 60% { scale: 1.15 .9; } }

    .cf-wiggle .cf-d { animation: cf-wiggle 1.2s ease-in-out infinite; animation-delay: calc(var(--i) * .1s); }
    @keyframes cf-wiggle { 0%, 60%, 100% { transform: none; } 15% { transform: translateY(-4px) rotate(-8deg); } 30% { transform: rotate(8deg); } 45% { transform: rotate(-4deg); } }
    .cf-sparkle { position: absolute; z-index: 4; width: 14px; height: 14px; pointer-events: none; animation: cf-twinkle 1.4s ease-in-out forwards; }
    @keyframes cf-twinkle { 0% { opacity: 0; scale: .2; } 50% { opacity: 1; scale: 1; } 100% { opacity: 0; scale: .4; rotate: 90deg; } }

    .cf-charging { animation: cf-charge ${HOLD_MS - 200}ms ease-in .2s forwards; }
    @keyframes cf-charge {
      0% { translate: 0 0; box-shadow: 0 0 0 0 rgba(98,164,255,0); }
      20% { translate: -.5px .5px; } 30% { translate: .5px -.5px; } 40% { translate: -1px 1px; }
      50% { translate: 1px -1px; } 60% { translate: -1.5px 1px; } 70% { translate: 1.5px -1.5px; }
      80% { translate: -2px 1px; } 90% { translate: 2px -2px; }
      100% { translate: 0 0; box-shadow: 0 0 22px 4px rgba(98,164,255,.75); }
    }
    .cf-warp { animation: cf-warp .95s ease-in forwards; }
    @keyframes cf-warp { 60% { filter: blur(.5px) brightness(1.4); scale: 1.04; } 100% { filter: blur(2px) brightness(2.2); scale: .96; } }

    .cf-old { position: absolute; z-index: 2; opacity: 0; color: #f2f2f2; font: 400 16px/1 'Segoe UI Symbol', 'Apple Symbols', 'DejaVu Sans', serif; text-shadow: 0 1px 2px #000; pointer-events: none; }
    .cf-old.o1 { top: -1px; left: 6px; font-size: 34px; }
    .cf-old.o2 { top: -1px; left: 58px; }
    .cf-old.o3 { top: 20px; left: 45px; font-size: 15px; }
    .cf-old.o4 { top: 7px; left: 84px; font-size: 34px; }
    .cf-old.o5 { z-index: 0; top: 39px; left: 0; }
    .cf-card.cf-past { filter: grayscale(1) contrast(1.2); }
    .cf-card.cf-past .e { opacity: 0 !important; }
    .cf-card.cf-past .cf-old { opacity: 1; animation: cf-jerk 1.2s steps(2) infinite; }
    @keyframes cf-jerk { 50% { translate: 0 -2px; } }
    .cf-card.cf-past .time, .cf-card.cf-past .digital, .cf-card.cf-past .ampm, .cf-card.cf-past .date, .cf-card.cf-past .date-flip { font-family: 'Courier New', monospace; letter-spacing: -.04em; }
    .cf-card.cf-past .date { font-size: 15px; }

    .cf-layer { position: fixed; inset: 0; z-index: 2147483647; overflow: hidden; pointer-events: none; }
    .cf-bw, .cf-grain { position: fixed; inset: 0; opacity: 0; transition: opacity .6s ease; pointer-events: none; }
    .cf-bw { backdrop-filter: grayscale(1) contrast(1.15) sepia(.12); -webkit-backdrop-filter: grayscale(1) contrast(1.15) sepia(.12); background: radial-gradient(ellipse at center, transparent 50%, rgba(0,0,0,.5) 100%); }
    .cf-past .cf-bw { opacity: 1; animation: cf-flicker 3s steps(1) infinite; }
    @keyframes cf-flicker { 41% { opacity: .9; } 43% { opacity: 1; } 77% { opacity: .94; } 79% { opacity: 1; } }
    .cf-grain { inset: -40px; background-image: ${GRAIN}; }
    .cf-past .cf-grain { opacity: .13; animation: cf-grain .4s steps(3) infinite; }
    @keyframes cf-grain { 33% { transform: translate(-12px, 8px); } 66% { transform: translate(10px, -14px); } }
    .cf-flash { position: fixed; inset: 0; background: #fff; animation: cf-flash .6s ease-out forwards; }
    @keyframes cf-flash { from { opacity: .85; } to { opacity: 0; } }
    .cf-drop { position: fixed; top: -48px; color: #ececec; font: 700 20px/1 'Segoe UI Symbol', 'Apple Symbols', 'DejaVu Sans', 'Courier New', monospace; text-shadow: 0 1px 3px rgba(0,0,0,.8); white-space: nowrap; animation: cf-fall 3s linear forwards; }
    @keyframes cf-fall { to { transform: translateY(calc(100vh + 96px)) rotate(var(--r)); } }

    .cf-toast { position: fixed; padding: 6px 11px; border-radius: 999px; background: rgba(20,20,20,.94); color: #fff; font: 600 12px/1.2 Inter, RetroClockInter, -apple-system, 'Segoe UI', sans-serif; box-shadow: 0 4px 14px rgba(0,0,0,.35); white-space: nowrap; animation: cf-toast-in .25s ease; transition: opacity .3s, translate .3s; }
    .cf-toast.cf-out { opacity: 0; translate: 0 -6px; }
    @keyframes cf-toast-in { from { opacity: 0; translate: 0 6px; } }
    .cf-impact { position: fixed; width: 18px; height: 18px; margin: -9px 0 0 -9px; box-sizing: border-box; border: 2px solid rgba(128,128,128,.85); border-radius: 50%; animation: cf-impact .35s ease-out forwards; }
    @keyframes cf-impact { from { scale: .3; opacity: 1; } to { scale: 1.8; opacity: 0; } }
    .cf-game { position: fixed; inset: 0; pointer-events: none; font: 600 13px/1.2 Inter, RetroClockInter, -apple-system, 'Segoe UI', sans-serif; }
    .cf-shot { position: absolute; left: 0; top: 0; will-change: transform; filter: drop-shadow(0 4px 6px rgba(0,0,0,.35)); -webkit-user-drag: none; }
    .cf-shock { position: absolute; box-sizing: border-box; border: 3px solid rgba(255,255,255,.95); border-radius: 50%; box-shadow: 0 0 14px rgba(255,190,60,.9), inset 0 0 10px rgba(255,190,60,.6); animation: cf-shock .45s ease-out forwards; }
    @keyframes cf-shock { from { scale: .1; opacity: 1; } to { scale: 1; opacity: 0; } }
    .cf-chip { position: absolute; left: 0; top: 0; border-radius: 1px; box-shadow: 0 0 0 .5px rgba(0,0,0,.25); }
    .cf-decoy { position: absolute; box-sizing: border-box; overflow: hidden; border-radius: 8px; background: #fff; color: #1d1d1f; box-shadow: 0 4px 14px rgba(0,0,0,.28); font-weight: 700; animation: cf-decoy-in .45s cubic-bezier(.3,1.5,.5,1) backwards; }
    .cf-decoy::after { content: attr(data-tag); position: absolute; right: 4px; bottom: 2px; color: rgba(0,0,0,.35); font: 600 8px/1 ui-monospace, Consolas, monospace; }
    .cf-decoy-card i { display: block; height: 22%; background: #62a4ff; }
    .cf-decoy-card b { display: block; height: 8%; margin: 9% 10% 0; border-radius: 3px; background: #d5d8dd; }
    .cf-decoy-card b + b { width: 50%; margin-top: 6%; }
    .cf-decoy-button { display: grid; place-items: center; border-radius: 999px; background: #62a4ff; color: #08111f; }
    .cf-decoy-heading { display: grid; place-items: center; font-weight: 800; }
    .cf-decoy-image { display: grid; place-items: center; background: linear-gradient(135deg, #ffd36e, #ff8a65); }
    .cf-decoy-input { display: flex; align-items: center; padding: 0 10px; border: 1px solid #c8ccd2; color: #8a8f98; font-weight: 500; }
    @keyframes cf-decoy-in { from { scale: .3; opacity: 0; } }
    .cf-sling { position: absolute; left: 0; top: 0; overflow: visible; pointer-events: none; }
    .cf-ammo { position: absolute; left: 0; top: 0; pointer-events: auto; cursor: grab; touch-action: none; user-select: none; -webkit-user-drag: none; filter: drop-shadow(0 3px 4px rgba(0,0,0,.3)); }
    .cf-dot { position: absolute; width: 6px; height: 6px; margin: -3px 0 0 -3px; border-radius: 50%; background: rgba(255,255,255,.9); box-shadow: 0 0 0 1px rgba(0,0,0,.35); pointer-events: none; }
    .cf-hud { position: fixed; bottom: 10px; left: 50%; translate: -50% 0; display: flex; align-items: center; gap: 10px; padding: 4px; border-radius: 999px; background: rgba(20,20,20,.85); color: #fff; font-size: 12px; box-shadow: 0 4px 14px rgba(0,0,0,.35); pointer-events: auto; white-space: nowrap; }
    .cf-hint { padding-left: 10px; opacity: .9; }
    .cf-hud button { border: 0; border-radius: 999px; padding: 4px 9px; background: #3a3a3a; color: #fff; font: inherit; cursor: pointer; }
    .cf-poof { position: absolute; pointer-events: none; animation: cf-poof .5s ease-out forwards; }
    @keyframes cf-poof { from { scale: .4; opacity: 1; } to { scale: 1.6; opacity: 0; } }
    .cf-toss { position: fixed; left: 0; top: 0; will-change: transform; filter: drop-shadow(0 4px 6px rgba(0,0,0,.35)); }
    .cf-confetti { position: fixed; width: 6px; height: 10px; border-radius: 1px; animation: cf-confetti 1.9s cubic-bezier(.2,.6,.4,1) forwards; }
    @keyframes cf-confetti { 0% { transform: translate(0,0) rotate(0); opacity: 1; } 30% { transform: translate(calc(var(--dx) * .5), var(--up)) rotate(calc(var(--r) * .4)); } 100% { transform: translate(var(--dx), var(--fall)) rotate(var(--r)); opacity: 0; } }

    @media (prefers-reduced-motion: reduce) {
      .cf-card .e, .cf-d, .cf-chew, .cf-charging, .cf-warp, .cf-card.cf-pop, .cf-past .cf-bw, .cf-past .cf-grain, .cf-card.cf-past .cf-old { animation: none !important; }
      .cf-impact, .cf-burst, .cf-drop, .cf-confetti, .cf-sparkle, .cf-flash { display: none; }
    }
  `;

  function el(tag, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    return node;
  }
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const pick = list => list[Math.floor(Math.random() * list.length)];

  /**
   * Wires the playful behaviour into one clock card.
   * options: card, cluster, slots (5 imgs: e1..e5), timeEl, ampmEl, dateEl, dateFlipEl,
   * emojiUrl(name), getSettings() -> { size, emoji, showDate, hourly, skyTint, hourTrail, progress, feed, tossBounce, knockOver },
   * store: { load(callback), save(state) } to remember feeding between sessions,
   * styleParent and layerParent (where the <style> and full-screen layer go),
   * controls (elements whose clicks belong to the host) and wasDragged() (Chrome page clock).
   */
  function attach(options) {
    const { card, cluster, slots, timeEl, ampmEl, dateEl, dateFlipEl, emojiUrl, getSettings } = options;
    const controls = options.controls || [];
    const wasDragged = options.wasDragged || (() => false);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const fmtTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
    const fmtDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const fmtYear = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const fmtFull = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' });

    const style = el('style');
    style.textContent = CSS;
    options.styleParent.append(style);
    card.classList.add('cf-card');
    const layer = el('div', 'cf-layer');
    layer.append(el('div', 'cf-bw'), el('div', 'cf-grain'));
    options.layerParent.append(layer);
    const progress = el('span', 'cf-progress');
    const trail = el('div', 'cf-trail');
    card.append(progress, trail);
    OLD_GLYPHS.forEach((glyph, index) => {
      const old = el('span', `cf-old o${index + 1}`);
      old.textContent = glyph;
      old.setAttribute('aria-hidden', 'true');
      cluster.append(old);
    });
    const secs = el('span', 'cf-secs');
    const FOODS = ['coffee', 'pizza', 'donut'];
    const GROW_MS = 60 * 60 * 1000;
    const tray = el('div', 'cf-tray');
    tray.title = 'Feed the emojis: drag food onto them';
    FOODS.forEach(name => {
      const food = el('img', 'cf-food');
      food.src = emojiUrl(name);
      food.alt = '';
      food.dataset.food = name;
      tray.append(food);
    });
    card.insertBefore(tray, trail);
    const store = options.store || { load: callback => callback({}), save() {} };
    let state = { lastFed: 0, grownUntil: {} };
    const overrides = {};

    let digits = [];
    let timeText = '';
    let lastHour = new Date().getHours();
    let lastEggKey = '';
    let lastActivity = Date.now();
    let asleep = false;
    let dizzy = false;
    let travelling = false;
    let rewinding = false;
    let travelYear = 0;
    let rainTimer = 0;
    let pokes = 0;
    let lastPoke = 0;
    let dateTimer = 0;

    // ---------- time, date and flip digits ----------
    function renderTime(text, animate) {
      if (text === timeText) return;
      if (digits.length !== text.length) {
        timeEl.textContent = '';
        digits = [...text].map((ch, index) => {
          const digit = el('span', 'cf-d');
          digit.style.setProperty('--i', index);
          digit.textContent = ch;
          timeEl.append(digit);
          return digit;
        });
        timeEl.append(secs);
      } else {
        [...text].forEach((ch, index) => {
          const digit = digits[index];
          if (digit.textContent === ch) return;
          digit.textContent = ch;
          if (!animate) return;
          digit.classList.remove('cf-flip');
          void digit.offsetWidth;
          digit.classList.add('cf-flip');
        });
      }
      timeText = text;
    }

    function timeString(date) {
      const parts = fmtTime.formatToParts(date);
      const get = type => parts.find(part => part.type === type)?.value ?? '';
      return { text: `${get('hour')}:${get('minute')}`, ampm: get('dayPeriod') };
    }

    function renderDate(now) {
      let text = fmtDate.format(now);
      if (travelling && travelYear) {
        const past = new Date(now);
        past.setFullYear(travelYear);
        text = fmtYear.format(past);
      }
      if (dateEl.textContent !== text) dateEl.textContent = text;
      if (dateFlipEl.textContent !== text) dateFlipEl.textContent = text;
    }

    // ---------- emoji ----------
    function currentSet(now = new Date()) {
      if (dizzy) return ['spiral', 'spiral'];
      if (asleep) return EMOJI_SETS.sleepy;
      return setFor(getSettings().emoji, now.getHours());
    }

    function isHungry(now = new Date()) {
      const settings = getSettings();
      if (!settings.feed || settings.size !== 'emoji' || dizzy || asleep || travelling) return false;
      return now.getHours() >= 12 && new Date(state.lastFed).toDateString() !== now.toDateString();
    }

    function renderEmoji() {
      const [lead, support] = currentSet();
      const names = [lead, support, support, support, lead];
      const hungry = isHungry();
      if (hungry) names[0] = names[3] = 'yum';
      names.forEach((name, index) => {
        const src = emojiUrl(overrides[index] || name);
        if (slots[index].getAttribute('src') !== src) slots[index].src = src;
        slots[index].classList.toggle('cf-hungry', hungry && (index === 0 || index === 3) && !overrides[index]);
      });
    }

    function burst(count = 10, power = 1, names) {
      card.classList.remove('cf-pop');
      void card.offsetWidth;
      card.classList.add('cf-pop');
      if (reduce.matches) return;
      const [lead, support] = names || currentSet();
      const emojiMode = getSettings().size === 'emoji';
      const originX = emojiMode ? 63 : card.offsetWidth / 2;
      const originY = emojiMode ? 20 : card.offsetHeight / 2;
      for (let i = 0; i < count; i++) {
        const particle = el('img', 'cf-burst');
        particle.alt = '';
        particle.src = emojiUrl(i % 2 ? support : lead);
        const angle = (Math.PI * 2 * i) / count + Math.random() * .5;
        const distance = (45 + Math.random() * 35) * power;
        particle.style.left = `${originX - 11}px`;
        particle.style.top = `${originY - 11}px`;
        particle.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
        particle.style.setProperty('--dy', `${Math.sin(angle) * distance - 20}px`);
        particle.style.setProperty('--r', `${Math.random() * 120 - 60}deg`);
        particle.addEventListener('animationend', () => particle.remove());
        card.append(particle);
      }
    }

    function toast(text, ms = 2600) {
      const note = el('div', 'cf-toast');
      note.textContent = text;
      layer.append(note);
      const rect = card.getBoundingClientRect();
      const x = clamp(rect.left + rect.width / 2 - note.offsetWidth / 2, 6, innerWidth - note.offsetWidth - 6);
      let y = rect.top - note.offsetHeight - 8;
      if (y < 6) y = rect.bottom + 8;
      note.style.left = `${x}px`;
      note.style.top = `${y}px`;
      setTimeout(() => {
        note.classList.add('cf-out');
        setTimeout(() => note.remove(), 300);
      }, ms);
    }

    // ---------- sky tint, hour progress, hour trail ----------
    function renderSky(now) {
      if (!getSettings().skyTint || travelling) {
        card.style.removeProperty('--cf-sky');
        return;
      }
      const hour = now.getHours() + now.getMinutes() / 60;
      let i = 0;
      while (i < SKY.length - 2 && SKY[i + 1][0] <= hour) i++;
      const [h1, ...a] = SKY[i];
      const [h2, ...b] = SKY[i + 1];
      const k = (hour - h1) / (h2 - h1);
      const [r, g, bl, alpha] = a.map((value, index) => value + (b[index] - value) * k);
      if (alpha < .01) card.style.removeProperty('--cf-sky');
      else card.style.setProperty('--cf-sky', `linear-gradient(135deg, rgba(${r | 0},${g | 0},${bl | 0},${alpha.toFixed(3)}), rgba(${r | 0},${g | 0},${bl | 0},${(alpha * .3).toFixed(3)}))`);
    }

    function renderTrail(now = new Date()) {
      const settings = getSettings();
      const hours = now.getHours();
      const show = settings.size === 'emoji' && settings.hourTrail && hours > 0;
      card.classList.toggle('cf-has-trail', show);
      if (!show) {
        trail.textContent = '';
        trail.dataset.key = '';
        return;
      }
      const key = `${settings.emoji}:${hours}`;
      if (trail.dataset.key === key) return;
      trail.dataset.key = key;
      trail.textContent = '';
      trail.title = `${hours} hour${hours === 1 ? '' : 's'} of today so far. Turn this off with Hour trail in the clock settings.`;
      for (let hour = 0; hour < hours; hour++) {
        const [lead, support] = setFor(settings.emoji, hour);
        const img = el('img');
        img.alt = '';
        img.src = emojiUrl(settings.emoji !== 'auto' && hour % 2 ? support : lead);
        img.style.animationDelay = `${hour * 25}ms`;
        trail.append(img);
      }
    }

    // ---------- easter eggs ----------
    function sparkle() {
      for (let i = 0; i < 2; i++) {
        const star = el('img', 'cf-sparkle');
        star.alt = '';
        star.src = emojiUrl('sparkles');
        star.style.left = `${Math.random() * (card.offsetWidth + 8) - 12}px`;
        star.style.top = `${Math.random() * (card.offsetHeight + 8) - 12}px`;
        star.addEventListener('animationend', () => star.remove());
        card.append(star);
      }
    }

    function confetti() {
      burst(18, 1.5, ['party', 'popper']);
      if (reduce.matches) return;
      const rect = card.getBoundingClientRect();
      for (let i = 0; i < 40; i++) {
        const piece = el('span', 'cf-confetti');
        piece.style.left = `${rect.left + rect.width / 2}px`;
        piece.style.top = `${rect.top + rect.height / 2}px`;
        piece.style.background = `hsl(${Math.random() * 360}, 90%, 60%)`;
        piece.style.setProperty('--dx', `${Math.random() * 360 - 180}px`);
        piece.style.setProperty('--up', `${-60 - Math.random() * 90}px`);
        piece.style.setProperty('--fall', `${120 + Math.random() * 200}px`);
        piece.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
        piece.addEventListener('animationend', () => piece.remove());
        layer.append(piece);
      }
    }

    function eggs(now) {
      const hour12 = now.getHours() % 12 || 12;
      const minute = now.getMinutes();
      card.classList.toggle('cf-wiggle', hour12 === 12 && minute === 34 && !travelling);
      const wish = hour12 === 11 && minute === 11 && !travelling;
      if (wish && !reduce.matches) sparkle();
      const key = `${now.getHours()}:${minute}`;
      if (key === lastEggKey) return;
      lastEggKey = key;
      if (wish) toast('Make a wish \u2728', 4000);
      if (now.getHours() === 0 && minute === 0) {
        confetti();
        toast('A brand new day \u{1F389}', 3500);
      }
    }

    // ---------- sleepy when idle ----------
    function sleep() {
      asleep = true;
      card.classList.add('cf-asleep');
      renderEmoji();
    }

    function wake() {
      asleep = false;
      card.classList.remove('cf-asleep');
      renderEmoji();
      if (reduce.matches) return;
      card.classList.add('cf-waking');
      setTimeout(() => card.classList.remove('cf-waking'), 950);
    }

    function activity() {
      lastActivity = Date.now();
      if (asleep) wake();
    }

    // ---------- emoji watch the mouse ----------
    let mouseX = null;
    let mouseY = null;
    let leanFrame = 0;
    function lean() {
      leanFrame = 0;
      const active = getSettings().size === 'emoji' && !asleep && !dizzy && !travelling && !reduce.matches;
      const now = Date.now();
      slots.forEach((slot, index) => {
        const grow = (state.grownUntil[index] || 0) > now ? ' scale(1.18)' : '';
        if (!active || index === 4 || mouseX === null || slot.style.visibility === 'hidden') {
          slot.style.transform = grow.trim();
          return;
        }
        const rect = slot.getBoundingClientRect();
        const dx = mouseX - (rect.left + rect.width / 2);
        const dy = mouseY - (rect.top + rect.height / 2);
        const distance = Math.hypot(dx, dy) || 1;
        const pull = Math.max(0, 1 - distance / 260);
        slot.style.transform = (pull ?
          `translate(${(dx / distance) * 4 * pull}px, ${(dy / distance) * 4 * pull}px) rotate(${(dx / distance) * 16 * pull}deg)` : '') + grow;
      });
    }
    document.addEventListener('mousemove', event => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      activity();
      if (!leanFrame) leanFrame = requestAnimationFrame(lean);
    }, { passive: true });
    document.addEventListener('mouseleave', () => {
      mouseX = null;
      if (!leanFrame) leanFrame = requestAnimationFrame(lean);
    });
    ['keydown', 'pointerdown', 'wheel'].forEach(type => window.addEventListener(type, activity, { passive: true, capture: true }));

    // ---------- poke counter and dizzy ----------
    function makeDizzy() {
      dizzy = true;
      card.classList.add('cf-dizzy');
      renderEmoji();
      burst(16, 1.4, ['spiral', 'sparkles']);
      toast('Whoa\u2026 too many pokes! \u{1F4AB}');
      setTimeout(() => {
        dizzy = false;
        card.classList.remove('cf-dizzy');
        renderEmoji();
      }, 4000);
    }

    function poke() {
      if (dizzy) {
        burst(6, 1, ['spiral', 'sparkles']);
        return;
      }
      const now = Date.now();
      pokes = now - lastPoke < 1200 ? pokes + 1 : 1;
      lastPoke = now;
      if (pokes >= 5) {
        pokes = 0;
        makeDizzy();
        return;
      }
      burst(6 + pokes * 4, 1 + pokes * .2);
    }

    // ---------- drag an emoji off the clock and toss it ----------
    function place(toss) {
      toss.clone.style.transform = `translate(${toss.x}px, ${toss.y}px) rotate(${toss.rot}deg)`;
    }

    function floatBack(toss) {
      const target = toss.slot.getBoundingClientRect();
      const finish = () => {
        toss.clone.remove();
        toss.slot.style.visibility = '';
      };
      if (!target.width || reduce.matches) {
        finish();
        return;
      }
      toss.clone.style.transition = 'transform .85s cubic-bezier(.45,-.35,.25,1.3)';
      toss.clone.style.transform = `translate(${target.left}px, ${target.top}px) rotate(0deg)`;
      toss.clone.addEventListener('transitionend', finish, { once: true });
      setTimeout(finish, 1000);
    }

    // ---------- bounce off things on the page ----------
    // Text, media and controls always count; plain containers only when they look solid
    // (a background, border or shadow), so invisible layout boxes are ignored.
    const SURFACE_SELECTOR = 'h1,h2,h3,h4,h5,h6,p,img,svg,video,canvas,button,input,textarea,select,pre,table,blockquote,figure,a,li,label,code,span,div,section,article,nav,header,footer,aside';
    const ALWAYS_SOLID = /^(H[1-6]|P|IMG|SVG|VIDEO|CANVAS|BUTTON|INPUT|TEXTAREA|SELECT|PRE|TABLE|BLOCKQUOTE|FIGURE)$/;
    const overlaps = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

    function cardSurface() {
      const rect = card.getBoundingClientRect();
      if (getSettings().size === 'emoji') {
        return { node: card, left: rect.left + 10, top: rect.top + 37, right: rect.left + 127, bottom: rect.top + 80 };
      }
      return { node: card, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
    }

    function collectSurfaces(start) {
      const surfaces = [cardSurface()].filter(surface => !overlaps(surface, start));
      const width = innerWidth;
      const height = innerHeight;
      const nodes = document.body ? document.body.querySelectorAll(SURFACE_SELECTOR) : [];
      for (let i = 0; i < nodes.length && i < 4000 && surfaces.length < 250; i++) {
        const node = nodes[i];
        if (card.contains(node) || layer.contains(node)) continue;
        const rect = node.getBoundingClientRect();
        if (rect.width < 20 || rect.height < 10 || rect.bottom < 0 || rect.top > height || rect.right < 0 || rect.left > width) continue;
        if (rect.width * rect.height > width * height * .3 || overlaps(rect, start)) continue;
        if (!ALWAYS_SOLID.test(node.tagName.toUpperCase())) {
          const css = getComputedStyle(node);
          if (css.visibility === 'hidden' || css.opacity === '0') continue;
          const background = css.backgroundColor;
          const solid = (background && background !== 'transparent' && !/,\s*0\)$/.test(background)) ||
            css.backgroundImage !== 'none' || parseFloat(css.borderTopWidth) > 0 || css.boxShadow !== 'none';
          if (!solid) continue;
        }
        surfaces.push({ node, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom });
      }
      return surfaces;
    }

    // Tip an element over on its bottom corner and let it wobble back. Rotating about a corner
    // is written as translate-rotate-translate so it composes with the page's own transform
    // and leaves transform-origin alone. Very hard hits knock it nearly flat for a moment.
    function knock(node, direction, impact) {
      const rect = node.getBoundingClientRect();
      const pivotX = direction > 0 ? rect.width / 2 : -rect.width / 2;
      const pivotY = rect.height / 2;
      const hard = impact > 1300;
      const tilt = hard ? 78 : Math.min(28, 6 + impact / 60);
      const at = angle => ({ transform: `translate(${pivotX}px, ${pivotY}px) rotate(${direction * angle}deg) translate(${-pivotX}px, ${-pivotY}px)` });
      const frames = hard ?
        [at(0), { ...at(tilt), offset: .18 }, { ...at(tilt - 7), offset: .24 }, { ...at(tilt), offset: .3 }, { ...at(tilt), offset: .72 }, { ...at(-8), offset: .86 }, { ...at(3), offset: .94 }, at(0)] :
        [at(0), { ...at(tilt), offset: .25 }, { ...at(-tilt * .45), offset: .5 }, { ...at(tilt * .2), offset: .7 }, { ...at(-tilt * .08), offset: .86 }, at(0)];
      node.animate(frames, { duration: hard ? 2600 : 1300, easing: 'ease-out', composite: 'add' });
    }

    const lastBump = new WeakMap();
    function bump(surface, push, impact, x, y) {
      const now = performance.now();
      const node = surface.node;
      if (reduce.matches || !node || now - (lastBump.get(node) || 0) < 250) return;
      lastBump.set(node, now);
      const ring = el('span', 'cf-impact');
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.addEventListener('animationend', () => ring.remove());
      layer.append(ring);
      try {
        const rect = node.getBoundingClientRect();
        const small = rect.width * rect.height < innerWidth * innerHeight * .15;
        if (getSettings().knockOver && small && impact > 500) {
          // Side hits tip it away from the hit; landing on top tips it toward that side.
          const direction = push[0] ? Math.sign(push[0]) : (x < rect.left + rect.width / 2 ? -1 : 1);
          knock(node, direction, push[0] ? impact : impact * .6);
          return;
        }
        const strength = Math.min(1.6, impact / 700);
        const dx = push[0] * strength;
        const dy = push[1] * strength;
        // composite: 'add' keeps whatever transform the page already gives the element.
        node.animate([
          { transform: 'translate(0, 0) rotate(0deg)' },
          { transform: `translate(${dx}px, ${dy}px) rotate(${dx * .4}deg)` },
          { transform: 'translate(0, 0) rotate(0deg)' }
        ], { duration: 280, easing: 'ease-out', composite: 'add' });
      } catch (error) { /* Older engines: the ring alone marks the hit. */ }
    }

    function collide(toss, surfaces, onHit = bump) {
      let grounded = false;
      const size = toss.size;
      for (const surface of surfaces) {
        const box = { left: toss.x, top: toss.y, right: toss.x + size, bottom: toss.y + size };
        if (!overlaps(box, surface)) continue;
        const fromTop = box.bottom - surface.top;
        const fromBottom = surface.bottom - box.top;
        const fromLeft = box.right - surface.left;
        const fromRight = surface.right - box.left;
        const least = Math.min(fromTop, fromBottom, fromLeft, fromRight);
        let impact = 0;
        let push = [0, 0];
        if (least === fromTop && toss.vy >= 0) {
          impact = toss.vy;
          toss.y = surface.top - size;
          toss.vy = toss.vy < 160 ? 0 : -toss.vy * .55;
          toss.vx *= .9;
          grounded = true;
          push = [0, 4];
        } else if (least === fromBottom && toss.vy < 0) {
          impact = -toss.vy;
          toss.y = surface.bottom;
          toss.vy = -toss.vy * .5;
          push = [0, -4];
        } else if (least === fromLeft || (least !== fromRight && toss.vx > 0)) {
          impact = Math.abs(toss.vx);
          toss.x = surface.left - size;
          toss.vx = -Math.abs(toss.vx) * .6;
          push = [4, 0];
        } else {
          impact = Math.abs(toss.vx);
          toss.x = surface.right;
          toss.vx = Math.abs(toss.vx) * .6;
          push = [-4, 0];
        }
        if (impact > 220) onHit(surface, push, impact, toss.x + size / 2, toss.y + size / 2);
      }
      return grounded;
    }

    function fly(toss) {
      let last = performance.now();
      const start = last;
      const surfaces = getSettings().tossBounce ?
        collectSurfaces({ left: toss.x, top: toss.y, right: toss.x + toss.size, bottom: toss.y + toss.size }) : [];
      function step(now) {
        const dt = Math.min(.032, (now - last) / 1000);
        last = now;
        const floor = innerHeight - toss.size;
        const right = innerWidth - toss.size;
        toss.vy += 2200 * dt;
        toss.x += toss.vx * dt;
        toss.y += toss.vy * dt;
        toss.rot += toss.vx * dt * .6;
        let grounded = collide(toss, surfaces);
        if (toss.y > floor) {
          toss.y = floor;
          toss.vy = Math.abs(toss.vy) < 120 ? 0 : -toss.vy * .55;
          toss.vx *= .82;
          grounded = true;
        }
        if (toss.x < 0) { toss.x = 0; toss.vx = -toss.vx * .6; }
        if (toss.x > right) { toss.x = right; toss.vx = -toss.vx * .6; }
        if (grounded) toss.vx *= .97;
        place(toss);
        const resting = grounded && toss.vy === 0 && Math.abs(toss.vx) < 15;
        if (resting || now - start > 5000) {
          setTimeout(() => floatBack(toss), 450);
          return;
        }
        requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    let press = null;
    cluster.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      event.stopPropagation();
      press = { id: event.pointerId, x: event.clientX, y: event.clientY, slot: slots.includes(event.target) ? event.target : null, toss: null };
      cluster.setPointerCapture(event.pointerId);
    });
    cluster.addEventListener('pointermove', event => {
      if (!press || press.id !== event.pointerId) return;
      if (!press.toss) {
        if (!press.slot || travelling || Math.hypot(event.clientX - press.x, event.clientY - press.y) < 6) return;
        const rect = press.slot.getBoundingClientRect();
        const clone = el('img', 'cf-toss');
        clone.alt = '';
        clone.src = press.slot.src;
        clone.style.width = `${rect.width}px`;
        clone.style.height = `${rect.height}px`;
        layer.append(clone);
        press.slot.style.visibility = 'hidden';
        press.slot.style.transform = '';
        press.toss = {
          slot: press.slot, clone, size: rect.width, x: rect.left, y: rect.top, rot: 0, vx: 0, vy: 0,
          offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top, time: performance.now()
        };
      }
      const toss = press.toss;
      const now = performance.now();
      const dt = Math.max(.008, (now - toss.time) / 1000);
      const x = event.clientX - toss.offsetX;
      const y = event.clientY - toss.offsetY;
      toss.vx = toss.vx * .5 + ((x - toss.x) / dt) * .5;
      toss.vy = toss.vy * .5 + ((y - toss.y) / dt) * .5;
      toss.x = x;
      toss.y = y;
      toss.time = now;
      place(toss);
    });
    function release(event) {
      if (!press || press.id !== event.pointerId) return;
      event.stopPropagation();
      const { toss } = press;
      press = null;
      if (toss) {
        toss.vx = clamp(toss.vx, -2500, 2500);
        toss.vy = clamp(toss.vy, -2500, 2500);
        fly(toss);
      } else if (event.type === 'pointerup') {
        poke();
      }
    }
    cluster.addEventListener('pointerup', release);
    cluster.addEventListener('pointercancel', release);
    cluster.addEventListener('dragstart', event => event.preventDefault());
    cluster.addEventListener('click', event => {
      event.stopPropagation();
      if (event.detail === 0) poke(); // keyboard activation
    });

    // ---------- click for the date, press and hold to time travel ----------
    const isControl = event => event.composedPath().some(node => node === cluster || node === tray || controls.includes(node));
    let holdTimer = 0;
    let hold = null;
    let suppressClick = false;
    function cancelHold() {
      clearTimeout(holdTimer);
      hold = null;
      card.classList.remove('cf-charging');
    }
    card.addEventListener('pointerdown', event => {
      if (event.button !== 0 || isControl(event) || travelling) return;
      hold = { x: event.clientX, y: event.clientY };
      card.classList.add('cf-charging');
      holdTimer = setTimeout(() => {
        cancelHold();
        suppressClick = true;
        timeTravel();
      }, HOLD_MS);
    });
    card.addEventListener('pointermove', event => {
      if (hold && Math.hypot(event.clientX - hold.x, event.clientY - hold.y) > 6) cancelHold();
    });
    card.addEventListener('pointerup', cancelHold);
    card.addEventListener('pointercancel', cancelHold);
    card.addEventListener('click', event => {
      if (isControl(event)) return;
      if (suppressClick) { suppressClick = false; return; }
      if (wasDragged() || travelling) return;
      const settings = getSettings();
      if (settings.size === 'large' && settings.showDate) return;
      clearTimeout(dateTimer);
      const showing = card.classList.toggle('cf-show-date');
      if (showing) dateTimer = setTimeout(() => card.classList.remove('cf-show-date'), 4000);
    });

    // ---------- feed them ----------
    function heartsAt(rect, count = 6) {
      if (reduce.matches) return;
      for (let i = 0; i < count; i++) {
        const heart = el('img', 'cf-burst');
        heart.alt = '';
        heart.src = emojiUrl('heart');
        heart.style.width = heart.style.height = '14px';
        heart.style.left = `${rect.left + rect.width / 2 - 7}px`;
        heart.style.top = `${rect.top + rect.height / 2 - 7}px`;
        const angle = -Math.PI / 2 + (Math.random() - .5) * 2.2;
        const distance = 25 + Math.random() * 25;
        heart.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
        heart.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
        heart.style.setProperty('--r', `${Math.random() * 60 - 30}deg`);
        heart.addEventListener('animationend', () => heart.remove());
        layer.append(heart);
      }
    }

    function eaters() {
      return slots.filter(slot => slot.style.visibility !== 'hidden').filter(node => node.getBoundingClientRect().width > 0);
    }

    function eat(target, clone) {
      const rect = target.getBoundingClientRect();
      clone.style.transition = 'transform .25s ease-in, opacity .25s ease-in';
      clone.style.transform = `translate(${rect.left + rect.width / 2 - 6}px, ${rect.top + rect.height / 2 - 6}px) scale(.3)`;
      clone.style.opacity = '0';
      setTimeout(() => clone.remove(), 300);
      const index = slots.indexOf(target);
      const now = Date.now();
      state = { ...state, lastFed: now, grownUntil: { ...state.grownUntil } };
      state.grownUntil[index] = now + GROW_MS;
      store.save(state);
      target.classList.add('cf-chew');
      setTimeout(() => {
        target.classList.remove('cf-chew');
        overrides[index] = 'hearts';
        renderEmoji();
        heartsAt(target.getBoundingClientRect());
        lean();
        setTimeout(() => {
          delete overrides[index];
          renderEmoji();
        }, 2200);
      }, reduce.matches ? 0 : 900);
      toast(pick(['Nom nom!', 'Yum, thank you!', 'So tasty!', 'More please?']), 1600);
    }

    let feeding = null;
    function moveFood(event) {
      const x = event.clientX - 12;
      const y = event.clientY - 12;
      feeding.clone.style.transform = `translate(${x}px, ${y}px)`;
      const target = eaters().find(node => {
        const rect = node.getBoundingClientRect();
        return event.clientX > rect.left - 8 && event.clientX < rect.right + 8 && event.clientY > rect.top - 8 && event.clientY < rect.bottom + 8;
      }) || null;
      if (target === feeding.target) return;
      feeding.target?.classList.remove('cf-target');
      target?.classList.add('cf-target');
      feeding.target = target;
    }
    tray.addEventListener('pointerdown', event => {
      event.stopPropagation();
      const food = event.target.closest?.('.cf-food');
      if (!food || event.button !== 0 || travelling) return;
      event.preventDefault();
      const clone = el('img', 'cf-toss cf-dragfood');
      clone.src = food.src;
      clone.alt = '';
      clone.style.width = clone.style.height = '24px';
      layer.append(clone);
      feeding = { id: event.pointerId, clone, home: food.getBoundingClientRect(), target: null };
      tray.setPointerCapture(event.pointerId);
      moveFood(event);
    });
    tray.addEventListener('pointermove', event => {
      if (feeding && feeding.id === event.pointerId) moveFood(event);
    });
    function dropFood(event) {
      if (!feeding || feeding.id !== event.pointerId) return;
      event.stopPropagation();
      const { clone, target, home } = feeding;
      feeding = null;
      target?.classList.remove('cf-target');
      if (target && event.type === 'pointerup') {
        eat(target, clone);
        return;
      }
      clone.style.transition = 'transform .35s ease, opacity .35s ease';
      clone.style.transform = `translate(${home.left - 4}px, ${home.top - 4}px) scale(.6)`;
      clone.style.opacity = '0';
      setTimeout(() => clone.remove(), 400);
    }
    tray.addEventListener('pointerup', dropFood);
    tray.addEventListener('pointercancel', dropFood);
    tray.addEventListener('click', event => event.stopPropagation());
    tray.addEventListener('dragstart', event => event.preventDefault());

    // ---------- slingshot: smash the page ----------
    // Fire emoji from a slingshot at the page itself. Shots bounce off real elements, and every
    // element takes three hits: it squashes and sprays chips, wobbles and tips, then shatters.
    // When the page has too few solid elements (the VS Code pane), mock page parts stand in.
    // Endless free play with no score. Quitting rebuilds everything, so the page is never
    // really changed.
    const game = (() => {
      const GRAVITY = 2200;
      const HP = 3;
      const SVG_NS = 'http://www.w3.org/2000/svg';
      const DECOYS = [
        ['card', 130, 80, '<i></i><b></b><b></b>', 'div'],
        ['button', 100, 34, 'Button', 'button'],
        ['heading', 140, 40, 'Heading', 'h1'],
        ['image', 84, 70, '\u{1F5BC}\u{FE0F}', 'img'],
        ['input', 140, 32, 'Search\u2026', 'input']
      ];
      let root = null;
      let hud = null;
      let sling = null;
      let ammo = null;
      let shardHost = null;
      let frame = 0;
      let phase = 'idle';
      let shotsFired = 0;
      let decoyCount = 0;
      let shot = null;
      let surfaces = [];
      let launchedAt = 0;
      let calmSince = 0;
      let lastFrame = 0;
      let pull = null;
      let dots = [];
      let savedOverflow = null;
      const damage = new Map();
      let wrecked = [];
      let pieces = [];
      let decoys = [];

      const scale = () => clamp(Math.min(innerWidth / 1200, innerHeight / 700), .5, 1);
      const pouch = () => {
        const face = cardSurface();
        return { x: face.right - 22, y: face.top - 50, base: face.top };
      };
      const maxPull = () => 85;
      const AMMO_SIZE = 26;
      let lift = null;
      const launchScale = () => Math.sqrt(GRAVITY * innerWidth * .95) / maxPull();
      const ammoName = index => {
        const [lead, support] = currentSet();
        return index % 2 ? support : lead;
      };
      const isGone = node => wrecked.some(entry => entry.node === node || entry.node.contains(node));

      function targetSurfaces(start) {
        const list = collectSurfaces(start).filter(surface => !isGone(surface.node));
        decoys.forEach(node => {
          if (isGone(node)) return;
          const rect = node.getBoundingClientRect();
          const surface = { node, left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom };
          if (!overlaps(surface, start)) list.push(surface);
        });
        return list;
      }

      function spawnDecoys(count) {
        const k = Math.max(scale(), .65);
        const p = pouch();
        const minX = 10;
        const maxX = innerWidth - 10;
        const minY = 56;
        const maxY = innerHeight - 24;
        const face = cardSurface();
        const clock = card.getBoundingClientRect();
        // Keep clear of the clock, its slingshot and the first stretch of every shot.
        const taken = [{ left: Math.min(face.left, clock.left) - 40, top: p.y - 60, right: Math.max(face.right, clock.right) + 40, bottom: clock.bottom + 30 }];
        if (hud) taken.push(hud.getBoundingClientRect());
        let made = 0;
        for (let i = 0; i < count; i++) {
          const [type, baseW, baseH, html, tag] = DECOYS[decoyCount++ % DECOYS.length];
          const w = baseW * k;
          const h = baseH * k;
          let spot = null;
          for (let attempt = 0; attempt < 60 && !spot; attempt++) {
            const x = minX + Math.random() * Math.max(0, maxX - minX - w);
            const y = minY + Math.random() * Math.max(0, maxY - minY - h);
            const box = { left: x - 8, top: y - 8, right: x + w + 8, bottom: y + h + 8 };
            if (x + w <= maxX && y + h <= maxY && !taken.some(other => overlaps(other, box))) spot = { x, y };
          }
          if (!spot) continue;
          taken.push({ left: spot.x, top: spot.y, right: spot.x + w, bottom: spot.y + h });
          const node = el('div', `cf-decoy cf-decoy-${type}`);
          node.innerHTML = html;
          node.dataset.tag = `<${tag}>`;
          Object.assign(node.style, {
            left: `${spot.x}px`, top: `${spot.y}px`, width: `${w}px`, height: `${h}px`,
            fontSize: `${12 * k + (type === 'heading' ? 4 : type === 'image' ? 14 : 0)}px`, animationDelay: `${made * 70}ms`
          });
          root.insertBefore(node, hud);
          decoys.push(node);
          made++;
        }
        return made;
      }

      // ---------- hit bookkeeping ----------
      function hitInfo(node) {
        let info = damage.get(node);
        if (!info) {
          const rect = node.getBoundingClientRect();
          info = { hp: HP, w: rect.width, h: rect.height, tilt: null };
          damage.set(node, info);
        }
        return info;
      }

      // ---------- effects ----------
      function ringAt(x, y, className = 'cf-impact', size = 0) {
        const ring = el('span', className);
        ring.style.left = `${x}px`;
        ring.style.top = `${y}px`;
        if (size) {
          ring.style.width = ring.style.height = `${size}px`;
          ring.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
        }
        ring.addEventListener('animationend', () => ring.remove());
        root.append(ring);
      }

      function jolt(node, push, impact) {
        if (reduce.matches) return;
        const strength = Math.min(1.8, impact / 600);
        const dx = push[0] * strength;
        const dy = push[1] * strength;
        try {
          node.animate([
            { transform: 'translate(0, 0) rotate(0deg)' },
            { transform: `translate(${dx}px, ${dy}px) rotate(${dx * .4}deg)` },
            { transform: 'translate(0, 0) rotate(0deg)' }
          ], { duration: 280, easing: 'ease-out', composite: 'add' });
        } catch (error) { /* the chips alone show the hit */ }
      }

      function shake() {
        if (reduce.matches) return;
        const frames = [{ translate: '0 0' }, { translate: '-6px 4px' }, { translate: '5px -3px' }, { translate: '-3px 2px' }, { translate: '0 0' }];
        [root, shardHost].forEach(node => node?.animate(frames, { duration: 280, easing: 'ease-out' }));
      }

      function ensureShardHost() {
        if (!shardHost) {
          shardHost = document.createElement('div');
          shardHost.setAttribute('style', 'all: initial; position: fixed; inset: 0; z-index: 2147483646; overflow: hidden; pointer-events: none;');
          (document.body || document.documentElement).append(shardHost);
        }
        return shardHost;
      }

      // Pieces of a glass-like break: fan triangles out from the impact to the edges.
      function shardShapes(w, h, ix, iy, count) {
        const around = 2 * (w + h);
        const at = s => {
          s = ((s % around) + around) % around;
          if (s < w) return [s, 0];
          if (s < w + h) return [w, s - w];
          if (s < 2 * w + h) return [w - (s - w - h), h];
          return [0, h - (s - 2 * w - h)];
        };
        const corners = [0, w, w + h, 2 * w + h];
        const begin = Math.random() * around;
        const cuts = [];
        for (let i = 0; i < count; i++) cuts.push(begin + (i + .2 + Math.random() * .6) * around / count);
        return cuts.map((from, i) => {
          const to = i + 1 < count ? cuts[i + 1] : cuts[0] + around;
          const inside = [];
          corners.forEach(c => [0, 1, 2].forEach(m => {
            const s = c + m * around;
            if (s > from && s < to) inside.push(s);
          }));
          inside.sort((a, b) => a - b);
          return [[ix, iy], at(from), ...inside.map(at), at(to)];
        });
      }

      function frozenCss(node, left, top, w, h) {
        const computed = getComputedStyle(node);
        let css = '';
        for (let i = 0; i < computed.length; i++) {
          const name = computed[i];
          css += `${name}:${computed.getPropertyValue(name)};`;
        }
        return css + `position:fixed!important;left:${left}px!important;top:${top}px!important;right:auto!important;bottom:auto!important;` +
          `width:${w}px!important;height:${h}px!important;margin:0!important;max-width:none!important;max-height:none!important;` +
          'min-width:0!important;min-height:0!important;box-sizing:border-box!important;transform:none!important;translate:none!important;' +
          'rotate:none!important;scale:none!important;animation:none!important;transition:none!important;visibility:visible!important;' +
          'pointer-events:none!important;z-index:auto!important;will-change:transform;';
      }

      function addPiece(node, x, y, vx, vy, life) {
        pieces.push({ node, x: 0, y: 0, ox: x, oy: y, vx, vy, rot: 0, vr: (Math.random() - .5) * 720, born: performance.now(), life });
      }

      function shatter(node, info, ix, iy) {
        const rect = node.getBoundingClientRect();
        const left = (rect.left + rect.right) / 2 - info.w / 2;
        const top = (rect.top + rect.bottom) / 2 - info.h / 2;
        const host = root.contains(node) ? root : ensureShardHost();
        const heavy = node.getElementsByTagName('*').length > 150;
        let css = null;
        try { css = frozenCss(node, left, top, info.w, info.h); } catch (error) { /* chips only */ }
        if (css && !reduce.matches) {
          shardShapes(info.w, info.h, ix, iy, heavy ? 4 : 7).forEach(shape => {
            const clone = node.cloneNode(true);
            if (clone.removeAttribute) clone.removeAttribute('id');
            clone.querySelectorAll?.('[id]').forEach(child => child.removeAttribute('id'));
            clone.querySelectorAll?.('iframe, video, audio, object, embed, script').forEach(child => child.remove());
            const cx = shape.reduce((sum, point) => sum + point[0], 0) / shape.length;
            const cy = shape.reduce((sum, point) => sum + point[1], 0) / shape.length;
            clone.style.cssText = css + `clip-path:polygon(${shape.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})!important;` +
              `transform-origin:${cx.toFixed(1)}px ${cy.toFixed(1)}px!important;`;
            host.append(clone);
            const dx = cx - ix;
            const dy = cy - iy;
            const length = Math.hypot(dx, dy) || 1;
            const speed = 220 + Math.random() * 380;
            addPiece(clone, 0, 0, dx / length * speed + (shot ? shot.vx * .2 : 0), dy / length * speed - 260, 1600);
          });
        }
        spray(node, left + ix, top + iy, 12, 1);
      }

      // Chips and dust in the element's own colour.
      function spray(node, x, y, count, power) {
        let color = 'rgba(128,128,128,.9)';
        try {
          const computed = getComputedStyle(node);
          color = !/,\s*0\)$|transparent/.test(computed.backgroundColor) ? computed.backgroundColor : computed.color;
        } catch (error) { /* grey chips */ }
        for (let i = 0; i < count; i++) {
          const chip = el('span', 'cf-chip');
          const size = 3 + Math.random() * 5;
          chip.style.width = `${size}px`;
          chip.style.height = `${size * (.6 + Math.random() * .8)}px`;
          chip.style.background = color;
          root.append(chip);
          const angle = Math.random() * Math.PI * 2;
          const speed = (200 + Math.random() * 500) * power;
          addPiece(chip, x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 300 * power, 1200);
        }
      }

      // A hit: the element squashes like jelly away from the shot and flashes bright.
      function squash(node, push) {
        if (reduce.matches) return;
        const sx = push[0] ? .86 : 1.1;
        const sy = push[0] ? 1.1 : .86;
        const dx = push[0] * 2.5;
        const dy = push[1] * 2.5;
        try {
          node.animate([
            { transform: 'translate(0, 0) scale(1, 1)' },
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`, offset: .18 },
            { transform: `translate(${-dx * .4}px, ${-dy * .4}px) scale(${2 - sx * 1.04}, ${2 - sy * 1.04})`, offset: .45 },
            { transform: `translate(${dx * .15}px, ${dy * .15}px) scale(${1 + (sx - 1) * -.3}, ${1 + (sy - 1) * -.3})`, offset: .7 },
            { transform: 'translate(0, 0) scale(1, 1)' }
          ], { duration: 520, easing: 'ease-out', composite: 'add' });
          node.animate([{ filter: 'brightness(1.9) saturate(1.3)' }, { filter: 'none' }], { duration: 220, easing: 'ease-out' });
        } catch (error) { /* the chips alone show the hit */ }
      }

      function stepPieces(dt, now) {
        pieces = pieces.filter(piece => {
          const age = now - piece.born;
          if (age > piece.life || piece.oy + piece.y > innerHeight + 200) {
            piece.node.remove();
            return false;
          }
          piece.vy += GRAVITY * dt;
          piece.x += piece.vx * dt;
          piece.y += piece.vy * dt;
          piece.rot += piece.vr * dt;
          piece.node.style.transform = `translate(${piece.ox + piece.x}px, ${piece.oy + piece.y}px) rotate(${piece.rot}deg)`;
          if (age > piece.life * .6) piece.node.style.opacity = String(1 - (age - piece.life * .6) / (piece.life * .4));
          return true;
        });
      }

      // ---------- damage ----------
      function damageNode(node, x, y, push, impact) {
        const info = hitInfo(node);
        const rect = node.getBoundingClientRect();
        const left = (rect.left + rect.right) / 2 - info.w / 2;
        const top = (rect.top + rect.bottom) / 2 - info.h / 2;
        const ix = clamp(x - left, 2, info.w - 2);
        const iy = clamp(y - top, 2, info.h - 2);
        if (!info.hp) return;
        info.hp--;
        if (info.hp <= 0) return smash(node, info, ix, iy);
        squash(node, push);
        spray(node, x, y, info.hp === 1 ? 12 : 9, .7);
        if (info.hp === 1 && !info.tilt && !reduce.matches) {
          // It sags a little: one more hit and it goes.
          const angle = (push[0] ? Math.sign(push[0]) : (Math.random() < .5 ? -1 : 1)) * 2.5;
          try {
            info.tilt = node.animate([{ transform: 'rotate(0deg)' }, { transform: `rotate(${angle}deg)` }],
              { duration: 320, easing: 'cubic-bezier(.3,1.6,.5,1)', fill: 'forwards', composite: 'add' });
          } catch (error) { /* no sag */ }
        }
      }

      function smash(node, info, ix, iy) {
        info.tilt?.cancel();
        const rect = node.getBoundingClientRect();
        const cx = (rect.left + rect.right) / 2;
        const cy = (rect.top + rect.bottom) / 2;
        shatter(node, info, ix, iy);
        wrecked.push({ node, value: node.style.getPropertyValue('visibility'), priority: node.style.getPropertyPriority('visibility') });
        node.style.setProperty('visibility', 'hidden', 'important');
        damage.forEach((other, key) => {
          if (node.contains(key)) {
            other.tilt?.cancel();
            damage.delete(key);
          }
        });
        surfaces = surfaces.filter(surface => !isGone(surface.node));
        const boom = el('img', 'cf-poof');
        boom.src = emojiUrl('boom');
        boom.alt = '';
        const size = clamp(Math.max(info.w, info.h) * .7, 40, 120);
        boom.style.width = boom.style.height = `${size}px`;
        boom.style.left = `${cx - size / 2}px`;
        boom.style.top = `${cy - size / 2}px`;
        boom.addEventListener('animationend', () => boom.remove());
        root.append(boom);
        ringAt(cx, cy, 'cf-shock', clamp(Math.max(info.w, info.h) * 1.6, 80, 260));
        shake();
      }

      function onHit(surface, push, impact, x, y) {
        if (!shot) return;
        ringAt(x, y);
        const node = surface.node;
        if (node === card || isGone(node) || impact < 300 || shot.hitNodes.has(node)) {
          if (node !== card && !isGone(node)) jolt(node, push, impact * .5);
          return;
        }
        shot.hitNodes.add(node);
        damageNode(node, x, y, push, impact);
      }

      // ---------- rebuild ----------
      function rebuild(animate) {
        wrecked.forEach(({ node, value, priority }) => {
          if (value) node.style.setProperty('visibility', value, priority);
          else node.style.removeProperty('visibility');
          if (animate && !reduce.matches && node.isConnected) {
            try {
              node.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450 });
              node.animate([{ transform: 'scale(.6)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'cubic-bezier(.3,1.5,.5,1)', composite: 'add' });
            } catch (error) { /* plain reappear */ }
          }
        });
        const rebuilt = wrecked.length;
        wrecked = [];
        damage.forEach(info => {
          info.tilt?.cancel();
        });
        damage.clear();
        pieces.forEach(piece => piece.node.remove());
        pieces = [];
        decoys.forEach(node => node.remove());
        decoys = [];
        return rebuilt;
      }

      // ---------- slingshot ----------
      // A small Y standing on the card: stem from the card's top edge, two arms, a band to the ammo.
      function drawSling(ammoX, ammoY) {
        const p = pouch();
        const fork = p.base - 28;
        const back = [p.x - 14, p.base - 50];
        const front = [p.x + 14, p.base - 50];
        const ax = ammoX ?? p.x;
        const ay = ammoY ?? p.y;
        // Wood: dark edge, warm brown body, a light grain line, and a leather wrap at the fork.
        const wood = `M${p.x} ${p.base} L${p.x} ${fork} L${back[0]} ${back[1]} M${p.x} ${fork} L${front[0]} ${front[1]}`;
        const band = 'stroke="#3b2414" stroke-width="2.5" fill="none" stroke-linecap="round"';
        sling.innerHTML = `
          <path d="M${back[0]} ${back[1]} L${ax} ${ay}" ${band}/>
          <path d="${wood}" stroke="#5a3519" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="${wood}" stroke="#a0672f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
          <path d="${wood}" stroke="#d29a5c" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" fill="none" opacity=".75" transform="translate(-1.2 0)"/>
          <path d="M${p.x - 3.5} ${fork + 4} L${p.x + 3.5} ${fork + 2.5} M${p.x - 3.5} ${fork + 7} L${p.x + 3.5} ${fork + 5.5}" stroke="#4a2c14" stroke-width="1.6" stroke-linecap="round"/>
          <path d="M${front[0]} ${front[1]} L${ax} ${ay}" ${band}/>`;
      }

      function seatAmmo() {
        if (!ammo || pull) return;
        const p = pouch();
        ammo.style.transform = `translate(${p.x - AMMO_SIZE / 2}px, ${p.y - AMMO_SIZE / 2}px)`;
        drawSling();
      }

      // The slingshot needs room above the clock, and to its right for pulling back.
      function makeRoom() {
        const down = Math.max(0, 76 - cardSurface().top);
        const across = Math.min(0, innerWidth - (pouch().x + maxPull() + 24));
        if ((!down && !across) || lift) return;
        try {
          lift = card.animate([{ transform: 'translate(0, 0)' }, { transform: `translate(${across}px, ${down}px)` }],
            { duration: 380, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'forwards', composite: 'add' });
        } catch (error) { /* stays put */ }
      }

      function loadAmmo() {
        const p = pouch();
        const size = AMMO_SIZE;
        ammo = el('img', 'cf-ammo');
        ammo.src = emojiUrl(ammoName(shotsFired));
        ammo.alt = '';
        ammo.title = 'Drag back and let go';
        ammo.style.width = ammo.style.height = `${size}px`;
        ammo.style.transform = `translate(${p.x - size / 2}px, ${p.y - size / 2}px)`;
        ammo.addEventListener('pointerdown', aimStart);
        ammo.addEventListener('pointermove', aimMove);
        ammo.addEventListener('pointerup', aimEnd);
        ammo.addEventListener('pointercancel', aimEnd);
        ammo.addEventListener('dragstart', event => event.preventDefault());
        root.append(ammo);
        drawSling();
        phase = 'aim';
      }

      function clearDots() {
        dots.forEach(dot => dot.remove());
        dots = [];
      }

      function aimStart(event) {
        if (phase !== 'aim' || event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        ammo.setPointerCapture(event.pointerId);
        pull = { id: event.pointerId, dx: 0, dy: 0 };
      }

      function aimMove(event) {
        if (!pull || pull.id !== event.pointerId) return;
        const p = pouch();
        let dx = event.clientX - p.x;
        let dy = event.clientY - p.y;
        const length = Math.hypot(dx, dy);
        if (length > maxPull()) {
          dx *= maxPull() / length;
          dy *= maxPull() / length;
        }
        pull.dx = dx;
        pull.dy = dy;
        const size = ammo.offsetWidth;
        ammo.style.transform = `translate(${p.x + dx - size / 2}px, ${p.y + dy - size / 2}px)`;
        drawSling(p.x + dx, p.y + dy);
        clearDots();
        const vx = -dx * launchScale();
        const vy = -dy * launchScale();
        for (let i = 1; i <= 16; i++) {
          const t = i * .06;
          const dot = el('span', 'cf-dot');
          dot.style.left = `${p.x + dx + vx * t}px`;
          dot.style.top = `${p.y + dy + vy * t + .5 * GRAVITY * t * t}px`;
          dot.style.opacity = String(1 - i / 18);
          root.append(dot);
          dots.push(dot);
        }
      }

      function aimEnd(event) {
        if (!pull || pull.id !== event.pointerId) return;
        const { dx, dy } = pull;
        pull = null;
        clearDots();
        const p = pouch();
        const size = ammo.offsetWidth;
        if (Math.hypot(dx, dy) < 15 || event.type === 'pointercancel') {
          ammo.style.transform = `translate(${p.x - size / 2}px, ${p.y - size / 2}px)`;
          drawSling();
          return;
        }
        ammo.remove();
        ammo = null;
        drawSling();
        const node = el('img', 'cf-shot');
        node.src = emojiUrl(ammoName(shotsFired));
        node.alt = '';
        node.style.width = node.style.height = `${size}px`;
        root.insertBefore(node, hud);
        const now = performance.now();
        shot = {
          node, x: p.x + dx - size / 2, y: p.y + dy - size / 2, size, vx: -dx * launchScale(), vy: -dy * launchScale(),
          rot: 0, hitNodes: new Set()
        };
        surfaces = targetSurfaces({ left: shot.x, top: shot.y, right: shot.x + size, bottom: shot.y + size });
        shotsFired++;
        hud.querySelector('.cf-hint')?.remove();
        phase = 'fly';
        launchedAt = calmSince = now;
      }

      function stepShot(dt) {
        const s = shot;
        const gravity = GRAVITY;
        s.vy += gravity * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.rot += s.vx * dt * .6;
        let grounded = collide(s, surfaces, onHit);
        if (!shot) return;
        const floor = innerHeight - s.size;
        if (s.y > floor) {
          s.y = floor;
          s.vy = Math.abs(s.vy) < 120 ? 0 : -s.vy * .5;
          s.vx *= .8;
          grounded = true;
        }
        if (s.x < 0) {
          s.x = 0;
          s.vx = Math.abs(s.vx) * .6;
        }
        if (s.x > innerWidth - s.size) {
          s.x = innerWidth - s.size;
          s.vx = -Math.abs(s.vx) * .6;
        }
        if (grounded) s.vx *= .97;
      }

      function loop(now) {
        if (phase === 'idle') return;
        const dt = Math.min(.033, (now - (lastFrame || now)) / 1000);
        lastFrame = now;
        if (shot) {
          const steps = clamp(Math.ceil(Math.hypot(shot.vx, shot.vy) * dt / 8), 1, 14);
          for (let i = 0; i < steps && shot; i++) stepShot(dt / steps);
          if (shot) shot.node.style.transform = `translate(${shot.x}px, ${shot.y}px) rotate(${shot.rot}deg)`;
        }
        stepPieces(dt, now);
        if (phase === 'aim') seatAmmo();
        if (phase === 'fly') {
          if (shot && Math.hypot(shot.vx, shot.vy) > 25) calmSince = now;
          if (now - calmSince > 600 || now - launchedAt > 7000) endShot();
        }
        frame = requestAnimationFrame(loop);
      }

      function endShot() {
        if (shot) {
          const spent = shot.node;
          spent.style.transition = 'opacity .4s';
          spent.style.opacity = '0';
          setTimeout(() => spent.remove(), 450);
        }
        shot = null;
        surfaces = [];
        topUp();
        loadAmmo();
      }

      // Keep a few things on screen to smash: mock page parts appear when the real ones run low.
      function topUp() {
        const nowhere = { left: -9, top: -9, right: -9, bottom: -9 };
        const left = targetSurfaces(nowhere).filter(surface => surface.node !== card).length;
        if (left < 4) spawnDecoys(5 - left);
      }

      function setUp() {
        shot = null;
        shotsFired = 0;
        topUp();
        loadAmmo();
      }

      function onKey(event) {
        if (event.key === 'Escape') stop();
      }

      function start() {
        if (root || travelling) return;
        root = el('div', 'cf-game');
        sling = document.createElementNS(SVG_NS, 'svg');
        sling.setAttribute('class', 'cf-sling');
        sling.setAttribute('width', String(innerWidth));
        sling.setAttribute('height', String(innerHeight));
        hud = el('div', 'cf-hud');
        hud.innerHTML = '<span class="cf-hint">Pull the emoji back and let go \u2022 3 hits smash anything</span><button type="button" title="Quit (Esc)">\u2715</button>';
        hud.querySelector('button').addEventListener('click', stop);
        root.append(sling, hud);
        layer.append(root);
        savedOverflow = document.documentElement.style.overflow;
        document.documentElement.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey, true);
        cluster.style.visibility = 'hidden';
        makeRoom();
        phase = 'setup';
        setTimeout(() => { if (root) setUp(); }, lift ? 420 : 0);
        lastFrame = 0;
        frame = requestAnimationFrame(loop);
      }

      function stop() {
        if (!root) return;
        phase = 'idle';
        cancelAnimationFrame(frame);
        window.removeEventListener('keydown', onKey, true);
        const rebuilt = rebuild(true);
        lift?.cancel();
        lift = null;
        cluster.style.visibility = '';
        shardHost?.remove();
        shardHost = null;
        if (savedOverflow !== null) document.documentElement.style.overflow = savedOverflow;
        savedOverflow = null;
        root.remove();
        root = hud = sling = ammo = shot = null;
        surfaces = [];
        clearDots();
        if (rebuilt) toast('Page rebuilt \u2728', 1800);
      }

      return { start, stop, get running() { return Boolean(root); } };
    })();

    // ---------- time travel ----------
    function flash() {
      if (reduce.matches) return;
      const white = el('div', 'cf-flash');
      white.addEventListener('animationend', () => white.remove());
      layer.append(white);
    }

    function drop() {
      const glyph = el('span', 'cf-drop');
      glyph.textContent = pick(RAIN);
      glyph.style.left = `${Math.random() * 100}vw`;
      glyph.style.fontSize = `${14 + Math.random() * 22}px`;
      glyph.style.animationDuration = `${2.4 + Math.random() * 2.4}s`;
      glyph.style.setProperty('--r', `${Math.random() * 80 - 40}deg`);
      glyph.addEventListener('animationend', () => glyph.remove());
      layer.append(glyph);
    }

    function timeTravel() {
      if (travelling) return;
      travelling = true;
      travelYear = pick(TRAVEL_YEARS);
      card.classList.remove('cf-wiggle', 'cf-dizzy', 'cf-asleep');
      renderSky(new Date());
      if (!reduce.matches) {
        rewinding = true;
        card.classList.add('cf-warp');
        let moment = Date.now();
        const spin = setInterval(() => {
          moment -= (1 + Math.random() * 9) * 3600000 + Math.random() * 3600000;
          renderTime(timeString(new Date(moment)).text, true);
        }, 70);
        setTimeout(() => clearInterval(spin), 900);
      }
      setTimeout(() => {
        rewinding = false;
        card.classList.remove('cf-warp');
        flash();
        layer.classList.add('cf-past');
        card.classList.remove('cf-show-date');
        card.classList.add('cf-past');
        tick();
        toast(`\u23F3 Welcome to ${travelYear}`, 3000);
        if (!reduce.matches) rainTimer = setInterval(() => { drop(); drop(); }, 110);
      }, reduce.matches ? 0 : 950);
      setTimeout(() => {
        clearInterval(rainTimer);
        flash();
        layer.classList.remove('cf-past');
        card.classList.remove('cf-past');
        travelling = false;
        travelYear = 0;
        if (asleep) card.classList.add('cf-asleep');
        tick();
        renderEmoji();
        renderSky(new Date());
        toast(`Back to ${new Date().getFullYear()} \u2728`);
        burst(14, 1.2);
      }, (reduce.matches ? 0 : 950) + TRAVEL_MS);
    }

    // ---------- every second ----------
    function tick() {
      const now = new Date();
      const { text, ampm } = timeString(now);
      if (!rewinding) renderTime(text, timeText !== '' && !reduce.matches);
      ampmEl.textContent = ampm;
      secs.textContent = `:${String(now.getSeconds()).padStart(2, '0')}`;
      renderDate(now);
      card.title = travelling ? `Somewhere in ${travelYear}\u2026` : fmtFull.format(now);
      progress.style.setProperty('--p', String((now.getMinutes() * 60 + now.getSeconds()) / 3600));
      if (now.getSeconds() === 0) {
        renderSky(now);
        renderEmoji();
        lean();
      }
      if (now.getHours() !== lastHour) {
        lastHour = now.getHours();
        renderEmoji();
        renderTrail(now);
        const midnight = lastHour === 0 && now.getMinutes() === 0;
        if (getSettings().hourly && !document.hidden && !midnight && !travelling) burst(14, 1.2);
      }
      if (!asleep && !travelling && Date.now() - lastActivity > IDLE_MS) sleep();
      eggs(now);
    }

    function render() {
      const settings = getSettings();
      card.classList.toggle('cf-no-progress', settings.progress === false);
      card.classList.toggle('cf-has-tray', Boolean(settings.feed) && settings.size === 'emoji');
      renderEmoji();
      renderTrail();
      renderSky(new Date());
      lean();
    }

    function applyState(next) {
      state = { lastFed: 0, grownUntil: {}, ...(next || {}) };
      renderEmoji();
      lean();
    }

    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
    store.load(applyState);
    render();
    tick();
    setInterval(tick, 1000);

    return {
      render, tick, burst, activity, timeTravel, applyState,
      playGame: () => game.start(),
      // Hooks for trying the easter eggs without waiting for the clock.
      demo: { sleep, wake, dizzy: makeDizzy, confetti, hungry: () => applyState({ lastFed: 0 }), wish: () => { toast('Make a wish \u2728', 4000); sparkle(); } }
    };
  }

  window.ClockFun = { EMOJI_SETS, SET_LABELS, setFor, attach };
})();
