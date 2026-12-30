# Timeless Wrapped

**Between Us · 0.3.0** is a personal 2026 recap for Timeless Tavern on multi-user SillyTavern 1.20.1. The alpha lives on `alpha/quicksilver`. The redesign has been tested with fictional data and a simulated host. It still needs a real single-account trial.

Six chapters feature a moving silver sculpture, your word count, a clock set to your busiest hour, a hint, a deck of character portraits, and a closing note from Hype. Pause motion at any time. The viewer starts still when the device requests reduced motion.

## Try it privately

1. Download the alpha ZIP or the source from the alpha/quicksilver branch. Keep a copy of your existing extension outside the extensions folder if you are upgrading. Unpack it locally. The directory containing `manifest.json` is the extension root.
2. Using the existing server file transfer workflow, put the new version in the same single folder at `<active data root>/<your own account handle>/extensions/Timeless-Wrapped/`. The default data root is `data`. Check ownership and ensure the ST process can read the files. Avoid nesting a second copy of the project folder inside it. Leave the global third-party folder alone.
3. Reload your personal Tavern session with extensions enabled. Find **Timeless Wrapped · 2026** in Extensions settings. Open **View fictional demo** first. This works without a scan. Use arrows, swipe horizontally, or skip to a chapter with the progress bar. Tap the lower-left chapter counter for counting details and tag results.
4. Close the recap. Open a character you know has a short saved solo chat with dated 2026 replies. Choose **Scan current character**. Compare its day count against your own records. Only then try **Scan all my characters**. The latter reads every listed eligible solo file, including files from earlier years. Use it during a quiet period.
5. The last page previews a Redacted Edition PNG. Review it before saving. It includes aggregate figures, scope and archetype. It leaves out character names, portraits, exact hours, account identity and chat text. The separate **Support me** link opens [Ko-fi](https://ko-fi.com/hype) in a new tab only on click. It sends no recap, referring page or opener access.

The default repository URL may install main. Use the branch files for this test. A manual copy has no Git remote for in-app updates. To undo, disable the extension, or remove only the account-local Timeless-Wrapped folder and reload.

## Data flow

Opening the extension loads its own registry and interface assets. It waits for you to start a scan before reading chats. A scan requests the current session from GET `/api/users/me` before and after, POSTs `/api/characters/chats` with `simple:true`, then POSTs `/api/chats/get` for each listed file. These are standard ST read operations. No save, rebuild, generation, admin or outside service is called. The stock get route can create a missing directory if a directory disappears between listing and fetching. The extension never intentionally creates data folders or edits chats.

- Account isolation relies on the host's authenticated session and per-user paths. There is no account selector. Use one private browser session and avoid switching accounts in other tabs. The start/end check rejects a changed handle but cannot guarantee continuity during an intermediate account change.
- Full chat records, including other speakers and metadata, travel from your Tavern to your browser. The extension processes one file at a time, retaining counts, current-card timestamps and display names in memory. It does not persist results, log chat bodies, contact AI providers or send telemetry. Other code in the same page and server logging remain outside its control. Close discards the report. Downloads remain on the device.
- Single-card mode only uses the currently selected solo character. All-card mode uses the loaded character list, not groups, root chats, orphaned cards, backups or deleted files. Missing or inaccessible character folders are tallied in the chapter menu. Duplicate avatars are visited once. The pilot stops on malformed chat responses, changed sessions, over 1,000 cards, over 1,500 eligible files, or a response above 16 MiB. Cancel interrupts the current fetch. There is no background rescan.

## Counting rules

- Only nonblank, non-hidden user rows with timezone-qualified ISO timestamps or epoch milliseconds count. The interval is the local calendar year 2026 in the browser's timezone, through scan start. Timezone-less legacy dates are excluded. Files with an obvious imported suffix are skipped. Other imports, edits, macros and pasted material can affect totals.
- Count one reply per exact millisecond per avatar to limit copied history. Repeated prose at different instants still counts. This estimates totals. Simultaneous turns can collapse and altered timestamps can split copies. Word counts use Unicode letters and numbers including internal apostrophes, with limitations for markup, attached text and unspaced languages.
- Favorites are distinct local days with eligible replies per avatar. Ties use display name. A streak uses consecutive calendar days, independent of daylight saving. Peak month and hour use reply counts, earliest wins ties. The demo has four fictional portraits. Opening the gallery in a personal recap requests up to five authenticated, same-origin Tavern avatar thumbnails. An unavailable portrait falls back to an initial. Object URLs are revoked on close. The host may cache thumbnails as usual.
- Archetypes are for fun. The Visitor applies below seven days or twenty replies. Otherwise apply the first match in order — The Nightingale (30% or more between 00:00 and 04:59), Novelist (150+ average words), The Devoted (one card on 65% or more of active days), The Wanderer (12+ cards), The Chronicler (fallback). A single-card run displays One on One.

## Character tags

The GitHub build includes a public summary of frequent, allowlisted labels, with no character records. It cannot identify cards from these totals. For the private trial choose **Load private tags** before scanning and pick a local JSON file. It stays in memory until you close the viewer. You can also use a personal build with filtered tags already bundled. Without a match, the hint uses days spent writing with the character.

The loader accepts a flat draft (`timeless-private-flat-tag-draft`), a filtered personal index (`between-us-personal-v1`), or schema 1. A local import or personal build previews pending entries and marks them as draft in the chapter menu. An ordinary bundled schema 1 registry uses approved rows only. A fictional example follows.

```json
{"schema":1,"cards":[{"avatar":"Demo.png","status":"approved","creator":"DemoAuthor","world":"After Hours","traits":["Tsundere"],"tags":["Slow Burn"]}]}
```

- Matching uses the exact avatar filename, including case. Renames can miss a match. Reusing a filename can misattribute one. The viewer never requests hidden lorebooks or analyzes chat text to infer tags.
- The hint selects an allowlisted tag on the most visited card. Its comparison is against the whole imported registry. The chapter menu shows recurring labels, creators and worlds when at least three cards and 60% of the lineup match. Each card gets one vote per label. A winner needs two votes and a unique lead. The keepsake omits these labels.
- Keep drafts, raw card files and personal indexes out of public repositories. To generate a personal index in a private directory, run `node tools/prepare-tags.js /path/to/draft.json > /private/path/tags.private.json`. The index includes hashed avatar keys, filtered tags, creator and world labels. Hashes are guessable. Treat this file as private. It requires Web Crypto on HTTPS or localhost. Prefer the local picker if other people can read your extension files.
- For an account-only build, use a separate copy of the runtime files outside Git and replace that copy’s `registry.json` with the personal index. The public aggregate can be regenerated using the same command with `--counts` before the redirection. Review the summary before publication. The legacy offline catalog utility is separate from the extension.

## Development

Use Node 22+ and no installed dependencies. `npm test` exercises the counting engine, mocked routes, cancellation and catalog matching. Run `python3 -B -m unittest discover -s tests` with Python 3.10+ to exercise the offline scanner on synthetic fixtures. `npm run demo` generates a self-contained `dist/Between-Us.html` using only fictional numbers, local fonts, artwork and the shared viewer. It has no reader or account integration. Open it in a full browser with JavaScript enabled.

Before wider release, test two isolated staging accounts with invented histories, a session change, an imported conversation, a copied branch, the longest expected chat, and the target mobile browser. Check response size, host load and account isolation. Keep private histories and logs out of issues.

Built for Hyperion. Original generated portrait sheet for this project. Space Grotesk subsets are bundled under the [SIL Open Font License](assets/OFL.txt).
