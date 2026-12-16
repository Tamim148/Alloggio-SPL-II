# Handoff: 2026-12-16

## 1. Goal

The user found the rebuilt client too basic and generic. They asked for:

- research into how leading booking sites design their buttons, views and interactions;
- a cross-check with the design skills (Impeccable, Apple HIG, Emil Kowalski's design engineering);
- a redesign with emotion, covering buttons, views, interactions and colour.

Decisions the user made, through the question dialog:

- **Direction:** keep the nakshi kantha world and push it much further. No new look.
- **Feeling:** trip excitement.
- **Screens:** all of them (home and search, results, property and booking, trips, host, admin).

## 2. Current state

- **Branch:** `rebuild`. The user pushed it to GitHub between sessions and the commits were reworded. The last commit before this session was `00b4b9f`. Today's work is committed on top, locally and not pushed (see `git log`).
- **Tested:**
  - `npm test` in `api`: 25 of 25 pass.
  - `npx vite build` in `client` passes, with the usual warning that a chunk is over 500 kB.
  - Impeccable's detector reports nothing.
  - A scratch Playwright script ran the full journey twice, at 1280 and 390 px, with no browser errors. The journey covered signing in, "Choose dates" with no dates (it focuses the date input), choosing a room with the stepper, booking, the celebration, trips and the filter sheet. Host and admin pages were captured at both widths.
- **Not tested:** real iPhone and Android devices. In particular, nobody has checked that the native date picker opens when the big date face is tapped on iOS Safari. Firefox and Safari desktop were not tried either.
- **Research sources:** Baymard (accommodation UX, split view), Koto's 2025 Tripadvisor rebrand, the Airbnb 2025 release, and screenshots of Booking.com and ShareTrip. GoZayaan never got past its loading spinner and Tripadvisor blocked the automated browser, so neither was seen.
- **Open questions:** whether to push this commit. Also still open from earlier: the leaked secrets need changing.

## 3. Files involved and what changed

| File | Change |
|---|---|
| `Allegio/client/src/styles.css` | Rewritten around the stitch (`--seam`): stitched buttons with a running thread when busy, joined date control, steppers, chips, filter bar, result cards with a price column, stitched-in room cards, the phone booking bar, booking steps, the celebration banner, sheets, motion. Control borders raised to 3.4:1 (`--edge`) |
| `components/StayDates.jsx` | Native date input under a big date face; the two dates are one control with a nights pill |
| `components/ui.jsx` | New `Stepper`, `Steps`, `Loading` (stitch loader); `Stay` has `sew` to draw the stitch in once |
| `components/SearchBar.jsx` | Steppers for guests and rooms, search icon |
| `format.js` | `dateParts`, `untilText` ("In 12 days") |
| `pages/Results.jsx` | Sidebar replaced with type chips, a Filters sheet (Close, Clear all, "Show N stays") and sort; new result card with the total for the nights |
| `pages/Hotel.jsx` | Room steppers; the Reserve button names what is missing and takes you there; phone booking bar |
| `pages/Book.jsx` | Steps, property photo, busy stitch |
| `pages/Trip.jsx`, `pages/Trips.jsx` | Celebration after booking, countdown tags |
| `pages/Home.jsx` | Stitched headline, type icons, dark host band with a gold button |
| Other pages | `aria-busy` on buttons that wait for the server |
| `DESIGN.md` | Rewritten for the new system: where the stitch appears and what it means, tokens, behaviour, motion |
| `docs/ROADMAP.md` | Design pass ticked; map view note |

## 4. What failed, and dead ends

- **Screenshotting several sites into one `--out` folder.** Each run overwrote the last one's files. Give each site its own folder.
- **GoZayaan and Tripadvisor screenshots.** One stayed on its spinner and the other blocked the automated browser. Fetching GoZayaan's page as text returned only the word "GoZayaan".
- **Blank results photos in full-page screenshots.** These come from lazy loading, not missing data: every sample hotel has photos.
- **The first test run.** It failed on `getByText("Free Wi-Fi")`, which matched three elements. Scope the lookup to the dialog.
- **A pseudo-element stitch on top of the phone booking bar.** The detector flagged it as a side stripe. A `border-top: 2px dashed` now draws the same line.
- **Impeccable's finish-reviewer agent.** It does not exist in this harness, so it was not run. The Apple HIG check stood in for it. Contrast was computed, and the fixes were the 3:1 control borders and a Close button on the sheet.

## 5. Next steps

1. **User:** decide whether to push the design commit.
2. Try the date fields on a real iPhone and Android phone: tap the face, check the picker opens, check that keyboard entry still works on desktop.
3. Map view beside the results, which Baymard's research strongly supports. Needs coordinates per property and a map provider.
4. Browser tests in the repo: the scratch Playwright flow could become one.
5. Still open from 2026-12-14: change the leaked secrets, try real email and Google sign-in, real properties before launch.
