// Stands in for Claude in the demo and the tests: fixed rules instead of a model, but the real tools and data.
// It understands a destination, a few wishes, "book <name of a stay>" and "my trips".
import { DESTINATIONS } from "../constants.js";
import { addDays, today } from "../services/dates.js";

const WISHES = { breakfast: "breakfast", pool: "pool", "wi-fi": "wifi", wifi: "wifi", family: "family", parking: "parking" };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** What to do next, from the question and the results of the tools used so far. */
function next(asked, done) {
  const use = (name, input) => ({ name, input });
  const words = asked.toLowerCase();

  if (/\btrips?\b/.test(words) && /\bmy\b/.test(words))
    return !done.my_trips ? use("my_trips", {})
      : done.my_trips.error ?? (done.my_trips.length ? "Here is what you have booked. Open a trip to change its dates or cancel it." : "You have no trips yet. Where would you like to go?");

  const wanted = /^book (.+?)(?:, (\d{4}-\d\d-\d\d) to (\d{4}-\d\d-\d\d))?(?:, (\d+) guests?)?$/i.exec(asked);
  if (wanted) {
    const [, q, checkIn = addDays(today(), 14), checkOut = addDays(checkIn, 2), guests = "2"] = wanted;
    const stay = { checkIn, checkOut, guests: Number(guests) };
    if (!done.search_stays) return use("search_stays", { q, ...stay });
    const [found] = done.search_stays.stays ?? [];
    if (!found) return "That one has no room free for you then. Shall we try other dates?";
    if (!done.get_stay) return use("get_stay", { id: found.id, checkIn, checkOut });
    const room = done.get_stay.rooms.find((r) => r.freeOnTheseDates && r.sleeps >= stay.guests);
    if (!room) return "No single room there sleeps all of you. Shall we look elsewhere?";
    if (!done.propose_booking) return use("propose_booking", { hotel: found.id, ...stay, rooms: [{ room: room.id, quantity: 1 }] });
    return done.propose_booking.error ?? "It is ready to confirm. Check the dates and the room, then add your name and phone number.";
  }

  const place = DESTINATIONS.find((d) => words.includes(d.name.toLowerCase().split(/[' ]/)[0]));
  const amenities = [...new Set(Object.keys(WISHES).filter((w) => words.includes(w)).map((w) => WISHES[w]))];
  const people = Number(/\b(\d+) (?:of us|people|guests)/.exec(words)?.[1] ?? 2);
  if (!done.search_stays) return use("search_stays", { ...(place && { q: place.name }), ...(amenities.length && { amenities }), guests: people, rooms: people > 5 ? 2 : 1 });
  const { stays = [] } = done.search_stays;
  if (!stays.length) return "Nothing matches all of that. Try another place or one wish fewer.";
  if (!done.show_stays)
    return use("show_stays", { guests: people, rooms: people > 5 ? 2 : 1, picks: stays.slice(0, 3).map((s) => ({ id: s.id, why: s.about.split(". ")[0].slice(0, 160) })) });
  const [what, which] = stays.length === 1 ? ["This one suits", "Shall I book it"] : ["These suit", "Which one speaks to you"];
  return `${what} you best${place ? ` around ${place.name}` : ""}. ${which}, and when would you like to go?`;
}

export function pretendClaude({ delay = 28 } = {}) {
  let calls = 0;
  const stream = ({ messages }) => {
    const from = messages.findLastIndex((m) => m.role === "user" && m.content.some((b) => b.type === "text"));
    const names = {};
    const done = {};
    for (const block of messages.slice(from + 1).flatMap((m) => m.content)) {
      if (block.type === "tool_use") names[block.id] = block.name;
      if (block.type === "tool_result") done[names[block.tool_use_id]] = block.is_error ? { error: block.content } : JSON.parse(block.content);
    }
    const step = next(messages[from].content.at(-1).text.trim(), done);
    const listeners = [];
    return {
      on(event, listener) {
        if (event === "text") listeners.push(listener);
      },
      async finalMessage() {
        await wait(delay * 12);
        if (typeof step !== "string")
          return { stop_reason: "tool_use", content: [{ type: "tool_use", id: `toolu_${++calls}`, ...step }] };
        for (const word of step.match(/\S+\s*/g)) {
          for (const listener of listeners) listener(word);
          await wait(delay);
        }
        return { stop_reason: "end_turn", content: [{ type: "text", text: step }] };
      },
    };
  };
  return { pretend: true, beta: { messages: { stream } } };
}
