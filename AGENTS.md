# Tina Pub

Tina Pub is a web app for people who teach themselves the Anglo concertina. The planned domain is tina.pub.

The app will later support the button accordion too, for all styles of music (for example Mexican music and bachata). Today it supports the concertina only. Keep the code free of concertina-only assumptions where that costs little.

## Mission

People learn music by practice. The app does not teach lessons. It gives self-learners the tools that other musicians use when they practice together:

- Scales to warm up and learn the keyboard.
- Chords to accompany a tune.
- Tunes to read and play along with.
- A tempo, a meter, a count-in and playback, so the learner can play along.
- A notation made for the Anglo concertina, so the learner sees which button, finger and bellows direction to use.

Every feature must help the learner play more. Prefer a tool the learner uses while they play over an explanation they read.

## Audience

- Self-learners of the Anglo concertina, mostly in Irish traditional music.
- Many players read tunes in ABC notation. Few read staff notation.
- Today the app supports the C/G Anglo only: the 30-button Wheatstone and Jeffries systems, and the 40-button Wheatstone. Other concertina types can come later.

## Notation

Each note is a card in one of three lanes, or four on the 40-button Wheatstone. The lane is the button row:

| Lane | Row |
| --- | --- |
| Accidental | The outer row of sharps and flats |
| C row | The middle row |
| G row | The inner row |
| Bottom row | The 40-button Wheatstone only: 3 buttons below the G row. On other systems the lane does not show. |

A card shows, from top to bottom:

1. The note name in a small font, for example G₄. The note name always shows.
2. The hand (L or R) and the finger (1 index, 2 middle, 3 ring, 4 pinky), for example `L3`. The hand letter has the hand color.
3. The bellows direction: an X for push (close) and a circle for pull (open). Settings can show arrows (`→←` push, `←→` pull) instead.

Other marks:

- A prime (`′`) after the finger, for example `L4′` or `L1′`, marks a stretch. A finger that covers two or more columns in a row stretches to each one but the column nearest the middle finger. On the 40-button Wheatstone, the index finger stretches to the added column at the bellows end.
- A small ↻ icon in the corner marks a note that more than one button can play. Click the card, or anywhere in its column, to use the next button. Only clickable cards show a pointer cursor.
- Neighbour cards in the same lane and the same bellows direction join into one block. A held note (hold line) breaks the block. With "Only note", cards do not join.
- Each measure is its own box. Repeat signs show as thick box edges. Endings show as `1.` and `2.`.

Settings change the card:

| Notation setting | Card shows |
| --- | --- |
| Arrows | Note name, finger and hand, arrows |
| Words | Note name, finger and hand, `PUSH` or `PULL` |
| Symbols (default) | Note name, finger and hand, an X for push (close) or a circle for pull (open). The marks are inline SVG (`SYMBOLS` in `ui/notation.js`). |
| Only note ("Show only the notes") | The note name only, in a larger font. No hand, finger or direction. This applies on every page, for players of other instruments such as piano or mandolin. The mode also hides everything marked `.concertina-only`: the legend, the fingering toggle, the tab hint and the keyboard diagram. Cards lose the ↻ icon, the column click, the "picked" fill and the red "no button" state. The three lanes and their names go away: every card sits on one line. Chords keep their ↻ voicing button. |

## Pages

The three pages share one header, one Settings panel and one keyboard diagram.

### Scales (`index.html`, main page)

- 21 scales, grouped by letter. The default is D major (`START_SCALE` in `pages/scales.js`). The scale select sits in the tab title: "[C major] scale".
- Scale link: `/?scale=A-mixolydian` (an `id` in `SCALES`) opens that scale. A change of the scale select puts the new scale in the address. The pattern, octaves and tempo are not in the address.
- Patterns: Normal, Groups of 3, Groups of 4, Thirds.
- Octaves: 1 or 2. The app picks the start octave that the instrument can play.
- Tempo in BPM (default 100), a 3-beat count-in, Skip countdown, Loop, Play and Stop. Play, Skip countdown and Loop sit on their own line below Pattern.
- Loop: Play starts the scale again after the last note, with no new count-in, until Stop. A looped scale drops its last tonic (the next pass starts on it), so the notation shows one note fewer. A change of the box stops playback and draws the scale again. The choice is saved (key `practiceLoop`) and kept in the library entry.
- Fingering toggle under the title: Along the rows or Across the rows.

