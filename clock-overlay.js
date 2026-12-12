(() => {
  if (window.top !== window || document.getElementById('retro-clock-extension-host')) return;

  const DEFAULTS = {
    clockSize: 'large',
    clockAlignment: 'top-right',
    clockEmoji: 'smile',
    showDate: true,
    hourlyBurst: true,
    skyTint: true,
    hourTrail: true,
    progressLine: true,
    feedTray: true,
    tossBounce: true,
    knockOver: true,
    showOnPages: true,
    clockOpacity: 100,
    clockPosition: null
  };
  const { EMOJI_SETS, SET_LABELS } = window.ClockFun;
  const emojiUrl = name => chrome.runtime.getURL(`emoji/${name}.png`);

  try {
    // Shadow roots cannot declare @font-face, so register Inter on the page's font set.
    const inter = new FontFace('RetroClockInter', `url(${chrome.runtime.getURL('fonts/InterVariable.woff2')})`, { weight: '100 900' });
    document.fonts.add(inter);
    inter.load().catch(() => {});
  } catch (error) { /* Falls back to the system font stack. */ }

  const host = document.createElement('div');
  host.id = 'retro-clock-extension-host';
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { all: initial; }
      [hidden] { display: none !important; }
      .widget { --text: #fff; --muted: #8c8c8c; position: fixed; z-index: 2147483647; isolation: isolate; display: flex; align-items: center; gap: 10px; box-sizing: border-box; width: 274px; height: 58px; padding: 0 24px 0 18px; border-radius: 6px; background: transparent; color: var(--text); box-shadow: 0 2px 10px #0003; font: 600 12px RetroClockInter, Inter, -apple-system, 'Segoe UI', system-ui, sans-serif; cursor: grab; user-select: none; touch-action: none; pointer-events: auto; white-space: nowrap; }
      .widget.dragging { cursor: grabbing; }
      .face { display: grid; flex: none; place-items: center start; }
      .face > * { grid-area: 1 / 1; transition: opacity .2s ease, transform .2s ease; }
      .digital-face { display: flex; align-items: baseline; gap: 6px; }
      .digital { color: inherit; font-size: 34px; line-height: 1; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
      .ampm { color: inherit; font-size: 17px; }
      .date { display: none; align-items: center; min-width: 0; overflow: hidden; color: inherit; font-size: 18px; line-height: 24px; text-overflow: ellipsis; }
      .date::before { content: ''; flex: none; width: 2px; height: 22px; margin-right: 10px; border-radius: 1px; background: currentColor; }
      .widget.size-large .date { display: inline-flex; }
      .widget.no-date .date { display: none; }
      .widget.size-large.no-date { width: auto; min-width: 135px; }
      .date-flip { opacity: 0; transform: translateY(6px); font-size: 15px; pointer-events: none; }
      .widget.cf-show-date .digital-face { opacity: 0; transform: translateY(-6px); }
      .widget.cf-show-date .date-flip { opacity: 1; transform: none; }
      .widget.size-medium .date-flip { font-size: 16px; }
      .settings-button { position: absolute; z-index: 3; top: 2px; right: 2px; display: grid; width: 16px; height: 16px; place-items: center; padding: 0; border: 0; border-radius: 4px; background: transparent; color: var(--muted); opacity: .8; cursor: pointer; pointer-events: auto; }
      .settings-button svg { width: 10px; height: 10px; fill: currentColor; transition: transform .4s ease; }
      .settings-button:hover,.settings-button:focus-visible { opacity: 1; color: var(--text); background: #ffffff1a; outline: none; }
      .settings-button:hover svg { transform: rotate(90deg); }
      .widget.size-medium { width: 135px; padding: 0 18px; }
      .widget.size-small { width: 117px; height: 44px; padding: 0 16px; justify-content: center; }
      .widget.size-small .face { place-items: center; }
      .widget.size-small .digital,.widget.size-emoji .digital { font-size: 22px; }
      .widget.size-small .ampm,.widget.size-emoji .ampm { font-size: 13px; }
      .widget.size-small .date-flip,.widget.size-emoji .date-flip { font-size: 14px; }
      .emoji-cluster { display: none; }
      .widget.size-emoji { display: block; width: 127px; height: 80px; padding: 0; border-radius: 0; box-shadow: none; background: transparent !important; }
      .widget.size-emoji::before { content: ''; position: absolute; z-index: 1; top: 37px; left: 10px; width: 117px; height: 43px; border-radius: 6px; background: var(--card); box-shadow: 0 2px 10px #0003; }
      .widget.size-emoji .emoji-cluster { position: absolute; inset: 0 0 43px; display: block; cursor: pointer; }
      .e { position: absolute; z-index: 2; display: block; animation: bob 3.2s ease-in-out infinite; transition: scale .2s ease, rotate .2s ease; -webkit-user-drag: none; }
      .e1 { top: 1px; left: 6px; width: 34px; height: 34px; animation-delay: -.4s; }
      .e2 { top: 0; left: 58px; width: 18px; height: 18px; animation-delay: -1.2s; }
      .e3 { top: 21px; left: 44px; width: 17px; height: 17px; animation-delay: -2s; }
      .e4 { top: 8px; left: 84px; width: 34px; height: 34px; animation-delay: -2.6s; }
      .e5 { z-index: 0; top: 40px; left: 0; width: 18px; height: 18px; animation: none; }
      .emoji-cluster:hover .e { scale: 1.15; }
      .emoji-cluster:hover .e1 { rotate: -12deg; }
      .emoji-cluster:hover .e4 { rotate: 10deg; }
      .widget.size-emoji .face { position: absolute; z-index: 3; top: 37px; left: 10px; width: 117px; height: 43px; place-items: center; }
      .widget.size-emoji .settings-button { top: 39px; }
      @keyframes bob { 0%,100% { translate: 0 0; } 50% { translate: 0 -3px; } }
      @media (prefers-reduced-motion: reduce) { .e { animation: none; } }
      .settings-panel { position: fixed; z-index: 2147483647; display: none; width: 250px; box-sizing: border-box; padding: 13px; border: 1px solid #333; border-radius: 10px; background: #1f1f1f; color: #eee; box-shadow: 0 12px 32px #0009; font: 12px RetroClockInter, Inter, -apple-system, 'Segoe UI', system-ui, sans-serif; cursor: default; user-select: text; touch-action: auto; }
      .settings-panel.open { display: block; }
      .settings-title { display: flex; align-items: center; justify-content: space-between; margin: 0 0 10px; font-size: 13px; font-weight: 700; }
      .close-settings { border: 0; background: transparent; color: inherit; font-size: 17px; cursor: pointer; }
      .field { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 10px; }
      .field select { width: 128px; padding: 5px 7px; border: 1px solid #3a3a3a; border-radius: 6px; background: #262626; color: inherit; font: inherit; }
      .field input[type="checkbox"] { accent-color: #62a4ff; }
      .field input[type="range"] { width: 112px; accent-color: #62a4ff; }
      .section-label { margin: 12px 0 6px; color: #8c8c8c; font-size: 11px; }
      .emoji-picker { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
      .emoji-picker button { display: grid; height: 32px; place-items: center; padding: 0; border: 1px solid #3a3a3a; border-radius: 6px; background: transparent; color: #ccc; font: 600 10px inherit; cursor: pointer; }
      .emoji-picker img { width: 20px; height: 20px; transition: transform .15s ease; }
      .emoji-picker button:hover img { transform: scale(1.2) rotate(-8deg); }
      .emoji-picker button[aria-pressed="true"],.align-grid button[aria-pressed="true"] { border-color: #62a4ff; background: #62a4ff22; color: #62a4ff; }
      .align-grid { display: grid; grid-template-columns: repeat(3, 28px); gap: 4px; }
      .align-grid button { width: 28px; height: 26px; padding: 0; border: 1px solid #3a3a3a; border-radius: 5px; background: transparent; color: inherit; font: 14px Arial,sans-serif; cursor: pointer; }
      .play-button { width: 100%; margin-top: 12px; padding: 7px 10px; border: 1px solid #62a4ff; border-radius: 7px; background: #62a4ff22; color: #62a4ff; font: 600 12px RetroClockInter, Inter, -apple-system, 'Segoe UI', system-ui, sans-serif; cursor: pointer; }
      .play-button:hover { background: #62a4ff40; }
      .hint { margin: 8px 0 0; color: #8c8c8c; font-size: 10px; }
    </style>
    <aside class="widget size-large" aria-label="Current time">
      <div class="emoji-cluster" title="Click for a surprise"><img class="e e5" alt=""><img class="e e1" alt=""><img class="e e2" alt=""><img class="e e3" alt=""><img class="e e4" alt=""></div>
      <div class="face"><div class="digital-face"><span class="digital"></span><span class="ampm"></span></div><time class="date-flip"></time></div>
      <time class="date"></time>
      <button class="settings-button" type="button" aria-label="Clock settings" title="Clock settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg></button>
    </aside>
    <section class="settings-panel" aria-label="Clock settings">
      <h2 class="settings-title">Clock settings <button class="close-settings" type="button" aria-label="Close settings">&times;</button></h2>
      <label class="field"><span>Display size</span><select id="size-setting"><option value="emoji">Emoji</option><option value="small">Small</option><option value="medium">Medium</option><option value="large">Large</option></select></label>
      <div class="emoji-section"><p class="section-label">Emoji set</p><div class="emoji-picker" role="group" aria-label="Emoji set"></div></div>
      <label class="field"><span>Show date</span><input id="date-setting" type="checkbox"></label>
      <label class="field"><span>Hourly celebration</span><input id="hourly-setting" type="checkbox"></label>
      <label class="field"><span>Sky tint</span><input id="sky-setting" type="checkbox"></label>
      <label class="field"><span>Progress line</span><input id="progress-setting" type="checkbox"></label>
      <label class="field"><span>Bounce off page</span><input id="bounce-setting" type="checkbox"></label>
      <label class="field"><span>Knock things over</span><input id="knock-setting" type="checkbox"></label>
      <button class="play-button" type="button" title="Slingshot game: fire emoji at the page. Each element wobbles and sprays chips, then shatters on the third hit. Esc quits and rebuilds the page.">\u{1F3AF} Play Slingshot</button>
      <label class="field tray-field"><span>Feeding tray</span><input id="feed-setting" type="checkbox"></label>
      <label class="field trail-field"><span>Hour trail</span><input id="trail-setting" type="checkbox"></label>
      <label class="field"><span>Background</span><input id="opacity-setting" type="range" min="0" max="100" step="5"><output id="opacity-value"></output></label>
      <p class="section-label">Position</p>
      <div class="align-grid" role="group" aria-label="Clock alignment">
        <button type="button" data-align="top-left" aria-label="Top left">&#8598;</button><button type="button" data-align="top-center" aria-label="Top center">&#8593;</button><button type="button" data-align="top-right" aria-label="Top right">&#8599;</button>
        <button type="button" data-align="middle-left" aria-label="Middle left">&#8592;</button><button type="button" data-align="center" aria-label="Center">&#8226;</button><button type="button" data-align="middle-right" aria-label="Middle right">&#8594;</button>
        <button type="button" data-align="bottom-left" aria-label="Bottom left">&#8601;</button><button type="button" data-align="bottom-center" aria-label="Bottom center">&#8595;</button><button type="button" data-align="bottom-right" aria-label="Bottom right">&#8600;</button>
      </div>
      <p class="hint">Drag the card to move it. Hover for seconds, click for the date. Poke or toss the emojis, and look for hidden surprises.</p>
    </section>`;

  const widget = shadow.querySelector('.widget');
  const panel = shadow.querySelector('.settings-panel');
  const sizeSetting = shadow.querySelector('#size-setting');
  const dateSetting = shadow.querySelector('#date-setting');
  const hourlySetting = shadow.querySelector('#hourly-setting');
  const skySetting = shadow.querySelector('#sky-setting');
  const trailSetting = shadow.querySelector('#trail-setting');
  const trailField = shadow.querySelector('.trail-field');
  const progressSetting = shadow.querySelector('#progress-setting');
  const feedSetting = shadow.querySelector('#feed-setting');
  const bounceSetting = shadow.querySelector('#bounce-setting');
  const knockSetting = shadow.querySelector('#knock-setting');
  const trayField = shadow.querySelector('.tray-field');
  const opacitySetting = shadow.querySelector('#opacity-setting');
  const opacityValue = shadow.querySelector('#opacity-value');
  const emojiSection = shadow.querySelector('.emoji-section');
  const emojiPicker = shadow.querySelector('.emoji-picker');
  const alignButtons = [...shadow.querySelectorAll('[data-align]')];
  let settings = { ...DEFAULTS };
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let didDrag = false;
  let savedPosition = null;

  emojiPicker.append(...['auto', ...Object.keys(EMOJI_SETS)].map(key => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.emoji = key;
    button.title = SET_LABELS[key];
    button.setAttribute('aria-label', SET_LABELS[key]);
    if (key === 'auto') button.textContent = 'Auto';
    else {
      const img = document.createElement('img');
      img.src = emojiUrl(EMOJI_SETS[key][0]);
      img.alt = '';
      button.append(img);
    }
    return button;
  }));
  const emojiButtons = [...emojiPicker.children];

  const fun = window.ClockFun.attach({
    card: widget,
    cluster: shadow.querySelector('.emoji-cluster'),
    // Slot order: big left, small top, small middle, big right, peeking behind the card.
    slots: ['.e1', '.e2', '.e3', '.e4', '.e5'].map(selector => shadow.querySelector(selector)),
    timeEl: shadow.querySelector('.digital'),
    ampmEl: shadow.querySelector('.ampm'),
    dateEl: shadow.querySelector('.date'),
    dateFlipEl: shadow.querySelector('.date-flip'),
    emojiUrl,
    getSettings: () => ({
      size: settings.clockSize, emoji: settings.clockEmoji, showDate: settings.showDate,
      hourly: settings.hourlyBurst, skyTint: settings.skyTint, hourTrail: settings.hourTrail,
      progress: settings.progressLine, feed: settings.feedTray, tossBounce: settings.tossBounce,
      knockOver: settings.knockOver
    }),
    store: {
      load: callback => chrome.storage.local.get({ funState: {} }, stored => callback(stored.funState)),
      save: funState => chrome.storage.local.set({ funState })
    },
    styleParent: shadow,
    layerParent: shadow,
    controls: [widget.querySelector('.settings-button')],
    wasDragged: () => didDrag
  });

  function applyAlignment(alignment) {
    widget.style.transform = '';
    widget.style.left = '';
    widget.style.right = '';
    widget.style.top = '';
    widget.style.bottom = '';
    const [vertical, horizontal] = alignment.split('-');
    const v = alignment === 'center' ? 'middle' : vertical;
    const h = alignment === 'center' ? 'center' : horizontal;
    if (v === 'top') widget.style.top = '14px';
    else if (v === 'bottom') widget.style.bottom = '14px';
    else { widget.style.top = '50%'; widget.style.transform += ' translateY(-50%)'; }
    if (h === 'left') widget.style.left = '14px';
    else if (h === 'right') widget.style.right = '14px';
    else { widget.style.left = '50%'; widget.style.transform += ' translateX(-50%)'; }
  }

  function applyCustomPosition(position) {
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return;
    const rect = widget.getBoundingClientRect();
    const x = Math.max(4, Math.min(position.x, innerWidth - rect.width - 4));
    const y = Math.max(4, Math.min(position.y, innerHeight - rect.height - 4));
    widget.style.left = `${x}px`;
    widget.style.top = `${y}px`;
    widget.style.right = 'auto';
    widget.style.bottom = 'auto';
    widget.style.transform = '';
    savedPosition = { x, y };
  }

  function placeSettingsPanel() {
    const rect = widget.getBoundingClientRect();
    const panelRect = panel.getBoundingClientRect();
    const left = Math.max(8, Math.min(rect.left, innerWidth - panelRect.width - 8));
    const top = rect.bottom + panelRect.height + 8 < innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - panelRect.height - 8);
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
  }

  function renderSettings() {
    widget.classList.remove('size-emoji', 'size-small', 'size-medium', 'size-large');
    widget.classList.add(`size-${settings.clockSize}`);
    widget.classList.toggle('no-date', !settings.showDate);
    const opacity = Math.max(0, Math.min(Number(settings.clockOpacity) || 0, 100)) / 100;
    const card = `rgba(38,38,38,${opacity})`;
    widget.style.backgroundColor = card;
    widget.style.setProperty('--card', card);
    host.style.display = settings.showOnPages ? '' : 'none';
    fun.render();
    sizeSetting.value = settings.clockSize;
    dateSetting.checked = settings.showDate;
    hourlySetting.checked = settings.hourlyBurst;
    skySetting.checked = settings.skyTint;
    trailSetting.checked = settings.hourTrail;
    progressSetting.checked = settings.progressLine;
    feedSetting.checked = settings.feedTray;
    bounceSetting.checked = settings.tossBounce;
    knockSetting.checked = settings.knockOver;
    trayField.hidden = settings.clockSize !== 'emoji';
    trailField.hidden = settings.clockSize !== 'emoji';
    opacitySetting.value = settings.clockOpacity;
    opacityValue.textContent = `${settings.clockOpacity}%`;
    emojiSection.hidden = settings.clockSize !== 'emoji';
    emojiButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.emoji === settings.clockEmoji)));
    alignButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.align === settings.clockAlignment)));
    if (settings.clockAlignment === 'custom' && settings.clockPosition) applyCustomPosition(settings.clockPosition);
    else applyAlignment(settings.clockAlignment || 'top-right');
    if (panel.classList.contains('open')) placeSettingsPanel();
  }

  function save(patch) {
    settings = { ...settings, ...patch };
    renderSettings();
    chrome.storage.local.set(patch);
  }

  function loadSettings(stored) {
    settings = { ...DEFAULTS, ...stored };
    if (!EMOJI_SETS[settings.clockEmoji] && settings.clockEmoji !== 'auto') settings.clockEmoji = DEFAULTS.clockEmoji;
    if (!['emoji', 'small', 'medium', 'large'].includes(settings.clockSize)) settings.clockSize = DEFAULTS.clockSize;
    savedPosition = settings.clockPosition;
    renderSettings();
  }

  widget.querySelector('.settings-button').addEventListener('click', () => {
    panel.classList.toggle('open');
    if (panel.classList.contains('open')) placeSettingsPanel();
  });
  panel.querySelector('.close-settings').addEventListener('click', () => panel.classList.remove('open'));
  sizeSetting.addEventListener('change', () => save({ clockSize: sizeSetting.value }));
  dateSetting.addEventListener('change', () => save({ showDate: dateSetting.checked }));
  hourlySetting.addEventListener('change', () => save({ hourlyBurst: hourlySetting.checked }));
  skySetting.addEventListener('change', () => save({ skyTint: skySetting.checked }));
  trailSetting.addEventListener('change', () => save({ hourTrail: trailSetting.checked }));
  progressSetting.addEventListener('change', () => save({ progressLine: progressSetting.checked }));
  feedSetting.addEventListener('change', () => save({ feedTray: feedSetting.checked }));
  bounceSetting.addEventListener('change', () => save({ tossBounce: bounceSetting.checked }));
  knockSetting.addEventListener('change', () => save({ knockOver: knockSetting.checked }));
  panel.querySelector('.play-button').addEventListener('click', () => {
    panel.classList.remove('open');
    fun.playGame();
  });
  // The toolbar popup can start the game on this page.
  chrome.runtime.onMessage?.addListener((message, sender, reply) => {
    if (message?.type !== 'play-slingshot') return;
    fun.playGame();
    reply({ ok: true });
  });
  opacitySetting.addEventListener('input', () => save({ clockOpacity: Number(opacitySetting.value) }));
  emojiPicker.addEventListener('click', event => {
    const button = event.target.closest('[data-emoji]');
    if (!button) return;
    save({ clockEmoji: button.dataset.emoji });
    fun.burst();
  });
  panel.addEventListener('click', event => {
    const button = event.target.closest('[data-align]');
    if (!button) return;
    save({ clockAlignment: button.dataset.align, clockPosition: null });
  });

  widget.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.composedPath().some(node => node?.classList?.contains('settings-button'))) return;
    const rect = widget.getBoundingClientRect();
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOffsetX = event.clientX - rect.left;
    dragOffsetY = event.clientY - rect.top;
    didDrag = false;
    widget.setPointerCapture(event.pointerId);
  });
  widget.addEventListener('pointermove', event => {
    if (!widget.hasPointerCapture(event.pointerId)) return;
    // A few pixels of jitter still counts as a click, so clicking for the date works.
    if (!didDrag && Math.hypot(event.clientX - dragStartX, event.clientY - dragStartY) < 4) return;
    didDrag = true;
    widget.classList.add('dragging');
    const rect = widget.getBoundingClientRect();
    const x = Math.max(4, Math.min(event.clientX - dragOffsetX, innerWidth - rect.width - 4));
    const y = Math.max(4, Math.min(event.clientY - dragOffsetY, innerHeight - rect.height - 4));
    widget.style.left = `${x}px`;
    widget.style.top = `${y}px`;
    widget.style.right = 'auto';
    widget.style.bottom = 'auto';
    widget.style.transform = '';
    savedPosition = { x, y };
  });
  function finishDrag() {
    widget.classList.remove('dragging');
    if (!didDrag || !savedPosition) return;
    settings = { ...settings, clockAlignment: 'custom', clockPosition: savedPosition };
    chrome.storage.local.set({ clockAlignment: 'custom', clockPosition: savedPosition });
    renderSettings();
  }
  widget.addEventListener('pointerup', finishDrag);
  widget.addEventListener('pointercancel', finishDrag);

  chrome.storage.local.get(DEFAULTS, loadSettings);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    // Feeding in one tab shows up in the others.
    if (changes.funState) fun.applyState(changes.funState.newValue);
    if (Object.keys(changes).every(key => key === 'funState')) return;
    chrome.storage.local.get({ ...DEFAULTS, clockPosition: settings.clockPosition }, loadSettings);
  });
  window.addEventListener('resize', () => {
    if (settings.clockAlignment === 'custom') applyCustomPosition(savedPosition);
    if (panel.classList.contains('open')) placeSettingsPanel();
  });
  document.addEventListener('pointerdown', event => {
    if (!event.composedPath().includes(host)) panel.classList.remove('open');
  });
  (document.documentElement || document.body).appendChild(host);
})();
