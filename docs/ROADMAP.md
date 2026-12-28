# Roadmap

Status of the December 2026 rebuild is tracked here. Tick an item only when it is tested.

## Scope of the rebuild

- [x] Accounts and sessions
- [ ] Google sign-in: built, but never tried against real Google (needs credentials, and the redirect URI in `.env.example`)
- [x] Property, room and photo management with ownership
- [x] Search with live availability, filters, sort
- [x] Booking, change dates, cancel, confirmation email
- [x] Reviews
- [x] Host and admin screens
- [x] Responsive client
- [x] Kantha design pass: stitched buttons, big date fields, steppers, filter bar and sheet, guiding Reserve button, phone booking bar, booking celebration and countdowns (December 16, 2026)
- [x] Second design pass: full-screen places with Bangla lettering, photos that carry over between pages, the search folded on small screens (December 28, 2026)
- [ ] Trip advisor: built and tested with a stand-in, never tried with a real Claude model (needs a key)

## Before a real launch

- [ ] Change the leaked secrets (`SECURITY.md`)
- [ ] Set up real email and Google credentials and try both once
- [ ] Replace sample properties with real ones
- [ ] Write terms, privacy and cancellation policies. Privacy must say that advisor chats go to Anthropic
- [ ] Choose a host, with persistent storage for `uploads/`, and database backups

## Later, if wanted

- **Online payment.** SSLCommerz covers bKash, Nagad and cards in Bangladesh and has a sandbox. Needs: a merchant account, a `pending_payment` booking state whose nights expire, server-side confirmation of each payment, and refunds on cancel.
- Advisor quality check: 20 or so real questions in English and Bangla, with the answer you expect, rerun when the prompt or model changes
- Browser tests in the repo. The API has tests; the screens were clicked through by script once, in December 2026
- Bangla interface. The advisor and the lettering already use Bangla
- Map view beside the results (Baymard: most hotel shoppers compare by location). Needs a map provider and coordinates per property
- Seasonal prices
- Saved properties
