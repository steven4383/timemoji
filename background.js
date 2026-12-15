const FOCUS_ALARM = 'focus-end';

function updateToolbarClock() {
  chrome.storage.local.get({ focusSession: null }, ({ focusSession }) => {
    const now = new Date();
    const fullTime = new Intl.DateTimeFormat(undefined, {
      hour: 'numeric', minute: '2-digit', hour12: true
    }).format(now);

    // While focusing, the badge counts down the minutes left in blue instead of showing the time.
    if (focusSession) {
      const left = focusSession.endsAt ? Math.max(1, Math.ceil((focusSession.endsAt - Date.now()) / 60000)) : 0;
      chrome.action.setBadgeText({ text: left ? `${left}m` : 'FOC' });
      chrome.action.setBadgeBackgroundColor({ color: '#2f6fd1' });
      chrome.action.setTitle({ title: `Digital Clock - ${fullTime} - ${left ? `focus, ${left} min left` : 'focusing'}` });
      return;
    }

    const timeParts = new Intl.DateTimeFormat(undefined, {
      hour: '2-digit', minute: '2-digit', hour12: true
    }).formatToParts(now);
    const hour = (timeParts.find(part => part.type === 'hour')?.value ?? '').padStart(2, '0');
    const minute = timeParts.find(part => part.type === 'minute')?.value ?? '';
    // Four digits fit the compact Chrome toolbar badge; the title carries the full time.
    chrome.action.setBadgeText({ text: `${hour}${minute}` });
    chrome.action.setBadgeBackgroundColor({ color: '#3a3a3a' });
    chrome.action.setTitle({ title: `Digital Clock - ${fullTime}` });
  });
}

// ---------- focus mode ----------
// Any page or the popup starts and ends a session by writing focusSession to storage;
// this worker keeps the alarm in step, ends timed sessions and sends the notification.
function syncFocusAlarm(session) {
  chrome.alarms.clear(FOCUS_ALARM);
  if (!session?.endsAt) return;
  if (session.endsAt <= Date.now()) finishFocus(session);
  else chrome.alarms.create(FOCUS_ALARM, { when: session.endsAt });
}

function finishFocus(session) {
  chrome.storage.local.set({ focusSession: null });
  chrome.notifications.create('focus-done', {
    type: 'basic',
    iconUrl: 'icons/clock128.png',
    title: 'Focus session complete',
    message: `${session.minutes} minutes of focused work done. Time for a short break.`
  });
}

function toggleFocus() {
  chrome.storage.local.get({ focusSession: null, focusMinutes: 25 }, ({ focusSession, focusMinutes }) => {
    if (focusSession) {
      chrome.storage.local.set({ focusSession: null });
      return;
    }
    const now = Date.now();
    const minutes = Number(focusMinutes) || 0;
    chrome.storage.local.set({ focusSession: { startedAt: now, endsAt: minutes ? now + minutes * 60000 : 0, minutes } });
  });
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !changes.focusSession) return;
  syncFocusAlarm(changes.focusSession.newValue);
  updateToolbarClock();
});
chrome.commands.onCommand.addListener(command => {
  if (command === 'toggle-focus') toggleFocus();
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('toolbar-clock', { periodInMinutes: 1 });
  updateToolbarClock();
});
chrome.runtime.onStartup.addListener(() => {
  updateToolbarClock();
  // A session that ran out while Chrome was closed still ends properly.
  chrome.storage.local.get({ focusSession: null }, ({ focusSession }) => syncFocusAlarm(focusSession));
});
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === 'toolbar-clock') updateToolbarClock();
  if (alarm.name === FOCUS_ALARM) {
    chrome.storage.local.get({ focusSession: null }, ({ focusSession }) => {
      if (focusSession?.endsAt && focusSession.endsAt <= Date.now() + 1000) finishFocus(focusSession);
    });
  }
});
updateToolbarClock();
