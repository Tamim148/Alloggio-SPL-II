// Small pieces used on many screens.
import { faHouse, faMinus, faPlus, faStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useId, useRef } from "react";
import { DESTINATIONS } from "@shared/constants.js";
import { countNights } from "@shared/services/dates.js";
import { formatDayMonth, plural } from "../format";

/** Text alternative first: `children` is the input, which gets the id. */
export function Field({ label, hint, className = "", children }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>{label}</label>
      {children({ id, "aria-describedby": hint ? `${id}-hint` : undefined })}
      {hint && <span className="hint" id={`${id}-hint`}>{hint}</span>}
    </div>
  );
}

export const ErrorNote = ({ children }) => (children ? <p className="note error" role="alert">{children}</p> : null);

/** Loading and error states of a useFetch. Renders children once there is data. */
export function Load({ from, children }) {
  if (from.error)
    return (
      <div className="empty" role="alert">
        <p>{from.error}</p>
        <button className="btn plain" onClick={from.reload}>Try again</button>
      </div>
    );
  if (from.data === null) return <Loading />;
  return children(from.data);
}

/** A running stitch that sews while something loads. */
export const Loading = () => (
  <p className="loading" role="status"><span className="thread" aria-hidden="true" />Loading…</p>
);

export const Empty = ({ title, children, action }) => (
  <div className="empty">
    <h2>{title}</h2>
    {children && <p>{children}</p>}
    {action}
  </div>
);

export function Photo({ src, alt = "" }) {
  if (!src) return <div className="no-photo"><FontAwesomeIcon icon={faHouse} /></div>;
  return <img src={src} alt={alt} loading="lazy" />;
}

/** A destination's name in Bangla, sewn on like a patch: letters, a dark edge, and a thread around it. The English name is always beside it. */
export const Lettering = ({ city }) => {
  const name = DESTINATIONS.find((d) => d.slug === city)?.bangla;
  return <svg className="lettering" aria-hidden="true"><text className="sewn" y="1em">{name}</text><text y="1em">{name}</text></svg>;
};

/** The advisor's mark: a needle pulling its thread. */
export const Needle = () => (
  <svg className="needle" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 21 16.6 7.4" /><ellipse cx="18.2" cy="5.8" rx="1.5" ry="3" transform="rotate(45 18.2 5.8)" /><path d="M18.6 5.4C22 9 21.5 13.5 17 14s-6.5 3-4.5 7" strokeDasharray="2.6 2.8" />
  </svg>
);

/** Without `count` it shows one person's score instead of an average. */
export function Rating({ value, count }) {
  if (count === 0) return <span className="rating muted">No reviews yet</span>;
  return (
    <span className="rating">
      <b><FontAwesomeIcon icon={faStar} /><span className="visually-hidden">Rated</span>{value.toFixed(1)}</b>
      {count && plural(count, "review")}
    </span>
  );
}

/** Check-in and check-out joined by the running stitch. `sew` draws the stitch in once, for a fresh booking. */
export function Stay({ checkIn, checkOut, sew = false }) {
  return (
    <div className={sew ? "stay sew" : "stay"}>
      <div><small>Check-in</small><b>{formatDayMonth(checkIn)}</b><small>{checkIn.slice(0, 4)}</small></div>
      <div className="stitch">{plural(countNights(checkIn, checkOut), "night")}</div>
      <div><small>Check-out</small><b>{formatDayMonth(checkOut)}</b><small>{checkOut.slice(0, 4)}</small></div>
    </div>
  );
}

/** A modal that is open while it is mounted. Escape and the back layer close it. */
export function Dialog({ onClose, className, label, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={className}
      aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      {children}
    </dialog>
  );
}

/** Asks before something that cannot be undone. `action` is a useAction. */
export function Confirm({ title, button, keep = "Go back", action, onClose, children }) {
  return (
    <Dialog onClose={onClose} label={title}>
      <form className="stack" onSubmit={action.run}>
        <h2>{title}</h2>
        {children}
        <ErrorNote>{action.error}</ErrorNote>
        <div className="row">
          <button className="btn danger solid" aria-busy={action.busy} disabled={action.busy}>{button}</button>
          <button type="button" className="btn plain" onClick={onClose}>{keep}</button>
        </div>
      </form>
    </Dialog>
  );
}

/** A number with fewer and more buttons. `name` finishes their labels: "Fewer guests". */
export function Stepper({ label, name, value, min, max, onChange, disabled }) {
  const id = useId();
  const n = Number(value) || 0;
  const set = (next) => onChange(Math.min(max, Math.max(min, next)));
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" aria-label={`Fewer ${name}`} disabled={disabled || n <= min} onClick={() => set(n - 1)}><FontAwesomeIcon icon={faMinus} /></button>
        <input id={id} type="number" inputMode="numeric" required min={min} max={max} disabled={disabled} value={value} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />
        <button type="button" aria-label={`More ${name}`} disabled={disabled || n >= max} onClick={() => set(n + 1)}><FontAwesomeIcon icon={faPlus} /></button>
      </div>
    </div>
  );
}

const STEPS = ["Choose a room", "Your details", "Booked"];
/** Where a booking is, as a stitched line: the part already sewn is solid. */
export const Steps = ({ at }) => (
  <ol className="steps" aria-label="Booking steps">
    {STEPS.map((name, i) => (
      <li key={name} className={i < at ? "done" : i === at ? "now" : ""} aria-current={i === at ? "step" : undefined}>{name}</li>
    ))}
  </ol>
);

export function Pages({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <nav className="row between" aria-label="Pages">
      <button className="btn plain" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn plain" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </nav>
  );
}

const STATUS = {
  pending: ["Waiting for approval", "warn"],
  approved: ["Live", ""],
  rejected: ["Needs changes", "bad"],
  confirmed: ["Confirmed", ""],
  cancelled: ["Cancelled", "bad"],
};
export function Status({ value }) {
  const [text, tone] = STATUS[value];
  return <span className={`tag ${tone}`}>{text}</span>;
}
