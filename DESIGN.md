---
name: Tina Pub
description: A practice tunebook for the Anglo concertina, bound in bottle-green cloth with white engraved pages.
colors:
  bg: "#fcfcfa"
  paper: "#ffffff"
  ink: "#161616"
  muted: "#5c5c55"
  line: "#d9d9d1"
  rule: "#161616"
  lane-line: "#e2e2db"
  card-line: "#3a3a35"
  panel: "#f1f2ee"
  accent: "#1e5a3c"
  accent-bg: "#e3eee6"
  focus: "#2f7a52"
  rubric: "#b3261e"
  rubric-ink: "#ffffff"
  rubric-bg: "#f8e3e1"
  missing: "#b3261e"
  go: "#1e5a3c"
  go-ink: "#ffffff"
  cloth: "#1e3b2c"
  cloth-deep: "#152b20"
  gilt: "#c8a04a"
  gilt-hi: "#f2dfa8"
  highlight: "#eef3ef"
  key-line: "#8a8a82"
  hand-left: "#1f56c4"
  hand-right: "#23883f"
  dark-bg: "#121413"
  dark-paper: "#1b1e1c"
  dark-ink: "#ecebe4"
  dark-muted: "#a6a79d"
  dark-line: "#323632"
  dark-rule: "#8f918a"
  dark-lane-line: "#2c302d"
  dark-card-line: "#9a9c94"
  dark-panel: "#222623"
  dark-accent: "#8fc9a5"
  dark-accent-bg: "#1d3327"
  dark-rubric: "#e5574a"
  dark-rubric-ink: "#160c0b"
  dark-rubric-bg: "#3a1d1a"
  dark-missing: "#ff7b6e"
  dark-go-ink: "#0f1a14"
  dark-cloth: "#0e2419"
  dark-cloth-deep: "#08170f"
  dark-gilt: "#d4b068"
  dark-gilt-hi: "#f4e4b4"
  dark-highlight: "#243028"
  dark-key-line: "#6e7069"
  dark-hand-left: "#8fb2ff"
  dark-hand-right: "#6fd896"
  pub-bg: "#2a1912"
  pub-paper: "#36211a"
  pub-ink: "#f5e6cc"
  pub-muted: "#cdb093"
  pub-line: "#553628"
  pub-rule: "#b8946f"
  pub-lane-line: "#4a2f23"
  pub-card-line: "#c8a684"
  pub-panel: "#3f271d"
  pub-accent: "#eaa53f"
  pub-accent-bg: "#4d331c"
  pub-rubric: "#ef6a4f"
  pub-rubric-ink: "#2a1912"
  pub-rubric-bg: "#4f2318"
  pub-missing: "#ff8a70"
  pub-cloth: "#6b1d14"
  pub-cloth-deep: "#50150e"
  pub-gilt: "#eeb04d"
  pub-gilt-hi: "#fde7bd"
  pub-highlight: "#4a2e21"
  pub-key-line: "#8c6a52"
typography:
  display:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "2.75rem"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  headline:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  field:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  label:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.5
  gilt-caps:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 800
    lineHeight: 1.5
    letterSpacing: "0.2em"
  tab-finger:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  tab-pitch:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.15
  book:
    fontFamily: "Libertinus Serif, Georgia, serif"
    fontSize: "0.95rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.06em"
    fontFeature: "smcp"
  logo:
    fontFamily: "Libertinus Sans, Atkinson Hyperlegible Next, sans-serif"
    fontSize: "1.6rem"
    fontWeight: 700
    lineHeight: 0.85
    letterSpacing: "-0.01em"
  mono:
    fontFamily: "ui-monospace, SF Mono, Menlo, Consolas, monospace"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: "0"
  badge: "10px"
  round: "50%"
spacing:
  hairline: "1px"
  measure-pad: "8px"
  key-gap: "8px"
  card: "40px"
  unit: "44px"
  lane: "76px"
  gutter: "88px"
  gutter-phone: "44px"
  page-x: "2.5rem"
  page-x-phone: "1rem"
  section-gap: "2.25rem"
  field-gap: "1.75rem"
  max-width: "1440px"