### Chords (`chords.html`)

- Key: the same grouped list as Scales, as a select in the tab title: "Chords in [D major]". The default is C major.
- Chords: All major and minor (default), or Main 3. In major keys, Main 3 is I, IV and V. In minor, dorian and mixolydian keys, it is the tonic chord, the ♭VII chord and the chord on the fourth degree.
- Octave chords: the diminished chord (vii°) and any chord with no voicing show as the root in octaves, named for example "F♯ oct". The search prefers 3 notes and may use both hands for this.
- Toggle under the title: Without thirds (the default; root and fifth, named G5) or Full chords. The choice is saved once for all keys (key `chordVoicing`), so a change of key keeps it.
- ↻ moves to the next voicing. The choice is saved per chord name, as its list of buttons, so it lasts after a reload.
- Preferred voicings in `PREFERRED` (`music/chords.js`) set the default voicing of a chord:
  - G5: pull G3 D4 G4 on the left C row and accidental row.
  - A5: push A3 E4 on the left hand.
  - B5: push B3 and B4 on the left G row, plus B5 on the right G row. The search cannot find this voicing because it uses both hands, so the code adds it to the list.
- The page has two parts: the chords of the key to explore, and the Progression panel. On screens 1100px and wider, the panel is a second column on the right. It stays in view (sticky) while the learner scrolls, and its chords drop the lane names. On narrower screens the panel comes first, above the chords of the key.
- Each chord of the key has ↻ (next voicing), + (add to the progression) and a green ▶ (play this chord). The chords of the key play one at a time only. There is no Play for the whole key.
- + adds the chord exactly as it shows: full or without thirds, with its current voicing. A progression item is `{ raw, mode: 'open' | 'full', pick }`, where `pick` is the voicing key of its buttons. Later changes to the toggle or to ↻ above do not change the item. A different system voices the item again and keeps the same buttons when they still fit.
- Progression: the title is "Progression", and the line under it names the chords with spaces, for example "G5 Em C5". Each item has × and ▶ only. Its cards do not change voicing on click.
- The panel has a mild, slightly darker background (`--well`, set per theme). It holds the playback settings: Play as, Meter, Tempo, Play, Skip countdown and Loop.
  - Loop: Play starts the progression again after the last chord, with no new count-in, until Stop. A change of the box applies during playback. The ▶ of one chord never loops. The choice is saved (key `chordLoop`) and kept in the library entry.
  - Play as: Together (strike on each beat) or Arpeggio (one note per eighth note). With Arpeggio, the ▶ of one chord plays one bar of the arpeggio at the panel's meter and tempo, with no count-in. With Together, it strikes the chord once.
  - Meter: 4/4, 2/2, 2/4, 3/4, 6/8, 9/8, 12/8. Each chord lasts one bar.
  - Tempo counts the beats of the meter. Play plays the progression in order, after a one-bar count-in.
- The star next to "Progression" saves the progression to My library. It is off while the progression is empty. A progression gets an id the first time it is starred or shown with chords, and keeps it while the learner edits it.
- "New progression" (a link under the chord names) empties the panel and starts a new progression. A starred progression stays in My library. If the progression is not in My library, the first click asks for a second click ("This one is not in My library. Click again to start a new one.").

### Tunes (`tunes.html`, for advanced learners)

