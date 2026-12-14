# Roadmap

Status of the December 2026 rebuild is tracked here. Tick an item only when it is tested.

## Scope of the rebuild

- [ ] Accounts, sessions, Google sign-in
- [ ] Property, room and photo management with ownership
- [ ] Search with live availability, filters, sort
- [ ] Booking, change dates, cancel, confirmation email
- [ ] Reviews
- [ ] Host and admin screens
- [ ] Responsive client

## Before a real launch

- [ ] Change the leaked secrets (`SECURITY.md`)
- [ ] Set up real email and Google credentials and try both once
- [ ] Replace sample properties with real ones
- [ ] Write terms, privacy and cancellation policies
- [ ] Choose a host, with persistent storage for `uploads/`, and database backups

## Later, if wanted

- **Online payment.** SSLCommerz covers bKash, Nagad and cards in Bangladesh and has a sandbox. Needs: a merchant account, a `pending_payment` booking state whose nights expire, server-side confirmation of each payment, and refunds on cancel.
- Bangla interface
- Map view
- Seasonal prices
- Saved properties
