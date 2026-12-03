# Chrome Web Store listing for codeshape

Upload `store/codeshape.zip` at https://chrome.google.com/webstore/devconsole

## Store listing tab

**Name:** codeshape

**Summary (max 132 chars):**
Read the web like code: every sentence on its own line, clauses indented, and words like "not" and "never" highlighted.

**Category:** Productivity (alternative: Accessibility)

**Language:** English

**Description:**
codeshape reformats the prose on any web page into a code-editor layout, so you can scan it the way you scan code.

• Every sentence becomes a statement on its own line
• Clauses step in one level, like nested code
• Connectors (and, but, so, because, if) are purple
• Negations (not, never, no, without) are pink, so you never miss the one word that flips a sentence's meaning
• Numbers are orange, quoted text is green, parentheticals are dimmed
• Headings become "# Heading"
• Blends into every site: keeps the page's own background, text color and size, with accent colors tuned for light and dark mode
• Works with English and German

Toggle it anywhere with the toolbar icon or Alt+Shift+C. Turning it off restores the page exactly as it was.

Private by design: codeshape runs entirely in your browser, collects no data and makes no network requests.

Open source: https://github.com/Lionel-Pillich/codeshape

**Screenshot:** store/screenshot-1280x800.png
**Icon:** icons/128.png

## Privacy practices tab

**Single purpose:**
Reformat the text on web pages into a code-like layout (one statement per line, indented clauses, syntax colors) to make it easier to scan.

**Permission justification: storage**
Stores the user's on/off setting so it applies across tabs and browser restarts.

**Permission justification: host permissions (content script on all URLs)**
The extension's single purpose is to reformat text on whatever page the user reads, so its content script must run on all sites. It only reads and restyles visible text locally; nothing is collected or transmitted.

**Remote code:** No, I am not using remote code.

**Data usage:** Check none of the data types. Certify all three disclosures (no selling, no unrelated use, no creditworthiness use).

**Privacy policy URL:** https://github.com/Lionel-Pillich/codeshape#privacy
