// Desktop version of vscode-clock/media/clock.js. The page fills a transparent window over
// the desktop, so the "pane" the clock moves around in is the whole screen.
const bridge = window.timemoji;
const settings = { ...bridge.initial.settings };
const emojiBase = document.body.dataset.emojiBase;
const { EMOJI_SETS, SET_LABELS } = window.ClockFun;
const alignments = [
  'top-left', 'top-center', 'top-right',
  'middle-left', 'center', 'middle-right',
  'bottom-left', 'bottom-center', 'bottom-right'
];

const clock = document.querySelector('.clock');
const settingsPanel = document.querySelector('.settings');
const settingsButton = document.querySelector('.settings-button');
const emojiUrl = name => emojiBase + '/' + name + '.png';
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
let drag = null;
let dragged = false;

const fun = window.ClockFun.attach({
  card: clock,
  cluster: document.querySelector('.emoji-cluster'),
  // Slot order: big left, small top, small middle, big right, peeking behind the card.
  slots: ['.e1', '.e2', '.e3', '.e4', '.e5'].map(selector => document.querySelector(selector)),
  timeEl: document.querySelector('.time'),
  ampmEl: document.querySelector('.ampm'),
  dateEl: document.querySelector('.date'),
  dateFlipEl: document.querySelector('.date-flip'),
  emojiUrl,
  getSettings: () => settings,
  store: {
    load: callback => callback(bridge.initial.funState || {}),
    save: state => bridge.saveFunState(state)
  },
  styleParent: document.head,
  layerParent: document.body,
  controls: [settingsButton],
  wasDragged: () => dragged
});

// ---------- click-through ----------
// The window ignores the mouse except over something drawn on it: the clock, the settings,
// food, tossed emojis and the slingshot. Electron still forwards mouse moves while ignoring,
// so the page can tell when the pointer reaches one of those and start catching clicks.
let interactive = false;
let pressed = false;
const PASS_THROUGH = new Set([document.documentElement, document.body, document.querySelector('.stage')]);

function setInteractive(on) {
  if (on === interactive) return;
  interactive = on;
  bridge.setInteractive(on);
}

function hitTest(x, y) {
  const node = document.elementFromPoint(x, y);
  setInteractive(Boolean(node) && !PASS_THROUGH.has(node));
}

document.addEventListener('mousemove', event => {
  if (!pressed) hitTest(event.clientX, event.clientY);
}, true);
window.addEventListener('pointerdown', () => { pressed = true; }, true);
for (const type of ['pointerup', 'pointercancel']) {
  window.addEventListener(type, event => {
    pressed = false;
    // Let the page finish what the release started (a toss, a drop) before testing again.
    requestAnimationFrame(() => hitTest(event.clientX, event.clientY));
  }, true);
}
document.addEventListener('mouseleave', () => { if (!pressed) setInteractive(false); });

// ---------- settings ----------
function buildEmojiOptions() {
  const container = document.querySelector('.emoji-options');
  ['auto', ...Object.keys(EMOJI_SETS)].forEach(key => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.emoji = key;
    button.title = SET_LABELS[key];
    button.setAttribute('aria-label', SET_LABELS[key]);
    if (key === 'auto') {
      button.textContent = 'Auto';
    } else {
      const img = document.createElement('img');
      img.src = emojiUrl(EMOJI_SETS[key][0]);
      img.alt = '';
      button.append(img);
    }
    button.addEventListener('click', () => {
      settings.emoji = key;
      saveSettings();
      fun.burst();
    });
    container.append(button);
  });
}

// Opens the settings card beside the clock, on whichever side has room.
function placePanel() {
  if (settingsPanel.hidden) return;
  const rect = clock.getBoundingClientRect();
  const width = Math.min(360, innerWidth - 24);
  const gap = 10;
  const left = rect.left + rect.width / 2 > innerWidth / 2 ? rect.right - width : rect.left;
  settingsPanel.style.width = width + 'px';
  settingsPanel.style.left = clamp(left, 12, innerWidth - width - 12) + 'px';
  if (rect.top + rect.height / 2 < innerHeight / 2) {
    settingsPanel.style.top = rect.bottom + gap + 'px';
    settingsPanel.style.bottom = 'auto';
    settingsPanel.style.maxHeight = Math.max(240, innerHeight - rect.bottom - gap - 12) + 'px';
  } else {
    settingsPanel.style.top = 'auto';
    settingsPanel.style.bottom = innerHeight - rect.top + gap + 'px';
    settingsPanel.style.maxHeight = Math.max(240, rect.top - gap - 12) + 'px';
  }
}

function openSettings(open) {
  settingsPanel.hidden = !open;
  if (open) {
    placePanel();
    bridge.focus();
  }
}

