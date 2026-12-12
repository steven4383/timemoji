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
let settings = { ...DEFAULTS };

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
    hourly: settings.hourlyBurst, skyTint: settings.skyTint, hourTrail: settings.hourTrail,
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
document.getElementById('play-button').addEventListener('click', () => {
  chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
    if (!tab?.id) return;
    chrome.tabs.sendMessage(tab.id, { type: 'play-slingshot' }, () => {
      // No clock on this tab (a chrome:// page, or a tab opened before install).
      if (chrome.runtime.lastError) document.getElementById('play-error').hidden = false;
      else window.close();
    });
  });
});
opacitySlider.addEventListener('input', () => save({ clockOpacity: Number(opacitySlider.value) }));
alignmentGrid.addEventListener('click', event => {
  const button = event.target.closest('[data-align]');
  if (!button) return;
  save({ clockAlignment: button.dataset.align, clockPosition: null });
});

chrome.storage.local.get(DEFAULTS, stored => {
  settings = { ...DEFAULTS, ...stored };
  if (!EMOJI_SETS[settings.clockEmoji] && settings.clockEmoji !== 'auto') settings.clockEmoji = DEFAULTS.clockEmoji;
  render();
});
