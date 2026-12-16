import { Link, useSearchParams } from "react-router-dom";
import { DESTINATIONS, nameOf } from "@shared/constants.js";
import { today } from "@shared/services/dates.js";
import { Empty, Load, Photo, Stay } from "../components/ui";
import { untilText } from "../format";
import useFetch from "../hooks/useFetch";

const TABS = {
  upcoming: { name: "Upcoming", has: (b) => b.status === "confirmed" && b.checkOut > today(), empty: "No trips coming up" },
  past: { name: "Past", has: (b) => b.status === "confirmed" && b.checkOut <= today(), empty: "No past trips yet" },
  cancelled: { name: "Cancelled", has: (b) => b.status === "cancelled", empty: "Nothing cancelled" },
};

export default function Trips() {
  const [params] = useSearchParams();
  const tab = TABS[params.get("show")] ? params.get("show") : "upcoming";
  const bookings = useFetch("/bookings/mine");
  return (
    <div className="page stack">
      <title>My trips | Alloggio</title>
      <h1>My trips</h1>
      <Load from={bookings}>
        {(all) => {
          const shown = all.filter(TABS[tab].has);
          if (tab !== "upcoming") shown.reverse(); // newest first
          return (
            <>
              <nav className="tabs" aria-label="Trips">
                {Object.entries(TABS).map(([key, { name, has }]) => (
                  <Link key={key} to={`?show=${key}`} className={key === tab ? "active" : ""} aria-current={key === tab ? "page" : undefined}>
                    {name} ({all.filter(has).length})
                  </Link>
                ))}
              </nav>
              {shown.length ? (
                shown.map((b) => (
                  <Link key={b._id} to={`/trips/${b._id}`} className="trip">
                    <Photo src={b.hotel.photos[0]} />
                    <div className="trip-body">
                      <div className="row between">
                        <h3>{b.hotel.name}</h3>
                        {tab === "past" && !b.reviewed && <span className="tag warn">Review your stay</span>}
                        {tab === "upcoming" && <span className="tag gold">{b.checkIn <= today() ? "Staying now" : untilText(b.checkIn, today())}</span>}
                      </div>
                      <p className="muted">{nameOf(DESTINATIONS, b.hotel.city)}</p>
                      <Stay checkIn={b.checkIn} checkOut={b.checkOut} />
                    </div>
                  </Link>
                ))
              ) : (
                <Empty title={TABS[tab].empty} action={tab === "upcoming" && <Link className="btn" to="/hotels">Find a stay</Link>} />
              )}
            </>
          );
        }}
      </Load>
    </div>
  );
}
