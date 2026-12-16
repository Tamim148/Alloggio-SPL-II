import { faArrowRight, faBuilding, faHotel, faHouseChimney, faHouseChimneyWindow, faUmbrellaBeach } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { Link } from "react-router-dom";
import { DESTINATIONS, TYPES, nameOf } from "@shared/constants.js";
import SearchBar from "../components/SearchBar";
import { Load, Photo, Rating } from "../components/ui";
import { plural, taka } from "../format";
import useFetch from "../hooks/useFetch";

const TYPE_ICONS = { hotel: faHotel, resort: faUmbrellaBeach, apartment: faBuilding, villa: faHouseChimneyWindow, cottage: faHouseChimney };

export default function Home() {
  const stats = useFetch("/hotels/stats");
  const featured = useFetch("/hotels?featured=true&limit=4");
  const stays = (count) => (stats.data ? plural(count ?? 0, "stay") : "");

  return (
    <>
      <title>Alloggio: stays across Bangladesh</title>
      <section className="hero">
        <img src="/images/coxs-bazar-1.jpg" alt="Red parasols on the beach at Cox's Bazar" fetchPriority="high" />
        <div className="hero-inner">
          <h1>Find your place in <span className="sewn">Bangladesh</span></h1>
          <p>Beach hotels, tea-garden bungalows and forest cottages. Book now, pay when you arrive.</p>
          <SearchBar />
        </div>
      </section>

      <div className="page stack stack-l">
        <section className="stack">
          <h2>Where to go</h2>
          <div className="places">
            {DESTINATIONS.filter((d) => d.image).slice(0, 8).map((d) => (
              <Link key={d.slug} className="place" to={`/hotels?q=${encodeURIComponent(d.name)}`}>
                <img src={d.image} alt="" loading="lazy" />
                <span>{d.name}<small>{stays(stats.data?.cities[d.slug])} <FontAwesomeIcon icon={faArrowRight} /></small></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="stack">
          <h2>What kind of stay?</h2>
          <div className="types">
            {TYPES.map((t) => (
              <Link key={t.slug} to={`/hotels?type=${t.slug}`}>
                <FontAwesomeIcon icon={TYPE_ICONS[t.slug]} />{t.plural} <span>{stats.data?.types[t.slug] ?? (stats.data ? 0 : "")}</span>
              </Link>
            ))}
          </div>
        </section>

        <section className="stack">
          <h2>Picked by our team</h2>
          <Load from={featured}>
            {({ hotels }) =>
              hotels.length ? (
                <div className="cards">
                  {hotels.map((h) => (
                    <Link key={h._id} className="card" to={`/hotels/${h._id}`}>
                      <div className="pic"><Photo src={h.photos[0]} /></div>
                      <h3>{h.name}</h3>
                      <span className="muted">{nameOf(DESTINATIONS, h.city)}</span>
                      <Rating value={h.ratingAvg} count={h.ratingCount} />
                      <span>From <b>{taka(h.fromPrice)}</b> per night</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="muted">Nothing picked yet. <Link to="/hotels">See all stays</Link></p>
              )
            }
          </Load>
        </section>

        <section className="host-band on-dark">
          <div>
            <h2>Do you run a hotel or guest house?</h2>
            <p>List it free of charge. We check every property, then travelers can book your rooms and pay you directly.</p>
          </div>
          <Link to="/host" className="btn gold">List your property</Link>
        </section>
      </div>
    </>
  );
}
