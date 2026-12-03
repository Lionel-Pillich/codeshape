# codeshape

**Read the web like code.** codeshape is a Chrome extension that reformats the prose on any web page into a code-editor layout:

- every sentence becomes a statement on its own line
- clauses step in a level, like nested code
- connectors (*and, but, so, because, if*) are **purple**
- negations (*not, never, no, without, …n't*) are **pink**, so you never miss the one word that flips a sentence's meaning
- numbers are **orange**, quoted text is **green**, parentheticals are dim italics
- headings become `# Heading`
- it blends into the page: no panel or background, it keeps the site's own text color and size, and the accent colors adapt to light and dark sites

![codeshape screenshot](screenshot.png)

Works with English and German text.

## Install

From source (takes about 30 seconds):

1. Download this repo (green **Code** button → **Download ZIP**, then unzip) or `git clone` it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `codeshape` folder.

## Use

codeshape is on by default on every site. Click the toolbar icon or press **Alt+Shift+C** to toggle it everywhere. Turning it off restores every page exactly as it was.

## How it works

A content script finds text blocks (`p`, `li`, headings, `blockquote`, captions), splits them into sentences and clauses with a few simple rules, and renders a code panel in place of the original text. The original DOM is hidden, not removed. Content that loads later (infinite scroll, single-page apps) gets formatted too.

Skipped: editable areas, code blocks, navigation, form fields and very short snippets.

## Privacy

codeshape runs entirely in your browser. It collects nothing, sends nothing and makes no network requests. The only thing it stores is your on/off setting (Chrome sync storage).

## Known limitations

- Links inside a formatted paragraph can't be clicked while codeshape is on. Toggle it off to click them.
- On some heavy web apps the page may re-render over the formatting.

## License

MIT
