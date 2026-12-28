# Design

UI/UX reference for the client. Tokens live in `Allegio/client/src/styles.css`; change them there, not in components.

## Idea

A familiar booking site, dressed in Bangladeshi colour, that makes planning a trip feel exciting. The palette comes from nakshi kantha, the embroidered quilt: tea-garden green ground, vermilion and marigold thread.

**What people should remember: a place's name in big Bangla letters, sewn onto its photo.** `Lettering` in `components/ui.jsx` draws it. It appears in three places, always over that destination's photo: the scenes on the home page, the top of its results, and the banner after booking. One per screen, and only for destinations, so it stays special.

The thread that sews it is the **running stitch** (a dashed line, `--seam` in the CSS). The stitch is the interaction language, not decoration:

| Where | What the stitch says |
|---|---|
| Between check-in and check-out, everywhere a stay is shown | "your nights" |
| Down the middle of the date control | the two dates belong together; the nights count sits on the check-out label |
| Top and bottom seams of every button | this is pressable; it brightens to marigold on hover |
| A button waiting for the server | the thread runs (`aria-busy="true"`) |
| A chosen room | the room card is stitched in (dashed vermilion border, tinted ground) |
| Booking steps | the part already sewn is vermilion, the rest is grey |
| Hover or focus on a destination photo, the host band, the celebration | a marigold frame sewn inside |
| Between the places under the home scenes | one thread joins them; the part travelled is marigold |
| Down the edge of the advisor pane | the pane is sewn onto the page beside it |
| Under the header, above the footer | the brand seam |

Destructive buttons have no stitch: nothing festive about cancelling a trip.

## Colour

| Token | Use |
|---|---|
| `--green-900` | Header, footer, advisor pane, host band, selected chips |
| `--green-700` | Links, focus ring, stepper icons |
| `--green-50`, `--green-100` | Tinted panels, stepper buttons, disabled buttons |
| `--vermilion` | The one primary action on a screen, and the stitch |
| `--vermilion-50` | A chosen room, the nights pill |
| `--marigold` | Ratings, countdown tags, the stitch on dark ground, the edge of the lettering, the home search border |
| `--ink`, `--ink-2` | Text, secondary text |
| `--edge` | Borders of controls (3.4:1 on white) |
| `--line` | Borders of panels and cards |
| `--danger`, `--warn`, `--ok` | Status only |

Light theme only: people compare photos and prices, often outdoors on a phone. Measured contrast: white on vermilion 5.4:1, ink on marigold 8.5:1, `--ink-2` on white 6.8:1. White text on photos depends on the photo: the shade over the current ones gives sentences at least 4.5:1 and the large heading at least 3:1. Measure again when a destination photo changes, on a screenshot. Impeccable's detector ignores the shade and reports a false failure for the home heading.

## Type

Anek Latin, self-hosted, with its sibling Anek Bangla for the lettering and for Bangla in the chat. The Bangla file (154 kB) loads only on pages that show Bangla. Prices and dates use tabular numerals. Dates in controls are shown big: the day number at 28px, month and weekday beside it.

## Layout

- Page width 1120px, 16px side padding on phones.
- Breakpoints at 1000px (search bar and result cards fold), 860px (single column, phone booking bar, search folded into one line on results) and 600px (phone layout, sheets from the bottom). They are container queries on `.site`, not media queries: opening the advisor narrows the page, and it must fold as a small screen would.
- The advisor pane is 420px wide beside the page from 1100px up, and covers the screen below that.
- Results: filters sit in a horizontal bar above the list (type chips, a Filters sheet, sort), following Baymard's finding that sidebars squeeze listings. Each result card has a price column set off by a stitched seam.
- Borders separate panels; shadow is for things that float or lift (search bar on the hero, the sticky stay panel, dialogs, hovered cards).

## Screens

| Route | Job |
|---|---|
| `/` | Make people want to go: swipe through nine places, then ask or search |
| `/hotels` | Results, filters, sort. All state is in the URL. A destination brings its photo and lettering along |
| `/hotels/:id` | Decide: photos, rooms free on these dates, reviews |
| `/book/:id` | Guest details and final price, confirm |
| `/trips`, `/trips/:id` | Find a booking, change dates, cancel, review. Right after booking, `/trips/:id` celebrates |
| `/host`, `/host/new`, `/host/:id` | List and manage properties |
| `/admin` | Approve properties, users, bookings |
| `/account`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Account |

## The advisor, "Ask Alloggio"

A dark pane beside the live site, so people can look at a place and ask about it at the same time.

- **Cards do the work, words explain.** Stays, booking and trips are cards with photos, prices and buttons. The text says only what decides between them.
- **Booking is finished in the pane.** The booking card takes a name and phone number and has the one vermilion button. Someone who is not signed in is sent to sign in and comes back to the same card.
- **Ways in:** the ask bar on top of the home search, a round button on browsing pages (it says only "Ask" on small screens), and "Ask Alloggio about this place" on a property. The button stays off the home page, the account forms, booking, host and admin pages, which have their own job to finish.
- **Honest about itself.** A line under the box says answers come from an AI and can be wrong. The demo's stand-in says it follows fixed rules.
- On a wide screen the pane stays open while the page changes. On a phone, opening a stay closes it. Escape closes it, and the keyboard goes back to the button.
- A new answer starts at the top of the pane with its question, so long answers are read from the beginning.

## Behaviour

- **The home scenes** scroll sideways by finger, trackpad, the arrows or the dots on the thread. They never move by themselves.
- **Search on small screens** folds into one line on results ("Sreemangal, Sat 1 May to Mon 3 May, 2 guests") and opens in place.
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

**The photo someone chose carries over to the next page.** Home scene to results, result card to property, and back again: the photo grows or shrinks into its new place (View Transitions; browsers without them just change page). This is the one big movement, so everything else stays small.

Short and purposeful, with one strong curve (`--ease`). All of it stops under `prefers-reduced-motion`.

- Press: buttons, chips and stepper buttons scale down slightly.
- Hover (pointer devices only): photos zoom a little, the button stitch turns marigold, a stitched frame appears on destination photos.
- Once per page: the first scene's photo settles. The lettering is sewn in when its place arrives; while swiping, photo and words move at different speeds. After a booking, the banner photo settles, the frame and headline arrive, and the nights stitch is sewn in.
- Waiting: the loading thread and busy buttons run their stitch.
- Dialogs pop in from 96%; on phones the filter sheet slides up.

## Photos

Only images we have rights to. Adding one to `public/images` means adding its entry to `credits.json`; the `/photo-credits` page reads that file.