components:
  cloth-band:
    backgroundColor: "{colors.cloth}"
    textColor: "{colors.gilt}"
    padding: "0.85rem 2.5rem"
  nav-link:
    textColor: "{colors.gilt}"
    typography: "{typography.gilt-caps}"
    padding: "0.55rem 0"
  nav-link-current:
    textColor: "{colors.gilt-hi}"
  band-button:
    textColor: "{colors.gilt}"
    typography: "{typography.gilt-caps}"
    rounded: "{rounded.none}"
    padding: "0.45rem 0.85rem"
  band-button-hover:
    backgroundColor: "{colors.cloth-deep}"
    textColor: "{colors.gilt-hi}"
  title-select:
    textColor: "{colors.accent}"
    typography: "{typography.display}"
    rounded: "{rounded.none}"
    padding: "0 1.9rem 0.05rem 0"
  field-select:
    textColor: "{colors.ink}"
    typography: "{typography.field}"
    rounded: "{rounded.none}"
    padding: "0.3rem 1.6rem 0.3rem 0.1rem"
  field-select-focus:
    backgroundColor: "{colors.accent-bg}"
  play-button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.none}"
    padding: "0.6rem 1.35rem"
    height: "2.75rem"
  play-button-playing:
    backgroundColor: "{colors.rubric}"
    textColor: "{colors.rubric-ink}"
  stop-all:
    backgroundColor: "{colors.rubric}"
    textColor: "{colors.rubric-ink}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.5rem"
    height: "3rem"
  segmented-option:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.35rem 0.85rem"
  segmented-option-checked:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    width: "{spacing.card}"
    padding: "5px 0 4px"
  card-hover:
    backgroundColor: "{colors.highlight}"
  card-picked:
    backgroundColor: "{colors.accent-bg}"
  card-playing:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
  card-missing:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.missing}"
  measure:
    rounded: "{rounded.none}"
    padding: "0 8px"
    height: "228px"
  key:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.round}"
    width: "54px"
    height: "62px"
  key-finger:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bg}"
    rounded: "{rounded.badge}"
    height: "20px"
  key-lit:
    backgroundColor: "{colors.rubric-bg}"
  chord-action:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
    height: "1.75rem"
    padding: "0 0.4rem"
  chord-play:
    backgroundColor: "{colors.go}"
    textColor: "{colors.go-ink}"
    rounded: "{rounded.none}"
    height: "1.75rem"
  pint-button:
    backgroundColor: "{colors.cloth}"
    textColor: "{colors.gilt-hi}"
    rounded: "{rounded.none}"
    padding: "0.7rem 1.35rem"
  tune-textarea:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    typography: "{typography.mono}"
    rounded: "{rounded.none}"
    padding: "0.85rem 1rem"
---

# Design System: Tina Pub

## Overview

**Creative North Star: "The Tunebook"**

Each scale, chord set and tune is a page in the player's own tunebook. The model is a bound session tunebook such as O'Neill's Music of Ireland. A bottle-green cloth band with gilt capitals binds the top of every page. Under it, white stock carries engraved lines of bars in black ink. One rubric red marks the note that sounds now and the control that stops it.

The system is dense and quiet. The learner reads it from a chair, at arm's length, with both hands on the instrument. All working type is one hyperlegible sans in heavy weights. A book serif in small caps appears only where a printed tunebook uses it: lane names, bar numbers, roman numerals and rest marks. Corners are square. One hairline weight draws every rule, lane and bar line. The settings read as the printed tune-header line of a tunebook. During playback the current line of bars keeps full ink and the rest of the page drops back.

The three themes recolor one system. Light is the green cloth book. Dark is the same book at night. Pub turns the cloth violin red, the gilt whisky amber and the page dark table wood. Structure, type and shape stay the same in all three.

