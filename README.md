# Read, Then Play

A browser extension that makes you read before you play. Open a daily game and it asks you
to read one short tech article and sum it up in one line. Then the game unlocks.

It is free to run: no server, no account, no API key.

<img width="2560" height="2802" alt="image" src="https://github.com/user-attachments/assets/3cada064-e83a-40c3-90fd-cffec3044366" />


## Features

- **4 chances a day:** Wordle, Krillion, Jinxed and a wildcard for one other game.
- **Job-focused reading:** interview prep, your tech stack, AI agents and tech news.
- **No repeats:** remembers the last 1,500 articles it has shown.
- **Catches other games too:** known sites, searches, page detection and a right-click option.
- **"No More Games For You !!":** what you see when your chances are used up.

<img width="2560" height="1800" alt="image" src="https://github.com/user-attachments/assets/26583581-e130-4a82-bf24-de9ac2bc8a00" />


## Make it work

You need **Google Chrome** or **Microsoft Edge** on a computer. There is nothing to build or
install first.

### 1. Get the files

On this GitHub page, click **Code → Download ZIP**, then unzip it. Or clone it with
`git clone` using the address under the **Code** button.

Keep the folder somewhere permanent. The browser runs the extension from it.

### 2. Load the extension

1. Type `chrome://extensions` in the address bar (Edge: `edge://extensions`).
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Choose the folder that directly contains `manifest.json`.

The browser will warn that the extension can "read and change your data on all websites".
The game detector needs that. It runs inside your browser and sends nothing anywhere.

### 3. Pin it

Click the puzzle-piece icon in the toolbar and pin **Read, Then Play**. Its icon opens the
day's reading at any time.

Reload any game tabs that were already open.

### 4. Try it

1. Open `https://krillion.io/`. You land on the reading page.
2. Click **Read it** on one article.
3. Come back and click **I read**.
4. Write at least 8 words about what you understood.
5. Click **Unlock Krillion**.

The game opens and stays open for 30 minutes.

## The rules

| Rule | Value |
|---|---|
| Games you can unlock per day | 4 |
| Time an unlocked game stays open | 30 minutes |
| Shortest accepted takeaway | 8 words |
| "Not for me" article swaps per day | 3 |
| "This isn't a game" corrections per day | 2 |
| Reset | Midnight, your local time |

If no articles load, you can open your game anyway.

## Make it yours

After any edit, press the reload arrow on the extensions page.

| To change | Edit |
|---|---|
| Your three fixed games, and the list of other games | `games.js` |
| Chances, play time, word minimum, swaps | `settings.js` |
| Topics, weekday rotation, keywords, sources | `settings.js` |

A source on a new website must also be added to `host_permissions` in `manifest.json`.

## How it works

### Catching games

1. **Known sites:** a list in `games.js`.
2. **Searches:** searching a listed game by name on Google, Bing or DuckDuckGo.
3. **Page detector:** `detect.js` judges a page by its title, description and layout.
4. **By hand:** right-click a page and choose **This site is a game: lock it**.

No method catches every game.

### Choosing articles

1. Fetch today's subjects from DEV, GitHub Blog, Cloudflare Blog, ByteByteGo, freeCodeCamp,
   MIT Technology Review and Simon Willison's blog.
2. Keep articles that mention the subject's keywords in the title or tags.
3. Keep 5–10 minute reads you have not been shown before.
4. Score each on relevance, freshness, quality and length.
5. Prefer the last 14 days, then 90, then up to a year (marked **From the archive**, with
   reads of 4–12 minutes allowed).

Some posts from these sources may be behind a paywall.

### Project files

| File | What it does |
|---|---|
| `manifest.json` | Extension settings and permissions |
| `background.js` | Watches page visits and locks games |
| `gate.js` | Decides whether a game is open, needs a read, or is closed |
| `detect.js` | Spots games that are not on the list |
| `picker.js` | Fetches, filters and ranks articles |
| `reader.html`, `reader.js`, `reader.css` | The reading page and locked screen |
| `store.js` | Saves progress in the browser |
| `games.js`, `settings.js` | Everything you can change |

## Privacy

Stored in your browser only: today's progress, links of articles already shown, sites
detected as games, your streak and a short log for troubleshooting. Your one-line takeaways
are not saved.

To fetch articles, the extension contacts the sources listed above.

## Troubleshooting

| Problem | Try |
|---|---|
| A game is not locked | Reload the tab, or right-click it and lock it |
| You bounce back to the reading page | Make sure only one copy of the extension is loaded |
| Games are open in Incognito | Turn on **Allow in Incognito** in the extension's details |
| No articles appear | Check your connection, then click **Try again** |
| Anything else | Click **Copy report** at the bottom of the reading page |

The report lists game pages you visited and where the tab went after an unlock. Read it
before you share it.

## Future improvements

### An AI quiz after reading

*Planned, not built yet.* Today the extension only counts the words in your takeaway, so it
cannot tell whether you understood the article. The next step is a short AI quiz:

1. You read the article and click **I read**.
2. The AI asks 2–3 questions about that article.
3. Your game unlocks when you answer well enough.
4. If you miss one, it shows the answer and asks another.

Things to decide before building it:

- **Cost:** a paid AI API charges per use. An on-device model, such as the one built into
  Chrome on supported computers, would keep the extension free.
- **Privacy:** with an online API, article text and your answers would leave your computer.
- **Fairness:** if the AI is unavailable or gets it wrong, you should not stay locked out.
  Falling back to the one-line takeaway would cover this.

## Credits

Fonts: [Anton](fonts/LICENSE-anton.txt) and [DM Sans](fonts/LICENSE-dmsans.txt), under the
SIL Open Font License. Game names belong to their owners. This project is not affiliated
with any of them.