- A toggle picks the source: Tune name or URL (default) or ABC notation. The choice is saved.
- The example links (Off to California, The Kesh, King of the Fairies) sit under the ABC notation help. They fill the URL field with their Session links and load them, so the ABC box fills and the page stays on ABC notation. A status line under the links (`#example-status`) shows "Loading the tune…" and copies any error from the link status line, which is hidden there.
- If the URL field is emptied, the ABC box empties too and the page returns to its first state.
- The button next to the field reads Load for new text. While the field shows the tune on screen, it reads Clear: a click empties the field the same way. Enter in the field always loads.
- The default tempo is 100 BPM (`initPlayControls` in `pages/tunes.js`). A tune with a `Q:` tempo uses its own.
- With no tune, the whole tab sheet is hidden. The page shows the sheet before it draws the tab, because a hidden `#output` has no width and every bar would get its own row.
- A star next to the tune name saves the tune to My library (see Library). A tune from a site is saved per setting, as its link. A pasted tune is saved as its ABC. A tune opened from My library gets its saved tempo after it loads, so the `Q:` tempo does not replace it.
- The field also accepts Jam-da links (`jamda.app/songs/<slug>/`, optionally with a language prefix such as `/en/`). `public/js/sources/jamda.js` fetches `https://api.jamda.app/v1/public/tunes/<slug>` (CORS open, no key). Jam-da settings hold full ABC, so the app uses it as is. A 403 means the tune is not open for export; the status line then links to the tune page. Jam-da asked for a link back to the tune page, plus the source and licence credit of each setting: the status line shows both. `TUNE_SITES` in `sources/index.js` maps each site to its fetch, ABC, link and key label.
- Tune name: text that is not a link (`looksLikeLink` in `sources/thesession.js`) goes to the search of The Session (`/tunes/search?q=<name>&format=json&perpage=1`, sorted by relevance). `searchTune` takes the first result and the page loads it as if its link was pasted. With no result, the status line asks the learner to check the spelling. The placeholder is "eg: A Slip Of A Thing". A paste, Enter or Load starts the search; typing alone does not.
- Shared link: the address always names the tune and version on screen, for example `/tunes?id=475&version=2`, so the learner can copy it to share. `id` is the tune number on The Session or the slug on Jam-da. `version` is the position in the Version select; with no such version, the first one loads. Pasted or edited ABC has no query. `/tunes?s=<name>` also works: it searches for the name, and the address changes to `?id=` after the tune loads. If a shared link fails, it stays in the address, so a reload tries again. `shareQuery` and `parseShareQuery` are in `sources/index.js`.
- The tune does not outlive its page. A new visit to `/tunes` starts empty. A reload or the Back button brings the tune back: a tune from a site by its address, and other ABC from `history.state`.
- Scale tip (`#scale-tip`), under the link status line: "This tune is in A mixolydian. Practice the A mixolydian scale first." It links to that scale on the Scales page. It follows the transposed key. It hides for pasted or edited ABC, and for a key with no scale in the app (`scaleForKey` in `music/scales.js`).
- Tune link: paste a link to a tune on The Session (`thesession.org/tunes/475`, optionally `#setting13361`). `public/js/sources/thesession.js` fetches the public JSON API (no key; the API allows any origin), builds the ABC header from the tune type and key, and fills the ABC box. The sites call each version of a tune a setting, and the code does too. The UI says Version, so that the word does not clash with the Settings panel. Version 1 is the default. A Version select picks another one. The status line links back to The Session.
- ABC notation: paste ABC. The placeholder is Loch Lomond.
- Fingering toggle under the title, saved per tune title.
- Transpose: − and + move the tune down or up by one semitone, up to 12 either way. `music/transpose.js` moves each parsed note and spells it in the new key (the spelling with the fewest sharps or flats; a sharp key wins a tie). The meta line shows the new key and the old one, for example "Key: A♭ major (from G major)". The value is saved per tune title (key `transpose`) and kept in the library entry. A transposed tune has its own moved notes: its choice key ends with the semitones.
- Play follows the meter: beats, accents, pickup bars, repeats, 1st and 2nd endings, and the `Q:` tempo.

### Library (`library.html`)

- My library holds starred scales, chord progressions and tunes, with no limit. It lives in `localStorage` in this browser (key `library`). A footnote on the page says so. The page has `noindex` and is not in `sitemap.xml`.
- The star (`#star`) sits next to the title on Scales, Chords and Tunes. `ui/shell.js` puts it in place of the `[data-star]` placeholder. `ui/library.js` (`initStar`, `updateStar`, `savedEntry`) handles it for all three pages.
- The page groups entries under Tunes, Scales and Progressions. A click opens the entry on its page with `?saved=<id>` (`LIBRARY_PAGES`). The page restores the entry, then removes the query from the address. × removes an entry.
- An entry has `kind`, `id`, `title` and `meta`, plus the setup of that kind. The id names the item. The setup is what the learner changes while practicing:

