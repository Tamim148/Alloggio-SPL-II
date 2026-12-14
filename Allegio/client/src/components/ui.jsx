// Small pieces used on many screens.
import { faHouse, faStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useId, useRef } from "react";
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
  if (from.data === null) return <p className="loading" role="status">Loading…</p>;
  return children(from.data);
}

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

/** Check-in and check-out joined by the running stitch. */
export function Stay({ checkIn, checkOut }) {
  return (
    <div className="stay">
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
          <button className="btn danger solid" disabled={action.busy}>{button}</button>
          <button type="button" className="btn plain" onClick={onClose}>{keep}</button>
        </div>
      </form>
    </Dialog>
  );
}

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
