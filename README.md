# CyberJudah for Telegram

The [CyberJudah](https://cyberjudah.io) library as a Telegram Mini App: the King James Bible
with the Apocrypha, the Sabbath classes, 15 Minutes w/ The Captains, Our Hidden History, the
handbook of law, the precepts and the case studies, in an app built on Telegram's Mini App
platform end to end, with its own bot.

```
app/      the Mini App: React, Vite, TypeScript          (npm run dev)
bot/      the bot and the API: a Cloudflare Worker      (serves app/dist too)
shared/   the deep-link codec both sides use, and the app/bot contract
```

The library itself comes from the cyberjudah repository's data set at
`data.cyberjudah.io` (contract: `engine/README.md` there). This repository holds only the
app and its bot; the text and the notes live where they are written.

## What the app does

**Search first.** Home opens on the search of the teachings: a field that rotates prompts
("What was taught on the Passover?", "Who was Melchizedek?") and, from the second letter,
lists what matches, grouped teaching first (Sabbath classes, the Captains, Our Hidden
History, study notes, then the law, precepts, cases and encyclopedia) with the words lit.
Enter opens the full results, the classes first and scripture folded behind "Show the
verses that say this"; a reference like `Matthew 15:24` opens the chapter. Under the search:
where you left off (the class you were watching, the chapter you were reading), this
week's class, and the feed of everything taught with the topics as filters. A class page
shows the books it teaches from, jumps to the section a search hit named, and offers the
next and previous class.

**The recordings, as the site searches them.** The Search screen's "Recordings" mode is the
site's `/teachings` page: the spoken passages of every recording (about 8,500: the Sabbath
classes, the Captains, Our Hidden History) searched for words together, or a quoted phrase
exactly, with the matches lit, twenty a page, filtered by collection. The Worker reads the
site's own D1 database (`cyberjudah`, its `teaching_passages` and `teaching_refs` tables,
built by the cyberjudah repository's corpus indexer), so the app and the site answer alike
and nothing is loaded twice. A hit opens the class notes at that moment when the class is
written up, or the recording page with the captions around the moment (read from the
transcript file in the repository) and a "Watch from" button into the video.

**Ask CyberJudah.** A conversation with the library: each answer is written from the closest
passages of the classes, the notes, the law and the Scripture (the twenty nearest in meaning
and the best keyword matches, reranked), streamed in as the model writes it, every claim
from the library cited and every citation a tap into its source; follow-ups continue the
thread. It explains and reasons from the Scripture within the assembly's doctrine as the
library teaches it, marks what is its own explanation, and never brings in other churches'
doctrines or contradicts the classes. The
passages are embedded with Workers AI (bge-m3) into a Vectorize index by
`bot/scripts/embed.mjs`, nightly and on demand from the deploy workflow ("Also embed");
`/api/ask` retrieves the closest ones and reranks them (bge-reranker-base). With Claude (an
`ANTHROPIC_API_KEY` secret; `CLAUDE_MODEL` in wrangler.jsonc, `claude-sonnet-5` by default,
the cheaper one, and `claude-opus-5` the strongest), the model then researches on its own before it writes
(`bot/src/agent.ts`): it searches the library again in its own words and reads the verses it
will quote (tools `search_library` and `read_scripture`, up to five rounds), and the app shows
each step as it happens. Without the key, Llama 3.3 70B on Workers AI answers from the best
eight in one pass, a hundred questions a day per person. Every finished exchange is saved to
the person (`bot/src/chats.ts`) and listed under Your chats.

**Paying for Ask.** Pay as you go, like an AI API, at cost: CyberJudah makes no profit. Each
reader has a balance in dollars ("$4.82 left"), and each answer shows what it cost ("$0.05",
"<$0.01"): every model call at that model's own price, with Cloudflare's Unified Billing fee
where it applies, and the library searches at Cloudflare's rates (`shared/credits.mjs`,
`bot/src/spend.ts`, `bot/src/credits.ts`). Before an answer the most it may cost is held from
the balance and the rest is released when it is done; failed, refused and empty answers cost
nothing. The free model (`ASK_FREE_MODEL`) is free for everyone; there is no plan and no free
daily allowance for paid models, and with too little balance Ask offers the free model and a
top-up. Top-ups of $1, $5 and $20 are sold in Telegram Stars (`bot/src/billing.ts`): a top-up
costs `ceil(dollars / ASK_USD_PER_STAR)` Stars and adds exactly what those Stars pay out.
Admins (`ADMIN_IDS`) are not charged; `/api/admin/usage` shows each day's cost and charges.

