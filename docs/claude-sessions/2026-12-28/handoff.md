# Handoff: 2026-12-28

## 1. Goal

The user still found the design generic and asked for two things:

- a design as fluid and attention-grabbing as today's leading products;
- a trip advisor in its own pane: a chatbot people can ask questions and finish a booking with.

## 2. Current state

- **Branch:** `rebuild`. The last commit before this session was `e4fb8d5`. Today's work is committed on top, locally. Check `git log origin/rebuild..` to see whether it was pushed.
- **Works in the demo:** the whole booking through the chat (ask, cards, open a stay, booking card, sign in halfway, book, celebration), at 1280 and 390 px.
- **Tested:**
  - `npm test` in `api`: 30 of 30, 5 of them new (`advisor.test.js`).
  - `npx vite build` in `client`, with the usual warning about a chunk over 500 kB.
  - Scratch browser scripts, with no browser errors and no sideways scrolling: booking through the chat, the classic booking, page transitions and Back, host and admin pages, six pages at 320 px (home, results, property, sign-in, trips, account), reduced motion.
  - Text on photos measured on screenshots, for all nine destinations: at least 4.5:1 for sentences, 3:1 for headings.
  - The real Claude SDK against a local fake server: request, streaming, Bangla text, and history sent back unchanged.
- **Not tested:** a real Claude model, because there is no key. Nobody knows yet how good the answers are. Also real phones, Safari and Firefox.
- **Open questions:** which model to run (Opus 5.6 is suggested; Sonnet 5.6 and Haiku 5.5 cost less), and whether to push.

## 3. Files involved and what changed

| File | Change |
|---|---|
| `api/services/advisor.js`, `api/routes/advisor.js`, `api/models/Chat.js` | New: the conversation with Claude, its five tools, the streaming route with limits, stored chats |
| `api/scripts/pretend-claude.js` | New: stand-in with fixed rules, for the demo and the tests |
| `api/test/advisor.test.js` | New: 5 tests |
| `api/services/bookings.js`, `availability.js`, `search.js` | `quote`, `roomsOn` and an `ids` filter pulled out, so chat and site share them |
| `api/constants.js` | Each destination has its Bangla name and one line |
| `api/.env.example`, `api/scripts/demo.js`, `api/package.json` | `ADVISOR_MODEL`, `ANTHROPIC_API_KEY`; the demo now reads `.env`, but never sends real email |
| `client/src/components/Advisor.jsx` | New: the pane, its cards, the ask bar, the button |
| `client/src/pages/Home.jsx` | Rewritten: full-screen places, the thread between them, ask and search in one card |
| `client/src/pages/Results.jsx`, `Hotel.jsx`, `Trip.jsx` | Photo and lettering on top, folded search on small screens, photos that carry over |
| `client/src/components/ui.jsx`, `Layout.jsx`, `hooks/useFetch.js` | `Lettering`, `Needle`; the pane beside the site; `keep` shows the last answer while loading |
| `client/src/styles.css` | Large rewrite; breakpoints are container queries on `.site` |
| `PRODUCT.md`, `SECURITY.md`, `DESIGN.md`, `README.md`, `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` | Brought up to date |

Paths are inside `Allegio/`, except the documents.

## 4. What failed, and dead ends

- **Media queries for the layout.** With the pane open the page is narrow while the window is wide, so nothing folded. Container queries fixed it.
- **The floating button on every page.** It covered the Search button on the home page and the summary on the booking form. It now stays off pages with their own form.
- **Caching every `useFetch`.** Forms filled from an old answer could overwrite newer data. Caching is now opt-in (`keep`) and only on pages that show things.
- **One outline for the stitched letters.** It looked chunky. Two text layers, a dark edge and a dashed thread, look sewn.
- **Booking steps inside the celebration banner.** Unreadable over a pale sky, so removed there.
- **Scrolling the chat to the end.** Long answers were read from the middle. The question now goes to the top.
- **Impeccable's contrast warning on the home heading.** It stays at 2.7:1 however dark the shade is, because it reads the bare photo. Measured on a screenshot, the heading has 3.5:1 or more and passes.
- **"Trip Advisor" as a name.** Tripadvisor is a trademark. The feature is called "Ask Alloggio".

## 5. Next steps

1. **User:** get Claude API access, set a spend limit, set `ADVISOR_MODEL`, and try about 20 real questions in English and Bangla. Watch for invented facts and for the right dates on the booking card.
2. Adjust the prompt and tool descriptions in `services/advisor.js` from what goes wrong.
3. Try the site on a real iPhone and Android phone: swiping the places, the keyboard in the chat, the date picker.
4. Still open from earlier: change the leaked secrets, try real email and Google sign-in, real properties before launch, pull request into `main`.
