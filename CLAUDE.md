# Alloggio

Stays booking for Bangladesh. API in `Allegio/api`, client in `Allegio/client` (the folder name is an old misspelling; the brand is **Alloggio**).

## Every session

**Start:** before anything else, read the `handoff.md` in the newest dated folder of `docs/claude-sessions/`. Open older ones when it points to them or the task continues earlier work. Compare its branch and commit with `git status` and `git log`; where they differ, git is right.

**End:** before your last reply in a session that changed or decided something, write `docs/claude-sessions/YYYY-MM-DD/handoff.md`, using today's date. If today's file exists, update it so it describes the whole day. Use these five sections, as in the existing files:

1. Goal
2. Current state (with branch, last commit, what is tested and what is not, open questions)
3. Files involved and what changed
4. What failed, and dead ends (each with the reason)
5. Next steps

The repo is public, so leave secrets and personal details out.

## Read before you change

- `PRODUCT.md`: the PRD. Before adding or changing a feature: scope, business rules, terms.
- `docs/ARCHITECTURE.md`: before touching bookings, availability, dates or models.
- `SECURITY.md`: before adding a route, or touching auth, uploads or secrets.
- `DESIGN.md`: before any UI work.
- `docs/ROADMAP.md`: to see what is done and what comes next. Update it when you finish something.

## Working on it

- `npm run demo` in `api` needs no database or `.env`: it starts an in-memory MongoDB with sample data. Sign in as `traveler`, `host` or `admin`, password `alloggio-demo`. Then `npm run dev` in `client`.
- Without `ADVISOR_MODEL`, the demo's chat is a stand-in with fixed rules (`scripts/pretend-claude.js`). Good for the interface, useless for judging answers.
- Without SMTP settings, emails (with their verify and reset links) are printed in the API terminal.
- Done means: `npm test` passes in `api`, `npx vite build` passes in `client`, and a UI change was looked at in a browser at phone and desktop width.

## Conventions

- `Hotel` in code is any property. `constants.js` and `services/dates.js` in the API are also imported by the client as `@shared/...`, so they stay free of Node-only code.
- Stay dates are `YYYY-MM-DD` strings from end to end. "Today" is `today()`, which is Dhaka time.
- Rooms are held only through `holdNights`. The unique index on `Night` is the guarantee; checking first and then writing is not.
- Routes read `req.valid`, the Joi-checked input, rather than `req.body`.
- Express 5 forwards errors from async handlers: throw `createError(status, message)`. The message is shown to people as it is, so write it for them.
- Client: `useFetch` for loading, `useAction` for changing, `Load`, `Field`, `Confirm` and the rest from `components/ui.jsx`. Search and filter state lives in the URL.
- Advisor tools read or propose; only a button a person presses writes. Stored chat messages are never edited.
- Widths that decide the layout are container queries on `.site`, because the chat pane narrows the page.
- `shortcut:` comments mark known limits and when to revisit them.
