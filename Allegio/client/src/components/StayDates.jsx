import { useId } from "react";
import { LIMITS } from "@shared/constants.js";
import { addDays, countNights, today } from "@shared/services/dates.js";
import { dateParts, plural } from "../format";

/**
 * A native date input, which keeps the phone's own picker and keyboard entry,
 * under a large face showing the day. The face hides while the input has focus.
 */
function DateField({ label, value, extra, ...input }) {
  const id = useId();
  const parts = value ? dateParts(value) : null;
  const open = (e) => {
    try { e.currentTarget.showPicker(); } catch { /* not supported, or not from a click: typing still works */ }
  };
  return (
    <div className="field date">
      <label htmlFor={id}>{label}{extra}</label>
      <div className="date-box">
        <input id={id} type="date" value={value} onClick={open} {...input} />
        <span className="date-face" aria-hidden="true">
          {parts ? <><b>{parts.day}</b><span>{parts.month}<small>{parts.weekday}</small></span></> : <span className="placeholder">Add date</span>}
        </span>
      </div>
    </div>
  );
}

/** Check-in and check-out that keep each other valid, joined by a stitch. `onChange` receives { checkIn, checkOut }. */
export default function StayDates({ checkIn, checkOut, onChange, required, earliest = today() }) {
  const nights = checkIn && checkOut ? countNights(checkIn, checkOut) : 0;
  const changeCheckIn = (value) => {
    if (!value) return onChange({ checkIn: "", checkOut });
    const kept = checkOut ? countNights(value, checkOut) : 0;
    const keep = kept >= 1 && kept <= LIMITS.maxNights;
    onChange({ checkIn: value, checkOut: keep ? checkOut : addDays(value, 1) });
  };
  return (
    <div className="dates">
      <DateField
        label="Check-in"
        value={checkIn}
        required={required || Boolean(checkOut)}
        min={earliest}
        max={addDays(today(), LIMITS.maxDaysAhead)}
        onChange={(e) => changeCheckIn(e.target.value)}
      />
      <DateField
        label="Check-out"
        extra={nights > 0 && <span className="nights">{plural(nights, "night")}</span>}
        value={checkOut}
        required={required || Boolean(checkIn)}
        min={addDays(checkIn || earliest, 1)}
        max={checkIn ? addDays(checkIn, LIMITS.maxNights) : undefined}
        onChange={(e) => onChange({ checkIn, checkOut: e.target.value })}
      />
    </div>
  );
}
