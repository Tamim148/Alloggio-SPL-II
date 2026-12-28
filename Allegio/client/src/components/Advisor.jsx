// The advisor: a chat in its own pane beside the site. Links in it move the site, and a booking can be finished in it.
import { faRotateLeft, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { DESTINATIONS, nameOf } from "@shared/constants.js";
import { api, messageOf } from "../api";
import { useAuth } from "../context/AuthContext";
import { formatDay, plural, taka } from "../format";
import useAction from "../hooks/useAction";
import { ErrorNote, Field, Needle, Photo, Rating, Stay } from "./ui";

const AdvisorContext = createContext(null);
export const useAdvisor = () => useContext(AdvisorContext);

const wide = window.matchMedia("(min-width: 1100px)"); // the pane sits beside the site; the same width is in styles.css
const watchWide = (changed) => {
  wide.addEventListener("change", changed);
  return () => wide.removeEventListener("change", changed);
};

/** Sends one message and calls `take` with each event of the answer. */
async function converse(message, take) {
  // fetch, because axios cannot read an answer while it is still arriving
  const res = await fetch("/api/advisor", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(message) });
  if (!res.ok) throw new Error((await res.json()).message);
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) throw new Error("The answer broke off. Please send it again.");
    const lines = (rest + value).split("\n");
    rest = lines.pop();
    for (const event of lines.map((line) => JSON.parse(line))) {
      if (event.type === "done") return;
      if (event.type === "error") throw new Error(event.message);
      take(event);
    }
  }
}

export function AdvisorProvider({ children }) {
  const { advisor: on, user } = useAuth();
  const { pathname, search } = useLocation();
  const beside = useSyncExternalStore(watchWide, () => wide.matches);
  const [open, setOpen] = useState(() => sessionStorage.getItem("advisor") === "open");
  const [items, setItems] = useState([]);
  const [pretend, setPretend] = useState(false);
  const [status, setStatus] = useState(""); // what the advisor is doing; empty when it is the traveler's turn
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const loading = useRef(null);
  const resume = useRef(false); // someone left to sign in halfway through a booking

  const load = () =>
    (loading.current ??= api.get("/advisor").then(
      ({ data }) => {
        setItems(data.items);
        setPretend(data.pretend);
      },
      (err) => {
        loading.current = null;
        setError(messageOf(err));
      }
    ));

  const show = (next) => {
    sessionStorage.setItem("advisor", next ? "open" : "");
    const change = () => flushSync(() => setOpen(next));
    // A link that also closes the pane starts its own transition and cuts this one short, which is fine.
    if (document.startViewTransition) document.startViewTransition(change).ready.catch(() => {});
    else setOpen(next);
  };

  useEffect(() => {
    if (on && open) load();
  }, [on, open]);
  useEffect(() => {
    if (!user || !resume.current) return;
    resume.current = false;
    show(true);
  }, [user]);

  const ask = async (text) => {
    if (!open) show(true);
    if (status) return setDraft(text); // still answering: keep it for next
    setStatus("Thinking");
    setError("");
    setDraft("");
    await load();
    let before;
    setItems((old) => {
      before = old;
      return [...old, { from: "traveler", type: "text", text }];
    });
    try {
      await converse({ text, page: pathname + search }, (event) => {
        if (event.type === "status") return setStatus(event.text);
        if (event.type !== "delta") return setItems((old) => [...old, event]);
        setItems((old) => {
          const last = old.at(-1);
          return last.live ? [...old.slice(0, -1), { ...last, text: last.text + event.text }] : [...old, { type: "text", text: event.text, live: true }];
        });
      });
      setItems((old) => old.map(({ live, ...item }) => item));
    } catch (err) {
      // The server forgets an unfinished exchange, so the pane does too and hands the message back.
      setItems(before);
      setDraft(text);
      setError(err instanceof TypeError ? messageOf(err) : err.message);
    }
    setStatus("");
  };

  const startOver = async () => {
    await api.delete("/advisor").catch(() => {});
    setItems([]);
    setError("");
  };
  const booked = (proposal, id) =>
    setItems((old) => [...old.map((item) => (item === proposal ? { ...item, booked: id } : item)), { type: "text", text: "That is booked, and the details are in your email. Have a good trip!" }]);

  const shown = Boolean(on && open);
  const value = { on, open: shown, beside, show, ask, startOver, booked, items, pretend, status, draft, setDraft, error, resume };
  return <AdvisorContext.Provider value={value}>{children}</AdvisorContext.Provider>;
}

/** On a phone the pane covers the site, so following a link has to uncover it. */
function useLeave() {
  const { beside, show } = useAdvisor();
  return () => !beside && show(false);
}