| Kind | Id | Setup |
| --- | --- | --- |
| `scale` | `scale:<scale>:<pattern>:<octaves>` | Fingering style, tempo, Loop, moved notes |
| `progression` | `progression:<time>` | Its items (each chord with its notes and voicing), Play as, meter, tempo, Loop. The title is the chord names, for example "G5 Em C5". |
| `tune` | `session:<setting>`, `jamda:<slug>:<setting>` or `abc:<hash>` | The link or the ABC, fingering style, transposition, tempo, moved notes |

- Moved notes are the saved button choices of that item (`choicesOnScreen` in `ui/choices.js`), for every system.
- While a starred item is on screen, each render and each tempo or meter change copies the latest setup into its entry (`updateStar`). So My library always opens an item the way the learner left it.
- Entries saved before scales existed have no `kind`. They read as tunes. Old `chords` entries (a whole key) are dropped.

### Keep me up to date

- The sign-up form shows at the bottom of every page except Contact. The block ends with a link to Contact.
- `ui/shell.js` renders it (`subscribeFormHtml`). The form's `data-source` (`scales`, `chords`, `tunes`, `library`) is saved with the sign-up.
- The form posts JSON to `/api/subscribe` (`functions/api/subscribe.js`, a Spacefast Functions route). The function saves the sign-up in the Space database table `tp_subscribers`. The first sign-up of an email stays: a later one with the same email changes nothing. A hidden `website` field traps bots. After a sign-up, every form shows a thank-you line instead (key `subscribed`). `npm run dev` runs the function on the local database.

### Contact (`contact.html`)

- A form with Name, Email and Message, for feature requests and questions. The About modal and the "Keep me up to date" block link here.
- The form posts JSON to `/api/contact` (`functions/api/contact.js`). The function saves the message in the Space database table `tp_messages`. A hidden `website` field traps bots.
- Form protection, for both endpoints (`readForm` in `functions/_form.js`, `saveForm` in `functions/_db.js`):
  - A post must have `Content-Type: application/json` and an `Origin` of `https://tina.pub` or of the request itself. Any other post gets 403. The routes answer no preflight, so a page on another site cannot post.
  - A body larger than 16 KB gets 413. A body that is not a JSON object gets 400.
  - Limits: 5 saved posts per form, per visitor address, per hour. In total 200 messages and 500 sign-ups per day. A post over a limit gets 429 and saves nothing.
  - Each saved post adds a row to `tp_form_hits`: the form, a hash of the visitor address (`ip_hash`), `ref` (the subscriber email or the message id) and the time. The limits count these rows. The function deletes rows older than 30 days. To remove the posts of one address, delete the rows that its `ref` values name.
  - The visitor address comes from `X-Forwarded-For`, then `X-Real-IP`, then `CF-Connecting-IP`. Which header Spacefast sets is not verified. With no address, only the daily limit applies.
  - A database error gives a 500 with `{ "error": "server" }` and a line in the runtime log.
- Both forms share the `.form-stack`, `.form-field` and `.form-status` styles and the `sendForm` logic in `ui/forms.js`. Only sign-up forms have the `.subscribe-form` class, so the sign-up code never touches the contact form. After a send it shows "Thank you for your message. I will get back to you shortly."
- The owner wants each message by email. Spacefast sends email only for teams on the Go plan or higher. On the Free plan the daily allowance is 0, and `getSpaceEmail` reports `beta_access_required` (an old reason code that Spacefast kept for older clients). Until then, the messages stay in the database only. With DNS outside Spacefast, the two DKIM CNAME records that `getSpaceEmail` lists must be added in Cloudflare. Read them in the Spacefast dashboard: Database → Open db console. Keep the owner's address out of the client code.

### Shared parts

