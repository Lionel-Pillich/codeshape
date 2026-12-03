const buttons = [...document.querySelectorAll('.mode')];

function show(mode) {
  for (const b of buttons) b.setAttribute('aria-checked', String(b.dataset.mode === mode));
}

chrome.storage.sync.get({ mode: 'code' }, ({ mode }) => show(mode));

for (const b of buttons) {
  b.addEventListener('click', async () => {
    show(b.dataset.mode);
    await chrome.storage.sync.set({ mode: b.dataset.mode });
  });
}
