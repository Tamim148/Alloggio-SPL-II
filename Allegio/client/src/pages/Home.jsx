import { faArrowLeft, faArrowRight, faBuilding, faHotel, faHouseChimney, faHouseChimneyWindow, faUmbrellaBeach } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRef, useState } from "react";
import { Link, useViewTransitionState } from "react-router-dom";
import { DESTINATIONS, TYPES, nameOf } from "@shared/constants.js";
import { AskBar, useAdvisor } from "../components/Advisor";
import SearchBar from "../components/SearchBar";
import { Lettering, Load, Photo, Rating } from "../components/ui";
import { plural, taka } from "../format";
import useFetch from "../hooks/useFetch";

const TYPE_ICONS = { hotel: faHotel, resort: faUmbrellaBeach, apartment: faBuilding, villa: faHouseChimneyWindow, cottage: faHouseChimney };
const SCENES = DESTINATIONS.filter((d) => d.image);
const WISHES = [
  { text: "Two slow days by the sea in Cox's Bazar, breakfast included", image: "/images/coxs-bazar-1.jpg" },
  { text: "A quiet lodge in Sylhet for my parents", image: "/images/sylhet-2.jpg" },
  { text: "A whole house for 10 of us in Sreemangal", image: "/images/sreemangal-1.jpg" },
  { text: "Boats and forest in the Sundarbans", image: "/images/sundarbans-1.jpg" },
];

/** One place per screen. People swipe, use the arrows, or pull the thread that joins the places. */
function Scenes({ counts, children }) {
  const strip = useRef(null);
  const [at, setAt] = useState(0);
  const leaving = useViewTransitionState("/hotels"); // the photo and the search bar then travel to the results
  const go = (i) => strip.current.scrollTo({ left: i * strip.current.clientWidth }); // smooth in CSS, unless motion is reduced
  const follow = ({ currentTarget: el }) => setAt(Math.round(el.scrollLeft / el.clientWidth));

  return (
    <section className={leaving ? "hero morph on-dark" : "hero on-dark"} aria-label="Places to go">
      <div className="stage">
        <div className="scenes" ref={strip} onScroll={follow}>
          {SCENES.map((d, i) => (
            <article key={d.slug} className={i === at ? "scene now" : "scene"}>
              <img src={d.image} alt="" fetchPriority={i ? "auto" : "high"} loading={i < 2 ? "eager" : "lazy"} />
              <div className="scene-text">
                <Lettering city={d.slug} />
                <p>{d.line}</p>
                <Link to={`/hotels?q=${encodeURIComponent(d.name)}`} viewTransition>
                  {d.name}{counts && `: ${plural(counts[d.slug] ?? 0, "stay")}`}<FontAwesomeIcon icon={faArrowRight} />
                </Link>
              </div>
            </article>
          ))}
        </div>
        <h1>Find your place in Bangladesh</h1>
        <div className="route">
          <div className="route-stops" style={{ "--at": at / (SCENES.length - 1), "--stops": SCENES.length }}>
            {SCENES.map((d, i) => (
              <button key={d.slug} aria-current={i === at} onClick={() => go(i)}><span>{d.name}</span></button>
            ))}
          </div>
          <button className="round" aria-label="Previous place" disabled={at === 0} onClick={() => go(at - 1)}><FontAwesomeIcon icon={faArrowLeft} /></button>
          <button className="round" aria-label="Next place" disabled={at === SCENES.length - 1} onClick={() => go(at + 1)}><FontAwesomeIcon icon={faArrowRight} /></button>
        </div>
      </div>
      {children}
    </section>
  );
}

function Pick({ hotel }) {
  const to = `/hotels/${hotel._id}`;
  const moving = useViewTransitionState(to);
  return (
    <Link className="pick" to={to} state={{ hotel }} viewTransition>
      <span className="pic" style={{ viewTransitionName: moving ? "stay-photo" : undefined }}><Photo src={hotel.photos[0]} /></span>
      <h3>{hotel.name}</h3>
      <span className="muted">{nameOf(DESTINATIONS, hotel.city)}</span>
      <span className="row between"><span><b className="num">{taka(hotel.fromPrice)}</b> per night</span><Rating value={hotel.ratingAvg} count={hotel.ratingCount} /></span>
    </Link>
  );
}

export default function Home() {
  const { on, ask } = useAdvisor();
  const stats = useFetch("/hotels/stats", { keep: true });
  const featured = useFetch("/hotels?featured=true&limit=8", { keep: true });

  return (
    <>
      <title>Alloggio: stays across Bangladesh</title>
      <Scenes counts={stats.data?.cities}>
        <div className="hero-search">
          <AskBar placeholder="Just say it: a quiet weekend near the tea gardens for two" />
          <SearchBar />
        </div>
      </Scenes>

      <div className="page stack stack-l home">
        {on && (
          <section className="stack">
            <h2 className="loud">Tell us the trip. We find the room.</h2>
            <div className="wishes">
              {WISHES.map((w) => (
                <button key={w.text} className="wish" onClick={() => ask(w.text)}>
                  <img src={w.image} alt="" loading="lazy" />
                  <span>“{w.text}”</span>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="stack">
          <h2 className="loud">Picked by our team</h2>
          <Load from={featured}>
            {({ hotels }) =>
              hotels.length ? (
                <div className="reel">{hotels.map((h) => <Pick key={h._id} hotel={h} />)}</div>
              ) : (
                <p className="muted">Nothing picked yet. <Link to="/hotels">See all stays</Link></p>
              )
            }
          </Load>
          <div className="types">
            {TYPES.map((t) => (
              <Link key={t.slug} to={`/hotels?type=${t.slug}`} viewTransition>
                <FontAwesomeIcon icon={TYPE_ICONS[t.slug]} />{t.plural} <span>{stats.data?.types[t.slug] ?? (stats.data ? 0 : "")}</span>
              </Link>
            ))}
          </div>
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