function renderSettings() {
  document.body.classList.toggle('no-date', !settings.showDate);
  document.body.classList.remove(...alignments.map(value => 'align-' + value));
  document.body.classList.add('align-' + settings.alignment);
  clock.classList.remove('size-emoji', 'size-small', 'size-medium', 'size-large');
  clock.classList.add('size-' + settings.size);
  document.querySelector('.emoji-setting').hidden = settings.size !== 'emoji';
  document.querySelector('.trail-row').hidden = settings.size !== 'emoji';
  document.querySelector('.tray-row').hidden = settings.size !== 'emoji';
  document.querySelector('.opacity-setting').hidden = settings.size === 'emoji';
  document.body.classList.toggle('align-custom', settings.alignment === 'custom');
  placeCustom();
  document.documentElement.style.setProperty('--clock-opacity', String(settings.opacity / 100));
  fun.render();

  document.getElementById('date-setting').checked = settings.showDate;
  document.getElementById('hourly-setting').checked = settings.hourly;
  document.getElementById('sky-setting').checked = settings.skyTint;
  document.getElementById('trail-setting').checked = settings.hourTrail;
  document.getElementById('progress-setting').checked = settings.progress;
  document.getElementById('feed-setting').checked = settings.feed;
  document.getElementById('bounce-setting').checked = settings.tossBounce;
  document.getElementById('knock-setting').checked = settings.knockOver;
  document.getElementById('opacity-setting').value = settings.opacity;
  document.getElementById('opacity-value').textContent = settings.opacity + '%';
  document.querySelectorAll('[data-size]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.size === settings.size));
  });
  document.querySelectorAll('[data-emoji]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.emoji === settings.emoji));
  });
  document.querySelectorAll('[data-alignment]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.alignment === settings.alignment));
  });
  const name = settings.alignment === 'custom' ? 'custom (dragged)' : settings.alignment.replace(/-/g, ' ');
  document.getElementById('position-label').textContent =
    'Current position: ' + name[0].toUpperCase() + name.slice(1);
  placePanel();
}

function saveSettings() {
  renderSettings();
  bridge.saveSettings({ ...settings });
}

function bindToggle(id, key) {
  document.getElementById(id).addEventListener('change', event => {
    settings[key] = event.target.checked;
    saveSettings();
  });
}

function playGame() {
  openSettings(false);
  bridge.focus();
  fun.playGame();
}

settingsButton.addEventListener('click', () => openSettings(settingsPanel.hidden));
document.querySelector('.close-settings').addEventListener('click', () => {
  openSettings(false);
  settingsButton.focus();
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !settingsPanel.hidden) openSettings(false);
});
document.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => {
  settings.size = button.dataset.size;
  saveSettings();
}));
document.querySelectorAll('[data-alignment]').forEach(button => button.addEventListener('click', () => {
  settings.alignment = button.dataset.alignment;
  saveSettings();
}));
bindToggle('date-setting', 'showDate');
bindToggle('hourly-setting', 'hourly');
bindToggle('sky-setting', 'skyTint');
bindToggle('trail-setting', 'hourTrail');
bindToggle('progress-setting', 'progress');
bindToggle('feed-setting', 'feed');
bindToggle('bounce-setting', 'tossBounce');
bindToggle('knock-setting', 'knockOver');
document.querySelector('.play-button').addEventListener('click', playGame);
document.querySelector('.hide-button').addEventListener('click', () => {
  openSettings(false);
  bridge.hide();
});
document.getElementById('opacity-setting').addEventListener('input', event => {
  settings.opacity = Number(event.target.value);
  saveSettings();
});

// ---------- drag the clock anywhere on screen ----------
function freeSpace() {
  return {
    width: Math.max(0, window.innerWidth - clock.offsetWidth),
    height: Math.max(0, window.innerHeight - clock.offsetHeight)
  };
}

function placeCustom() {
  if (settings.alignment !== 'custom' || !settings.position) {
    clock.style.left = '';
    clock.style.top = '';
    return;
  }
  const space = freeSpace();
  clock.style.left = settings.position.x * space.width + 'px';
  clock.style.top = settings.position.y * space.height + 'px';
}

clock.addEventListener('pointerdown', event => {
  if (event.button !== 0 || event.composedPath().includes(settingsButton)) return;
  const rect = clock.getBoundingClientRect();
  drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, offsetX: event.clientX - rect.left, offsetY: event.clientY - rect.top, moved: false };
  dragged = false;
});
clock.addEventListener('pointermove', event => {
  if (!drag || drag.id !== event.pointerId) return;
  if (!drag.moved) {
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 5) return;
    drag.moved = true;
    dragged = true;
    clock.setPointerCapture(event.pointerId);
    clock.classList.add('dragging');
    document.body.classList.add('align-custom');
  }
  const space = freeSpace();
  const x = clamp(event.clientX - drag.offsetX, 0, space.width);
  const y = clamp(event.clientY - drag.offsetY, 0, space.height);
  clock.style.left = x + 'px';
  clock.style.top = y + 'px';
  drag.x = space.width ? x / space.width : 0;
  drag.y = space.height ? y / space.height : 0;
  placePanel();
});
function endDrag(event) {
  if (!drag || drag.id !== event.pointerId) return;
  const { moved, x, y } = drag;
  drag = null;
  clock.classList.remove('dragging');
  if (!moved) return;
  settings.alignment = 'custom';
  settings.position = { x, y };
  saveSettings();
}
clock.addEventListener('pointerup', endDrag);
clock.addEventListener('pointercancel', endDrag);
window.addEventListener('resize', () => {
  placeCustom();
  placePanel();
});

// ---------- tray menu and system events ----------
bridge.onCommand(command => {
  if (command === 'activity') fun.activity();
  if (command === 'open-settings') openSettings(true);
  if (command === 'play') playGame();
  if (command === 'burst') fun.burst(14, 1.2);
  if (command === 'reset-hit') {
    interactive = false;
    pressed = false;
  }
});

buildEmojiOptions();
renderSettings();
