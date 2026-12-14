# Design

UI/UX reference for the client. Tokens live in `Allegio/client/src/styles.css`; change them there, not in components.

## Idea

A familiar booking site, dressed in Bangladeshi colour. The palette comes from nakshi kantha, the embroidered quilt: tea-garden green ground, vermilion and marigold thread. The one signature detail is the **running stitch**: a dashed line that joins check-in to check-out wherever a stay is shown. It always means "your nights" and is not used as decoration elsewhere.

## Colour

| Token | Use |
|---|---|
| `--green-900` | Header, footer, hero |
| `--green-700` | Links, selected state, focus ring |
| `--green-50` | Tinted panels |
| `--vermilion` | The one primary action on a screen |
| `--marigold` | Ratings and the stitch on dark ground |
| `--ink`, `--ink-2` | Text, secondary text |
| `--line` | Borders |
| `--danger`, `--warn`, `--ok` | Status only |

Light theme only: people compare photos and prices, often outdoors on a phone.

## Type

Anek Latin, self-hosted. It has a Bangla sibling, so a future Bangla version can keep the same look. Prices and dates use tabular numerals.

## Layout

- Page width 1120px, 16px side padding on phones.
- Breakpoint at 860px: below it the filters collapse into a disclosure, the booking summary moves under the content and tables become stacked rows.
- Borders separate panels; shadow is only for things that float (search bar on the hero, dialogs).

## Screens

| Route | Job |
|---|---|
| `/` | Search, then browse by destination or type |
| `/hotels` | Results, filters, sort. All state is in the URL |
| `/hotels/:id` | Decide: photos, rooms free on these dates, reviews |
| `/book/:id` | Guest details and final price, confirm |
| `/trips`, `/trips/:id` | Find a booking, change dates, cancel, review |
| `/host`, `/host/new`, `/host/:id` | List and manage properties |
| `/admin` | Approve properties, users, bookings |
| `/account`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Account |

## Behaviour

- Dates use the native date input: it is accessible and opens the phone's own picker.
- Every list has loading, empty and error states. Empty states offer the next step.
- Destructive actions ask first through the shared `Confirm` dialog and name the thing affected.
- Buttons name their action ("Cancel booking", not "OK").
- Errors sit next to the form that caused them and say how to recover.
- Motion is limited to short hover and press feedback and stops under `prefers-reduced-motion`.

## Photos

Only images we have rights to. Adding one to `public/images` means adding its entry to `credits.json`; the `/photo-credits` page reads that file.