No top-up is sold from sunset on the evening before a Sabbath, feast day or New Moon (when the
day begins, "when the sun goes down") to full dark ("no blue in the sky": the sun 18° below the
horizon) at its end, in the reader's own
time zone (`shared/holy-days.mjs`; the zone's place comes from the tz database,
`shared/zone-coords.json`, built by `bot/scripts/zone-coords.mjs`). A balance already held can
be used. The feast days and New Moons are the IUIC calendar's, in `shared/holy-days.json`; the
weekly `holy-days` workflow (`bot/scripts/holy-days.mjs`) reads israelunite.org and proposes
any change as a pull request for the owner to approve. Readers can opt in to a Telegram
reminder at midday the day before, sent only if their balance is under $1.

Settings (`bot/wrangler.jsonc` vars, the same in both environments):

| Setting | Value | What it is |
| --- | --- | --- |
| `ASK_BILLING` | `"on"` | Paid models use the balance; off, a 100-a-day cap for everyone |
| `ASK_USD_PER_STAR` | `"0.012"` | A little under what one Star pays out after Telegram's share (about $0.013) |
| `ASK_MARGIN` | `"1"` | At cost: no profit |
| `ASK_TOPUPS_USD` | `"1,5,20"` | The top-ups on sale, in dollars |
| `ASK_UNIFIED_BILLING_FEE` | `"0.05"` | Cloudflare's fee on Unified Billing models |
| `ASK_CONFIRM_ABOVE_USD` | `"0.25"` | A request that may cost more asks first |
| `ASK_MAX_REQUEST_USD` | `"1.50"` | The most one request may cost |
| `ASK_FREE_MODEL` | `"@cf/google/gemma-4-26b-a4b-it"` | The free model |

The same index gives the Search screen its "By meaning" mode.

**Precepts lined up with the verse.** The library's engine reads the precepts a class
taught under each scripture it opened and puts them in the chapter's concordance JSON
(`precepts`, both ways: the verse opened learns its precepts, the precept's verse learns
where it was opened). In the Bible tab they show as tags under the verse beside the
reader's own relations, on the Relations screen under "Taught in class", and a long press
opens a Precepts tab: each precept with the teacher's line and the class, a tap away, plus
the precept topics of the reference work with all their scriptures.

**Editing a note from the app.** An admin (a Telegram user id listed in the `ADMIN_IDS`
repository secret) sees an edit button on a class note: the teacher, the title and
spelling fixes (every occurrence of a phrase) save as one commit to the cyberjudah
repository through GitHub's contents API, with the `CYBERJUDAH_TOKEN` repository secret
(a fine-grained token with contents write on that repository) that the deploy stores on
the Worker. The site and the app show the change once the library rebuilds. Settings
shows the account's Telegram id.

**Reading voices.** The Bible tab's Voice sheet lists Workers AI's Deepgram Aura voices
beside the device's own; a verse is generated once and kept in R2 (`cyberjudah-audio`), so
a chapter costs its first listener only.

**Drafts of unwritten classes.** The `draft-notes` workflow reads a class's captions in
parts, lists the Scripture opened (with the second it was read), the points made and the
announcements, then writes a note in the house format with the verses quoted from the KJV
text, and opens one pull request to the cyberjudah repository for review. It needs a
`CYBERJUDAH_TOKEN` repository secret (a fine-grained token with contents and pull-request
write on that repository); without it the drafts land as a workflow artifact.

