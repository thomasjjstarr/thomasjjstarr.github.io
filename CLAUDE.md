# thomasjjstarr.github.io

Thomas Starr's portfolio site and the **Math Arcade**, a set of free browser
math games for elementary students. Plain HTML, CSS and JavaScript. No build
step, no framework, no package.json at the top level.

## Rules that always hold

1. **Merging to `main` puts changes live for students.** GitHub Pages publishes
   `main` to thomasjjstarr.com. Always work on a branch and open a pull request.
   Never push to `main`, and never merge a PR, unless Thomas has said yes to that
   exact change. A hook in `.claude/settings.json` blocks direct pushes to `main`,
   so going live always means merging the reviewed pull request.
2. **No student data.** Students are children, so COPPA and FERPA apply. Never
   add sign-ins, forms, names, emails, analytics, trackers, ads, cookies,
   fingerprinting, `fetch`/`XMLHttpRequest`/`sendBeacon`/WebSocket calls to any
   server, or anything that sends data off the device. Progress lives only in
   the browser's `localStorage`.
3. **No outside scripts or fonts.** Every `<script src>`, stylesheet and font
   must load from this repo. Fonts are self-hosted in `fonts/` (no Google Fonts
   or other font service). Don't add outside resources (CDNs, font services,
   embeds, iframes, pixels, widgets). To add a font or weight, download its
   files into `fonts/`, add `@font-face` rules there, and keep `fonts/OFL.txt`.
4. **Keep it original.** No Nintendo (or other company) names, characters, art,
   music, sound effects or exact lines. Mario-style ideas are fine only in our
   own words and our own art (for example, the "other castle" wink).
5. **No City Church / CCA branding in the games.** The games carry no school
   branding. The résumé, About and Projects pages may name City Church Academy
   as a past job; leave those alone.
6. **Don't rename `localStorage` keys** (`ccaXP`, `ccaBadges`, `ccaCastle`,
   `ccaGamesPlayed`, `ccaHS_*`, `ccaMastery`, `ccaAddMastery`, `ccaSubMastery`,
   `ccaDivMastery`, `mqcStorySeen`, `mqcPassages`). The `cca` prefix is
   internal. Renaming a key wipes every student's progress.
7. **Teacher test link stays hard to guess.** The hidden-passage test panel
   turns on with `?zl=starrlight7` (or `window.MQP_TEST`). Don't print that
   value on any student-facing page, and don't switch it back to something
   obvious like `?passages=show`.
8. **Motion and touch.** Games are played on school Chromebooks, iPads and
   phones. Every control needs a tap target, not only a key. Respect
   `prefers-reduced-motion` for new animation.

## How to write code

Thomas's rule, in his words:

> Follow YAGNI principles. Reuse what already exists before writing anything new. Make the smallest complete change that fully solves the task. Prefer built-in/native solutions over custom components. Never cut validation, error handling, security, or accessibility. If a one-line solution works, use the one-line solution.

## File layout

| File | What it is |
| --- | --- |
| `index.html`, `about.html`, `resume.html`, `projects.html`, `philosophy.html`, `contact.html`, `teacheros.html` | Portfolio pages |
| `math-arcade.html` | Arcade hub and title screen (badges, XP, links to Practice and Challenge) |
| `arcade-practice.html` | Practice menu: links to the four drill games |
| `arcade-challenge.html` | Challenge menu: links to Laser Blaster and Math Quest: Castle |
| `arcade-addition.html`, `arcade-subtraction.html`, `multiplication-facts.html`, `arcade-division.html` | Fact drill games (same structure: `#screen-home`, `#screen-quiz`, `#screen-results`) |
| `arcade-blaster.html` | Laser Blaster canvas game (waves, boss every 3rd wave) |
| `arcade-rpg.html` | Math Quest: Castle (map, battles, doors, obstacles to jump or dodge, JUMP button) |
| `arcade-castle-story.js` | Castle cut scenes (Zorbo the Quizard, Golden Pencil). Wraps game functions; loaded after the main script |
| `arcade-castle-passages.js` | Castle hidden passages and their three mini games; teacher test panel |
| `arcade-art.js` | Shared pixel icons and the reacting alien (all arcade pages) |
| `arcade-fx.js` | Shared visual effects for the drill games, menus and Blaster (visual only, no storage) |
| `starr.css` | Shared Starr design layer for the seven portfolio pages, linked after each page's own styles (not used by the arcade) |
| `fonts/` | Self-hosted fonts: `arcade.css` (Press Start 2P, Outfit) for arcade pages, `portfolio.css` (Cormorant Garamond, Atkinson Hyperlegible Next) for portfolio pages, woff2 files, `OFL.txt` license |
| `Rise360-Math/` | Exported Rise 360 course; don't edit by hand |
| `tests/` | Saved checks (not published; see below) |
| `_config.yml` | Keeps `CLAUDE.md` and `tests/` off the published site |

New Castle features follow the existing pattern: a separate `arcade-castle-*.js`
file that wraps game globals, plus one `<script src>` line in `arcade-rpg.html`.

## Checks

Run before every PR that touches the arcade:

```
cd tests && npm install && npm test
```

`tests/run-checks.mjs` loads every arcade page in a simulated browser (jsdom)
and checks: no script errors on load, only local scripts, no trackers or data
sending, no City Church or Nintendo names in the games, drill games play a
round, Blaster launches, the Castle opening cut scene plays and skips, obstacles
and the JUMP button exist, and the hidden-passage panel shows only with the test
link. It does not judge how things look; use the play-tester below for that.

## Play-testing at phone and tablet sizes

`.mcp.json` adds the Playwright browser tool (`@playwright/mcp`). To play-test:

1. Serve the repo locally: `python3 -m http.server 8000` (or `npx serve .`).
2. Open `http://localhost:8000/math-arcade.html` with the Playwright tool.
3. Resize to each size and play a little at each:
   - Phone: 390 × 844
   - Small Chromebook: 1366 × 768
   - Tablet: 820 × 1180 (portrait) and 1180 × 820 (landscape)
4. Check that buttons are tappable and not cut off, the Castle D-pad and JUMP
   button work by tapping, cut scenes advance by tapping and SKIP works, and the
   browser console shows no errors.
5. For hidden passages, add `?zl=starrlight7` to `arcade-rpg.html`.

Report what you saw at each size in the PR.

## Before opening a PR

- Run the checks above.
- Ask the `kid-safety-reviewer` agent (`.claude/agents/`) to review the diff.
- Say in the PR what changed for students and what wasn't tested.
