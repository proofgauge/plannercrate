# PlannerCrate

**Make beautiful, fully hyperlinked digital planners for GoodNotes, Notability and Etsy, offline. Pay once, make planners every year.**

**Try it free:** https://proofgauge.github.io/plannercrate/

![PlannerCrate landing page and free generator](docs/screenshot.png)

PlannerCrate makes **digital planners**: PDF planners where every tab, month, week and day is a tappable link, like a website. It is one web page that runs entirely in your browser: no install, no account, no tracking, and nothing is uploaded.

**Who it is for:** anyone who wants a good-looking planner for their own tablet, and Etsy or digital-product sellers who want sellable planner files and listing images in minutes. You do not need any technical or design knowledge.

## Start in 3 steps

1. **Open** https://proofgauge.github.io/plannercrate/ (or download `index.html` from this page and double-click it; it works without internet).
2. **Pick a style.** The live preview shows the planner, and you can tap the tabs and dates in it. A green badge shows how many links were checked and that none are broken.
3. **Download** the PDF and import it into GoodNotes, Notability or another note app. The free version saves a January 2027 sample with real working links and no watermark.

## Why sellers choose it

- **Every link is checked.** Before you download, PlannerCrate reads the finished PDF and checks that every link goes to a real page, is big enough to tap (at least 40 pt, about a fingertip) and does not overlap another link.
- **Looks like a product.** Editorial fonts (DM Serif Display and Poppins, embedded in the PDF) and five calm colour palettes.
- **100% offline.** Checked with [offline-proof](https://github.com/proofgauge/offline-proof): 0 network requests while building and downloading a planner.
- **One-time price.** No subscription, and no extra charge when you make next year's planner.

## Editions

| | Free | Standard **$29** one-time | Studio **$49** one-time |
|---|---|---|---|
| Hyperlinked PDF export | January 2027 sample, no watermark | Full planners, any year, academic or undated | Same as Standard |
| Palettes | 2 | 5 | 5 |
| Device sizes | iPad landscape | iPad landscape and portrait, Galaxy Tab, reMarkable 2, US Letter, A4 | Same as Standard |
| Niche packs | Classic | Classic, Finance and Budget, Wellness and Habit | All 7, plus ADHD, Student, Teacher, Fitness and Meal |
| Link audit report | — | ✓ | ✓ |
| Etsy listing images (2000 × 1500) | — | — | ✓ |
| Catalog batch ZIP and personalised covers | — | — | ✓ |
| Plain-English commercial license | — | ✓ | ✓ |

Standard and Studio are sold on the [PlannerCrate website](https://proofgauge.github.io/plannercrate/#pricing) as a ZIP download (the app as one HTML file, a quick-start guide and the commercial license). No subscription.

## Words you will see

- **Hyperlinked planner**: a PDF where tapping a month tab, a day or a button jumps to that page.
- **Link audit**: the check that every link in the finished PDF works and is easy to tap.
- **Undated**: no dates printed, so the buyer can start in any month of any year.
- **Mockup**: a listing image that shows the planner on a tablet, for Etsy photos.
- **Beginner / Pro**: Beginner shows presets only; Pro shows every setting.

## What is in this repository

The public website and free version live in `index.html`, one self-contained file with the fonts built in. This repository includes the README, license, screenshot and development tests. The paid editions are not published here.

## Weekly planning and navigation

Choose **Pro** in the free app to see the settings. Clear **Daily pages** to
open a date's week instead of a separate daily page. The January 2027 sample
keeps the same date range. With six notes pages, a Monday start produces 21
pages for weekly planning or 52 with daily pages. Sunday adds a sixth week.
Changing the title or palette keeps your place in the preview. If you turn off
daily pages while viewing a date, you move to its week. Use Tab and Enter to
follow preview links from a keyboard.

The app waits for the latest edit to finish before enabling download.
Each PDF link uses one direct internal destination. The audit compares
destinations and counts with the preview's page plan, checks tap areas, and
follows links from the cover. An isolated pair of pages can each have an
incoming link while neither is reachable from the cover. Earlier versions
reported a four-page example with two such pairs as **4/4 links verified**.
The check now flags pages 3 and 4 and blocks the download.

Use **Find date** to open an existing day or its week. The field accepts
the dates in the current planner. For example, January 31 in the 2027 sample
falls in Week 5 with Monday starts and Week 6 with Sunday starts. Changing
the first weekday keeps that date selected. The date field is part of the
browser preview. PDF readers use the links in the planner.

### Checking a cover title

The cover and its repeated uppercase header use different embedded fonts.
The app now checks both before enabling download. A composed accent and
its decomposed equivalent print alike. Previously, typing `Cafe` followed
by a combining acute accent could print `Cafe?` even after every link passed.
If a character cannot be printed, the app identifies it and pauses export
until the title is edited. The PDF uses WinAnsi and cannot represent every
writing system. Long titles wrap to two lines. A running header can be
shortened to leave space for navigation.

### Saving and recovering a draft

PlannerCrate keeps one draft per edition in this browser's local storage.
It saves planner settings, the selected preset and the interface mode.
Typing saves the text immediately, including a title that still needs
correction. The preview waits 350 ms after a text edit. Download stays
disabled until the updated PDF passes its checks. Extra spaces and combining
accents are normalized for print while the draft keeps the typed title.

To try this in the free sample, choose **Pro**, type `Study 日本` as the cover
title, change the palette and reload. Previously both changes could disappear.
With storage available, both return. If you switched to Beginner, choose
**Edit cover title** to return to the field. Enter `Study Plan` and wait for
the link audit before downloading. Choosing a preset resets the settings and
clears a custom title.

Check the draft status before leaving. If saving fails, keep the tab open,
copy important changes and use **Retry save** when storage is available.
A damaged draft or a change detected from another tab requires an explicit
**Replace stored draft** before overwriting it. There is no version history
or synchronization between devices. Use one tab at a time. Private browsing,
clearing site data or moving a local HTML file can make the draft unavailable.

## Running the offline checks

- Run `node --test tests/drafts.test.cjs` with Node.js 20 or later. It runs
  the embedded app with simulated controls, storage failures and a controlled
  clock. The generated PDF and the link audit use the built-in implementations.
- Run `node --test tests/navigation.test.cjs` with Node.js 20 or later.
  The suite uses synthetic pages to check navigation, overlaps, missing links,
  bookmarks and calendar boundaries.
- Run `python tests/offline-navigation.py` with Python Playwright, Chromium
  and pypdf installed. Set `CHROMIUM` to the executable path if needed.
  The test opens the free app in memory with networking disabled. It checks
  keyboard navigation, edits and all four January sample combinations. An
  independent PDF reader checks every link and bookmark and compares all
  31 monthly date destinations against Python's calendar.

- Run `python tests/offline-cover.py` with the same browser dependencies.
  This compares the PDF and preview for an accented title and a wide
  40-character title, rejects unsupported text, and exercises weekly
  and daily date jumps with both calendar starts. It also reloads the page twice
  in a disposable context to check draft recovery. Playwright serves the
  HTML from memory on an isolated test origin and blocks other requests.

The built-in checker reads the PDF structure emitted by PlannerCrate.
Import behavior and gesture handling depend on the destination app.

## How this was built (Grok Bot scope)

PlannerCrate was built with **Grok Bot**, xAI's AI assistant: it wrote the code, the automated tests, the PDF and link checks, the headless-browser tests and this README. The owner (a person) decided what to build and approved each step before publishing. The tool itself uses no AI at run time.

## Fonts

DM Serif Display and Poppins are licensed under the SIL Open Font License 1.1 (full text inside the app, under "Font licenses").

## Disclaimer

PlannerCrate is provided “as is”, without warranty of any kind. Nothing here is absolute: technology and the rules of platforms and apps such as Etsy, Gumroad, Goodnotes, Notability, Samsung Notes, reMarkable and other tablets can change at any time, and PDF viewers differ in how they handle links, so nothing is guaranteed to be accepted or to work the same way everywhere. Listing approval, marketplace review and sales are not guaranteed. The author accepts no liability for any loss, damage or claims arising from the use of this tool or the files it creates, including leaked license files, download links or API keys.
