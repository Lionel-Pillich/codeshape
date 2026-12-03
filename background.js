const isOn = async () => (await chrome.storage.sync.get({ enabled: true })).enabled;

async function badge(on) {
  await chrome.action.setBadgeBackgroundColor({ color: '#a855f7' });
  await chrome.action.setBadgeText({ text: on ? 'ON' : '' });
}

async function toggle() {
  const on = !(await isOn());
  await chrome.storage.sync.set({ enabled: on });
  await badge(on);
}

chrome.runtime.onInstalled.addListener(async () => badge(await isOn()));
chrome.runtime.onStartup.addListener(async () => badge(await isOn()));
chrome.action.onClicked.addListener(toggle);
chrome.commands.onCommand.addListener((cmd) => cmd === 'toggle-codeshape' && toggle());
