import { faCheck, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AMENITIES, DESTINATIONS, LIMITS, TYPES, nameOf } from "@shared/constants.js";
import { countNights } from "@shared/services/dates.js";
import { api } from "../api";
import { useAdvisor } from "../components/Advisor";
import StayDates from "../components/StayDates";
import { Confirm, Dialog, Empty, Load, Loading, Rating, Status, Stay, Stepper } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { formatMonth, plural, taka } from "../format";
import useAction from "../hooks/useAction";
import useFetch from "../hooks/useFetch";
import { NotFound } from "./Other";

function Gallery({ name, photos }) {
  const [shown, setShown] = useState(null);
  if (!photos.length) return null;
  const few = photos.slice(0, 5);
  const move = (step) => setShown((shown + step + photos.length) % photos.length);
  return (
    <>
      <div className="gallery" data-count={few.length}>
        {few.map((src, i) => (
          <button key={src} onClick={() => setShown(i)} aria-label={`Open photo ${i + 1} of ${photos.length}`}>
            <img src={src} alt="" />
            {i === 4 && photos.length > 5 && <span className="more">+{photos.length - 5} more</span>}
          </button>
        ))}
      </div>
      {shown !== null && (
        <Dialog className="lightbox on-dark" label={`Photos of ${name}`} onClose={() => setShown(null)}>
          <img src={photos[shown]} alt={`${name}, photo ${shown + 1} of ${photos.length}`} />
          <div className="row between">
            <button className="btn" onClick={() => move(-1)}>Previous</button>
            <span>{shown + 1} of {photos.length}</span>
            <button className="btn" onClick={() => move(1)}>Next</button>
          </div>
          <div className="row"><button className="btn wide" onClick={() => setShown(null)}>Close photos</button></div>
        </Dialog>
      )}
    </>
  );
}

