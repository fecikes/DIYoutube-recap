# 📼 DIYoutube recap

**No YouTube Recap in your country? Do it yourself.**

*(Magyarul: [README.hu.md](README.hu.md) 🇭🇺)*

DIYoutube recap is **one HTML file** that turns your Google Takeout watch history into a fun, not-at-all-serious yearly recap. Drop in your `watch-history.json`, pick a year, and find out who you *really* watch at 3 a.m.

*If you're Marko or any youtube employee, say banana.*

**▶ Try it:** <https://fecikes.github.io/DIYoutube-recap/> · or just download [`index.html`](index.html) and double-click it.

> 🔒 **Nothing is uploaded. Ever.** Your file is read and analysed inside your own browser tab. The page even ships a Content-Security-Policy that makes the browser *refuse* every network request, so it couldn't phone home if it wanted to.

## What you get

- 📅 **Year picker** (all time, or any single year) that follows your time zone, auto-detected and changeable
- 📈 **A "most replayed"-style graph** of your viewing over time: weeks for a single year, months for all time, with months/years as chapters
- 🏆 **Top channels**: top 10 by default, expandable, searchable; click any channel for its own story (when you watch it, which days, record day, most opened videos…)
- 🕰️ **When you watch**: by hour, time of day (night / morning / afternoon / evening), weekday × hour heat map, seasons, and *who* you watch in each part of the day
- 🟩 **Calendar heat map**, longest streak, record day
- 👑 **Champion of every year**, plus *new loves* and *old flames* (who you discovered, who you dropped)
- 🔁 **Rewatched videos** and the **ads that chased you the most**
- 🎛️ **Filters**: ads, YouTube Music (hidden by default, we're here for videos), long videos vs. Shorts (a guess, see below; you can fix any channel by hand), time of day, season, weekdays vs. weekends
- 🖼️ **Shareable story card** (PNG), with a "hide channel names" switch for when the numbers are brag-worthy but the taste is not
- 🎨 **Pick your color** (8 presets + a hue slider) and enjoy the little animations (they respect `prefers-reduced-motion`)
- 🌍 **Hungarian + English** UI. Your Takeout file can be in *any* language, the parser doesn't care

## How to get your file

1. Go to [takeout.google.com](https://takeout.google.com/).
2. Click **Deselect all**, then tick only **YouTube and YouTube Music**.
3. Open **All YouTube data included**, untick everything and tick only **history**.
4. Under **Multiple formats**, set **History** to **JSON** (the default is HTML, which won't work here).
5. Export, download the `.zip`, unzip it and find the watch history file (`watch-history.json`; the name may be translated into your language). Drop that file onto the page.

No file handy? Hit **Try it with fake data** on the start page.

## Honest limits

- **No watch time.** Takeout says *that* you opened a video, not *for how long*. Every "how much" in this tool really means "how many times".
- **Shorts aren't marked** in the export. The Shorts filter is a guess built from layers: `#shorts` in the title or a `/shorts/` link (sure things); a next open within 60 seconds, or a chain of opens at most 2 minutes apart (you were scrolling); and finally the channel as a whole (a channel with ≥ 12 opens where at least half look like Shorts counts as a Shorts channel, one with ≤ 15 % as long-form, anything in between is judged video by video). Treat it as a vibe, not a fact. In a channel's info window you can set *Auto / Shorts / Long videos* by hand.
- **History only goes back as far as your Google account kept it.** Paused or deleted history is simply gone.
- Removed videos and community posts are ignored; YouTube Music and ads are hidden unless you switch them on.
- **Lightly field-tested.** The parser was built around one small real Hungarian export plus generated Hungarian and English data. It detects the `Watched …` wrapper text statistically instead of using word lists, so other languages *should* work, but a big real-world file may still hold surprises. If something looks off, open an issue (and **don't** attach your history).

## Privacy, for the suspicious (good!)

- It's a single static file: no server, no analytics, no cookies, no external fonts, scripts or images.
- The `Content-Security-Policy` at the top of `index.html` sets `connect-src 'none'`, so the browser itself blocks `fetch`, XHR, WebSockets and friends.
- Your file is read with the browser's File API and parsed in a Web Worker created from an in-memory blob (it falls back to the main thread when workers aren't available).
- Everything drawn on the page is built with `textContent`, never `innerHTML`, so a weird video title can't inject anything.
- Only your language, your color, and any Shorts/long override you set on a channel (just the channel's ID) are remembered, in `localStorage`. Never your history.
- Don't believe us? Open DevTools → Network, drop a file, and watch nothing happen. Or read the file: it's one page of plain JavaScript.

The included `.gitignore` keeps your own `watch-history*.json` out of git if you fork the repo and play with it. Please keep it that way.

## Run it or host it

- **Locally:** open `index.html` in any modern browser. That's it. (Works from `file://`.)
- **GitHub Pages:** *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`*. Hosting it is safe: the page receives no data, your file stays on the visitor's device.

## How it works (the short version)

- **Parsing:** finds the localized `Watched …` prefix/suffix by looking for the longest text shared by ≥ 80 % of the titles. Ads are entries with a `details` block; YouTube Music is recognised by header/URL/products; channels are identified by URL, not by name.
- **Time:** local day/hour/weekday/month/year are computed from UTC timestamps with `Intl`, including daylight-saving changes and odd offsets like +05:45.
- **Analysis:** one pass over a typed-array dataset. Hundreds of thousands of entries are fine: on my test machine a 340 k-entry, 113 MB file reached the dashboard in about two seconds (that includes the loading animation), and filters or the year picker re-compute in a fraction of a second.
- **Charts:** hand-made HTML/SVG. The four time-of-day colors passed a color-vision-deficiency check, and the graphs have a table view, so color is never the only way to read them. Everything else uses a single accent hue.
- **Code map:** the script at the bottom of `index.html` is organised in numbered sections: 1 config & state, 2 helpers, 3 i18n, 4 parser, 5 time & analysis, 6 demo data, 7 UI core, 8 UI sections, 9 channel modal, share card & init.

## Tests

The parser and the analysis code are DOM-free and tested with plain Node (no dependencies):

```bash
node tests/engine.test.js
```

It extracts the script from `index.html` and runs it without a browser, so it tests exactly what ships. It covers parsing (a tiny invented export, the Hungarian and English demo data, a suffix-style language with a BOM, error cases), time-zone maths against `Intl` for eight zones, filters, aggregates, and a ~260 k-entry performance run. All test data is invented.

## Ideas / contributing

Pull requests and silly ideas welcome: more languages for the UI (add a block to `I18N`), better Shorts detection, a "year in months" view, more roast lines. Keep it a single file with no dependencies; that's the whole charm.

## License

[MIT](LICENSE). Not affiliated with, endorsed by, or in any way related to YouTube or Google. We just also wanted a recap.
