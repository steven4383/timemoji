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
  battles: true,
  focusMinutes: 25,
  fighterStyle: 'pixel',
  showOnPages: true,
  clockOpacity: 100
};
const { EMOJI_SETS, SET_LABELS } = window.ClockFun;
const emojiUrl = name => `emoji/${name}.png`;

const clock = document.querySelector('.clock');
const emojiOptions = document.querySelector('.emoji-options');
const pageToggle = document.getElementById('page-clock-toggle');
const dateToggle = document.getElementById('date-toggle');
const hourlyToggle = document.getElementById('hourly-toggle');
const skyToggle = document.getElementById('sky-toggle');
const trailToggle = document.getElementById('trail-toggle');
const progressToggle = document.getElementById('progress-toggle');
const feedToggle = document.getElementById('feed-toggle');
const bounceToggle = document.getElementById('bounce-toggle');
const knockToggle = document.getElementById('knock-toggle');
const opacitySlider = document.getElementById('clock-opacity');
const opacityValue = document.getElementById('clock-opacity-value');
const alignmentGrid = document.getElementById('alignment-grid');
const battleToggle = document.getElementById('battle-toggle');
const fighterStyle = document.getElementById('fighter-style');
const battleStats = document.getElementById('battle-stats');
const focusButton = document.getElementById('focus-button');
const focusStatus = document.getElementById('focus-status');
const FOCUS_HELP = focusStatus.textContent;
const fmtEnd = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', hour12: true });
let settings = { ...DEFAULTS };
let focusSession = null;

// The preview is a live clock with the same interactions as the page clock.
const fun = window.ClockFun.attach({
  card: clock,
  cluster: document.querySelector('.emoji-cluster'),
  slots: ['.e1', '.e2', '.e3', '.e4', '.e5'].map(selector => document.querySelector(selector)),
  timeEl: document.getElementById('time'),
  ampmEl: document.getElementById('ampm'),
  dateEl: document.getElementById('date'),
  dateFlipEl: document.querySelector('.date-flip'),
  emojiUrl,
  getSettings: () => ({
    size: settings.clockSize, emoji: settings.clockEmoji, showDate: settings.showDate,
    hourly: settings.hourlyBurst && !focusSession, skyTint: settings.skyTint, hourTrail: settings.hourTrail,
    progress: settings.progressLine, feed: settings.feedTray, tossBounce: settings.tossBounce,
    knockOver: settings.knockOver
  }),
  store: {
    load: callback => chrome.storage.local.get({ funState: {} }, stored => callback(stored.funState)),
    save: funState => chrome.storage.local.set({ funState })
  },
  styleParent: document.head,
  layerParent: document.body
});

['auto', ...Object.keys(EMOJI_SETS)].forEach(key => {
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
  emojiOptions.append(button);
});

