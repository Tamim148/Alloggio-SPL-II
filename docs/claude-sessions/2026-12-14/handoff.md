# Handoff: 2026-12-14

## 1. Goal

Understand the unfinished 2023 university project (a Booking.com-style site), finish it, and write the docs later sessions need.

Scope the user agreed to ("go with your suggestions"):

- Stays in Bangladesh only, with travelers, hosts and admins. No flights, cars or attractions.
- Pay at the property. No online payment yet.
- Start with a new database. Nothing in the old one is needed.
- A familiar booking-site layout with Alloggio's own branding.
- Work on a separate branch, and ask before pushing.

## 2. Current state

- **Branch:** `rebuild`, made from `main` at `991ae27`. Local only: not pushed, no pull request. `main` is unchanged.
- **Last code commit:** `4c9469e`.
- **Works:** every item ticked in `docs/ROADMAP.md`. 25 of 25 API tests pass, the client builds, and `npm audit` finds nothing in either app.
- **Checked by hand once:** a throwaway script clicked through all main journeys in Chrome against the production build. It is not in the repo.
- **Not tested for real:** Google sign-in and sending email. Both need credentials.
- **Open question to the user:** push `rebuild` and open a pull request into `main`? Not answered yet.

## 3. Files involved and what changed

| Commit | What changed | Files |
|---|---|---|
| `fd03cba` | Removed the committed `.env`, `node_modules`, uploads and the template `Allegio/admin` app. Added docs and licensed photos | `.gitignore`, `PRODUCT.md`, `DESIGN.md`, `SECURITY.md`, `docs/`, `Allegio/client/public/images/` |
| `2247762` | Rebuilt the API: database sessions, ownership checks, availability by night, search, reviews, admin, tests | all of `Allegio/api/` |
| `4c9469e` | Rebuilt the client on Vite with a new responsive design, plus host and admin screens | all of `Allegio/client/`, `README.md`, `CLAUDE.md` |

Start reading at `Allegio/api/services/availability.js` and `services/bookings.js` (the core rules), and `Allegio/client/src/main.jsx` (all routes).

## 4. What failed, and dead ends

- **Patching the old API.** Dropped. Admin checks never ran, bookings had no real dates, and password reset could not work, so the core had to be replaced.
- **`npm ci` on the old apps.** Failed because the lockfiles did not match `package.json`. Both have new lockfiles now.
- **The old API on Node 26.** It would not start: its JWT library chain uses `SlowBuffer`, which Node removed. Sessions now live in MongoDB, so there is no JWT library at all.
- **Passport for Google sign-in.** Dropped. It needed `express-session` only for itself, and two plain requests do the same job.
- **Signing out with a client-side redirect.** It raced with the sign-in guard and landed people on `/login`. Signing out now does a full page load.
- **Two demos at once.** The second one said "API ready" although port 8800 was taken, because Express 5 hands listen errors to the callback. It now stops with a clear message.
- **Stopping `npm run demo` from a tool on Windows.** This can leave the `node scripts/demo.js` process running and holding port 8800. Check that the process is yours, then stop it.
- **Very long shell commands on Windows.** Refused by the shell. Write files with the Write tool instead.
- **Many quick Wikimedia Commons requests.** Answered 429. Wait a few seconds between requests.

## 5. Next steps

1. **User:** change the leaked MongoDB, email and Google secrets. The steps are in `SECURITY.md`. They are still in the public git history.
2. **User:** decide about pushing `rebuild` and opening the pull request.
3. With new credentials, try real email and Google sign-in once each. Google needs the redirect URI given in `Allegio/api/.env.example`.
4. Work through "Before a real launch" in `docs/ROADMAP.md`: real properties, policies, hosting, backups.
5. Later, if wanted: browser tests in the repo, online payment, a Bangla version.
