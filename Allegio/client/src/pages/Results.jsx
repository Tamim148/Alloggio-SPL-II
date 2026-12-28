import { faArrowRight, faCheck, faLocationDot, faMagnifyingGlass, faSliders, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import { Link, useSearchParams, useViewTransitionState } from "react-router-dom";
import { AMENITIES, DESTINATIONS, SORTS, TYPES, nameOf } from "@shared/constants.js";
import { countNights } from "@shared/services/dates.js";
import SearchBar from "../components/SearchBar";
import { Dialog, Empty, Lettering, Load, Pages, Photo, Rating } from "../components/ui";
import { formatDayMonth, plural, taka } from "../format";
import useFetch from "../hooks/useFetch";

const FILTERS = ["type", "min", "max", "rating", "amenities"];

/** What a property page needs to know about the trip. */
const tripOf = (params) =>
  new URLSearchParams(["checkIn", "checkOut", "guests", "rooms"].flatMap((name) => (params.get(name) ? [[name, params.get(name)]] : [])));

const toggleIn = (next, name, value) => {
  const values = next.getAll(name);
  next.delete(name);
  for (const v of values.includes(value) ? values.filter((x) => x !== value) : [...values, value]) next.append(name, v);
};

/** Price, rating and amenities, in a sheet. Each change applies at once; the count behind it updates. */
function Filters({ params, change, total, onClose, clear }) {
  const setPrice = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    change((next) => {
      for (const name of ["min", "max"]) form.get(name) ? next.set(name, form.get(name)) : next.delete(name);
    });
  };
  return (
    <Dialog className="sheet" label="Filters" onClose={onClose}>
      <div className="stack stack-l">
        <div className="row between"><h2>Filters</h2><span className="row"><button className="link-btn" onClick={clear}>Clear all</button><button className="close" aria-label="Close filters" onClick={onClose}><FontAwesomeIcon icon={faXmark} /></button></span></div>
        {/* The key empties the boxes again when filters are cleared. */}
        <form onSubmit={setPrice} key={`${params.get("min")}-${params.get("max")}`}>
          <fieldset>
            <legend>Price per night (Tk)</legend>
            <div className="pair">
              <input type="number" name="min" min={0} inputMode="numeric" placeholder="Lowest" aria-label="Lowest price" defaultValue={params.get("min") ?? ""} />
              <input type="number" name="max" min={0} inputMode="numeric" placeholder="Highest" aria-label="Highest price" defaultValue={params.get("max") ?? ""} />
              <button className="btn plain">Set price</button>
            </div>
          </fieldset>
        </form>
        <fieldset>
          <legend>Guest rating</legend>
          <div className="chips">
            {[["", "Any"], ["3", "3+"], ["4", "4+"], ["4.5", "4.5+"]].map(([value, name]) => (
              <label key={value} className="chip">
                <input type="radio" name="rating" className="visually-hidden" checked={(params.get("rating") ?? "") === value} onChange={() => change((next) => (value ? next.set("rating", value) : next.delete("rating")))} />
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Amenities</legend>
          <div className="checks">
            {AMENITIES.map((a) => (
              <label key={a.slug} className="check">
                <input type="checkbox" checked={params.getAll("amenities").includes(a.slug)} onChange={() => change((next) => toggleIn(next, "amenities", a.slug))} />
                {a.name}
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn wide" onClick={onClose} aria-live="polite">{total === null ? "Show stays" : `Show ${plural(total, "stay")}`}</button>
      </div>
    </Dialog>
  );
}

function Result({ hotel, trip }) {
  const to = `/hotels/${hotel._id}?${trip}`;
  const moving = useViewTransitionState(to);
  const open = { to, state: { hotel }, viewTransition: true }; // the page can start with what we know
  const nights = trip.get("checkIn") && trip.get("checkOut") ? countNights(trip.get("checkIn"), trip.get("checkOut")) : 0;
  return (
    <article className="result">
      <Link {...open} className="photo" style={{ viewTransitionName: moving ? "stay-photo" : undefined }} tabIndex={-1} aria-hidden="true"><Photo src={hotel.photos[0]} /></Link>
      <div className="result-body">
        <h2><Link {...open}>{hotel.name}</Link></h2>
        <p className="muted small">
          <FontAwesomeIcon icon={faLocationDot} /> {nameOf(TYPES, hotel.type)} in {nameOf(DESTINATIONS, hotel.city)}, {hotel.distance} km from the centre
        </p>
        <p className="clamp">{hotel.desc}</p>
        <ul className="facts">
          {hotel.amenities.slice(0, 4).map((a) => <li key={a}><FontAwesomeIcon icon={faCheck} />{nameOf(AMENITIES, a)}</li>)}
        </ul>
      </div>
      <div className="result-side">
        <Rating value={hotel.ratingAvg} count={hotel.ratingCount} />
        <p className="price-block">
          <small>From</small>
          <span className="price">{taka(hotel.fromPrice)}</span>
          <small>per night</small>
          {nights > 1 && Number(trip.get("rooms") ?? 1) === 1 && <small>{taka(hotel.fromPrice * nights)} for {nights} nights</small>}
        </p>
        <Link {...open} className="btn slim">See rooms <FontAwesomeIcon icon={faArrowRight} /></Link>
      </div>
    </article>
  );
}

export default function Results() {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false); // where the site is narrow, the search folds into one line
  useEffect(() => setEditing(false), [params]);
  const found = useFetch(`/hotels?${params}`, { keep: true });
  const arriving = useViewTransitionState("/");
  const trip = tripOf(params);
  const filtered = FILTERS.filter((name) => params.has(name)).length;
  const inSheet = ["min", "max", "rating", "amenities"].filter((name) => params.has(name)).length;

  const change = (edit, keepPage) => {
    const next = new URLSearchParams(params);
    edit(next);
    if (!keepPage) next.delete("page");
    setParams(next, { preventScrollReset: !keepPage });
  };
  const clear = () => change((next) => FILTERS.forEach((name) => next.delete(name)));
  const place = params.get("q");
  const types = params.getAll("type");
  const spot = DESTINATIONS.find((d) => d.image && d.name.toLowerCase() === place?.trim().toLowerCase());

  return (
    <>
      <title>{`${place ? `Stays in ${place}` : "All stays"} | Alloggio`}</title>
      <div className={`search-strip on-dark ${spot ? "scenic" : ""} ${arriving ? "morph" : ""}`}>
        {spot && <img src={spot.image} alt="" />}
        <div>
          {spot && <div className="scene-text"><Lettering city={spot.slug} /><p>{spot.line}</p></div>}
          <button className="search-summary" aria-expanded={editing} onClick={() => setEditing(!editing)}>
            <FontAwesomeIcon icon={faMagnifyingGlass} />
            <span>
              <b>{place || "Anywhere"}</b>
              <small>
                {trip.has("checkIn") && trip.has("checkOut") ? `${formatDayMonth(trip.get("checkIn"))} to ${formatDayMonth(trip.get("checkOut"))}` : "Any dates"}, {plural(Number(trip.get("guests") ?? 1), "guest")}
              </small>
            </span>
            {editing ? "Close" : "Change"}
          </button>
          <div className={editing ? "search-full editing" : "search-full"}><SearchBar key={params.toString()} params={params} /></div>
        </div>
      </div>
      <div className="page stack">
        <div className="toolbar">
          <div className="chips scroll" role="group" aria-label="Type of stay">
            {TYPES.map((t) => (
              <button key={t.slug} className="chip" aria-pressed={types.includes(t.slug)} onClick={() => change((next) => toggleIn(next, "type", t.slug))}>
                {t.plural}
              </button>
            ))}
          </div>
          <button className="chip" aria-haspopup="dialog" onClick={() => setOpen(true)}>
            <FontAwesomeIcon icon={faSliders} />Filters{inSheet > 0 && <span className="badge">{inSheet}</span>}
          </button>
          {filtered > 0 && <button className="link-btn small" onClick={clear}>Clear filters</button>}
          <div className="sort">
            <label htmlFor="sort">Sort by</label>
            <select id="sort" value={params.get("sort") ?? "recommended"} onChange={(e) => change((next) => next.set("sort", e.target.value))}>
              {SORTS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
            </select>
          </div>
        </div>
        {open && <Filters params={params} change={change} clear={clear} total={found.data?.total ?? null} onClose={() => setOpen(false)} />}
        <section className="stack" aria-busy={found.loading}>
          <Load from={found}>
            {({ total, page, pages, hotels }) => (
              <>
                <h1 aria-live="polite">{plural(total, "stay")}{place && ` for “${place}”`}</h1>
                {!params.get("checkIn") && total > 0 && <p className="note">Add your dates to see only places with free rooms.</p>}
                {hotels.length ? (
                  <div className="result-list">{hotels.map((h) => <Result key={h._id} hotel={h} trip={trip} />)}</div>
                ) : (
                  <Empty
                    title="Nothing matches"
                    action={filtered ? <button className="btn plain" onClick={clear}>Clear filters</button> : <Link className="btn plain" to="/hotels">See all stays</Link>}
                  >
                    {params.get("checkIn") ? "Try other dates, fewer guests or a nearby destination." : "Try another destination or fewer filters."}
                  </Empty>
                )}
                <Pages page={page} pages={pages} onPage={(n) => change((next) => next.set("page", n), true)} />
              </>
            )}
          </Load>
        </section>
      </div>
    </>
  );
}