**Telegram's own components.** Everything outside the Bible tab is built on
[TelegramUI](https://github.com/telegram-mini-apps-dev/TelegramUI), Telegram's React kit
for Mini Apps (its tab bar, cells and sections, segmented controls, chips, inputs, buttons,
placeholders and skeletons), themed to the site's palette and the reader's theme. The search
field and results follow two 21st.dev patterns: the rotating-placeholder input and the
grouped command palette.

**Read, as Bible Strong reads.** The Bible tab is a port of [Bible Strong](https://github.com/smontlouis/bible-strong)'s
Bible screen, behaviour for behaviour: its header (the book and chapter pill joined to the
version pill, the chevrons that jump to a verse, the ⋮ menu), its verse rendering (the
numbers, the 19 px text, the eight themes, the text size, line height, alignment and verse
mode settings), its gestures (tap to select, long press for the verse's resources, swipe for
the next chapter, a fast scroll that hides the header), its selected-verses sheet (the colour
bar with the five highlight colours and your own, then Annotate, Study and Share pages of
actions under a sliding tab bar), its focus mode for a shared passage ("Read whole chapter",
"Back to passage"), its book selector (list or grid, classical or alphabetical, with or
without verses), its footer (previous and next chapter, the audio pill and its card), and
its "Font and settings" sheet with every row. Its Lexicon, Compare and parallel features
need Strong's numbers and a second version, which this library does not carry, so those
are the only parts left out.

**Study.** Highlights in six colours (each editable: hex, name, and whether it washes the
background, colours the text or underlines), tags on highlights, notes and links attached to
verses as relations (they show under the verse as Bible Strong's tags, or as a count beside
the number), bookmarks on a verse or a chapter (eight, coloured, movable), study relations
between passages, notes, classes, laws, dictionary entries and links, and a resource sheet
per verse: Easton's dictionary for its words, the laws and precepts that cite it, its cross
references, and the classes that teach from it. Copy and share in Bible Strong's format, with
its share options; export a passage or a chapter with its notes.

**Plan.** The whole library in order at two, four or six chapters a day, with today's
chapters to tick off, a streak, and how far along you are. The app ticks a chapter as you
read it. A history of the last thirty chapters opened.

**Listen.** The chapter read aloud (the device's own voice), verse by verse, from any verse,
at 0.5× to 2×, on repeat if you like, from the footer's audio card.

**Offline.** Save a book to the device and read it without a connection.

**Yours, on every device.** Bookmarks, highlights, notes, reading progress, the plan, text
size, theme, recent searches and your location are kept in Telegram's cloud storage, so a
phone and a desktop show the same things. Dark, sepia or light; a book face or the system
face; three line spacings. A verse every morning from the bot, at the hour you choose.
Optionally lock the app behind your fingerprint or face.

## Every Mini App feature, and where it is used

| Feature | Min. version | Where |
|---|---|---|
| `ready`, `expand`, header / background / bottom-bar colours | 6.0 / 6.1 / 7.10 | boot: the app fills the screen in its own colours |
| `BackButton` | 6.1 | walks the app's history; Close on a tab root |
| `MainButton`, `SecondaryButton` | 6.1 / 7.10 | every screen's action: next chapter, Share, Watch, Use my location |
| `SettingsButton` | 6.10 | the ··· menu opens Settings |
| `HapticFeedback` | 6.1 | taps, selections, success and warnings |
| `showPopup`, `showAlert`, `showConfirm` | 6.2 | confirmations (the verse menu is the app's own sheet: Telegram's popups take three buttons) |
| `showScanQrPopup` | 6.4 | Search: scan a link on a flyer |
| `readTextFromClipboard` | 6.4 | Search: paste a link or a reference |
| `switchInlineQuery` | 6.7 | a verse into any chat via `@bot` |
| `CloudStorage` | 6.9 | bookmarks, highlights, progress, preferences, location |
| `requestWriteAccess` | 6.9 | the daily verse subscription |
| `requestContact` | 6.9 | available (not required by any feature) |
| `enableClosingConfirmation` | 6.2 | while reading a long note |
| `BiometricManager` | 7.2 | lock the app |
| `disableVerticalSwipes` | 7.7 | a downward swipe scrolls instead of closing |
| `shareToStory` | 7.8 | a verse to a story, with a link back |
| `openInvoice` (Telegram Stars) | 6.1 | Support CyberJudah |
| `requestFullscreen`, `lockOrientation` | 8.0 | Settings: full-screen reading, lock portrait |
| `addToHomeScreen`, `checkHomeScreenStatus` | 8.0 | More: Add to Home Screen |
| `LocationManager` | 8.0 | Sabbath: sunset where you are |
| `shareMessage` + `savePreparedInlineMessage` | 8.0 | Share: a rich card with an Open button |
| `downloadFile` | 8.0 | More: the vault as a file |
| `safeAreaInset`, `contentSafeAreaInset`, `activated` / `deactivated` | 8.0 | layout under Telegram's chrome; refresh on return |
| `DeviceStorage`, `SecureStorage` | 9.0 | the local cache; the lock preference |
| `hideKeyboard` | 9.1 | after a search |
| `Accelerometer`, `Gyroscope`, `DeviceOrientation`, `setEmojiStatus`, `sendData` | 8.0 | typed and available in `app/src/tg/`; not used by a screen |
| Bot: `/start` deep links, inline mode, `web_app` buttons, prepared messages, Stars payments, daily push | | `bot/` |

Everything degrades: on an older client the feature is simply absent, and in a plain browser
the app runs as a mobile web app with web fallbacks (share sheet, geolocation, localStorage).

## Deep links

`https://t.me/<bot>/<app>?startapp=<page>` opens a screen. `<page>` is the site path with `_`
for `/`; `bible_` may be left off a chapter. `matthew_15_24`, `psalms_23`, `matthew_15_24-26x28`
(verses 16–18 and 20), `classes`, `classes_2026_<slug>`, `law`, `precepts_usury`. The codec is
`shared/links.mjs`. `/start matthew_15_24` in the bot chat does the same with a button.

## Running it

```
npm ci
node bot/scripts/fetch-dictionary.mjs   # Easton's dictionary, from the cyberjudah repo
npm run dev            # the app at http://localhost:5173 (browser mode, web fallbacks)
npm run typecheck && npm test
npm run build          # app/dist, which the worker serves
cd bot && npx wrangler dev   # the worker with the app, /api and /webhook, locally
```

To try it inside Telegram during development, expose the worker (for example with
`cloudflared tunnel`) and point the Mini App's URL at it in @BotFather.

## Setting it up

Four secrets and the deploy workflow do the rest.

1. **The bot.** In [@BotFather](https://t.me/BotFather): `/newbot` gives the token. Then
   `/setinline` on the bot (placeholder like `matthew 15:24 or a word`) so `@bot …` works in chats.
2. **Cloudflare.** *My Profile → API Tokens → Create Token*, template "Edit Cloudflare
   Workers", and add **D1 Edit** and **Workers KV Storage Edit** to its permissions. The account
   ID is on the Workers & Pages overview page.
3. **GitHub → Settings → Secrets and variables → Actions → Repository secrets** (the *Secrets* tab, not *Variables*, and not under an environment): `CLOUDFLARE_API_TOKEN`,
   `CLOUDFLARE_ACCOUNT_ID`, `BOT_TOKEN`, and `WEBHOOK_SECRET` (any long random string).
4. Run the **deploy** workflow (Actions → deploy → Run workflow). It creates the D1 database and
   the KV namespace, deploys the Worker, loads the search index, stores the secrets on the
   Worker, and registers the webhook, the commands and the menu button. The run's log prints
   the Worker's URL.
5. The Mini App is registered in @BotFather as `https://t.me/CyberJudah_bot/cybr` (`/newapp`,
   with the Worker URL); the app and the bot use that link for shares and buttons. A fork
   sets its own in `bot/wrangler.jsonc` (`APP_URL`) and `app/src/lib/share.ts`.

A nightly run reloads the search index so it follows the library. Optional variable
`WORKER_URL` overrides the URL the workflow reads from wrangler (for a custom domain).

The bot's own README (`bot/README.md`) covers the API, the inline mode and the cron.

## Product readiness and operations

- [Security policy](SECURITY.md)
- [Privacy and data handling](PRIVACY.md)
- [Contributing](CONTRIBUTING.md)
- [Product-readiness and transcript-search growth plan](docs/PRODUCT_READINESS.md)
- [Operations runbook](docs/OPERATIONS.md)

## Licence

The Bible tab ports code and design from Bible Strong, which is released under the GNU
General Public License v3, so this repository is under the GPL-3.0 too (see `LICENSE`). The
library's text and notes remain CyberJudah's, published from the cyberjudah repository.
