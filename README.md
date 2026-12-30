# Timeless Wrapped

**Quicksilver · 0.2.0** is a personal 2026 recap for Timeless Tavern on multi-user SillyTavern 1.20.1. The alpha lives on `alpha/quicksilver`. The redesign has been tested with fictional data and a simulated host. It still needs a real single-account trial.

The story uses procedural silver forms, an animated waveform, a clock, and a tappable portrait gallery. It observes the device’s reduced-motion setting. The optional “Your type” chapter uses approved catalog entries. It appears in the fictional demo immediately.

## Try it privately

1. Download the alpha ZIP or the source from the alpha/quicksilver branch. Keep a copy of your existing extension outside the extensions folder if you are upgrading. Unpack it locally. The directory containing `manifest.json` is the extension root.
2. Using the existing server file transfer workflow, put the new version in the same single folder at `<active data root>/<your own account handle>/extensions/Timeless-Wrapped/`. The default data root is `data`. Check ownership and ensure the ST process can read the files. Avoid nesting a second copy of the project folder inside it. Leave the global third-party folder alone.
3. Reload your personal Tavern session with extensions enabled. Find **Timeless Wrapped · 2026** in Extensions settings. Open **View fictional demo** first. This works without a scan. Use arrows, swipe horizontally, or skip to a chapter with the progress bar. Tap the upper-right information button for counting details.
4. Close the recap. Open a character you know has a short saved solo chat with dated 2026 replies. Choose **Scan current character**. Compare its day count against your own records. Only then try **Scan all my characters**. The latter reads every listed eligible solo file, including files from earlier years. Use it during a quiet period.
5. The last page previews a Redacted Edition PNG. Review it before saving. It includes aggregate figures, scope and archetype. It leaves out character names, portraits, exact hours, account identity and chat text. No automatic sharing.

The default repository URL may install main. Use the branch files for this test. A manual copy has no Git remote for in-app updates. To undo, disable the extension, or remove only the account-local Timeless-Wrapped folder and reload.

## Data flow

Opening the extension does not scan chats. A scan requests the current session from GET `/api/users/me` before and after, POSTs `/api/characters/chats` with `simple:true`, then POSTs `/api/chats/get` for each listed file. These are standard ST read operations. No save, rebuild, generation, admin or outside service is called. The stock get route can create a missing directory if a directory disappears between listing and fetching. The extension never intentionally creates data folders or edits chats.

- Account isolation relies on the host's authenticated session and per-user paths. There is no account selector. Use one private browser session and avoid switching accounts in other tabs. The start/end check rejects a changed handle but cannot guarantee continuity during an intermediate account change.
- Full chat records, including other speakers and metadata, travel from your Tavern to your browser. The extension processes one file at a time, retaining counts, current-card timestamps and display names in memory. It does not persist results, log chat bodies, contact AI providers or send telemetry. Other code in the same page and server logging remain outside its control. Close discards the report. Downloads remain on the device.
- Single-card mode only uses the currently selected solo character. All-card mode uses the loaded character list, not groups, root chats, orphaned cards, backups or deleted files. Missing or inaccessible character folders are tallied under Stats. Duplicate avatars are visited once. The pilot stops on malformed chat responses, changed sessions, over 1,000 cards, over 1,500 eligible files, or a response above 16 MiB. Cancel interrupts the current fetch. There is no background rescan.

## Counting rules

- Only nonblank, non-hidden user rows with timezone-qualified ISO timestamps or epoch milliseconds count. The interval is the local calendar year 2026 in the browser's timezone, through scan start. Timezone-less legacy dates are excluded. Files with an obvious imported suffix are skipped. Other imports, edits, macros and pasted material can affect totals.
- Count one reply per exact millisecond per avatar to limit copied history. Repeated prose at different instants still counts. This estimates totals. Simultaneous turns can collapse and altered timestamps can split copies. Word counts use Unicode letters and numbers including internal apostrophes, with limitations for markup, attached text and unspaced languages.
- Favorites are distinct local days with eligible replies per avatar. Ties use display name. A streak uses consecutive calendar days, independent of daylight saving. Peak month and hour use reply counts, earliest wins ties. The demo has four fictional portraits. Opening the gallery in a personal recap requests up to five authenticated, same-origin Tavern avatar thumbnails. An unavailable portrait falls back to an initial. Object URLs are revoked on close. The host may cache thumbnails as usual.
- Archetypes are for fun. The Tease applies below seven days or twenty replies. Otherwise apply the first match in order — Night Owl (30% or more between 00:00 and 04:59), Novelist (150+ average words), Down Bad (one card on 65% or more of active days), The Collector (12+ cards), Slow Burn (fallback). A single-card run displays One on One.

## Character tags

The shipped `registry.json` is empty. The extension never queries hidden lorebooks. Use the admin-only workflow in the source branch under `tools/Registry-Prompt.md` with `tools/catalog.py` to obtain a private draft over SSH. The client ZIP omits these tools. The scanner uses local string matches, with no model calls. It can miss indirect clues or misread negation, alternate scenarios and supporting cast. Review the draft before selecting any labels. Keep the full draft, filenames for private bots, raw cards and lore out of Git.

Only include entries safe for everyone who can read the client files. Example with fictional data

```json
{"schema":1,"cards":[{"avatar":"Demo.png","status":"approved","creator":"DemoAuthor","world":"After Hours","traits":["Tsundere"],"tags":["Slow Burn","AnyPOV"]}]}
```

Match the exact avatar filename including case. Verify the account copies share the same filenames and identities before extending beyond the pilot. User-renamed or replaced cards can miss or misattribute a match. Each approved favorite votes once per label. At least three of the top five favorites and 60% coverage of the displayed lineup are required. Each winning trait, world or creator needs two votes and a unique lead in that category. A missing, ambiguous or pending match never votes. Only portraits supporting the lead label appear in this chapter. The PNG omits all labels, creators and portraits except the activity archetype.

## Development

Use Node 22+ and no installed dependencies. `npm test` exercises the counting engine, mocked routes, cancellation and catalog matching. Run `python3 -B -m unittest discover -s tests` with Python 3.10+ to exercise the offline scanner on synthetic fixtures. `npm run demo` generates a self-contained `dist/Quicksilver.html` using only fictional numbers, local fonts, artwork and the shared viewer. It has no reader or account integration. Open it in a full browser with JavaScript enabled.

Before wider release, test two isolated staging accounts with invented histories, a session change, an imported conversation, a copied branch, the longest expected chat, and the target mobile browser. Check response size, host load and account isolation. Keep private histories and logs out of issues.

Built for Hyperion. Original generated portrait sheet for this project. Space Grotesk subsets are bundled under the [SIL Open Font License](assets/OFL.txt).