- Header: the logo ("Tina" over "Pub" in Libertinus Sans, a link to Scales, in a `<p>` so that each page has one `<h1>`), navigation, a hint to enable sound, About and Settings. Browsers block sound on each new page until a click or key press. The hint shows only when a mouse hover tries to play a note while sound is still blocked, and it hides once sound works. Touch screens never show it. The header is the "cloth band": bottle green with gilt type and a double gilt rule. The header and `main` share a max width of 1440px.
- About: a `<dialog>` modal (`aboutHtml` in `ui/shell.js`) with the owner's photo (`img/about.jpg`), a short bio, a "Buy me a pint" link to Ko-fi (`PINT_URL`, https://ko-fi.com/tinapub), the credits and a "Powered by Spacefast" line that links to spacefast.com. Escape or a click on the backdrop closes it.
- Settings: a panel that slides in from the right, over a dark scrim. It holds, in order: System (Wheatstone, Wheatstone 40-button or Jeffries), Notation (Symbols, Arrows, Words or Only note), Sound (sound on hover and instrument), Hand colors, Theme (Light, Dark or Pub), and Reset all settings. Escape, × or a click on the scrim closes it.
- Visual world ("The Tunebook"): each page is a page of a tunebook. White page, ink type, one hairline weight for every rule, square corners, rubric red for the live note and Stop. Fonts (Google Fonts): Atkinson Hyperlegible Next for all working type, Libertinus Serif small caps for lane names and section labels, Libertinus Sans for the logo. The design contract is in `.impeccable/surfaces/index-html.md`.
- Page layout: an `<h1>` with a short intro, then each `.sheet`: the title (with its select) and a `.tune-line` of inline settings and Play on one line, then a `.sheet-sub` row with the fingering toggle, the meta and the legend. On Scales and Tunes, screens wider than 700px keep the `.practice-controls` block at the right edge (`margin-left: auto`, also when it drops under the title), and the block sits centered on the title. On Scales the block is a grid (three fields, then the Play row, which starts under the left edge of the Pattern select), so it is only as wide as its widest row. The Skip countdown and Loop labels have a 44px hit area from a `::after` box, so they stay close to Play.
- Playback: the line being played keeps full ink and the other lines fade. The playing card gets the hover background (`--highlight`) and a red ring.
- Themes: each theme sets the color tokens on `:root[data-theme]`. In Pub, the cloth turns violin red, the gilt turns whisky and the page turns table wood. Dark and Pub also use lighter hand colors. A small inline script in each page `<head>` applies the saved theme before the page paints.
- Keyboard diagram: shows each button with its push and pull notes. It is not clickable. Each finger covers one column (`DEFAULT_FINGERS` in `music/layouts.js`), and the user cannot change the fingers. Its title names the system (`title` in `SYSTEMS`).
- 40-button Wheatstone (`wheatstone40` in `SYSTEMS`): the 30 Wheatstone buttons, plus an index-finger column at the bellows end of each side, a pinky button (D/C) at the outer end of the right accidental row, and a bottom row (left C/C with the index finger; right D♯/A with the index finger and D/E with the ring finger). The right side starts at column 0, so the 30 shared buttons keep their ids. `fingers` and `buttonFingers` set the fingers. The octaves of the 10 added buttons are guesses: no chart gives them. The Air button plays no note and is left out. With this system, `body.four-rows` sets `--lanes: 4`. The System menu here and in Settings stay in sync. The Pin toggle keeps the diagram at the bottom of the screen.
- Notation intro (`ui/intro.js`): on Scales, Chords and Tunes, a modal opens 4 seconds after the page loads. Its title is "Not a concertina player?". It shows sample cards for Symbols, Arrows and Only the notes as radio buttons, with the current notation checked (Words is left out on purpose). A radio click sets the notation at once, through the Settings radios. Understood saves the flag `notationIntro` in `localStorage`, and the modal never shows again. Any other close (×, Escape, a click on the backdrop, or the Settings link) saves `concertina:notationIntro` in `sessionStorage` only, so the modal shows again in the next session. The Settings link in the modal closes it and opens the Settings panel. While playback runs or another panel is open, it waits 4 more seconds.
- Legend: one quiet line under `.sheet-sub`, above the hints: L Left hand, R Right hand, the fingers, push and pull. Its `<legend>` is visually hidden. It hides with "Only note".
- The Escape key stops all playback and the count-in on every page. During playback, a red Stop button (`#stop-all`) also shows below the header, for touch screens. It shows only while the pressed Play button is not fully on screen (`updateStopAll` in `ui/player.js`), so the page never shows two Stop buttons.
- Hover over a card or a button to hear its note. Hover is silent during playback. During playback, the card and the keyboard button light up.

