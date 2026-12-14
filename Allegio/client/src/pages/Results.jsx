import { faCheck } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AMENITIES, DESTINATIONS, SORTS, TYPES, nameOf } from "@shared/constants.js";
import SearchBar from "../components/SearchBar";
import { Empty, Load, Pages, Photo, Rating } from "../components/ui";
import { plural, taka } from "../format";
import useFetch from "../hooks/useFetch";

const FILTERS = ["type", "min", "max", "rating", "amenities"];

/** What a property page needs to know about the trip. */
const tripOf = (params) =>
  new URLSearchParams(["checkIn", "checkOut", "guests", "rooms"].flatMap((name) => (params.get(name) ? [[name, params.get(name)]] : [])));

function Filters({ params, change, open }) {
  const toggle = (name, value) => change((next) => {
    const values = next.getAll(name);
    next.delete(name);
    for (const v of values.includes(value) ? values.filter((x) => x !== value) : [...values, value]) next.append(name, v);
  });
  const checks = (name, list) =>
    list.map((item) => (
      <label key={item.slug} className="check">
        <input type="checkbox" checked={params.getAll(name).includes(item.slug)} onChange={() => toggle(name, item.slug)} />
        {item.plural ?? item.name}
      </label>
    ));
  const setPrice = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    change((next) => {
      for (const name of ["min", "max"]) form.get(name) ? next.set(name, form.get(name)) : next.delete(name);
    });
  };

  return (
    <aside id="filters" className={open ? "filters open" : "filters"} aria-label="Filters">
      {/* The key empties the boxes again when filters are cleared. */}
      <form onSubmit={setPrice} key={`${params.get("min")}-${params.get("max")}`}>
        <fieldset>
          <legend>Price per night (Tk)</legend>
          <div className="pair">
            <input type="number" name="min" min={0} inputMode="numeric" placeholder="Lowest" aria-label="Lowest price" defaultValue={params.get("min") ?? ""} />
            <input type="number" name="max" min={0} inputMode="numeric" placeholder="Highest" aria-label="Highest price" defaultValue={params.get("max") ?? ""} />
          </div>
        </fieldset>
        <button className="btn plain slim wide" style={{ marginTop: 10 }}>Set price</button>
      </form>
      <fieldset><legend>Type of stay</legend>{checks("type", TYPES)}</fieldset>
      <fieldset>
        <legend>Guest rating</legend>
        {[["", "Any"], ["3", "3 and up"], ["4", "4 and up"], ["4.5", "4.5 and up"]].map(([value, name]) => (
          <label key={value} className="check">
            <input type="radio" name="rating" checked={(params.get("rating") ?? "") === value} onChange={() => change((next) => (value ? next.set("rating", value) : next.delete("rating")))} />
            {name}
          </label>
        ))}
      </fieldset>
      <fieldset><legend>Amenities</legend>{checks("amenities", AMENITIES)}</fieldset>
    </aside>
  );
}

function Result({ hotel, trip }) {
  const to = `/hotels/${hotel._id}?${trip}`;
  return (
    <article className="result">
      <Link to={to} className="photo" tabIndex={-1} aria-hidden="true"><Photo src={hotel.photos[0]} /></Link>
      <div className="result-body">
        <h2><Link to={to}>{hotel.name}</Link></h2>
        <p className="muted small">
          {nameOf(TYPES, hotel.type)} in {nameOf(DESTINATIONS, hotel.city)}, {hotel.distance} km from the centre
        </p>
        <p className="clamp">{hotel.desc}</p>
        <ul className="facts">
          {hotel.amenities.slice(0, 4).map((a) => <li key={a}><FontAwesomeIcon icon={faCheck} />{nameOf(AMENITIES, a)}</li>)}
        </ul>
        <div className="result-foot">
          <Rating value={hotel.ratingAvg} count={hotel.ratingCount} />
          <div className="row">
            <span className="price"><small>From </small>{taka(hotel.fromPrice)}<small> per night</small></span>
            <Link to={to} className="btn slim">See rooms</Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Results() {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const found = useFetch(`/hotels?${params}`);
  const trip = tripOf(params);
  const filtered = FILTERS.filter((name) => params.has(name)).length;

  const change = (edit, keepPage) => {
    const next = new URLSearchParams(params);
    edit(next);
    if (!keepPage) next.delete("page");
    setParams(next, { preventScrollReset: !keepPage });
  };
  const clear = () => change((next) => FILTERS.forEach((name) => next.delete(name)));
  const place = params.get("q");

  return (
    <>
      <title>{`${place ? `Stays in ${place}` : "All stays"} | Alloggio`}</title>
      <div className="search-strip"><div><SearchBar key={params.toString()} params={params} /></div></div>
      <div className="page results">
        <button className="btn plain filters-toggle" aria-expanded={open} aria-controls="filters" onClick={() => setOpen(!open)}>
          {open ? "Hide filters" : `Filters${filtered ? ` (${filtered} on)` : ""}`}
        </button>
        <Filters params={params} change={change} open={open} />
        <section className="stack" aria-busy={found.loading}>
          <Load from={found}>
            {({ total, page, pages, hotels }) => (
              <>
                <div className="row between">
                  <h1 aria-live="polite">{plural(total, "stay")}{place && ` for “${place}”`}</h1>
                  <div className="sort">
                    <label htmlFor="sort">Sort by</label>
                    <select id="sort" value={params.get("sort") ?? "recommended"} onChange={(e) => change((next) => next.set("sort", e.target.value))}>
                      {SORTS.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
                {!params.get("checkIn") && total > 0 && <p className="note">Add your dates to see only places with free rooms.</p>}
                {hotels.length ? (
                  <div>{hotels.map((h) => <Result key={h._id} hotel={h} trip={trip} />)}</div>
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
