import { faStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { DESTINATIONS, nameOf } from "@shared/constants.js";
import { addDays, countNights, today } from "@shared/services/dates.js";
import { api } from "../api";
import StayDates from "../components/StayDates";
import { Confirm, ErrorNote, Field, Lettering, Load, Photo, Status, Stay } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { formatDay, plural, taka, untilText } from "../format";
import useAction from "../hooks/useAction";
import useFetch from "../hooks/useFetch";

function ChangeDates({ booking, onDone }) {
  const [dates, setDates] = useState({ checkIn: booking.checkIn, checkOut: booking.checkOut });
  const nights = dates.checkIn && dates.checkOut ? countNights(dates.checkIn, dates.checkOut) : 0;
  const same = dates.checkIn === booking.checkIn && dates.checkOut === booking.checkOut;
  const total = booking.rooms.reduce((sum, r) => sum + r.price, 0) * nights;
  const save = useAction(async () => {
    await api.patch(`/bookings/${booking._id}/dates`, dates);
    onDone("Your new dates are confirmed. We sent you an email.");
  });
  return (
    <form className="panel" onSubmit={save.run}>
      <h3>Change dates</h3>
      <StayDates {...dates} onChange={setDates} required />
      {!same && nights > 0 && <p>New total: <b>{taka(total)}</b> for {plural(nights, "night")}, at the same nightly price.</p>}
      <ErrorNote>{save.error}</ErrorNote>
      <div><button className="btn plain" disabled={save.busy || same}>Save new dates</button></div>
    </form>
  );
}

function WriteReview({ booking, onDone }) {
  const send = useAction(async (e) => {
    const form = new FormData(e.target);
    await api.post(`/bookings/${booking._id}/review`, { rating: Number(form.get("rating")), comment: form.get("comment") });
    onDone("Thank you. Your review is live.");
  });
  return (
    <form className="panel" onSubmit={send.run}>
      <fieldset>
        <legend>How was your stay?</legend>
        {/* Reversed, so that CSS can colour the chosen star and every one before it. */}
        <div className="stars">
          {[5, 4, 3, 2, 1].flatMap((n) => [
            <input key={`i${n}`} className="visually-hidden" type="radio" name="rating" id={`star-${n}`} value={n} required />,
            <label key={`l${n}`} htmlFor={`star-${n}`}><FontAwesomeIcon icon={faStar} /><span className="visually-hidden">{n} out of 5</span></label>,
          ])}
        </div>
      </fieldset>
      <Field label="Tell other travelers (optional)">
        {(props) => <textarea {...props} name="comment" maxLength={1000} placeholder="What was good? What should people know before they book?" />}
      </Field>
      <ErrorNote>{send.error}</ErrorNote>
      <div><button className="btn" aria-busy={send.busy} disabled={send.busy}>Post review</button></div>
    </form>
  );
}

export default function Trip() {
  const { id } = useParams();
  const { state } = useLocation();
  const { user } = useAuth();
  const found = useFetch(`/bookings/${id}`);
  const fresh = Boolean(state?.booked);
  const [news, setNews] = useState(fresh ? "We sent the details to your email." : "");
  const [asking, setAsking] = useState(false);

  const done = (message) => {
    setNews(message);
    setAsking(false);
    found.reload();
  };
  const cancel = useAction(async () => {
    await api.post(`/bookings/${id}/cancel`);
    done("The booking is cancelled. There is nothing to pay.");
  });

  return (
    <div className="page medium stack">
      <title>Booking | Alloggio</title>
      <Load from={found}>
        {(b) => {
          const mine = b.user?._id === user._id;
          const open = b.status === "confirmed" && b.checkIn > today();
          const over = b.status === "confirmed" && b.checkOut <= today();
          const party = fresh && b.status === "confirmed"; // only right after booking
          return (
            <>
              {party ? (
                <section className="celebrate on-dark">
                  <Photo src={b.hotel.photos[0]} />
                  <div className="stack stack-s">
                    <Lettering city={b.hotel.city} />
                    <h1>You are going to {nameOf(DESTINATIONS, b.hotel.city)}!</h1>
                    <p>{untilText(b.checkIn, today())} you check in at {b.hotel.name}. Booking code <span className="code">{b.code}</span></p>
                  </div>
                </section>
              ) : (
                mine && <Link to="/trips">All my trips</Link>
              )}
              {news && <p className="note" role="status">{news}</p>}
              <div className="row between">
                {party ? <h2>{b.hotel.name}</h2> : <h1>{b.hotel.name}</h1>}
                <span className="row">{open && <span className="tag gold">{untilText(b.checkIn, today())}</span>}<Status value={b.status} /></span>
              </div>
              <p className="muted">{b.hotel.address}, {nameOf(DESTINATIONS, b.hotel.city)}</p>
              <section className="panel">
                <p>Booking code <span className="code">{b.code}</span></p>
                <Stay checkIn={b.checkIn} checkOut={b.checkOut} sew={party} />
                <ul className="sum">
                  {b.rooms.map((r, i) => (
                    <li key={i}><span>{r.title}{!mine && `, room ${r.unit}`}</span><span>{taka(r.price)} per night</span></li>
                  ))}
                  <li><span>Total</span><span>{taka(b.total)}</span></li>
                </ul>
                <p>{plural(b.guests, "guest")}, booked for {b.contact.name} ({b.contact.phone})</p>
                {b.requests && <p>Requests: {b.requests}</p>}
                {b.status === "confirmed" && !over && <p className="muted">Pay at the property when you arrive.</p>}
              </section>
              {/* The key restarts the form from the booking after a change. */}
              {mine && open && <ChangeDates key={b.checkIn + b.checkOut} booking={b} onDone={done} />}
              {mine && over && !b.reviewed && <WriteReview booking={b} onDone={done} />}
              {open && (
                <div className="row between">
                  <p className="muted">Free to cancel until {formatDay(addDays(b.checkIn, -1))}.</p>
                  <button className="btn danger" onClick={() => setAsking(true)}>Cancel booking</button>
                </div>
              )}
              {asking && (
                <Confirm title={`Cancel ${b.code}?`} button="Cancel booking" keep="Keep booking" action={cancel} onClose={() => setAsking(false)}>
                  <p>The rooms at {b.hotel.name} go back on sale at once, and may not be free if you change your mind.</p>
                </Confirm>
              )}
            </>
          );
        }}
      </Load>
    </div>
  );
}