## License

The code is under the GNU Affero General Public License v3.0 only (`AGPL-3.0-only`, in `LICENSE`). Anyone who runs a changed copy as a website must offer its full source to the users of that site. The owner keeps the copyright, so the owner can charge on tina.pub and sell other licenses. Outside contributions need the contributor's permission before the owner can relicense them.

## Architecture

The front end uses plain HTML, CSS and JavaScript ES modules, with no build step and no framework. The back end is a few Spacefast Functions: small JavaScript handlers with a database. Spacefast hosts both.

### Run it locally

Requirements: Node 22.13 or later. The project has no npm dependencies.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts http://localhost:4400: the pages in `public/`, the functions in `functions/`, and a local database. It restarts when a function changes. `PORT=4401 npm run dev` picks another port. |
| `npm test` | Runs the tests in `tests/` with the Node test runner. |
| `npm run db -- "SELECT * FROM tp_messages"` | Runs one SQL statement on the local database and prints the rows. |
| `npm run build` | Copies `public/`, `functions/` and `sf.jsonc` into `dist/`, the folder that Spacefast publishes. |
| `npm run deploy` | Owner only. Builds, then publishes `dist/` to the Space that `.spacefast/state.json` names. Git ignores `.spacefast/`, so a fresh clone has no target and the script stops. Spacefast also refuses anyone outside the owner's team. |

How the dev server copies production (`scripts/dev.js`):

- Clean URLs (`/chords` serves `chords.html`) and the redirects in `sf.jsonc`.
- The Spacefast file router: `functions/api/contact.js` answers `/api/contact`. Each handler exports one function per HTTP method (`export async function POST(request, { env, params })`). Files and folders that start with `_` are helpers and get no route.
- `env.DB`: production gives a D1-style API (`env.DB.prepare(sql).bind(...).run()`, `.all()`, `.first()`) on MySQL. Locally `scripts/lib/d1-sqlite.js` gives the same API on SQLite (`node:sqlite`), in `.data/dev.sqlite`. Write SQL that both engines accept. Table definitions live in `functions/_db.js` in MySQL syntax. Every table name starts with `tp_` (`TABLE` in `_db.js`), so SQL uses `TABLE.<name>` and never a bare name; the dev server translates `INT AUTO_INCREMENT PRIMARY KEY` for SQLite. The functions create the tables only after a statement fails, so a normal request runs no `CREATE TABLE`. Do not use `ON DUPLICATE KEY`, `INSERT IGNORE` or `ON CONFLICT`: read first, then insert or update.
- `env` also holds the variables from a local `.env` file. In production, set them as Space variables.
- `sf dev` (the Spacefast CLI) cannot run Functions, so the project uses its own dev server.

### Layout

