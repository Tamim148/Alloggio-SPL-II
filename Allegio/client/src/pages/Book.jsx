import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { DESTINATIONS, nameOf } from "@shared/constants.js";
import { countNights } from "@shared/services/dates.js";
import { api } from "../api";
import { Empty, ErrorNote, Field, Load, Photo, Stay, Steps } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { plural, taka } from "../format";
import useAction from "../hooks/useAction";
import useFetch from "../hooks/useFetch";

export default function Book() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const checkIn = params.get("checkIn") ?? "";
  const checkOut = params.get("checkOut") ?? "";
  const guests = Number(params.get("guests") ?? 1);
  const wanted = Object.fromEntries(params.getAll("room").map((r) => r.split(":")));
  const back = `/hotels/${id}?${new URLSearchParams({ checkIn, checkOut, guests })}`;
  const found = useFetch(`/hotels/${id}?${new URLSearchParams({ checkIn, checkOut })}`);

  const nights = checkIn && checkOut ? countNights(checkIn, checkOut) : 0;
  const lines = (found.data?.rooms ?? []).flatMap((r) => (wanted[r._id] ? [{ ...r, quantity: Number(wanted[r._id]) }] : []));
  const total = lines.reduce((sum, r) => sum + r.quantity * r.price, 0) * nights;
  const soldOut = lines.length < Object.keys(wanted).length || lines.some((r) => r.quantity > r.available);

  const book = useAction(async (e) => {
    const form = new FormData(e.target);
    try {
      const { data } = await api.post("/bookings", {
        hotel: id,
        checkIn,
        checkOut,
        guests,
        rooms: lines.map((r) => ({ room: r._id, quantity: r.quantity })),
        expectedTotal: total,
        contact: { name: form.get("name"), phone: form.get("phone") },
        requests: form.get("requests"),
      });
      navigate(`/trips/${data._id}`, { replace: true, state: { booked: true } });
    } catch (err) {
      if (err.response?.status === 409) found.reload(); // the price or the free rooms changed
      throw err;
    }
  });

  if (!nights || !Object.keys(wanted).length)
    return (
      <div className="page">
        <Empty title="Choose a room first" action={<Link className="btn plain" to={`/hotels/${id}`}>Back to the property</Link>}>
          This page needs your dates and at least one room.
        </Empty>
      </div>
    );

  return (
    <div className="page">
      <title>Confirm your booking | Alloggio</title>
      <Load from={found}>
        {({ hotel }) => (
          <div className="stack stack-l">
            <Steps at={1} />
            <h1>Confirm your booking</h1>
            <div className="split">
              <form className="stack" onSubmit={book.run}>
                <h2>Who is staying?</h2>
                <Field label="Full name" hint="As on the ID shown at check-in.">
                  {(props) => <input {...props} name="name" required minLength={2} maxLength={80} autoComplete="name" />}
                </Field>
                <Field label="Phone" hint="The property calls this number if it needs to reach you.">
                  {(props) => <input {...props} name="phone" type="tel" required maxLength={20} pattern="\+?[0-9 \-]{6,20}" title="A phone number, for example 01712 345678" autoComplete="tel" />}
                </Field>
                <Field label="Requests (optional)" hint="Late arrival, a quiet room. The property will do its best, but cannot promise.">
                  {(props) => <textarea {...props} name="requests" maxLength={500} />}
                </Field>
                <p>We send the confirmation to <b>{user.email}</b>.</p>
                {!user.verified && <p className="note warn">Confirm your email address first. The link is in your inbox.</p>}
                {soldOut && (
                  <p className="note warn" role="alert">Some of these rooms are no longer free. <Link to={back}>Choose other rooms</Link></p>
                )}
                <ErrorNote>{book.error}</ErrorNote>
                <button className="btn" aria-busy={book.busy} disabled={book.busy || !user.verified || soldOut}>
                  {book.busy ? "Booking…" : `Book now, pay ${taka(total)} at the property`}
                </button>
              </form>

              <aside className="panel" aria-label="Your stay">
                <div className="panel-photo"><Photo src={hotel.photos[0]} /></div>
                <div>
                  <h3>{hotel.name}</h3>
                  <p className="muted">{hotel.address}, {nameOf(DESTINATIONS, hotel.city)}</p>
                </div>
                <Stay checkIn={checkIn} checkOut={checkOut} />
                <p>{plural(guests, "guest")}</p>
                <ul className="sum">
                  {lines.map((r) => (
                    <li key={r._id}>
                      <span>{r.quantity} × {r.title}<br /><span className="muted small">{taka(r.price)} × {plural(nights, "night")}</span></span>
                      <span>{taka(r.quantity * r.price * nights)}</span>
                    </li>
                  ))}
                  <li><span>Total</span><span>{taka(total)}</span></li>
                </ul>
                <p className="small muted">Free to cancel until the day before check-in.</p>
                <Link to={back}>Change dates or rooms</Link>
              </aside>
            </div>
          </div>
        )}
      </Load>
    </div>
  );
}
