# Product

<!-- impeccable:product-schema 1 -->

This is the PRD. It records what Alloggio is and what "finished" means. Source: the SPL-II SRS (`SPL-II-document.docx`, May 2023) plus the scope decisions of December 2026.

## Platform

web

## Users

- **Travelers** planning a trip inside Bangladesh, mostly on a phone. They want a place that is free on their dates, at a price they understand, and proof that it is booked.
- **Hosts** who own or manage a hotel, resort, cottage or apartment. They want to list it, keep rooms and prices current, and see who is arriving.
- **Admins** who run the site. They check new properties before travelers see them and step in when something goes wrong.

## Product Purpose

Alloggio is a place to find and book stays at Bangladesh's tourist spots. Success means a traveler can go from a destination and dates to a confirmed booking without contacting anyone, and no room is ever sold twice for the same night.

## Positioning

Booking.com covers every country. Alloggio covers one: destinations are Bangladeshi tourist spots, prices are in taka, and every property is approved by a person before it appears.

## Capabilities and Constraints

Decided scope (December 2026):

| Area | What it does |
|---|---|
| Accounts | Register, verify email, sign in, Google sign-in, reset password, change username and password |
| Search | By destination or property name, dates, guests and rooms; only shows properties with enough free rooms |
| Filter and sort | Type, price per night, amenities, guest rating; sort by price, rating or distance from centre |
| Property page | Photos, description, amenities, room types with live availability, guest reviews |
| Booking | One booking holds one or more rooms at one property. Instant confirmation with a reference code and email |
| Advisor ("Ask Alloggio") | A chat beside the site. Answers questions about stays and travel in Bangladesh, shows matching stays, and prepares a booking the traveler confirms there. Off unless a Claude model is configured |
| Trips | Upcoming, past and cancelled; change dates; cancel free of charge until the day before check-in |
| Reviews | One per booking, 1 to 5, only after check-out |
| Hosting | List a property, photos, rooms and prices; see its bookings; cancel a booking |
| Admin | Approve or reject properties, feature them, manage users, see and cancel bookings, remove reviews |

Rules that shape the code:

- **Payment is "pay at the property".** The site never takes money. Online payment needs a merchant account (see `docs/ROADMAP.md`).
- The server calculates every price. The browser's total is only a preview.
- Prices are whole taka (BDT). Changing the dates of a booking keeps the nightly prices agreed when it was made.
- A stay is 1 to 30 nights, starting at most one year ahead. "Today" means today in Dhaka.
- Email must be verified before booking or listing a property.
- **The advisor proposes, a person books.** It reads the same search and prices as the site. Only the traveler pressing the button on the booking card makes a booking. It cannot change or cancel one.
- Destinations and property types are fixed lists in `Allegio/api/constants.js`.

Out of scope: flights, car hire, attractions, countries other than Bangladesh, native apps, chat between travelers and hosts.

### Terms

- **Property**: a place to stay of any type (called `Hotel` in code, for historical reasons).
- **Room type** (`Room`): e.g. "Deluxe double". It has a price, a capacity and a list of room numbers.
- **Room number**: one physical room. Bookings hold room numbers, travelers only see room types.
- **Advisor**: the AI chat, shown to people as "Ask Alloggio". Do not call it "Trip Advisor": Tripadvisor is another company's trademark.
- **Night**: the unit of availability. A stay from the 1st to the 3rd holds the nights of the 1st and 2nd.

## Brand Commitments

- Name: **Alloggio**. ("Allegio" and "Allogio" in old files are misspellings; the `Allegio/` folder keeps its name.)
- The layout follows booking-site conventions people already know. Colours, type, images and wording are Alloggio's own; nothing is copied from Booking.com.

## Evidence on Hand

- Destination and room photos with licences: `Allegio/client/public/images/credits.json`.
- All seeded properties, hosts and reviews are invented samples. Remove them before a real launch. There are no real customers, testimonials or partner hotels to cite.

## Product Principles

1. Never show a room that cannot be booked.
2. Show the full price before asking for anything.
3. Every state survives a refresh and a shared link.
4. Say what happened and what to do next, in plain words.
5. A person approves every property.

## Accessibility & Inclusion

Target WCAG 2.2 AA: keyboard access everywhere, visible focus, labelled inputs, 4.5:1 text contrast, reduced motion respected. Works from 320px wide.