const queryOf = (trip) => new URLSearchParams(Object.entries(trip ?? {}).filter(([, value]) => value));

function Stays({ stays, trip }) {
  const { ask, status } = useAdvisor();
  const leave = useLeave();
  const { checkIn, checkOut, guests } = trip;
  const wish = [checkIn && `${checkIn} to ${checkOut}`, guests && plural(guests, "guest")].filter(Boolean).map((part) => `, ${part}`).join("");
  return (
    <ul className="chat-stays">
      {stays.map((s) => (
        <li key={s._id}>
          <Link to={`/hotels/${s._id}?${queryOf(trip)}`} viewTransition onClick={leave}>
            <Photo src={s.photo} />
            <span>
              <b>{s.name}</b>
              <small>{nameOf(DESTINATIONS, s.city)}, from {taka(s.fromPrice)} per night</small>
              <Rating value={s.rating} count={s.reviews} />
            </span>
          </Link>
          <p>{s.why}</p>
          <button className="btn slim plain" disabled={Boolean(status)} onClick={() => ask(`Book ${s.name}${wish}`)}>Book this one</button>
        </li>
      ))}
    </ul>
  );
}

function Proposal({ item, latest }) {
  const { user } = useAuth();
  const { booked, beside, resume } = useAdvisor();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const leave = useLeave();
  const { hotel, rooms, checkIn, checkOut, guests, total } = item;
  const book = useAction(async (e) => {
    const form = new FormData(e.target);
    const { data } = await api.post("/bookings", {
      hotel: hotel._id,
      checkIn,
      checkOut,
      guests,
      rooms: rooms.map(({ room, quantity }) => ({ room, quantity })),
      expectedTotal: total,
      contact: { name: form.get("name"), phone: form.get("phone") },
    });
    booked(item, data._id);
    leave();
    navigate(`/trips/${data._id}`, { state: { booked: true } });
  });
  return (
    <section className="chat-proposal" aria-label={`Booking at ${hotel.name}`}>
      <Photo src={hotel.photo} />
      <h3>{hotel.name}</h3>
      <p className="muted small">{hotel.address}, {nameOf(DESTINATIONS, hotel.city)}. {plural(guests, "guest")}.</p>
      <Stay checkIn={checkIn} checkOut={checkOut} />
      <ul className="sum">
        {rooms.map((r) => <li key={r.room}><span>{r.quantity} × {r.title}</span><span>{taka(r.price)} per night</span></li>)}
        <li><span>Total</span><span>{taka(total)}</span></li>
      </ul>
      {item.booked ? (
        <Link className="btn gold wide" to={`/trips/${item.booked}`} onClick={leave}>Booked. Open your trip</Link>
      ) : !latest ? (
        <p className="muted small">There is a newer booking card below.</p>
      ) : !user ? (
        <Link className="btn wide" to={`/login?next=${encodeURIComponent(pathname + search)}`} onClick={() => { resume.current = !beside; leave(); }}>Sign in to book this</Link>
      ) : (
        <form className="stack" onSubmit={book.run}>
          <Field label="Full name">{(props) => <input {...props} name="name" required minLength={2} maxLength={80} autoComplete="name" />}</Field>
          <Field label="Phone" hint="The property calls this number if it needs to reach you.">
            {(props) => <input {...props} name="phone" type="tel" required maxLength={20} pattern="\+?[0-9 \-]{6,20}" title="A phone number, for example 01712 345678" autoComplete="tel" />}
          </Field>
          {!user.verified && <p className="note warn">Confirm your email address first. The link is in your inbox.</p>}
          <ErrorNote>{book.error}</ErrorNote>
          <button className="btn wide" aria-busy={book.busy} disabled={book.busy || !user.verified}>{book.busy ? "Booking…" : `Book now, pay ${taka(total)} at the property`}</button>
          <p className="muted small">Free to cancel until the day before check-in.</p>
        </form>
      )}
    </section>
  );
}