function Rooms({ hotel, rooms, trip, setTrip }) {
  const navigate = useNavigate();
  const { on, show } = useAdvisor();
  const datesRef = useRef(null);
  const [picked, setPicked] = useState({});
  const [nudged, setNudged] = useState(false);
  const { checkIn, checkOut, guests } = trip;
  const nights = checkIn && checkOut ? countNights(checkIn, checkOut) : 0;
  // New dates can leave fewer rooms than were picked.
  const chosen = rooms.map((r) => ({ ...r, quantity: Math.min(picked[r._id] ?? 0, r.available) })).filter((r) => r.quantity);
  const count = chosen.reduce((sum, r) => sum + r.quantity, 0);
  const sleeps = chosen.reduce((sum, r) => sum + r.quantity * r.maxPeople, 0);
  const total = chosen.reduce((sum, r) => sum + r.quantity * r.price, 0) * nights;
  const cheapest = rooms.length ? Math.min(...rooms.map((r) => r.price)) : 0;

  const problem =
    !nights ? "Choose your dates to see which rooms are free."
    : !count ? "Choose at least one room."
    : count > LIMITS.maxRoomsPerBooking ? `You can book up to ${LIMITS.maxRoomsPerBooking} rooms at once.`
    : sleeps < guests ? `These rooms sleep ${sleeps}. Add another for ${plural(Number(guests), "guest")}.`
    : "";
  const action = !nights ? "Choose dates" : !count ? "Choose a room" : "Reserve";

  // The button is never a dead end: it takes people to whatever is still missing.
  const reserve = () => {
    if (!nights) {
      const input = datesRef.current.querySelector("input");
      input.scrollIntoView({ behavior: "smooth", block: "center" });
      input.focus({ preventScroll: true });
      try { input.showPicker(); } catch { /* typing still works */ }
      return;
    }
    if (problem) {
      setNudged(true);
      document.getElementById("room-list").scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    const params = new URLSearchParams({ checkIn, checkOut, guests });
    for (const r of chosen) params.append("room", `${r._id}:${r.quantity}`);
    navigate(`/book/${hotel._id}?${params}`);
  };
  const closed = hotel.status !== "approved";

  return (
    <>
      <div className="split">
        <section className="stack" id="rooms">
          <h2>Choose your room</h2>
          <div className="stay-form" ref={datesRef}>
            <StayDates checkIn={checkIn} checkOut={checkOut} onChange={setTrip} />
            <Stepper label="Guests" name="guests" min={1} max={LIMITS.maxGuests} value={guests} onChange={(n) => setTrip({ guests: String(n) })} />
          </div>
          <div className="room-list" id="room-list">
            {rooms.map((r) => {
              const quantity = Math.min(picked[r._id] ?? 0, r.available);
              return (
                <div key={r._id} className={!r.available ? "room sold" : quantity ? "room picked" : "room"}>
                  <div className="stack stack-s">
                    <h3>{r.title}</h3>
                    <p>{r.desc}</p>
                    <p className="small muted">
                      Sleeps {r.maxPeople}.{" "}
                      {nights > 0 && (r.available ? `${r.available} left for your dates.` : "Full on your dates.")}
                    </p>
                  </div>
                  <span className="price">{taka(r.price)}<br /><small>per night</small></span>
                  <Stepper
                    label={<>Rooms<span className="visually-hidden"> of {r.title}</span></>}
                    name={`rooms of ${r.title}`}
                    min={0}
                    max={Math.min(r.available, LIMITS.maxRoomsPerBooking)}
                    disabled={!nights || !r.available}
                    value={quantity}
                    onChange={(n) => setPicked({ ...picked, [r._id]: Number(n) || 0 })}
                  />
                </div>
              );
            })}
            {!rooms.length && <p className="muted">This property has no rooms yet.</p>}
          </div>
        </section>

        <aside className="panel sticky" aria-label="Your stay">
          <h3>Your stay</h3>
          {nights > 0 && <Stay checkIn={checkIn} checkOut={checkOut} />}
          {nights > 0 && count > 0 && (
            <ul className="sum">
              {chosen.map((r) => (
                <li key={r._id}><span>{r.quantity} × {r.title}</span><span>{taka(r.quantity * r.price * nights)}</span></li>
              ))}
              <li><span>Total</span><span>{taka(total)}</span></li>
            </ul>
          )}
          {problem && <p className={nudged ? "note warn" : "muted"} role="status">{problem}</p>}
          <button className="btn wide" disabled={closed} onClick={reserve}>{action}</button>
          <p className="small muted">Pay at the property. Free to cancel until the day before check-in.</p>
          {on && <button className="link-btn small" onClick={() => show(true)}>Ask Alloggio about this place</button>}
        </aside>
      </div>

      {/* Phones: the price and the next step stay in reach while scrolling. */}
      <div className="reserve-bar" aria-hidden="true">
        <p>
          {total ? <b className="num">{taka(total)}</b> : <span><small>From </small><b className="num">{taka(cheapest)}</b></span>}
          <small>{total ? `${plural(nights, "night")}, ${plural(count, "room")}` : "per night"}</small>
        </p>
        <button className="btn" tabIndex={-1} disabled={closed} onClick={reserve}>{action}</button>
      </div>
    </>
  );
}

function Reviews({ id, onRemoved }) {
  const { user } = useAuth();
  const reviews = useFetch(`/hotels/${id}/reviews`, { keep: true });
  const [removing, setRemoving] = useState(null);
  const remove = useAction(async () => {
    await api.delete(`/admin/reviews/${removing}`);
    setRemoving(null);
    reviews.reload();
    onRemoved();
  });
  return (
    <section className="stack">
      <h2>Guest reviews</h2>
      <Load from={reviews}>
        {(list) =>
          list.length ? (
            <div>
              {list.map((r) => (
                <article key={r._id} className="review">
                  <div className="row">
                    <Rating value={r.rating} />
                    <span className="muted small">{r.user?.username ?? "A former guest"}, {formatMonth(r.createdAt)}</span>
                    {user?.isAdmin && <button className="link-btn small" onClick={() => setRemoving(r._id)}>Remove</button>}
                  </div>
                  {r.comment && <p className="prose">{r.comment}</p>}
                </article>
              ))}
            </div>
          ) : (
            <p className="muted">No reviews yet. Guests can write one after they check out.</p>
          )
        }
      </Load>
      {removing && (
        <Confirm title="Remove this review?" button="Remove review" action={remove} onClose={() => setRemoving(null)}>
          <p>It disappears for everyone and the rating is worked out again. This cannot be undone.</p>
        </Confirm>
      )}
    </section>
  );
}

export default function Hotel() {
  const { id } = useParams();
  const { state } = useLocation();
  const [params, setParams] = useSearchParams();
  const trip = { checkIn: params.get("checkIn") ?? "", checkOut: params.get("checkOut") ?? "", guests: params.get("guests") ?? "2" };
  const setTrip = (changes) => {
    const next = new URLSearchParams(params);
    for (const [name, value] of Object.entries(changes)) value ? next.set(name, value) : next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  };
  const dates = trip.checkIn && trip.checkOut ? `?checkIn=${trip.checkIn}&checkOut=${trip.checkOut}` : "";
  const loaded = useFetch(`/hotels/${id}${dates}`, { keep: true });
  // The list this was opened from already knows the photos and the text, so only the rooms make people wait.
  const known = !loaded.data && !loaded.error && state?.hotel?._id === id;
  const found = known ? { ...loaded, data: { hotel: state.hotel, rooms: null } } : loaded;

  if (found.status === 404) return <NotFound />;
  // A shared link can carry dates that have passed: offer a way out instead of a dead end.
  if (found.status === 400)
    return (
      <div className="page">
        <Empty title="These dates do not work" action={<Link className="btn plain" to={`/hotels/${id}`}>Choose new dates</Link>}>{found.error}</Empty>
      </div>
    );

  return (
    <div className="page with-bar" key={id}>
      <Load from={found}>
        {({ hotel, rooms, canManage }) => (
          <div className="stack stack-l">
            <title>{`${hotel.name} | Alloggio`}</title>
            <Gallery name={hotel.name} photos={hotel.photos} />
            <header className="stack stack-s">
              {canManage && (
                <p className="note row between">
                  <span className="row">You manage this property <Status value={hotel.status} /></span>
                  <Link to={`/host/${hotel._id}`}>Edit property</Link>
                </p>
              )}
              <h1>{hotel.name}</h1>
              <div className="row">
                <Rating value={hotel.ratingAvg} count={hotel.ratingCount} />
                <span className="muted">
                  <FontAwesomeIcon icon={faLocationDot} /> {hotel.address}, {nameOf(DESTINATIONS, hotel.city)} ({hotel.distance} km from the centre)
                </span>
              </div>
            </header>
            <section className="stack">
              <h2>About this {nameOf(TYPES, hotel.type).toLowerCase()}</h2>
              <p className="prose">{hotel.desc}</p>
              <ul className="facts">
                {hotel.amenities.map((a) => <li key={a}><FontAwesomeIcon icon={faCheck} />{nameOf(AMENITIES, a)}</li>)}
              </ul>
            </section>
            {rooms ? <Rooms hotel={hotel} rooms={rooms} trip={trip} setTrip={setTrip} /> : <Loading />}
            <Reviews id={hotel._id} onRemoved={found.reload} />
          </div>
        )}
      </Load>
    </div>
  );
}
