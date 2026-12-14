import { Link } from "react-router-dom";
import { DESTINATIONS, nameOf } from "@shared/constants.js";
import { Empty, Load, Photo, Status } from "../components/ui";
import useFetch from "../hooks/useFetch";

export default function Host() {
  const mine = useFetch("/hotels/mine");
  const add = <Link className="btn" to="/host/new">Add a property</Link>;
  return (
    <div className="page stack">
      <title>Hosting | Alloggio</title>
      <Load from={mine}>
        {(hotels) => (
          <>
            <div className="row between"><h1>Your properties</h1>{hotels.length > 0 && add}</div>
            {hotels.length ? (
              hotels.map((h) => (
                <Link key={h._id} to={`/host/${h._id}`} className="trip">
                  <Photo src={h.photos[0]} />
                  <div className="trip-body">
                    <div className="row between"><h3>{h.name}</h3><Status value={h.status} /></div>
                    <p className="muted">{h.address}, {nameOf(DESTINATIONS, h.city)}</p>
                    {h.status === "rejected" && <p className="note error">{h.note}</p>}
                  </div>
                </Link>
              ))
            ) : (
              <Empty title="List your first property" action={add}>
                Describe it, add photos and rooms, and we check it. After that travelers can book, and pay you when they arrive.
              </Empty>
            )}
          </>
        )}
      </Load>
    </div>
  );
}
