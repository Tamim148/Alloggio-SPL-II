import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AMENITIES, DESTINATIONS, LIMITS, TYPES } from "@shared/constants.js";
import { today } from "@shared/services/dates.js";
import { api } from "../api";
import { Confirm, Empty, ErrorNote, Field, Load, Status } from "../components/ui";
import { formatDay, taka } from "../format";
import useAction from "../hooks/useAction";
import useFetch from "../hooks/useFetch";

const options = (list) => list.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>);

/** Used for a new property and for editing one. */
function Details({ hotel, onSave, button }) {
  const save = useAction(async (e) => {
    const form = new FormData(e.target);
    await onSave({ ...Object.fromEntries(form), amenities: form.getAll("amenities") });
  });
  return (
    <form className="stack" onSubmit={save.run}>
      <Field label="Name">{(p) => <input {...p} name="name" required minLength={3} maxLength={80} defaultValue={hotel?.name} />}</Field>
      <div className="grid-2">
        <Field label="Type">{(p) => <select {...p} name="type" required defaultValue={hotel?.type}>{options(TYPES)}</select>}</Field>
        <Field label="Destination">{(p) => <select {...p} name="city" required defaultValue={hotel?.city}>{options(DESTINATIONS)}</select>}</Field>
      </div>
      <div className="grid-2">
        <Field label="Address">{(p) => <input {...p} name="address" required maxLength={200} defaultValue={hotel?.address} />}</Field>
        <Field label="Distance from the centre (km)">
          {(p) => <input {...p} name="distance" type="number" required min={0} max={100} step={0.1} defaultValue={hotel?.distance} />}
        </Field>
      </div>
      <Field label="Description" hint="At least 30 characters. Say what is nearby, and what guests should know before they come.">
        {(p) => <textarea {...p} name="desc" required minLength={30} maxLength={3000} rows={6} defaultValue={hotel?.desc} />}
      </Field>
      <fieldset>
        <legend>Amenities</legend>
        <div className="checks">
          {AMENITIES.map((a) => (
            <label key={a.slug} className="check">
              <input type="checkbox" name="amenities" value={a.slug} defaultChecked={hotel?.amenities.includes(a.slug)} />{a.name}
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorNote>{save.error}</ErrorNote>
      <div><button className="btn" aria-busy={save.busy} disabled={save.busy}>{save.busy ? "Saving…" : button}</button></div>
    </form>
  );
}

function Photos({ hotel, reload }) {
  const url = `/hotels/${hotel._id}/photos`;
  const [removing, setRemoving] = useState("");
  const left = LIMITS.maxPhotos - hotel.photos.length;
  const upload = useAction(async (e) => {
    const input = e.target;
    const form = new FormData();
    for (const file of input.files) form.append("photos", file);
    try {
      await api.post(url, form);
      reload();
    } finally {
      input.value = "";
    }
  });
  const remove = useAction(async () => {
    await api.delete(url, { data: { photo: removing } });
    setRemoving("");
    reload();
  });
  return (
    <section className="stack">
      <h2>Photos</h2>
      {hotel.photos.length > 0 && (
        <ul className="photos">
          {hotel.photos.map((src, i) => (
            <li key={src}>
              <img src={src} alt={`Photo ${i + 1}`} />
              <button className="link-btn small" onClick={() => setRemoving(src)}>Remove<span className="visually-hidden"> photo {i + 1}</span></button>
            </li>
          ))}
        </ul>
      )}
      {left > 0 && (
        <Field label="Add photos" hint={`JPEG, PNG or WebP, up to 5 MB each. Room for ${left} more. The first photo is the cover.`}>
          {(p) => <input {...p} type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={upload.run} disabled={upload.busy} />}
        </Field>
      )}
      {upload.busy && <p role="status">Uploading…</p>}
      <ErrorNote>{upload.error}</ErrorNote>
      {removing && (
        <Confirm title="Remove this photo?" button="Remove photo" action={remove} onClose={() => setRemoving("")}>
          <img src={removing} alt="" />
        </Confirm>
      )}
    </section>
  );
}

function RoomForm({ hotel, room, onDone, onCancel }) {
  const url = `/hotels/${hotel._id}/rooms`;
  const save = useAction(async (e) => {
    const form = Object.fromEntries(new FormData(e.target));
    const body = { ...form, roomNumbers: form.roomNumbers.split(",").map((n) => n.trim()).filter(Boolean) };
    await (room ? api.patch(`${url}/${room._id}`, body) : api.post(url, body));
    onDone();
  });
  return (
    <form className="panel" onSubmit={save.run}>
      <h3>{room ? `Edit ${room.title}` : "New room type"}</h3>
      <Field label="Room name">{(p) => <input {...p} name="title" required maxLength={80} placeholder="Sea-view double" defaultValue={room?.title} />}</Field>
      <div className="grid-2">
        <Field label="Price per night (Tk)">{(p) => <input {...p} name="price" type="number" required min={1} max={1000000} step={1} defaultValue={room?.price} />}</Field>
        <Field label="Sleeps">{(p) => <input {...p} name="maxPeople" type="number" required min={1} max={20} defaultValue={room?.maxPeople ?? 2} />}</Field>
      </div>
      <Field label="Room numbers" hint="Every room of this type, with commas between them: 101, 102, 103">
        {(p) => <input {...p} name="roomNumbers" required defaultValue={room?.roomNumbers.join(", ")} />}
      </Field>
      <Field label="Description (optional)">{(p) => <textarea {...p} name="desc" maxLength={500} defaultValue={room?.desc} />}</Field>
      <ErrorNote>{save.error}</ErrorNote>
      <div className="row">
        <button className="btn" aria-busy={save.busy} disabled={save.busy}>Save room</button>
        <button type="button" className="btn plain" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

function Rooms({ hotel, rooms, reload }) {
  const [editing, setEditing] = useState(null); // a room id, or "new"
  const [removing, setRemoving] = useState(null);
  const done = () => {
    setEditing(null);
    reload();
  };
  const remove = useAction(async () => {
    await api.delete(`/hotels/${hotel._id}/rooms/${removing._id}`);
    setRemoving(null);
    reload();
  });
  return (
    <section className="stack">
      <div className="row between">
        <h2>Rooms</h2>
        {editing !== "new" && <button className="btn plain slim" onClick={() => setEditing("new")}>Add a room type</button>}
      </div>
      {editing === "new" && <RoomForm hotel={hotel} onDone={done} onCancel={() => setEditing(null)} />}
      {!rooms.length && editing !== "new" && <p className="muted">No rooms yet. Travelers book room types, such as "Double room".</p>}
      {rooms.map((r) =>
        editing === r._id ? (
          <RoomForm key={r._id} hotel={hotel} room={r} onDone={done} onCancel={() => setEditing(null)} />
        ) : (
          <div key={r._id} className="panel">
            <div className="row between"><h3>{r.title}</h3><b className="num">{taka(r.price)} per night</b></div>
            <p className="muted">Sleeps {r.maxPeople}. Rooms: {r.roomNumbers.join(", ")}</p>
            <div className="row">
              <button className="btn plain slim" onClick={() => setEditing(r._id)}>Edit</button>
              <button className="btn danger slim" onClick={() => setRemoving(r)}>Delete</button>
            </div>
          </div>
        )
      )}
      {removing && (
        <Confirm title={`Delete ${removing.title}?`} button="Delete room type" action={remove} onClose={() => setRemoving(null)}>
          <p>Travelers can no longer book it. Past bookings stay as they are.</p>
        </Confirm>
      )}
    </section>
  );
}

function Bookings({ id }) {
  const bookings = useFetch(`/hotels/${id}/bookings`);
  return (
    <section className="stack">
      <h2>Bookings</h2>
      <Load from={bookings}>
        {(all) => {
          const coming = all.filter((b) => b.status === "confirmed" && b.checkOut > today()).reverse(); // soonest first
          if (!coming.length) return <p className="muted">No guests are due.</p>;
          return (
            <table className="table">
              <thead><tr><th>Guest</th><th>Stay</th><th>Rooms</th><th>To collect</th><th><span className="visually-hidden">Open</span></th></tr></thead>
              <tbody>
                {coming.map((b) => (
                  <tr key={b._id}>
                    <td data-label="Guest">{b.contact.name} <span className="muted">({b.contact.phone})</span></td>
                    <td data-label="Stay">{formatDay(b.checkIn)} to {formatDay(b.checkOut)}</td>
                    <td data-label="Rooms">{b.rooms.map((r) => r.unit).join(", ")}</td>
                    <td data-label="To collect" className="num">{taka(b.total)}</td>
                    <td><Link to={`/trips/${b._id}`}>Open<span className="visually-hidden"> booking {b.code}</span></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          );
        }}
      </Load>
    </section>
  );
}

function Delete({ hotel }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const remove = useAction(async () => {
    await api.delete(`/hotels/${hotel._id}`);
    navigate("/host", { replace: true });
  });
  return (
    <div>
      <button className="btn danger" onClick={() => setAsking(true)}>Delete property</button>
      {asking && (
        <Confirm title={`Delete ${hotel.name}?`} button="Delete property" action={remove} onClose={() => setAsking(false)}>
          <p>It disappears from Alloggio and cannot be brought back.</p>
        </Confirm>
      )}
    </div>
  );
}

function New() {
  const navigate = useNavigate();
  return (
    <div className="page medium stack">
      <title>Add a property | Alloggio</title>
      <h1>Add a property</h1>
      <p className="muted">Start with the basics. Photos and rooms come next.</p>
      <Details
        button="Save and continue"
        onSave={async (values) => {
          const { data } = await api.post("/hotels", values);
          navigate(`/host/${data._id}`, { replace: true });
        }}
      />
    </div>
  );
}

function Edit({ id }) {
  const found = useFetch(`/hotels/${id}`);
  const [saved, setSaved] = useState(false);
  return (
    <div className="page medium">
      <title>Edit property | Alloggio</title>
      <Load from={found}>
        {({ hotel, rooms, canManage }) => {
          if (!canManage) return <Empty title="This is not your property" action={<Link className="btn plain" to="/host">Your properties</Link>} />;
          const missing = [!hotel.photos.length && "a photo", !rooms.length && "a room"].filter(Boolean).join(" and ");
          return (
            <div className="stack stack-l">
              <header className="stack stack-s">
                <Link to="/host">Your properties</Link>
                <div className="row between"><h1>{hotel.name}</h1><Status value={hotel.status} /></div>
                {hotel.status === "approved" && <p>Travelers can book it. <Link to={`/hotels/${id}`}>See the public page</Link></p>}
                {hotel.status === "rejected" && <p className="note error">{hotel.note} Save your changes and we look at it again.</p>}
                {hotel.status === "pending" && (
                  <p className="note warn">{missing ? `Add ${missing}, and then we can approve this property.` : "Everything is here. We check it and email you."}</p>
                )}
              </header>
              {hotel.status === "approved" && <Bookings id={id} />}
              <Photos hotel={hotel} reload={found.reload} />
              <Rooms hotel={hotel} rooms={rooms} reload={found.reload} />
              <section className="stack">
                <h2>Details</h2>
                {saved && <p className="note" role="status">Details saved.</p>}
                <Details
                  hotel={hotel}
                  button="Save details"
                  onSave={async (values) => {
                    setSaved(false);
                    await api.patch(`/hotels/${id}`, values);
                    setSaved(true);
                    found.reload();
                  }}
                />
              </section>
              <hr />
              <Delete hotel={hotel} />
            </div>
          );
        }}
      </Load>
    </div>
  );
}

export default function HostProperty() {
  const { id } = useParams();
  return id === "new" ? <New /> : <Edit key={id} id={id} />;
}
