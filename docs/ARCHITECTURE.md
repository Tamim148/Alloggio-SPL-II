# Architecture

```
Allegio/
  api/      Express 5 + Mongoose, ES modules
    constants.js   Destinations, types, amenities, limits. Shared with the client
    app.js         Builds the Express app (tests import this)
    index.js       Connects to MongoDB and listens
    routes/        HTTP: validate, authorise, respond
    services/      Rules that span models: availability, search, email text, the advisor
    models/        Mongoose schemas
    middlewares/   Auth, validation, upload
    scripts/       demo, seed, make-admin
    test/          node:test + supertest + in-memory MongoDB
  client/   React + Vite, plain CSS
```

One origin. In development Vite proxies `/api` and `/uploads` to port 8800. In production the API serves `client/dist`. There is no CORS because nothing needs it.

## Never selling a room twice

`Night` holds one document per room number per night, with a **unique index on `room + unit + date`**. A booking is confirmed only after all its nights are inserted. If two people race for the last room, MongoDB rejects the second insert; the code then tries another free room number, and answers 409 when none is left. This works on a standalone MongoDB, with no transactions.

Changing dates inserts the missing nights, updates the booking, then frees the old ones, so a failure never loses the original booking. Cancelling frees the nights.

Limit: if the process dies between inserting nights and finishing, those nights stay held. `Night.booking` says which booking they belong to.

## Dates

Stays use `YYYY-MM-DD` strings in the database, the API and the client. They sort correctly and have no time zone. Convert to `Date` only for arithmetic, in UTC (`services/dates.js`).

## The advisor

`services/advisor.js` runs the conversation: it sends the chat to Claude, runs the tools Claude asks for (`search_stays`, `get_stay`, `show_stays`, `propose_booking`, `my_trips`) and repeats until there is an answer. The tools call the same services as the site, so the chat and the pages cannot disagree about prices or free rooms.

`POST /api/advisor` streams one JSON object per line: `status`, `delta` (a piece of text), `stays`, `proposal`, `trips`, then `done` or `error`. `components/Advisor.jsx` draws the last four kinds as cards. An exchange is saved only when it is complete, so a failed message can be sent again.

- **Chat history only grows.** Claude's messages are stored as the JSON strings they arrived as and sent back unchanged. Claude rejects a history whose thinking blocks were edited, and an unchanged beginning is cheap to resend.
- **What changes goes in the message.** Today's date, sign-in state and the open page are a note on each traveler message. The system prompt is the same for everyone, so it stays cached.
- **On or off.** On when `ADVISOR_MODEL` is set. `GET /api/auth/me` tells the client, which hides the chat when it is off.
- **The stand-in.** `scripts/pretend-claude.js` follows fixed rules but uses the real tools. The demo uses it when no model is set, and so do the tests. It proves the plumbing, not the quality of answers.

## Data

- **User**: username, email, password hash, `isAdmin`, `verified`, `googleId`
- **Token**: hashed session, verify and reset tokens. MongoDB removes them on expiry
- **Hotel**: `owner`, details, `photos`, `status` (pending, approved, rejected, archived), `featured`, `ratingAvg`, `ratingCount`
- **Room**: `hotel`, title, price, `maxPeople`, `roomNumbers`
- **Booking**: reference `code`, dates, guests, contact, `rooms` (title and price copied at booking time), `total`, `status`
- **Night**: `room`, `unit`, `date`, `booking`
- **Review**: one per booking
- **Chat**: `messages` (what Claude and the server said to each other), `items` (what the pane showed), `turns`. Removed after 7 days

Deleting a property archives it, so past bookings still show where people stayed. It is refused while guests are due.

## Decisions

| Decision | Why |
|---|---|
| Sessions in MongoDB, not JWT | Sign-out and password reset take effect at once, and it is less code |
| Google OAuth by hand (two requests) | Replaced passport and express-session, which were used for nothing else |
| Vite, not Create React App | CRA is discontinued |
| Search filters in memory | Simple and correct for a few thousand properties. Move to an aggregation beyond that |
| Claude's Messages API with our own loop, not Managed Agents | Every tool is a database call on behalf of the signed-in user, inside this API. It needs no sandbox and no second place that stores chats |
| Photos on local disk | Fine for one server. Hosts with a temporary disk need object storage |
