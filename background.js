function updateToolbarClock() {
  const now = new Date();
  const timeParts = new Intl.DateTimeFormat(undefined, {
    hour: '2-digit', minute: '2-digit', hour12: true
  }).formatToParts(now);
  const hour = (timeParts.find(part => part.type === 'hour')?.value ?? '').padStart(2, '0');
  const minute = timeParts.find(part => part.type === 'minute')?.value ?? '';
  const fullTime = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric', minute: '2-digit', hour12: true
  }).format(now);

  // Four digits fit the compact Chrome toolbar badge; the title carries the full time.
  chrome.action.setBadgeText({ text: `${hour}${minute}` });
  chrome.action.setBadgeBackgroundColor({ color: '#3a3a3a' });
  chrome.action.setTitle({ title: `Digital Clock - ${fullTime}` });
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('toolbar-clock', { periodInMinutes: 1 });
  updateToolbarClock();
});
chrome.runtime.onStartup.addListener(updateToolbarClock);
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === 'toolbar-clock') updateToolbarClock();
});
updateToolbarClock();