| Path | Purpose |
| --- | --- |
| `public/` | Everything the site serves. Its folder layout is the URL layout. |
| `public/*.html` | One file per page. `body[data-page]` names the page, and each page loads one entry module from `public/js/pages/`. |
| `public/css/style.css` | All styles. Tokens are on `:root`. |
| `public/js/pages/` | One entry per page (`scales.js` for `index.html`, `chords.js`, `tunes.js`, `library.js`, `contact.js`). Each calls `start()` from `ui/app.js` with its hooks: `init`, `render`, and for pages with a tab `tab: true`, `steps` and `countIn`. |
| `public/js/core/` | `dom.js` (`$`, `esc`, link and text helpers), `store.js` (`localStorage`), `state.js` (shared state), `page.js` (the hooks of the current page). |
| `public/js/music/` | Pure music logic with no DOM, so Node can test it: `abc.js` (ABC parser), `meter.js`, `scales.js`, `transpose.js`, `chords.js` (chords of a key and the voicing search), `layouts.js` (the buttons, fingers and stretches of each system), `fingering.js` (the button choice), `measures.js` (measures, bar numbers, row packing, play order). |
| `public/js/sources/` | Tune sites. `thesession.js` and `jamda.js` load a tune and give its ABC. `index.js` holds `TUNE_SITES` (label, fetch, ABC, link back and key label per site) and `parseTuneLink`. To add a site, add one module and one `TUNE_SITES` entry. |
| `public/js/ui/` | Shared UI. `app.js` (`start()`: header, Settings, About, Stop, keyboard, first render), `render.js` (draws the current page), `shell.js` (header, Settings panel, About modal, keyboard box and the "Keep me up to date" block), `notation.js` (cards, measures, keyboard diagram), `tab.js` (the tab of a tune or scale, and the click that moves a note), `choices.js` (saved button choices), `player.js` (playback, count-in, Stop, sound on hover), `audio.js` (Web Audio), `forms.js` (the sign-up and contact forms), `library.js` (My library storage and the star), `keys.js` (the grouped key select). |
| `functions/api/` | Spacefast Functions: `subscribe.js` and `contact.js`. |
| `functions/_form.js`, `functions/_db.js` | Helpers for the functions: JSON form reading, the origin and size checks, the bot trap, email check, the table definitions and the post limits. |
| `scripts/` | `dev.js` (local server), `build.js`, `deploy.js`, `db.js`, and `lib/` (the SQLite D1 stand-in, the `sf.jsonc` reader and the file router). |
| `tests/` | Node tests for the music logic, the tune links, the functions and the page policy. |
| `sf.jsonc` | Spacefast config: clean URLs, 301 redirects from the old `.html` URLs, and the page metadata. Spacefast never serves this file. |
| `docs/img/notation.png` | The notation screenshot in `README.md`. The site does not serve it. |
| `public/img/about.jpg`, `public/img/og.png` | The photo in the About modal, and the 1200×630 image for link previews. |
| `public/favicon.svg`, `favicon.ico`, `apple-touch-icon.png` | The icon: a violin-red hexagon with a cream T. |
| `public/robots.txt`, `public/sitemap.xml` | Search engine files. Add each new public page to `sitemap.xml`. |

Other rules:

- URLs have no `.html`: `/`, `/chords`, `/tunes`. Links and asset paths start with `/`.
- SEO: each page has a title with search words, a meta description, a canonical URL, Open Graph tags, and an `<h1>` with a short intro (`.page-intro`). `index.html` has JSON-LD (WebSite and WebApplication).
- Content Security Policy: each page has the same `<meta http-equiv="Content-Security-Policy">`, before its first script. Scripts load from the site only. The inline theme script runs through its `sha256` hash in the policy: after an edit of that script, put the new hash in every page. `connect-src` lists the tune sites and the sample host: add each new host there. `tests/pages.test.js` checks the policy and the hash.
- Links from tune sites: `outLink` in `core/dom.js` makes a link only for an `http:` or `https:` address. Any other address shows as plain text. Escape with `esc` every stored or remote value that goes into `innerHTML`.
- Hosting: Spacefast, with the custom domain tina.pub (DNS at Cloudflare). Never publish the project root: publish `dist/` only.
- Analytics: Spacefast counts views per path at the edge. The pages load no analytics script and set no cookie. Do not add third-party scripts without the owner's approval.

### Key algorithms

- **Button choice (`solve` in `music/fingering.js`):** a Viterbi search picks one button for each note. Its costs are the row, a change of bellows direction, a change of row, the same finger on a new button, and a stretch. Along the rows and Across the rows use different costs. A click on a card sets an override for that note. The click also locks every other note to its current button (`state.locked`), so only the clicked card changes. The choices are saved in `localStorage` per page, system and tune (key `choices`), as `button:dir:midi` per note index. A saved choice applies only if that note has the same pitch and the button still plays it. Reset choices and a new fingering delete the saved choices of that tune.
- **Chord voicings (`chordVoicings` in `music/chords.js`):** every note of a chord must sound in one bellows direction, on one hand, with a different finger per button. The one exception: a finger can hold its reach button and its home button in the same row (for example the low G, `L4′ + L4 + L3` on the pull). A full chord needs the root and the third. A chord without thirds needs the root and the fifth. The costs prefer the left hand, the root in the bass, a span of one octave or less, fewer rows, and no accidental-row buttons.
- **Play order (`playOrder` in `music/measures.js`):** this function unfolds repeats and endings. A 2nd ending ends at a double bar, at a new repeat start, or after as many bars as the 1st ending.
- **Timing:** a step has MIDI notes, a length in beats, an accent level and the cards to light up. The seconds per step are `beats × 60 / tempo`.