function render() {
  clock.classList.remove('size-emoji', 'size-small', 'size-medium', 'size-large');
  clock.classList.add(`size-${settings.clockSize}`);
  clock.classList.toggle('no-date', !settings.showDate);
  clock.style.setProperty('--opacity', String(settings.clockOpacity / 100));
  fun.render();
  document.querySelector('.emoji-setting').hidden = settings.clockSize !== 'emoji';
  document.querySelector('.trail-row').hidden = settings.clockSize !== 'emoji';
  pageToggle.checked = settings.showOnPages;
  dateToggle.checked = settings.showDate;
  hourlyToggle.checked = settings.hourlyBurst;
  skyToggle.checked = settings.skyTint;
  trailToggle.checked = settings.hourTrail;
  progressToggle.checked = settings.progressLine;
  feedToggle.checked = settings.feedTray;
  bounceToggle.checked = settings.tossBounce;
  knockToggle.checked = settings.knockOver;
  battleToggle.checked = settings.battles;
  fighterStyle.value = settings.fighterStyle;
  document.querySelectorAll('[data-focus]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.focus) === settings.focusMinutes)));
  focusButton.textContent = focusSession ? 'End focus session' : 'Start focus session';
  focusButton.classList.toggle('active', Boolean(focusSession));
  if (!focusSession) focusStatus.textContent = FOCUS_HELP;
  else if (focusSession.endsAt) focusStatus.textContent = `Focusing until ${fmtEnd.format(focusSession.endsAt)}. Every tab is quiet until then.`;
  else focusStatus.textContent = `Focusing since ${fmtEnd.format(focusSession.startedAt)}, with no timer. End it when you are done.`;
  document.querySelector('.tray-row').hidden = settings.clockSize !== 'emoji';
  opacitySlider.value = settings.clockOpacity;
  opacityValue.textContent = `${settings.clockOpacity}%`;
  document.querySelectorAll('[data-size]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.size === settings.clockSize)));
  document.querySelectorAll('[data-emoji]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.emoji === settings.clockEmoji)));
  alignmentGrid.querySelectorAll('[data-align]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.align === settings.clockAlignment)));
}

function save(patch) {
  settings = { ...settings, ...patch };
  render();
  chrome.storage.local.set(patch);
}

document.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => save({ clockSize: button.dataset.size })));
emojiOptions.addEventListener('click', event => {
  const button = event.target.closest('[data-emoji]');
  if (!button) return;
  save({ clockEmoji: button.dataset.emoji });
  fun.burst();
});
pageToggle.addEventListener('change', () => save({ showOnPages: pageToggle.checked }));
dateToggle.addEventListener('change', () => save({ showDate: dateToggle.checked }));
hourlyToggle.addEventListener('change', () => save({ hourlyBurst: hourlyToggle.checked }));
skyToggle.addEventListener('change', () => save({ skyTint: skyToggle.checked }));
trailToggle.addEventListener('change', () => save({ hourTrail: trailToggle.checked }));
progressToggle.addEventListener('change', () => save({ progressLine: progressToggle.checked }));
feedToggle.addEventListener('change', () => save({ feedTray: feedToggle.checked }));
bounceToggle.addEventListener('change', () => save({ tossBounce: bounceToggle.checked }));
knockToggle.addEventListener('change', () => save({ knockOver: knockToggle.checked }));
battleToggle.addEventListener('change', () => save({ battles: battleToggle.checked }));
fighterStyle.addEventListener('change', () => save({ fighterStyle: fighterStyle.value }));

function renderBattleStats(state) {
  battleStats.replaceChildren(...window.TimemojiBattle.describe(state).map(line => {
    const item = document.createElement('li');
    item.textContent = line;
    return item;
  }));
}
chrome.storage.local.get('battleState', stored => renderBattleStats(stored.battleState));
document.querySelectorAll('[data-focus]').forEach(button => button.addEventListener('click', () => save({ focusMinutes: Number(button.dataset.focus) })));
focusButton.addEventListener('click', () => {
  if (focusSession) {
    chrome.storage.local.set({ focusSession: null });
    return;
  }
  const now = Date.now();
  const minutes = settings.focusMinutes;
  chrome.storage.local.set({ focusSession: { startedAt: now, endsAt: minutes ? now + minutes * 60000 : 0, minutes } });
});

// Asks the clock on the current tab to do something, then closes the popup.
function sendToPage(type) {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
    if (!tab?.id) return;
    chrome.tabs.sendMessage(tab.id, { type }, () => {
      // No clock on this tab (a chrome:// page, or a tab opened before install).
      if (chrome.runtime.lastError) document.getElementById('play-error').hidden = false;
      else window.close();
    });
  });
}
document.getElementById('play-button').addEventListener('click', () => sendToPage('play-slingshot'));
document.getElementById('battle-button').addEventListener('click', () => sendToPage('start-battle'));
opacitySlider.addEventListener('input', () => save({ clockOpacity: Number(opacitySlider.value) }));
alignmentGrid.addEventListener('click', event => {
  const button = event.target.closest('[data-align]');
  if (!button) return;
  save({ clockAlignment: button.dataset.align, clockPosition: null });
});

chrome.storage.local.get({ ...DEFAULTS, focusSession: null }, stored => {
  const { focusSession: session, ...rest } = stored;
  settings = { ...DEFAULTS, ...rest };
  focusSession = session;
  if (!EMOJI_SETS[settings.clockEmoji] && settings.clockEmoji !== 'auto') settings.clockEmoji = DEFAULTS.clockEmoji;
  if (![25, 50, 90, 0].includes(Number(settings.focusMinutes))) settings.focusMinutes = DEFAULTS.focusMinutes;
  if (!['pixel', 'retro', 'cartoon'].includes(settings.fighterStyle)) settings.fighterStyle = DEFAULTS.fighterStyle;
  render();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.battleState) renderBattleStats(changes.battleState.newValue);
  if (area !== 'local' || !changes.focusSession) return;
  focusSession = changes.focusSession.newValue || null;
  render();
});
