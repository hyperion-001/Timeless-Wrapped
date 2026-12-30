# Timeless Wrapped

An illustrated 2026 retrospective for Timeless Tavern. Version 0.1.0 is a private client extension pilot targeting stock multi-user SillyTavern 1.20.1. It has been tested with fictional data and a simulated host. It still needs a real single-account trial.

## Try it privately

1. Download this repository as a ZIP from GitHub. Unpack it locally. The directory containing `manifest.json` is the extension root.
2. Using the existing server file transfer workflow, copy that folder as `<active data root>/<your own account handle>/extensions/Timeless-Wrapped/`. The default data root is `data`. Check ownership and ensure the ST process can read the files. Avoid nesting a second copy of the project folder inside it. Leave the global third-party folder alone.
3. Reload your personal Tavern session with extensions enabled. Find **Timeless Wrapped · 2026** in Extensions settings. Open **View fictional demo** first. This works without a scan. Use arrows, swipe horizontally, or skip to a chapter with the progress bar. Open **About** for scope.
4. Close the recap. Open a character you know has a short saved solo chat with dated 2026 replies. Choose **Scan current character**. Compare its day count against your own records. Only then try **Scan all my characters**. The latter reads every listed eligible solo file, including files from earlier years. Use it during a quiet period.
5. The last page previews a Redacted Edition PNG. Review it before saving. It includes aggregate figures, scope and archetype. It leaves out character names, portraits, exact hours, account identity and chat text. No automatic sharing.

If the ST host already has approved private Git access, its URL installer can be used with **Install just for me**. Keep credentials out of URLs. Private GitHub access in your own browser does not give the ST server clone access. The manual method has no Git remote for in-app updates. To undo, disable the extension, or remove only the account-local Timeless-Wrapped folder and reload.

## Data flow

Opening the extension does not scan chats. A scan requests the current session from GET `/api/users/me` before and after, POSTs `/api/characters/chats` with `simple:true`, then POSTs `/api/chats/get` for each listed file. These are standard ST read operations. No save, rebuild, generation, admin or outside service is called. The stock get route can create a missing directory if a directory disappears between listing and fetching. The extension never intentionally creates data folders or edits chats.

- Account isolation relies on the host's authenticated session and per-user paths. There is no account selector. Use one private browser session and avoid switching accounts in other tabs. The start/end check rejects a changed handle but cannot guarantee continuity during an intermediate account change.
- Full chat records, including other speakers and metadata, travel from your Tavern to your browser. The extension processes one file at a time, retaining counts, current-card timestamps and display names in memory. It does not persist results, log chat bodies, contact AI providers or send telemetry. Other code in the same page and server logging remain outside its control. Close discards the report. Downloads remain on the device.
- Single-card mode only uses the currently selected solo character. All-card mode uses the loaded character list, not groups, root chats, orphaned cards, backups or deleted files. Missing or inaccessible character folders are tallied in About. Duplicate avatars are visited once. The pilot stops on malformed chat responses, changed sessions, over 1,000 cards, over 1,500 eligible files, or a response above 16 MiB. Cancel interrupts the current fetch. There is no background rescan.

## Counting rules

- Only nonblank, non-hidden user rows with timezone-qualified ISO timestamps or epoch milliseconds count. The interval is the local calendar year 2026 in the browser's timezone, through scan start. Timezone-less legacy dates are excluded. Files with an obvious imported suffix are skipped. Other imports, edits, macros and pasted material can affect totals.
- Count one reply per exact millisecond per avatar to limit copied history. Repeated prose at different instants still counts. This estimates totals. Simultaneous turns can collapse and altered timestamps can split copies. Word counts use Unicode letters and numbers including internal apostrophes, with limitations for markup, attached text and unspaced languages.
- Favorites are distinct local days with eligible replies per avatar. Ties use display name. A streak uses consecutive calendar days, independent of daylight saving. Peak month and hour use reply counts, earliest wins ties. The demo uses an illustrative portrait. Personal results use book artwork to avoid fetching private portraits.
- Archetypes are for fun. The Visitor applies below seven days or twenty replies. Otherwise apply the first match in order — Nightingale (30% or more between 00:00 and 04:59), Novelist (150+ average words), Devoted (one card on 65% or more of active days), Wanderer (12+ cards), Chronicler (fallback). A single-card run is inherently biased toward Devoted.

## Development

Use Node 22+ and no installed dependencies. `npm test` exercises the counting engine, mocked routes and cancellation. `npm run demo` generates a self-contained `dist/Timeless-Wrapped.html` using only fictional numbers, local fonts, artwork and the shared viewer. It has no reader or account integration. Open it in a full browser with JavaScript enabled.

Before wider release, test two isolated staging accounts with invented histories, a session change, an imported conversation, a copied branch, the longest expected chat, and the target mobile browser. Check response size, host load and account isolation. Keep private histories and logs out of issues.

Built for Hyperion. Original generated vignette sheet for this project. Cormorant Garamond subsets are bundled under the [SIL Open Font License](assets/OFL.txt).
