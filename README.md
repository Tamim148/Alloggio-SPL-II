# Alloggio

Find and book stays at Bangladesh's tourist spots. Built with MongoDB, Express, React and Node, first as Software Project Lab II at IUT.

Travelers search by destination and dates, or ask the trip advisor, then book instantly and pay at the property. Hosts list properties and rooms. Admins approve every property.

## Try it

You need [Node.js](https://nodejs.org) 22.9 or newer. No database is needed for the demo; the first start downloads a small one.

```
cd Allegio/api
npm install
npm run demo
```

In a second terminal:

```
cd Allegio/client
npm install
npm run dev
```

Open http://localhost:5173 and sign in as `traveler`, `host` or `admin` with the password `alloggio-demo`. The demo forgets everything when it stops.

## Run it with your own database

1. In `Allegio/api`, copy `.env.example` to `.env` and fill in `MONGO_URI`. Use a new, empty database: data from before December 2026 has a different structure.
2. Optional: `npm run seed` adds the sample data and prints a password.
3. `npm run dev`
4. Register on the site, confirm your email, then make yourself an admin: `npm run make-admin -- you@example.com`

Email, Google sign-in and the trip advisor are optional. `.env.example` explains all three. Without email settings, messages appear in the terminal.

## Turn on the trip advisor

"Ask Alloggio" is a chat that finds stays and prepares bookings with Claude. In the demo a stand-in with fixed rules plays its part, so it costs nothing and understands little. For the real one, put this in `Allegio/api/.env` (the demo reads it too):

```
ADVISOR_MODEL=claude-opus-5-6
```

and sign in to Claude's API:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

Every message costs money, so set a spend limit in the Claude Console first. `claude-opus-5-6` needs an account with the standard 30-day data retention.

## Put it online

```
cd Allegio/client && npm ci && npm run build
cd ../api && npm ci --omit=dev && npm start
```

The API then serves the site too, on one address. Set `NODE_ENV=production`, `APP_URL` and `TRUST_PROXY`, use HTTPS, and keep `Allegio/api/uploads` on a disk that survives restarts. First go through "Before a real launch" in [docs/ROADMAP.md](docs/ROADMAP.md).

## Tests

`npm test` in `Allegio/api`.

## Documents

- [PRODUCT.md](PRODUCT.md): what it does and why
- [DESIGN.md](DESIGN.md): UI and UX
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it works
- [SECURITY.md](SECURITY.md): rules, and secrets that must be changed
- [docs/ROADMAP.md](docs/ROADMAP.md): what is left
- [SPL-II-document.docx](SPL-II-document.docx): the original 2023 SRS
