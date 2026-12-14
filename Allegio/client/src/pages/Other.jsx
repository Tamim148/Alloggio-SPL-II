import { Link } from "react-router-dom";
import credits from "../../public/images/credits.json";
import { Empty } from "../components/ui";

export const NotFound = () => (
  <div className="page">
    <title>Not found | Alloggio</title>
    <Empty title="We could not find this page" action={<Link className="btn" to="/hotels">See all stays</Link>}>
      The link may be old, or the property is no longer listed.
    </Empty>
  </div>
);

/** Shown instead of a blank screen when a page breaks. */
export const Crash = () => (
  <div className="page">
    <Empty title="Something went wrong" action={<a className="btn" href="/">Go to the start page</a>}>
      This page stopped working. Nothing you booked is affected.
    </Empty>
  </div>
);

export const PhotoCredits = () => (
  <div className="page medium stack">
    <title>Photo credits | Alloggio</title>
    <h1>Photo credits</h1>
    <p>These photos come from Wikimedia Commons. We made them smaller and changed nothing else. Photos uploaded by hosts belong to them.</p>
    <ul className="stack">
      {credits.map((c) => (
        <li key={c.file}>
          <a href={c.source}>{c.title.replace(/\.\w+$/, "")}</a> by {c.author}, {c.licenseUrl ? <a href={c.licenseUrl}>{c.license}</a> : c.license}
        </li>
      ))}
    </ul>
  </div>
);
