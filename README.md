<div align="center">

# Tina Pub

**🪗 Tool to learn and practice the concertina and other bisonoric bellows instruments.**

Scales, chords and tunes in a tab that shows you which button to press, with which finger, and which way to move the bellows.

**[https://tina.pub](https://tina.pub)**

</div>

---

## What you can do

| | |
| --- | --- |
| 🎼 **Scales** | Pick a scale and a pattern. Set the tempo and play along. |
| 🎶 **Chords** | See the chords of any key. Build your own progression and play it in any meter. |
| 📜 **Tunes** | Paste a link from The Session or Jam-da, or a tune in ABC notation, and get a tab you can play along with. |

## The concertina notation

Each note is a card. A card shows the note, the hand and finger, and the bellows direction.

<img src="docs/img/notation.png" width="460" alt="Sample cards for C5 and D5 in the three notations: Symbols, Arrows and Only the notes">

```
  C₅     ← the note
  R1     ← right hand, index finger
  ×      ← push (close the bellows)
```

- **L** is the left hand. **R** is the right hand.
- **1** index · **2** middle · **3** ring · **4** pinky
- **×** push · **○** pull. Settings can show arrows instead: **→←** push · **←→** pull.
- **′** means stretch to an outer button.
- **↻** means another button can play this note. Click it to try it.
- **Only the notes** hides the hand, the finger and the direction, for players of other instruments.

Cards with the same bellows direction join into one block.

## Run it

You need [Node](https://nodejs.org/) 22.13 or later. There is nothing to install.

```sh
npm run dev
```

Then open http://localhost:4400. The local server runs the pages, the sign-up and contact forms, and a local database.

```sh
npm test
```

To help build Tina Pub, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Thanks

- The sound samples come from [MIDI.js Soundfonts](https://github.com/gleitz/midi-js-soundfonts).
- The button layouts come from the 30-button charts on [concertina.info](https://www.concertina.info/). The octaves of the 10 added buttons of the 40-button Wheatstone are guesses.
- Tunes load from [The Session](https://thesession.org/) and [Jam-da](https://jamda.app/).

## License

Tina Pub is free software under the [GNU Affero General Public License v3.0](LICENSE) (`AGPL-3.0-only`). If you run a changed copy as a website, you must offer its full source to the users of that site.

---

<div align="center">
Made for self-taught concertina players.
</div>
