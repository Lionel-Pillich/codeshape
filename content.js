(() => {
  if (window.__codeshapeLoaded) return;
  window.__codeshapeLoaded = true;

  const SEL = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,dd,dt,figcaption';
  const SKIP = 'pre,code,textarea,input,select,button,script,style,svg,math,nav,[contenteditable=""],[contenteditable="true"],.cs-host';
  const BLOCKY = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,dd,dt,figcaption,div,ul,ol,table,pre,section,article,form';

  const DIV_SKIP = 'a,label,header,footer,aside,[role=button],[role=link],[role=navigation],[role=menu],[role=menuitem],[role=tab],[role=tablist],[role=toolbar],[role=banner],[role=dialog],[role=listbox],[role=option],[aria-hidden=true]';

  const words = (s) => new Set(s.split(/\s+/));
  // Coordinating connectors: break the line, stay at the current depth.
  const COORD = words('and or but so yet nor however therefore thus und oder aber sondern denn also doch');
  // Subordinating connectors: break the line and step in one level.
  const SUB = words('because although though unless whereas which while since if when whenever where who weil wenn obwohl dass während falls damit ob');
  // Highlighted purple.
  const KW = new Set([...COORD, ...words('because although though unless whereas while since if when whenever then else weil wenn obwohl während falls damit')]);
  // Highlighted pink: the words that flip a sentence's meaning.
  const NEG = words('not no never none nothing nobody nowhere neither cannot without nicht nie niemals kein keine keinen keiner keines nichts niemand ohne');

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function sentences(text) {
    return text.split(/(?<=[.!?…]["”’')\]]?)\s+(?=["“‘(\[]?[\p{Lu}\d])/u).filter(Boolean);
  }

  function clauses(sentence) {
    const out = [];
    let cur = [], lvl = 0, last = 0;
    const flush = () => {
      if (cur.length) { out.push({ lvl, text: cur.join(' ') }); last = lvl; cur = []; }
    };
    sentence.split(/(\([^()]{2,}\))/).forEach((part, pi) => {
      if (pi % 2) { // parenthetical: its own line, one level deeper
        const host = cur.length ? lvl : last;
        flush();
        out.push({ lvl: Math.min(host + 1, 4), text: part, paren: true });
        lvl = host;
        return;
      }
      const ws = part.trim().split(/\s+/).filter(Boolean);
      ws.forEach((w, i) => {
        if (cur.length) {
          const lw = w.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
          const prev = cur[cur.length - 1];
          const curLen = cur.join(' ').length;
          const restLen = ws.slice(i).join(' ').length;
          const base = lvl;
          if ((COORD.has(lw) || SUB.has(lw)) && !/["”»]$/.test(prev) && !/^["“„«]/.test(w) && (/[,;]$/.test(prev) || (curLen >= 24 && restLen >= 14))) {
            flush();
            lvl = SUB.has(lw) ? Math.min(base + 1, 3) : Math.max(base, 1);
          } else if (/:$/.test(prev) && restLen >= 10) {
            flush();
            lvl = Math.min(base + 1, 3);
          } else if (/[,;]$/.test(prev) && curLen >= 20 && restLen >= 12) {
            flush();
            lvl = Math.max(base, 1);
          }
        }
        cur.push(w);
      });
    });
    flush();
    return out;
  }

  function wrap(lines, width) {
    const res = [];
    for (const l of lines) {
      const max = Math.max(18, width - l.lvl * 2);
      if (l.text.length <= max) { res.push(l); continue; }
      let buf = '', first = true;
      const push = () => { res.push({ ...l, lvl: first ? l.lvl : l.lvl + 1, cont: !first, text: buf }); first = false; };
      for (const w of l.text.split(' ')) {
        const m = first ? max : max - 2;
        if (buf && (buf + ' ' + w).length > m) { push(); buf = w; }
        else buf = buf ? buf + ' ' + w : w;
      }
      if (buf) push();
    }
    return res;
  }

  const TOK = /("[^"]+"|“[^”]+”|„[^“”]+[“”]|«[^»]+»)|(\d[\d.,:%]*\d%?|\d%?)|([\p{L}’']+)|([^\p{L}\d"“„«]+|.)/gu;

  function highlight(text, paren) {
    if (paren) return `<span class="cs-paren">${esc(text)}</span>`;
    let out = '', m;
    TOK.lastIndex = 0;
    while ((m = TOK.exec(text))) {
      if (m[1]) out += `<span class="cs-str">${esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="cs-num">${esc(m[2])}</span>`;
      else if (m[3]) {
        const lw = m[3].toLowerCase();
        const cls = NEG.has(lw) || /n[’']t$/.test(lw) ? 'cs-neg' : KW.has(lw) ? 'cs-kw' : '';
        out += cls ? `<span class="${cls}">${esc(m[3])}</span>` : esc(m[3]);
      } else out += /^\s+$/.test(m[4]) ? m[4] : `<span class="cs-pun">${esc(m[4])}</span>`;
    }
    return out;
  }

  let lineNo = 0;

  function build({ el, text, width, size, dark }) {
    const head = /^H\d$/.test(el.tagName);
    const raw = head ? [{ lvl: 0, text, head: true }] : sentences(text).flatMap(clauses);
    const html = wrap(raw, width).map((l) => {
      const ind = '<span class="cs-ind"></span>'.repeat(l.lvl);
      const body = l.head
        ? `${l.cont ? '' : '<span class="cs-hash"># </span>'}<span class="cs-head">${esc(l.text)}</span>`
        : highlight(l.text, l.paren);
      return `<div class="cs-line"><span class="cs-ln">${++lineNo}</span><span class="cs-code">${ind}${body}</span></div>`;
    }).join('');
    const panel = document.createElement('div');
    panel.className = dark ? 'cs-panel cs-on-dark' : 'cs-panel';
    panel.style.setProperty('font-size', size + 'px', 'important');
    panel.innerHTML = html;
    el.prepend(panel);
    el.classList.add('cs-host');
  }

  function scan() {
    if (!document.body) return;
    // Read everything first, then write, so the page is laid out only once.
    const jobs = [];
    for (const el of document.body.querySelectorAll(SEL + ',div')) {
      if (jobs.length > 3000) break;
      if (el.closest(SKIP) || el.isContentEditable || el.querySelector(BLOCKY)) continue;
      // Plain divs (X, Reddit, most web apps): only innermost text blocks, never UI controls.
      const div = el.tagName === 'DIV';
      if (div && el.closest(DIV_SKIP)) continue;
      if (!el.getClientRects().length) continue;
      const text = (el.innerText || '').replace(/\s+/g, ' ').trim();
      const head = /^H\d$/.test(el.tagName);
      const minLen = div ? 40 : 30, minWords = div ? 7 : 5;
      if (head ? text.length < 2 : text.length < minLen || text.split(' ').length < minWords) continue;
      // Match the site: monospace slightly smaller than its text, accents chosen by its text brightness.
      const cs = getComputedStyle(el);
      const size = Math.max(12, Math.min(18, Math.round(parseFloat(cs.fontSize) * 0.88)));
      const [r, g, b] = (cs.color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
      const dark = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140; // light text means a dark page
      const width = Math.max(26, Math.min(76, Math.floor(((el.clientWidth || 640) - size * 4) / (size * 0.6))));
      jobs.push({ el, text, width, size, dark });
    }
    jobs.forEach(build);
  }

  function revert() {
    document.querySelectorAll('.cs-panel').forEach((p) => p.remove());
    document.querySelectorAll('.cs-host').forEach((h) => h.classList.remove('cs-host'));
    lineNo = 0;
  }

  let on = false, timer = null;
  const schedule = () => { clearTimeout(timer); timer = setTimeout(() => on && scan(), 400); };

  // Pick up content that loads later (infinite scroll, SPAs).
  const observer = new MutationObserver((muts) => {
    if (!on) return;
    const relevant = muts.some((m) => [...m.addedNodes].some((n) =>
      n.nodeType === 1 ? !n.classList.contains('cs-panel') : n.nodeType === 3 && n.textContent.trim()));
    if (relevant) schedule();
  });

  function set(enabled) {
    if (enabled === on) return;
    on = enabled;
    if (on) {
      scan();
      observer.observe(document.documentElement, { childList: true, subtree: true });
    } else {
      observer.disconnect();
      clearTimeout(timer);
      revert();
    }
  }

  window.__codeshapeSet = set;
  chrome.storage.sync.get({ enabled: true }, ({ enabled }) => set(enabled));
  chrome.storage.onChanged.addListener((c) => { if (c.enabled) set(c.enabled.newValue); });
})();
