# Design

UI/UX reference for the client. Tokens live in `Allegio/client/src/styles.css`; change them there, not in components.

## Idea

A familiar booking site, dressed in Bangladeshi colour, that makes planning a trip feel exciting. The palette comes from nakshi kantha, the embroidered quilt: tea-garden green ground, vermilion and marigold thread.

The signature is the **running stitch** (a dashed line, `--seam` in the CSS). It is the interaction language, not decoration:

| Where | What the stitch says |
|---|---|
| Between check-in and check-out, everywhere a stay is shown | "your nights" |
| Down the middle of the date control | the two dates belong together; the nights count sits on the check-out label |
| Top and bottom seams of every button | this is pressable; it brightens to marigold on hover |
| A button waiting for the server | the thread runs (`aria-busy="true"`) |
| A chosen room | the room card is stitched in (dashed vermilion border, tinted ground) |
| Booking steps | the part already sewn is vermilion, the rest is grey |
| Hover or focus on a destination photo, the host band, the celebration | a marigold frame sewn inside |
| Under the header, above the footer, under the home headline | the brand seam |

Destructive buttons have no stitch: nothing festive about cancelling a trip.

## Colour

| Token | Use |
|---|---|
| `--green-900` | Header, footer, hero, host band, selected chips |
| `--green-700` | Links, focus ring, stepper icons |
| `--green-50`, `--green-100` | Tinted panels, stepper buttons, disabled buttons |
| `--vermilion` | The one primary action on a screen, and the stitch |
| `--vermilion-50` | A chosen room, the nights pill |
| `--marigold` | Ratings, countdown tags, the stitch on dark ground, the hero search border |
| `--ink`, `--ink-2` | Text, secondary text |
| `--edge` | Borders of controls (3.4:1 on white) |
| `--line` | Borders of panels and cards |
| `--danger`, `--warn`, `--ok` | Status only |

Light theme only: people compare photos and prices, often outdoors on a phone. Measured contrast: white on vermilion 5.4:1, ink on marigold 8.5:1, `--ink-2` on white 6.8:1.

## Type

Anek Latin, self-hosted. It has a Bangla sibling, so a future Bangla version can keep the same look. Prices and dates use tabular numerals. Dates in controls are shown big: the day number at 28px, month and weekday beside it.

## Layout

- Page width 1120px, 16px side padding on phones.
- Breakpoints at 1000px (search bar and result cards fold), 860px (single column, phone booking bar) and 600px (phone layout, sheets from the bottom).
- Results: filters sit in a horizontal bar above the list (type chips, a Filters sheet, sort), following Baymard's finding that sidebars squeeze listings. Each result card has a price column set off by a stitched seam.
- Borders separate panels; shadow is for things that float or lift (search bar on the hero, the sticky stay panel, dialogs, hovered cards).

## Screens

| Route | Job |
|---|---|
| `/` | Search, then browse by destination or type |
| `/hotels` | Results, filters, sort. All state is in the URL |
| `/hotels/:id` | Decide: photos, rooms free on these dates, reviews |
| `/book/:id` | Guest details and final price, confirm |
| `/trips`, `/trips/:id` | Find a booking, change dates, cancel, review. Right after booking, `/trips/:id` celebrates |
| `/host`, `/host/new`, `/host/:id` | List and manage properties |
| `/admin` | Approve properties, users, bookings |
| `/account`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Account |

## Behaviour

- **Dates** keep the native date input (accessible, opens the phone's own picker, keyboard entry works). A large face is drawn over it and hides while the input has focus; a click opens the picker.
- **Guests and rooms** use the `Stepper`: fewer and more buttons around a number you can still type.
- **The Reserve button is never a dead end.** Its label names what is missing ("Choose dates", "Choose a room", "Reserve") and pressing it takes you there. It is disabled only when the property is not bookable.
- On phones the property page has a **booking bar** fixed at the bottom with the total and the same button.
- **Filters** apply at once; the sheet's button shows how many stays match. It has Close, Clear all, Escape and a tap outside.
- **After booking**, the trip page opens on a photo banner ("You are going to Sreemangal!"), a countdown and the booking code, and the stitch between the dates sews itself in once. Upcoming trips show a countdown tag ("In 12 days", "Tomorrow", "Staying now").
- Every list has loading (a running stitch), empty and error states. Empty states offer the next step.
- Destructive actions ask first through the shared `Confirm` dialog and name the thing affected.
- Buttons name their action ("Cancel booking", not "OK").
- Errors sit next to the form that caused them and say how to recover.

## Motion

Short and purposeful, with one strong curve (`--ease`). All of it stops under `prefers-reduced-motion`.

- Press: buttons, chips and stepper buttons scale down slightly.
- Hover (pointer devices only): photos zoom a little, the button stitch turns marigold, a stitched frame appears on destination photos.
- Once per page: the hero photo settles, the headline's stitch is sewn in. After a booking, the banner photo settles, the frame and headline arrive, and the nights stitch is sewn in.
- Waiting: the loading thread and busy buttons run their stitch.
- Dialogs pop in from 96%; on phones the filter sheet slides up.

## Photos

Only images we have rights to. Adding one to `public/images` means adding its entry to `credits.json`; the `/photo-credits` page reads that file.
