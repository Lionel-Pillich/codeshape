# codeshape

**Read the web in a shape your brain likes.** codeshape is a Chrome extension with two reading modes for the posts and articles you read. Menus, buttons, sidebars and ads stay exactly as they are.

![codeshape screenshot](screenshot.png)

## Modes

Pick a mode from the toolbar popup. Hover a mode there for a short explanation.

### codeshape

Prose in the shape of code:

- every sentence becomes a statement on its own line
- side clauses step in a level, like nested code
- connectors (*and, but, so, because, if*) are **purple**
- negations (*not, never, no, without, …n't*) are **pink**, so you never miss the one word that flips a sentence's meaning
- numbers are **orange**, quoted text is **green**, links, @mentions and #hashtags are **blue** (and still clickable), parentheticals are dimmed
- it blends into the page: no panel, the site's own text color and size, accent colors tuned for light and dark sites

Many people with ADHD find code far easier to scan than paragraphs. This gives prose the same shape.

### Bionic Reading

The first part of every word is bold, so your eyes get fixation points to land on and your brain fills in the rest. The page's own layout, fonts and links stay untouched. Research on reading speed is mixed, but many readers say it helps them stay focused.

### Off

Pages look the way their sites made them.

Works with English and German text.

## Install

From source (takes about 30 seconds):

1. Download this repo (green **Code** button → **Download ZIP**, then unzip) or `git clone` it.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the `codeshape` folder.

## Use

Click the toolbar icon and pick a mode. **Alt+Shift+C** cycles codeshape → Bionic Reading → off. The choice applies to every tab right away, and switching off restores every page exactly as it was.

## How it works

One detection engine finds the reading text on a page. Both modes are renderers built on top of it.

**What counts as reading text.** Paragraphs, list items, quotes and text blocks inside the page's content, including the posts on sites like X. Navigation, headers and footers of the site, sidebars, menus, dialogs, buttons, forms and promos are skipped. On X only the text of posts is touched. Known places where people write (X posts, LinkedIn posts, comments and messages, YouTube comments and video descriptions) are always formatted, however short. Outside an article, a block has to read like prose (real sentences), so recommendation cards, job titles, "12 mutual connections" and app section headings stay as they are.

**Only what you can see.** Text cut off by the site (line clamps, "…see more" previews) is formatted only up to where it is visible, ending in "…". When you expand it, it updates. Text that exists only for screen readers is ignored.

**Fast on long feeds.** Finding text only looks at tags and attributes. The real work happens when a block scrolls within about 1.5 screens of view, and only newly added parts of the page are checked, so infinite scroll costs almost nothing.

## Privacy

codeshape runs entirely in your browser. It collects nothing, sends nothing and makes no network requests. The only thing it stores is your chosen mode (Chrome sync storage).

## Known limitations

- In codeshape mode, only links that show as URLs, @mentions or #hashtags stay clickable. Other linked words are plain text until you switch modes. Bionic Reading keeps every link.
- Text inside images can't be formatted.
- On some heavy web apps the page may re-render over the formatting.

## Development

`test/` has local test pages (an X-like feed with 500 posts, a LinkedIn-like page with clamped previews, and a popup preview). Serve the folder with `python3 -m http.server` and open them.

## License

MIT
