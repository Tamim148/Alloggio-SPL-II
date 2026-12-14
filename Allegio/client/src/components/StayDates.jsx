import { LIMITS } from "@shared/constants.js";
import { addDays, countNights, today } from "@shared/services/dates.js";
import { Field } from "./ui";

/** Two date inputs that keep each other valid. `onChange` receives { checkIn, checkOut }. */
export default function StayDates({ checkIn, checkOut, onChange, required, earliest = today() }) {
  const changeCheckIn = (value) => {
    if (!value) return onChange({ checkIn: "", checkOut });
    const nights = checkOut ? countNights(value, checkOut) : 0;
    const keep = nights >= 1 && nights <= LIMITS.maxNights;
    onChange({ checkIn: value, checkOut: keep ? checkOut : addDays(value, 1) });
  };
  return (
    <>
      <Field label="Check-in">
        {(props) => (
          <input
            {...props}
            type="date"
            required={required || Boolean(checkOut)}
            min={earliest}
            max={addDays(today(), LIMITS.maxDaysAhead)}
            value={checkIn}
            onChange={(e) => changeCheckIn(e.target.value)}
          />
        )}
      </Field>
      <Field label="Check-out">
        {(props) => (
          <input
            {...props}
            type="date"
            required={required || Boolean(checkIn)}
            min={addDays(checkIn || earliest, 1)}
            max={checkIn ? addDays(checkIn, LIMITS.maxNights) : undefined}
            value={checkOut}
            onChange={(e) => onChange({ checkIn, checkOut: e.target.value })}
          />
        )}
      </Field>
    </>
  );
}
