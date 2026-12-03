const MODES = ['code', 'bionic', 'off'];
const BADGE = { code: '{ }', bionic: 'Bi', off: '' };

const getMode = async () => (await chrome.storage.sync.get({ mode: 'code' })).mode;

async function badge(mode) {
  await chrome.action.setBadgeBackgroundColor({ color: '#7c3aed' });
  await chrome.action.setBadgeText({ text: BADGE[mode] ?? '' });
}

chrome.runtime.onInstalled.addListener(async () => {
  // Older versions stored an on/off switch.
  const { enabled } = await chrome.storage.sync.get('enabled');
  if (enabled === false) await chrome.storage.sync.set({ mode: 'off' });
  await chrome.storage.sync.remove('enabled');
  badge(await getMode());
});
chrome.runtime.onStartup.addListener(async () => badge(await getMode()));
chrome.storage.onChanged.addListener((c) => { if (c.mode) badge(c.mode.newValue); });

// Alt+Shift+C cycles codeshape -> Bionic Reading -> off.
chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd !== 'cycle-mode') return;
  const next = MODES[(MODES.indexOf(await getMode()) + 1) % MODES.length];
  await chrome.storage.sync.set({ mode: next });
});