**Key Characteristics:**
- A cloth band with gilt capitals and a double gilt rule binds the top of every page.
- White stock with black engraving ink. The page is near-white (#fcfcfa) and never cream.
- One hairline weight (1px) for all rules. Repeat signs and final bars are the only heavy lines.
- Square corners everywhere, except the instrument buttons and the portrait, which are round objects.
- Rubric red marks only the sounding note, the lit button and Stop.
- States print as marks: hairline at rest, filled when picked, reversed when playing, struck through when no button plays the note.

## Colors

The palette is a bookbinder's palette: cloth, gilt, paper, ink and one rubric red, recolored per theme on `:root[data-theme]`.

### Primary
- **Bottle-Green Cloth** (cloth, cloth-deep): the header band, the About dialog head and the "Buy me a pint" button. The deep tone draws the inner line of the double rule and the hover state of band buttons.
- **Gilt** (gilt, gilt-hi): all type and rules on the cloth. Gilt-hi marks the current nav item, hovers on the band, and the text selection.
- **Binding Green** (accent, accent-bg, focus): the title select, links, picked cards and the focus ring. Accent-bg tints a picked card and a focused field.

### Secondary
- **Rubric Red** (rubric, rubric-ink, rubric-bg, missing): the ring around the playing card, the Play button while it plays, the Stop button, and the lit keyboard button. Missing uses the same red to strike a card that no button can play.
- **Go Green** (go, go-ink): the small play button on each chord box. In Light it equals the accent. In Dark and Pub it follows the theme accent.

### Tertiary
- **Hand Colors** (hand-left, hand-right): only the L and R letters on cards and the keyboard side labels. The user picks one of three palettes: blue-green (default), blue-orange (#1f56c4 / #c45a08) or purple-teal (#7a3db8 / #0b7d7d). Dark and Pub use lighter pairs (blue-orange #8fb2ff / #ffa461, purple-teal #cba2f7 / #5ed6d6).

### Neutral
- **Page White** (bg): the page and the Settings panel.
- **Paper** (paper): the face of a card, a keyboard button and the textarea.
- **Engraving Ink** (ink, rule): text, card fills while playing, the Play button, the segmented frame and every bar line.
- **Pencil** (muted): field labels, meta lines, pitch names, lane names and bar numbers.
- **Hairlines** (line, lane-line, card-line, key-line): line separates sheet sections. Lane-line draws the three faint lanes. Card-line frames a card. Key-line rings a keyboard button.
- **Panel** (panel): the hover fill of fields, segments and small buttons.
- **Highlight** (highlight): the hover fill of a card or column, and the active half of a keyboard button.

### Theme mapping

| Role | Light | Dark | Pub |
| --- | --- | --- | --- |
| Cloth | bottle green | deeper green | violin red |
| Gilt | gilt | pale gilt | whisky amber |
| Page | near-white | green-black | table wood |
| Accent | binding green | sage | whisky amber |
| Rubric | rubric red | warm red | orange red |

Each theme also sets `--overlay` (count-in veil), `--scrim` (behind Settings and About), `--shadow`, and two chevron data URIs (`--chevron`, `--chevron-accent`) whose stroke matches ink and accent.

### Named Rules
**The One Rubric Rule.** Red marks the sounding note, the lit button and Stop. Nothing else on the page is red, except a struck card with no button.

**The Token Rule.** Every color is a custom property set for all three themes. A new color needs a new token with a value in Light, Dark and Pub.

**The Hand Letter Rule.** Hand colors color only the L and R letters and the keyboard side labels. They never fill a surface.

## Typography

**Display Font:** Atkinson Hyperlegible Next (with system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Atkinson Hyperlegible Next, weights 400, 600 and 800
**Book Font:** Libertinus Serif (with Georgia, serif), regular, small caps
**Logo Font:** Libertinus Sans 700, loaded for the letters of "TinaPub" only
**Mono Font:** ui-monospace stack, for ABC input only

**Character:** A heavy, open sans carries every working word, so a learner reads fingers and settings from a distance. A quiet book serif in small caps gives the page its printed voice.

### Hierarchy
- **Display** (800, 2.75rem, 1.05; 2rem on phones): the sheet title with its select, for example "C major scale". It is the largest mark on the page.
- **Headline** (800, 1.6rem, 1.15): other section heads, such as My chords and the Settings head (1.4rem).
- **Title** (800, 1.25rem): the keyboard head and the colophon h1 at the end of `main`.
- **Body** (400, 16px, 1.5, tabular numerals): hints, the colophon text (max 68ch) and About text.
- **Field** (600, 1rem): the values in selects and number inputs.
- **Label** (600, 0.8125rem): field labels, meta lines, segment text and small buttons.
- **Gilt caps** (800, 0.8125rem, 0.2em tracking, uppercase): nav links and band buttons on the cloth. Play and Stop use the same treatment in ink (0.875rem, 0.12em to 0.14em).
- **Tab finger** (800, 1.25rem, -0.02em): the finger numeral, the largest glyph on a card. The hand letter is 1rem.
- **Tab pitch** (400, 0.75rem): the note name with a subscript octave. In "Only note" mode it grows to 800, 1.05rem.
- **Book** (Libertinus Serif, 0.95rem, small caps, 0.06em): lane names in the gutter. Bar numbers (0.85rem), chord roman numerals (1rem) and rest marks use the same face.

### Named Rules
**The Biggest Finger Rule.** On a card, the finger numeral is the largest glyph. The pitch stays small and muted.

**The Book Voice Rule.** Libertinus Serif appears only for lane names, bar numbers, roman numerals and rest marks. All controls and headings use Atkinson Hyperlegible Next.

## Layout

The page is one column of sheets, max width 1440px, with 2.5rem side padding (1rem on phones) and a 2.25rem gap between sheets. Each sheet after the first starts with a 1px ink rule. The cloth band is sticky and shares the 1440px width.

The sheet head puts the title on the left and the tune-header line on the right, aligned to the baseline. The tune-header line is a row of inline fields joined by middots, with Play at its end. Under it, one quiet row holds the fingering toggle, the meta line and the legend, closed by a 1px line. On phones the middots drop and the fields wrap.

The tablature is a horizontal grid. Only `#output` scrolls sideways.
- An 88px gutter (44px on phones, with short lane names) holds the lane names.
- Each bar has three lanes of 76px, in the order accidental row, C row, G row.
- Each note column is 44px wide and holds a 40px card. A bar adds 18px (8px padding per side plus borders).
- Chord boxes wrap with gaps of 3rem by 1.25rem and are at least 190px wide.
- The pixel constants in `app.js` (UNIT 44, CARD 40, GUTTER 88, MEASURE_EXTRA 18, CHORD_GAP 20) must match `--card`, `--gutter` and the bar padding in `style.css`.

The keyboard diagram shows two hands side by side, with each row offset by 16px (12px on phones). The Pin toggle fixes it to the bottom of the viewport at max 50vh. The breakpoint is 700px. Print hides the band, the controls and the keyboard.

## Elevation & Depth

The page is flat. Depth comes from rules, ink reversal and opacity. Shadows appear only on layers that float over the page.

### Shadow Vocabulary
- **Panel shadow** (`box-shadow: -16px 0 40px var(--shadow)`): the Settings panel that slides in from the right.
- **Dialog shadow** (`box-shadow: 0 18px 50px var(--shadow)`): the About dialog.
- **Pinned keyboard** (`box-shadow: 0 -10px 30px var(--shadow)`): the keyboard when pinned to the bottom.
- **Stop shadow** (`box-shadow: 0 8px 22px var(--shadow)`): the floating Stop button during playback.

### Named Rules
**The Ink Recedes Rule.** During playback, the line of bars that holds the playing card keeps full ink. Other lines drop to 0.28 opacity over 0.3s.

**The Flat Page Rule.** Nothing on the page itself casts a shadow. Only the panel, the dialog, the pinned keyboard and Stop float.

## Shapes

All rectangles have square corners (0 radius): cards, bars, buttons, segments, fields, the textarea, the panel and the dialog. Fields have no box; they are a 2px ink underline (3px accent under the title select). Round shapes are reserved for round objects: the concertina buttons (54 by 62px ovals, 46 by 54px on phones), the finger badge (10px radius pill) and the About portrait.

Rules use one 1px weight. Three marks break it on purpose, as engraved music does:
- A repeat sign is a 4px double line.
- The final bar is thin-thick: a 3px line with a 1px line 3px inside it.
- The cloth band ends in a 4px double gilt rule (1px gilt, 2px cloth-deep, 1px gilt).

Accidental-row keys use a dashed ring to set them apart from the C and G rows.

## Components

### Cloth Band
Character: the book's binding.
- Sticky, cloth background, gilt text, closed by the double gilt rule.
- The logo stacks "Tina" over "Pub" in Libertinus Sans, line height 0.85.
- Nav links are gilt caps. The current page is gilt-hi with a 2px underline. Hover grows a 40% underline from the left (0.25s, cubic-bezier(0.16, 1, 0.3, 1)).
- About and Settings are square buttons with a 55% gilt hairline. Hover and open fill them with cloth-deep. The gear turns 60deg when Settings is open.
- On phones the nav moves to a second row of three equal tabs, under a 35% gilt hairline.

### Tune-Header Line
Character: the printed line above a tune, for example "Normal · 2 octaves · 80 BPM".
- Inline fields: a muted label (often visually hidden), an ink value with a 2px ink underline, and a muted unit.
- A muted 800-weight middot separates fields.
- Hover fills the field with panel. Focus turns the underline to focus green and fills accent-bg, with no outline.
- Selects use a custom square chevron. The title select is accent with a 3px accent underline and a 20px chevron.

### Play and Stop
Character: a solid ink block with a printed label.
- **Play:** ink fill, bg text, uppercase 800 with 0.12em tracking, min height 2.75rem, a 14px icon before the label. Active moves it down 1px.
- **Playing:** the same button turns rubric and shows the Stop icon.
- **Stop all:** a rubric block (min height 3rem) that floats under the band during playback on every page, for touch screens without Escape.
- **Disabled:** 0.35 opacity.

### Segmented Control
Character: one ink frame divided by ink hairlines.
- Label type, 0.35rem by 0.85rem padding.
- Hover fills panel. Checked reverses to ink with bg text. Focus draws a 2px focus outline 2px out.
- The Pin toggle and Reset all use the same ink frame and the same reversal.

### Tab Card
Character: an engraved note block.
- 40px wide, paper face, 1px card-line frame, square.
- Top to bottom: muted pitch, hand letter plus finger numeral, then the bellows mark (an SVG arrow pair or PUSH / PULL in 0.75rem 800).
- A 10px cycle icon in the top-right corner marks a note with more than one button. It turns accent on hover.
- **Joined:** neighbour cards in the same lane and bellows direction drop their shared borders and bridge the 6px gap, so they read as one block.
- **Hover:** highlight fill. **Picked:** accent-bg fill and accent frame.
- **Playing:** ink fill, bg text, and a 3px rubric outline 2px out.
- **Missing:** missing frame and text, with a 1px diagonal strike from bottom-left to top-right.
- A hold line is a 2px ink bar at 0.45 opacity.

### Bar Lines and Lines of Bars
- Each bar is a box closed by 1px rule lines. The three lanes are 1px lane-line hairlines.
- The bar number sits above the first bar of each line in the book face.
- A volta bracket is a 1px top and left rule over 65% of the bar, labelled "1." or "2." in 600, 0.75rem.
- Chord boxes are fully framed and draw their lanes on the box. A chord head above the box holds the name (800, 1.15rem), the roman numeral in the book face, and square 1.75rem action buttons.

### Chord Actions
- Cycle, add and remove are square hairline buttons on bg in muted text. Hover turns text and frame to ink.
- Add turns solid ink when the chord is in My chords. Remove has an ink frame and reverses on hover.
- The chord play button is a solid go block. Hover brightens it by 12%.

### Keyboard Keys
Character: the concertina button seen from above.
- An oval split in two halves: push on top, pull below, divided by a 1px line.
- 1px key-line ring. Accidental-row keys use a dashed ring. Hover turns the ring to ink.
- A 20px ink badge at the top right shows the finger.
- **Lit:** the sounding half fills rubric-bg, and the key gets a 2px rubric ring.

### Settings Panel and About
- Settings is a 380px panel on bg, with a 1px rule edge, sliding in from the right (0.32s, cubic-bezier(0.16, 1, 0.3, 1)) over the scrim. Group legends are muted 800, 0.75rem, uppercase, 0.14em tracking.
- About is a 452px square dialog. A 14px cloth strip with a double gilt rule forms its head. The portrait has a rule ring, a bg gap and a gilt ring. The "Buy me a pint" button is cloth with a gilt-hi label and an inset double gilt frame.

### Count-in
- A full-screen overlay veil with one numeral in 800 at clamp(6rem, 22vw, 14rem). Each number pops from 1.35 scale in 0.45s. Reduced motion turns this and all other transitions off.

## Do's and Don'ts

### Do:
- **Do** set every color as a token on `:root` with values for Light, Dark and Pub.
- **Do** draw rules, lanes, frames and bar lines at 1px. Use the 4px double line only for repeats and the cloth band, and the thin-thick line only for the final bar.
- **Do** keep corners square on every rectangle. Keep round shapes for the instrument buttons, the finger badge and the portrait.
- **Do** show state as a printed mark: hairline at rest, accent fill when picked, ink reversal with a rubric ring when playing, a diagonal strike when no button plays the note.
- **Do** make the sheet title the largest mark on the page (2.75rem, 2rem on phones).
- **Do** write settings as inline fields in the tune-header line, joined by middots, with Play at the end of the line.
- **Do** keep the finger numeral the largest glyph on a card.
- **Do** keep the 44px column, 40px card and 88px gutter in step between `app.js` and `style.css`.

### Don't:
- **Don't** use red for anything other than the playing note, the lit button, Stop and a struck card.
- **Don't** use a cream or tinted page in Light. The page stays near-white (#fcfcfa).
- **Don't** put Libertinus Serif on controls, headings or body text.
- **Don't** add a shadow to anything that sits on the page. Shadows belong to the panel, the dialog, the pinned keyboard and Stop.
- **Don't** add a running head, kicker or eyebrow above the sheet title.
- **Don't** use hand colors on surfaces or on any text except the L and R letters and the keyboard side labels.
