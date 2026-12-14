import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { DESTINATIONS, LIMITS } from "@shared/constants.js";
import StayDates from "./StayDates";
import { Field } from "./ui";

/** Reads its starting values from `params`, and keeps filters already in the address when searching again. */
export default function SearchBar({ params = new URLSearchParams() }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    q: params.get("q") ?? "",
    checkIn: params.get("checkIn") ?? "",
    checkOut: params.get("checkOut") ?? "",
    guests: params.get("guests") ?? "2",
    rooms: params.get("rooms") ?? "1",
  });
  const set = (changes) => setForm({ ...form, ...changes });

  const submit = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    next.delete("page");
    for (const [name, value] of Object.entries(form)) value.trim() ? next.set(name, value.trim()) : next.delete(name);
    navigate(`/hotels?${next}`);
  };

  return (
    <form className="search" onSubmit={submit} role="search">
      <Field label="Where to?" className="where">
        {(props) => (
          <>
            <input {...props} aria-describedby={undefined} list="destinations" placeholder="Destination or property name" maxLength={80} value={form.q} onChange={(e) => set({ q: e.target.value })} />
            <datalist id="destinations">{DESTINATIONS.map((d) => <option key={d.slug} value={d.name} />)}</datalist>
          </>
        )}
      </Field>
      <StayDates checkIn={form.checkIn} checkOut={form.checkOut} onChange={set} />
      <Field label="Guests">
        {(props) => <input {...props} type="number" required min={1} max={LIMITS.maxGuests} value={form.guests} onChange={(e) => set({ guests: e.target.value })} />}
      </Field>
      <Field label="Rooms">
        {(props) => <input {...props} type="number" required min={1} max={LIMITS.maxRoomsPerBooking} value={form.rooms} onChange={(e) => set({ rooms: e.target.value })} />}
      </Field>
      <button className="btn">Search</button>
    </form>
  );
}