### Sound

- Samples come from the gleitz MIDI.js soundfonts on GitHub Pages: `https://gleitz.github.io/midi-js-soundfonts/`.
- The instruments are Harmonica (default), Accordion (MusyngKite) and Bandoneon.
- The file names use flats (`Db4.mp3`).
- Browsers start audio only after a user gesture. `audio.unlock()` must run from a click or a key press.

### Storage

`localStorage` keys use the prefix `concertina:`. Wrap every read and write in `try/catch`. Reset all settings deletes every `concertina:` key.

| Key | Content |
| --- | --- |
| `theme`, `system`, `palette`, `dirStyle`, `sound`, `instrument`, `pinKeyboard` | Settings |
| `styles` | Fingering per tune title |
| `practiceScale`, `practicePattern`, `practiceOctaves`, `practiceTempo`, `practiceLoop`, `skipCountdown` | Scales page |
| `chordKey`, `chordSet`, `chordStyle`, `chordMeter`, `chordTempo`, `chordVoicing`, `chordPicks`, `chordLoop`, `progression` | Chords page (`progression` replaces the old `chordList`) |
| `library`, `subscribed`, `notationIntro` | My library entries, whether this device signed up for news, and whether the learner clicked Understood in the notation intro |
| `tuneTempo`, `tuneSource`, `transpose` | Tunes page |
| `choices` | Button choices per page, system and tune (Scales and Tunes) |

## Conventions

- The pixel constants in `ui/notation.js` (`UNIT` 44, `CARD` 40, `MEASURE_EXTRA`, `GUTTER` 88) and `pages/chords.js` (`CHORD_GAP`, `CHORD_MIN`) must match the sizes in `style.css` (`--card: 40px`, `--lane: 76px`, `--gutter: 88px`, the chord box gap of 1.25rem). On phones `notation.js` reads `--gutter` from CSS.
- Every page is responsive. Only `#output` scrolls sideways. Test at 390px and 1400px wide.
- Colors are tokens on `:root`, with overrides per theme. Never hard-code a color in a rule; add a token and set it for each theme. Only the L and R letters use the hand colors.
- Write UI text in short, plain sentences.
- Every select and number input uses the shared underline style in `style.css` (ink underline, square chevron, green focus). A select in a heading uses `.title-select`.
- Play buttons sit at the end of their `.tune-line` or `.list-tools` row, except on Tunes. There the line reads Play, BPM, Transpose, and Skip countdown sits right under Play (`.play-stack`).
- No rounded corners and no emoji or Unicode icons in controls; icons are inline SVG.
- Keep code comments to one short line, and only for a reason that the code does not show.
- To delete files, use `trash`. Never use `rm`.
- The dev server sends `Cache-Control: no-store`, so a normal reload picks up edits. On the live site, browsers cache the ES modules: do a hard reload (Cmd+Shift+R).

## Testing

1. Run `npm test`. Add a test in `tests/` for new music logic, tune sites or functions.
2. Run `npm run dev`. Load each page at desktop and phone widths and look for console errors.
3. Load the example tunes and play them.

Save test screenshots in `.playwright-mcp/` and delete them with `trash` when done.

## Known issues and open questions

- The octaves of the accidental row are inferred from charts and are not verified. The octaves of the 10 added buttons of the 40-button Wheatstone are guesses. On Jeffries, E major over 2 octaves has no button for D♯6.
- Endings other than 1 and 2 are not supported. ABC chords play their top note only.
- Ideas the owner has not decided on yet:
  - Bars per chord.
  - A loop for the progression.
  - A metronome click.
  - Flashing the cards that change when the System changes.
- Before launch on tina.pub:
  - Add version strings to the file links so that users get each update.
- After launch: add tina.pub to Google Search Console and submit `sitemap.xml`. Check that Spacefast does not add a second title or description tag from `sf.jsonc`.