function Trips({ trips }) {
  const leave = useLeave();
  return (
    <ul className="chat-stays">
      {trips.map((t) => (
        <li key={t._id}>
          <Link to={`/trips/${t._id}`} viewTransition onClick={leave}>
            <Photo src={t.hotel.photo} />
            <span><b>{t.hotel.name}</b><small>{formatDay(t.checkIn)} to {formatDay(t.checkOut)}</small></span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Item({ item, latest }) {
  if (item.type === "stays") return <Stays {...item} />;
  if (item.type === "proposal") return <Proposal item={item} latest={latest} />;
  if (item.type === "trips") return <Trips {...item} />;
  const text = item.text.replace(/\b\d{4}-\d\d-\d\d\b/g, (date) => (Number.isNaN(Date.parse(date)) ? date : formatDay(date)));
  return <p className={item.from === "traveler" ? "said mine" : "said"}>{item.from === "traveler" && <span className="visually-hidden">You: </span>}{text}</p>;
}

const IDEAS = ["Two nights by the sea in Cox's Bazar, with breakfast", "Somewhere quiet near the tea gardens in Sreemangal", "A house for 10 people in Sreemangal"];
const IDEAS_HERE = ["What do guests say about this place?", "Which room here suits a family of 4?", "Is breakfast included here?"];

export function AdvisorPane() {
  const { open, beside, show, ask, startOver, items, pretend, status, draft, setDraft, error } = useAdvisor();
  const { user } = useAuth();
  const { pathname } = useLocation();
  const log = useRef(null);
  const box = useRef(null);
  const pane = useRef(null);
  const opener = useRef(null);
  const was = useRef(open);

  // The keyboard goes where the person is: into the pane when it opens, back to its button when it closes.
  useEffect(() => {
    if (was.current === open) return;
    was.current = open;
    if (!open) opener.current?.focus();
    else (beside ? box : pane).current.focus();
  }, [open]);
  // The last question goes to the top, so an answer is read from its beginning.
  useEffect(() => {
    if (log.current) log.current.scrollTop = [...log.current.querySelectorAll(".mine")].at(-1)?.offsetTop - 16 || 0;
  }, [items, status, open]);

  // Forms and the host and admin pages have their own job to finish, so the button stays off them.
  if (!open && /^\/(book|host|admin|login|register|forgot|reset|verify)\b/.test(pathname)) return null;
  if (!open)
    return <button ref={opener} className="ask-button" onClick={() => show(true)}><Needle /><span>Ask<span className="ask-brand"> Alloggio</span></span></button>;

  const send = (e) => {
    e?.preventDefault();
    if (draft.trim() && !status) ask(draft.trim());
  };
  const lastProposal = items.findLastIndex((item) => item.type === "proposal");
  const ideas = /^\/hotels\/\w/.test(pathname) ? IDEAS_HERE : user ? [...IDEAS, "Show my trips"] : IDEAS;

  return (
    <aside className="pane on-dark" ref={pane} tabIndex={-1} aria-label="Ask Alloggio" onKeyDown={(e) => e.key === "Escape" && show(false)}>
      <header>
        <h2><Needle />Ask Alloggio</h2>
        {items.length > 0 && <button className="icon-btn" aria-label="Start a new chat" title="Start a new chat" disabled={Boolean(status)} onClick={startOver}><FontAwesomeIcon icon={faRotateLeft} /></button>}
        <button className="icon-btn" aria-label="Close the chat" onClick={() => show(false)}><FontAwesomeIcon icon={faXmark} /></button>
      </header>

      <div className="chat" ref={log} role="log" aria-busy={Boolean(status)} tabIndex={0} aria-label="Conversation">
        {pretend && <p className="note">Demo: these answers follow fixed rules. The stays, prices and bookings are the demo's own.</p>}
        {!items.length && !status && (
          <div className="chat-start">
            <p className="big">{pathname.startsWith("/hotels/") ? "What would you like to know?" : "Where shall we go?"}</p>
            <p>Say it the way you would tell a friend, in English or বাংলা. I find the stay, you confirm the booking.</p>
            <ul>{ideas.map((idea) => <li key={idea}><button onClick={() => ask(idea)}>{idea}</button></li>)}</ul>
          </div>
        )}
        {items.map((item, i) => <Item key={i} item={item} latest={i === lastProposal} />)}
        {status && <p className="chat-status"><span className="thread" aria-hidden="true" />{status}</p>}
      </div>

      <form className="composer" onSubmit={send}>
        <ErrorNote>{error}</ErrorNote>
        <div>
          <textarea
            ref={box}
            rows={1}
            maxLength={1000}
            aria-label="Your message"
            placeholder="Ask about a place, or a stay"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && send(e)}
          />
          <button className="btn" disabled={!draft.trim() || Boolean(status)}>Send</button>
        </div>
        <p>Answers come from an AI and can be wrong. Prices and rooms on the booking card are checked.</p>
      </form>
    </aside>
  );
}

/** One line to ask from anywhere on a page. Sent empty, it opens the chat where it was left. */
export function AskBar({ placeholder }) {
  const { on, ask, show } = useAdvisor();
  const [text, setText] = useState("");
  if (!on) return null;
  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return show(true);
    ask(text.trim());
    setText("");
  };
  return (
    <form className="ask-bar" onSubmit={submit}>
      <Needle />
      <input aria-label="Ask Alloggio" maxLength={1000} placeholder={placeholder} value={text} onChange={(e) => setText(e.target.value)} />
      <button className="btn plain slim">Ask</button>
    </form>
  );
}
