# Contributing to Tina Pub

Thank you for your help. This page tells you how to set up the project and how to send a change.

## Set up

1. Install [Node](https://nodejs.org/) 22.13 or later. The project has no npm dependencies, so you do not run `npm install`.
2. Clone the repository.
3. Run `npm run dev` and open http://localhost:4400.

The dev server runs the same parts as production:

- The pages and assets in `public/`, with clean URLs (`/chords` serves `chords.html`).
- The server functions in `functions/`, for example `POST /api/contact`.
- A local SQLite database in `.data/dev.sqlite`. Production uses MySQL through the same API.

If port 4400 is busy, run `PORT=4401 npm run dev`.

## Find your way

- `AGENTS.md` is the full specification: the notation, every page, the folder layout, the storage keys and the conventions. Read it before a large change.
- `DESIGN.md` is the visual design system.
- `public/js/music/` holds the music logic. It has no DOM code, so you can test it in Node.
- `public/js/pages/` holds one entry file per page.

## Check a change

1. Run `npm test`. Add a test in `tests/` for new music logic, a new tune site or a new function.
2. Open each page that you changed at 390px and 1400px wide. Look for console errors.
3. On the Tunes page, load the example tunes and play them.

## Rules

- Use plain HTML, CSS and JavaScript ES modules. Do not add a framework, a build step or an npm dependency without a talk first.
- Do not add third-party scripts, such as analytics.
- Server SQL must work in MySQL and in SQLite. `AGENTS.md` lists the rules.
- Colors are CSS tokens. Do not hard-code a color in a rule.
- Write UI text in short, plain sentences.
- Write a code comment only when the code cannot show the reason.

## Send a change

1. Make a branch from `trunk`.
2. Keep each pull request to one change, and describe what a learner sees differently.
3. The owner reviews, merges and deploys.
