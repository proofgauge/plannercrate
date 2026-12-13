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

Only the public website and free version: `index.html` (one self-contained file with the fonts built in), this README, the license and a screenshot. The paid editions are not published here.

## How this was built (Grok Bot scope)

PlannerCrate was built with **Grok Bot**, xAI's AI assistant: it wrote the code, the automated tests, the PDF and link checks, the headless-browser tests and this README. The owner (a person) decided what to build and approved each step before publishing. The tool itself uses no AI at run time.

## Fonts

DM Serif Display and Poppins are licensed under the SIL Open Font License 1.1 (full text inside the app, under "Font licenses").

## Disclaimer

PlannerCrate is provided “as is”, without warranty of any kind. Nothing here is absolute: technology and the rules of platforms and apps such as Etsy, Gumroad, Goodnotes, Notability, Samsung Notes, reMarkable and other tablets can change at any time, and PDF viewers differ in how they handle links, so nothing is guaranteed to be accepted or to work the same way everywhere. Listing approval, marketplace review and sales are not guaranteed. The author accepts no liability for any loss, damage or claims arising from the use of this tool or the files it creates, including leaked license files, download links or API keys.
