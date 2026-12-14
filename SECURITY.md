# Security

## Action needed from the repo owner

The public git history (March 2023 onward) contains real secrets. Deleting the files does not remove them from history. Change each one at its source:

- [ ] MongoDB user password (Atlas → Database Access)
- [ ] Email account app password
- [ ] Google OAuth client secret (Google Cloud → Credentials). It was hardcoded in `passport-config.js`
- [ ] The old JWT secret needs nothing: JWTs are gone. Do not reuse the value

Optional afterwards: purge the files with `git filter-repo`. That rewrites history for every collaborator and is not a substitute for changing the secrets.

## How it works

**Sessions.** Signing in creates a random 256-bit token. The browser holds it in an `httpOnly`, `SameSite=Lax` cookie (`Secure` in production); the database holds only its SHA-256 hash, with an expiry. Signing out deletes it. Changing or resetting a password deletes every other session of that user.

**CSRF.** `SameSite=Lax` keeps the cookie off cross-site POST, PATCH and DELETE requests, so no GET route may change data. Google sign-in, which starts with a GET, uses a one-time `state` cookie.

**Who may do what.** The user is loaded from the database on every request, so a removed admin loses access at once.

| Action | Allowed |
|---|---|
| Search, view approved properties and reviews | Anyone |
| View a pending or rejected property | Its host, admins |
| Book, list a property | Signed in and email verified |
| See, change, cancel a booking | Its traveler. The host and admins can see and cancel |
| Edit a property, its rooms and photos | Its host, admins |
| Approve, reject, feature, manage users, delete reviews | Admins |

Nobody can make themselves an admin through the API. Use `npm run make-admin -- someone@example.com` on the server.

**Input.** Every body and query goes through a Joi schema that rejects unknown types, which also blocks MongoDB operator injection. Mongoose documents are built from validated fields only, never from `req.body` directly.

**Passwords.** 8 to 72 characters (bcrypt ignores anything longer), bcrypt cost 12. The hash has `select: false` and never leaves the server.

**One-time links.** Verify links last 24 hours, reset links 1 hour. Both work once and are stored hashed. "Forgot password" answers the same way whether or not the account exists.

**Google sign-in.** An account is matched by email only when Google says the email is verified. If the matching account had never verified its email, its password and sessions are removed first, so someone who pre-registered your address cannot get in.

**Uploads.** JPEG, PNG and WebP up to 5 MB, decided by the file's own bytes rather than its name. Files get random names.

**Other.** Helmet headers and CSP, rate limits on account routes, 500 errors never include internals.

## Known limits

- Registration reveals whether an email is already registered.
- Rate limits are per process and in memory. Several API processes would need a shared store.
- Uploaded images are not re-encoded, so camera metadata stays in them.

## Rules for changes

1. Secrets only in `.env`, which git ignores. Add the name to `.env.example`.
2. A new route that changes data needs `requireUser` or `requireAdmin`, an ownership check, a Joi schema, and a test that the wrong user gets 403.
