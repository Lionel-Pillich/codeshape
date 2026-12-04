(() => {
  if (window.__codeshapeLoaded) return;
  window.__codeshapeLoaded = true;

  /*
   * Structure
   *   1. Engine: finds the reading text on a page (posts, articles), and only that.
   *      It is the same for every mode.
   *   2. Renderers: turn one detected text block into a reading format.
   *      - code:   codeshape, prose in the shape of code
   *      - bionic: Bionic Reading, bold word starts as fixation points
   */

  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // =====================================================================
  // 2a. Renderer: code
  // =====================================================================

  const words = (s) => new Set(s.split(/\s+/));
  // Coordinating connectors: break the line, stay at the current depth.
  const COORD = words('and or but so yet nor however therefore thus und oder aber sondern denn also doch');
  // Subordinating connectors: break the line and step in one level.
  const SUB = words('because although though unless whereas which while since if when whenever where who weil wenn obwohl dass während falls damit ob');
  // Highlighted purple.
  const KW = new Set([...COORD, ...words('because although though unless whereas while since if when whenever then else weil wenn obwohl während falls damit')]);
  // Highlighted pink: the words that flip a sentence's meaning.
  const NEG = words('not no never none nothing nobody nowhere neither cannot without nicht nie niemals kein keine keinen keiner keines nichts niemand ohne');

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
        // Punctuation right after a parenthetical belongs on its line: "(in the best way)."
        if (!cur.length && out.length && out[out.length - 1].paren && /^[^\p{L}\d]+$/u.test(w)) {
          out[out.length - 1].text += w;
          return;
        }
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

  const TLD = 'com|org|net|io|de|ai|co|dev|app|me|ly|gg|tv|uk|eu|xyz|fm|so|sh|to|at|ch';
  const TOK = new RegExp(
    `((?:https?://|www\\.)\\S+|[\\w-]+(?:\\.[\\w-]+)*\\.(?:${TLD})(?:/\\S*)?|[@#][\\p{L}\\d_]+)` + // 1 links, @mentions, #tags
    `|("[^"]+"|“[^”]+”|„[^“”]+[“”]|«[^»]+»)` +   // 2 quoted strings
    `|(\\d[\\d.,:%]*\\d%?|\\d%?)` +               // 3 numbers
    `|([\\p{L}’']+)` +                            // 4 words
    `|([^\\p{L}\\d"“„«@#]+|.)`,                   // 5 everything else
    'gu');

  function highlight(text, paren) {
    if (paren) return `<span class="cs-paren">${esc(text)}</span>`;
    let out = '', m;
    TOK.lastIndex = 0;
    while ((m = TOK.exec(text))) {
      if (m[1]) {
        const tail = (m[1].match(/[.,;:!?)\]”"’]+$/) || [''])[0];
        const link = m[1].slice(0, m[1].length - tail.length);
        out += `<span class="cs-link">${esc(link)}</span>` + (tail ? `<span class="cs-pun">${esc(tail)}</span>` : '');
      } else if (m[2]) out += `<span class="cs-str">${esc(m[2])}</span>`;
      else if (m[3]) out += `<span class="cs-num">${esc(m[3])}</span>`;
      else if (m[4]) {
        const lw = m[4].toLowerCase();
        const cls = NEG.has(lw) || /n[’']t$/.test(lw) ? 'cs-neg' : KW.has(lw) ? 'cs-kw' : '';
        out += cls ? `<span class="${cls}">${esc(m[4])}</span>` : esc(m[4]);
      } else out += /^\s+$/.test(m[5]) ? m[5] : `<span class="cs-pun">${esc(m[5])}</span>`;
    }
    return out;
  }

  // Links stay clickable: a click on a link token clicks the matching (hidden) original link.
  const norm = (s) => s.replace(/^https?:\/\/(www\.)?/, '').replace(/[\s…/]+$/g, '').replace(/\s+/g, '').toLowerCase();
  function onPanelClick(e) {
    const tok = e.target.closest('.cs-link');
    if (!tok) return;
    const want = norm(tok.textContent);
    const host = e.currentTarget.parentElement;
    const a = [...host.querySelectorAll('a[href]')].find((a) => {
      const have = norm(a.textContent);
      return have && (have === want || (have.length > 3 && (want.startsWith(have) || have.startsWith(want))));
    });
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();
    a.click();
  }

  let lineNo = 0;

  function renderCode({ el, paras, width, size, dark }) {
    const head = /^H\d$/.test(el.tagName);
    let raw;
    if (head) raw = [{ lvl: 0, text: paras.flat().join(' '), head: true }];
    else {
      raw = [];
      paras.forEach((p, i) => {
        if (i) raw.push({ lvl: 0, text: '' }); // empty line between paragraphs
        for (const line of p) raw.push(...sentences(line).flatMap(clauses));
      });
    }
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
    panel.addEventListener('click', onPanelClick);
    el.prepend(panel);
  }


  const selfStyled = new WeakSet();
  const savedStyle = new WeakMap(); // host -> [box, original inline style]
  const code = {
    render(job) {
      renderCode(job);
      const box = job.clip;
      if (box && box !== job.el) {
        savedStyle.set(job.el, [box, box.getAttribute('style')]);
        selfStyled.add(box);
        for (const [k, v] of [['-webkit-line-clamp', 'none'], ['max-height', 'none'], ['overflow', 'visible']]) box.style.setProperty(k, v, 'important');
      }
    },
    undo(host) {
      for (const p of host.querySelectorAll(':scope > .cs-panel')) p.remove();
      const saved = savedStyle.get(host);
      if (saved) {
        const [box, style] = saved;
        if (style === null) box.removeAttribute('style'); else box.setAttribute('style', style);
        savedStyle.delete(host);
        setTimeout(() => selfStyled.delete(box), 0);
      }
    },
    reset() { lineNo = 0; },
  };

  // =====================================================================
  // 2b. Renderer: bionic
  //     Bolds the first part of each word, in place: the site's font, layout
  //     and links stay exactly as they are.
  // =====================================================================

  const originals = new WeakMap(); // wrapper span -> original text node
  const WORD = /[\p{L}\p{M}’']+|[^\p{L}\p{M}’']+/gu;

  function bionicWord(w) {
    const ch = Array.from(w);
    const n = ch.length;
    const k = n <= 3 ? 1 : n <= 5 ? 2 : Math.ceil(n * 0.4);
    return `<b class="cs-b">${esc(ch.slice(0, k).join(''))}</b>${esc(ch.slice(k).join(''))}`;
  }

  const bionic = {
    render({ el }) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => /\p{L}/u.test(n.nodeValue) && !n.parentElement.closest('script,style,code,pre,.cs-bio')
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (const node of nodes) {
        const span = document.createElement('span');
        span.className = 'cs-bio';
        span.innerHTML = node.nodeValue.replace(WORD, (t) => (/\p{L}/u.test(t) ? bionicWord(t) : esc(t)));
        originals.set(span, node);
        node.replaceWith(span);
      }
    },
    undo(host) {
      for (const s of host.querySelectorAll('.cs-bio')) s.replaceWith(originals.get(s) || document.createTextNode(s.textContent));
    },
    reset() {},
  };

  const RENDERERS = { code, bionic };

  // =====================================================================
  // 1. Engine: content detection, shared by all modes
  // =====================================================================

  // Elements that can hold a block of reading text.
  const TEXT_TAGS = new Set('P LI H1 H2 H3 H4 H5 H6 BLOCKQUOTE DD DT FIGCAPTION DIV'.split(' '));
  const SEL = 'p,li,h1,h2,h3,h4,h5,h6,blockquote,dd,dt,figcaption,div';
  // A direct child with one of these tags means the element is a container, not a text block.
  const BLOCK_TAGS = new Set('P LI H1 H2 H3 H4 H5 H6 BLOCKQUOTE DD DT FIGCAPTION DIV UL OL DL TABLE PRE SECTION ARTICLE FORM HEADER FOOTER NAV ASIDE MAIN FIGURE VIDEO CANVAS IFRAME'.split(' '));
  // Never text to read.
  const SKIP = 'pre,code,textarea,input,select,button,script,style,noscript,svg,math,[contenteditable=""],[contenteditable="true"],.cs-panel';
  // App chrome: navigation, sidebars, menus, dialogs, promos, controls.
  const CHROME = 'nav,aside,menu,form,label,button,a,[role=navigation],[role=complementary],[role=banner],[role=contentinfo],[role=dialog],[role=alertdialog],[role=menu],[role=menubar],[role=toolbar],[role=tablist],[role=tab],[role=button],[role=search],[role=listbox],[role=option],[aria-hidden=true],[aria-modal=true]';
  // Plain divs are only text when they are not inside clickable cards...
  const DIV_CHROME = CHROME + ',[role=link]';
  // ...unless the site marks them as user-written text (posts, comments).
  const USER_TEXT = '[data-testid="tweetText"],[lang]:not(html):not(body)';
  // Known places where people write: posts, messages and comments on big sites.
  // These are always formatted, however short ("In SG now"), wherever they sit.
  const SITE_TEXT = [
    '[data-testid="tweetText"]',            // X posts
    '.msg-s-event-listitem__body',          // LinkedIn messages
    '.update-components-text',              // LinkedIn post text
    '.comments-comment-item__main-content', // LinkedIn comments
    '.comments-comment-item-content-body',  // LinkedIn comments (newer layout)
    'ytd-comment-view-model #content-text', // YouTube comments
    'ytd-comment-renderer #content-text',   // YouTube comments (older layout)
    '#description-inline-expander yt-attributed-string', // YouTube video description
  ].join(',');
  const USER_CHROME = 'nav,aside,[role=navigation],[role=complementary],[role=banner],[role=dialog],[aria-hidden=true]';

  // Sites whose posts we know exactly: there, only the posts are formatted, nothing else.
  const host = location.hostname.replace(/^(www|mobile)\./, '');
  const PROFILES = {
    'x.com': '[data-testid="tweetText"]',
    'twitter.com': '[data-testid="tweetText"]',
  };
  const PROFILE = PROFILES[host];

  function isContent(el) {
    const tag = el.tagName;
    if (el.closest(SKIP) || el.isContentEditable) return false;
    if (el.matches(SITE_TEXT)) return !el.closest('[aria-hidden=true]');
    if (!TEXT_TAGS.has(tag)) return false;
    if (el.parentElement && el.parentElement.closest(SITE_TEXT)) return false; // handled as part of that block
    // Custom elements (YouTube's ytd-*, yt-*) are components, i.e. separate blocks.
    for (const c of el.children) if (BLOCK_TAGS.has(c.tagName) || c.tagName.includes('-')) return false;
    if (PROFILE) return el.matches(PROFILE);
    const user = tag === 'DIV' && el.matches(USER_TEXT);
    if (el.closest(user ? USER_CHROME : tag === 'DIV' ? DIV_CHROME : CHROME)) return false;
    // Site-wide header/footer are chrome; an article's own header/footer is content.
    const hf = el.closest('header,footer,[role=banner],[role=contentinfo]');
    if (hf && !hf.closest('article,main,[role=main],[role=article]')) return false;
    return true;
  }

  let seen = new WeakSet();
  let clipped = new Map(); // host -> the box that clipped its text
  const queue = new Set();

  function consider(el) {
    if (!el || seen.has(el) || el.dataset.cs || !isContent(el) || !/\S\S/.test(el.textContent)) return;
    seen.add(el);
    io.observe(el);
  }

  function discover(root) {
    if (root.nodeType !== 1) root = root.parentElement;
    if (!root || !root.isConnected) return;
    // Text added inside an existing block: re-check that block.
    consider(root.parentElement && root.parentElement.closest(SEL));
    consider(root);
    for (const el of root.querySelectorAll(SEL + ',' + SITE_TEXT)) consider(el);
  }

  // ---- What a person actually sees ------------------------------------------
  // Text that is clipped away (line clamps, "…see more" previews) or only
  // there for screen readers is not read. Only the visible part is formatted.

  const INVISIBLE_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'SVG']);

  // The nearest box (el or up to 3 ancestors) that cuts its content off.
  function findClip(el) {
    let a = el;
    for (let i = 0; i < 4 && a && a !== document.body; i++, a = a.parentElement) {
      const cs = getComputedStyle(a);
      const clips = /hidden|clip/.test(cs.overflowY + cs.overflowX) || cs.webkitLineClamp !== 'none';
      if (clips && (a.scrollHeight > a.clientHeight + 1 || a.scrollWidth > a.clientWidth + 1)) {
        return { box: a, rect: a.getBoundingClientRect() };
      }
    }
    return null;
  }

  function hiddenElement(e) {
    if (e.tagName === 'BR') return false; // a line break has no size but is not hidden
    if (INVISIBLE_TAGS.has(e.tagName.toUpperCase())) return true;
    if (e.getAttribute('aria-hidden') === 'true') return true;
    const r = e.getBoundingClientRect();
    if (r.width <= 1 || r.height <= 1) return e.textContent.trim() !== '' || r.width === 0; // sr-only / visually-hidden
    const cs = getComputedStyle(e);
    return cs.visibility === 'hidden' || cs.opacity === '0';
  }

  function visibleText(el) {
    const clip = findClip(el);
    const range = document.createRange();
    const fits = (rect) => !clip || (rect.bottom <= clip.rect.bottom + 1 && rect.right <= clip.rect.right + 1);
    const pre = new Map();
    let out = '', truncated = false;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeType === 1 && hiddenElement(n) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    let n;
    while (!truncated && (n = walker.nextNode())) {
      if (n.nodeType === 1) { if (n.tagName === 'BR') out += '\n'; continue; }
      let t = n.nodeValue;
      if (!t) continue;
      const parent = n.parentElement;
      if (!pre.has(parent)) pre.set(parent, /^pre|break-spaces/.test(getComputedStyle(parent).whiteSpace));
      if (!pre.get(parent)) t = t.replace(/\s+/g, ' ');
      if (clip) {
        range.selectNodeContents(n);
        if (!fits(range.getBoundingClientRect())) {
          // Binary search for the last character that is still visible.
          let lo = 0, hi = n.length;
          while (lo < hi) {
            const mid = (lo + hi + 1) >> 1;
            range.setStart(n, 0); range.setEnd(n, mid);
            if (fits(range.getBoundingClientRect())) lo = mid; else hi = mid - 1;
          }
          t = n.nodeValue.slice(0, lo).replace(/\s+\S*$/, ''); // no half words
          if (!pre.get(parent)) t = t.replace(/\s+/g, ' ');
          truncated = true;
        }
      }
      out += t;
    }
    out = out.trim();
    if (truncated) out = out.replace(/[\s.,;:…]*$/, '') + '…';
    return { text: out, clip: truncated ? clip.box : null };
  }

  // ---- Is this reading text, or app UI? ---------------------------------------
  // Inside an article (blog post, news story, a post marked role=article) we are
  // generous. Everywhere else a block must read like prose: real sentences, not
  // card titles, job titles, "12 mutual connections" or section headings.

  const ARTICLE = 'article,[role=article],[itemprop=articleBody],[itemprop=reviewBody]';
  const ARTICLE_PAGE = !!document.querySelector('meta[property="og:type"][content="article"]');

  function isReadingText(el, flat, head) {
    const inArticle = ARTICLE_PAGE || !!el.closest(ARTICLE);
    if (head) return inArticle && /\p{L}/u.test(flat);
    const words = flat.split(' ').filter((w) => /\p{L}/u.test(w)).length;
    // "Founder @ X | B.Sc. Robotics · Berlin": a list of fields, not a sentence.
    const fields = (flat.match(/\s[|·•]\s/g) || []).length;
    if (fields && words < 25) return false;
    if (inArticle) return el.tagName === 'DIV' ? flat.length >= 30 && words >= 5 : flat.length >= 25 && words >= 4;
    // A sentence ends after a real word ("wurden.", "today!"), not an abbreviation ("B.Sc.").
    const sentence = /\p{Ll}{3}[.!?…]["”’)]?(\s|$)/u.test(flat);
    return (words >= 8 && sentence) || words >= 20;
  }

  // Read phase: text and layout values for every queued element at once.
  function measure(el) {
    if (!el.isConnected || el.dataset.cs) return null;
    const { text: raw, clip } = visibleText(el);
    if (!/\p{L}/u.test(raw)) { seen.delete(el); return null; }
    // Whether this is a real text block depends on its full text; what gets formatted is only the visible part.
    const flat = (clip ? el.textContent : raw).replace(/\s+/g, ' ').trim();
    const tag = el.tagName;
    const head = /^H\d$/.test(tag);
    const user = !!PROFILE || el.matches(SITE_TEXT) || (tag === 'DIV' && el.matches(USER_TEXT));
    const ok = user ? /\p{L}/u.test(flat) : isReadingText(el, flat, head);
    if (!ok) { seen.delete(el); return null; } // may grow later
    const paras = raw.split(/\n\s*\n/)
      .map((p) => p.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean))
      .filter((p) => p.length);
    const cs = getComputedStyle(el);
    const size = Math.max(12, Math.min(18, Math.round(parseFloat(cs.fontSize) * 0.88)));
    const [r, g, b] = (cs.color.match(/[\d.]+/g) || [0, 0, 0]).map(Number);
    const dark = 0.2126 * r + 0.7152 * g + 0.0722 * b > 140; // light text means a dark page
    const width = Math.max(24, Math.min(76, Math.floor(((el.clientWidth || 640) - size * 4) / (size * 0.6))));
    if (clip) clipped.set(el, clip);
    return { el, paras, width, size, dark, clip };
  }

  let mode = 'off';
  const renderer = () => RENDERERS[mode];

  let flushQueued = false;
  function flush() {
    flushQueued = false;
    if (mode === 'off') return queue.clear();
    const jobs = [];
    for (const el of queue) { const j = measure(el); if (j) jobs.push(j); }
    queue.clear();
    for (const j of jobs) { renderer().render(j); j.el.dataset.cs = mode; } // write phase
  }

  // Work happens only when a block comes within ~1.5 screens of the viewport.
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { io.unobserve(e.target); queue.add(e.target); }
    if (queue.size && !flushQueued) { flushQueued = true; requestAnimationFrame(flush); }
  }, { rootMargin: '1200px 0px' });

  // Only new and changed parts of the page are looked at (infinite scroll, SPAs).
  const roots = new Set(), dirty = new Set();
  let idleQueued = false;
  const idle = window.requestIdleCallback || ((f) => setTimeout(f, 50));

  function processChanges() {
    idleQueued = false;
    if (mode === 'off') return;
    for (const h of dirty) { unformat(h); clipped.delete(h); seen.delete(h); consider(h); }
    dirty.clear();
    for (const r of roots) discover(r);
    roots.clear();
  }

  // t is the clipping box or one of its 3 closest ancestors (where "see more" toggles usually live).
  const near = (t, box) => { for (let a = box, i = 0; a && i < 4; a = a.parentElement, i++) if (a === t) return true; return false; };

  const OURS = (n) => n.nodeType === 1 && (n.classList.contains('cs-panel') || n.classList.contains('cs-bio'));

  const mo = new MutationObserver((muts) => {
    for (const m of muts) {
      const t = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!t || t.closest('.cs-panel,.cs-bio')) continue;
      if (m.type === 'attributes' && (!clipped.size || (m.attributeName === 'style' && selfStyled.has(t)))) continue;
      const done = t.closest('[data-cs]');
      if (m.type === 'attributes') {
        // A clamp was lifted or changed ("see more"): re-read the visible text.
        for (const [h, box] of clipped) if (near(t, box) || (box.contains(t) && t.contains(h))) dirty.add(h);
        continue;
      }
      if (m.type === 'characterData') { if (done) dirty.add(done); continue; }
      for (const n of m.addedNodes) {
        if (OURS(n)) continue;
        if (done) dirty.add(done); // the site changed text we already formatted (e.g. "Show more")
        else if (n.nodeType === 1) roots.add(n);
        else if (n.nodeType === 3) roots.add(t);
      }
    }
    if ((roots.size || dirty.size) && !idleQueued) { idleQueued = true; idle(processChanges, { timeout: 300 }); }
  });

  function unformat(h) {
    const r = RENDERERS[h.dataset.cs];
    if (r) r.undo(h);
    delete h.dataset.cs;
  }

  function stop() {
    io.disconnect();
    mo.disconnect();
    queue.clear(); roots.clear(); dirty.clear();
    document.querySelectorAll('[data-cs]').forEach(unformat);
    for (const r of Object.values(RENDERERS)) r.reset();
    seen = new WeakSet();
    clipped = new Map();
  }

  function setMode(next) {
    if (!RENDERERS[next]) next = 'off';
    if (next === mode) return;
    if (mode !== 'off') stop();
    mode = next;
    if (mode === 'off') return;
    mo.observe(document.documentElement, {
      childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'aria-expanded'],
    });
    idle(() => mode !== 'off' && document.body && discover(document.body), { timeout: 200 });
  }

  chrome.storage.sync.get({ mode: 'code' }, (s) => setMode(s.mode));
  chrome.storage.onChanged.addListener((c) => { if (c.mode) setMode(c.mode.newValue); });
})();
