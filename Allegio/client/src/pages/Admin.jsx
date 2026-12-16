import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { DESTINATIONS, nameOf } from "@shared/constants.js";
import { api } from "../api";
import { Confirm, ErrorNote, Field, Load, Pages, Photo, Status } from "../components/ui";
import { formatDay, formatMonth, taka } from "../format";
import useAction from "../hooks/useAction";
import useFetch from "../hooks/useFetch";
import { NotFound } from "./Other";

/** A searchable, paged list. Its search and page live in the address. */
function List({ from, placeholder, empty, extra, children }) {
  const [params, setParams] = useSearchParams();
  const found = useFetch(`/admin/${from}?${params}`);
  const change = (name, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(name, value) : next.delete(name);
    if (name !== "page") next.delete("page");
    setParams(next);
  };
  const search = (e) => {
    e.preventDefault();
    change("q", new FormData(e.currentTarget).get("q").trim());
  };
  return (
    <div className="stack">
      <div className="row">
        <form className="row" onSubmit={search} role="search">
          <input name="q" type="search" key={params.get("q")} defaultValue={params.get("q") ?? ""} placeholder={placeholder} aria-label={placeholder} maxLength={80} style={{ width: 240 }} />
          <button className="btn plain">Search</button>
        </form>
        {extra?.(params, change)}
      </div>
      <Load from={found}>
        {({ items, page, pages }) => (
          <>
            {items.length ? children(items, found.reload) : <p className="muted">{empty}</p>}
            <Pages page={page} pages={pages} onPage={(n) => change("page", n)} />
          </>
        )}
      </Load>
    </div>
  );
}

function Property({ hotel, reload }) {
  const [rejecting, setRejecting] = useState(false);
  const decide = useAction(async (changes) => {
    await api.patch(`/admin/hotels/${hotel._id}`, changes);
    reload();
  });
  const reject = useAction(async (e) => {
    await api.patch(`/admin/hotels/${hotel._id}`, { status: "rejected", note: new FormData(e.target).get("note") });
    setRejecting(false);
    reload();
  });
  return (
    <article className="trip">
      <Photo src={hotel.photos[0]} />
      <div className="trip-body">
        <div className="row between">
          <h3><Link to={`/hotels/${hotel._id}`}>{hotel.name}</Link></h3>
          <span className="row">{hotel.featured && <span className="tag warn">On the home page</span>}<Status value={hotel.status} /></span>
        </div>
        <p className="muted">{hotel.address}, {nameOf(DESTINATIONS, hotel.city)}. Host: {hotel.owner?.username} ({hotel.owner?.email})</p>
        {hotel.note && <p>Sent back: {hotel.note}</p>}
        <div className="row">
          {hotel.status !== "approved" && <button className="btn slim" aria-busy={decide.busy} disabled={decide.busy} onClick={() => decide.run({ status: "approved" })}>Approve</button>}
          {hotel.status !== "rejected" && <button className="btn danger slim" onClick={() => setRejecting(true)}>{hotel.status === "approved" ? "Take offline" : "Send back"}</button>}
          {hotel.status === "approved" && (
            <button className="btn plain slim" aria-busy={decide.busy} disabled={decide.busy} onClick={() => decide.run({ featured: !hotel.featured })}>
              {hotel.featured ? "Remove from home page" : "Show on home page"}
            </button>
          )}
          <Link to={`/host/${hotel._id}`}>Edit</Link>
        </div>
        <ErrorNote>{decide.error}</ErrorNote>
      </div>
      {rejecting && (
        <Confirm title={`Send ${hotel.name} back?`} button="Send back to host" action={reject} onClose={() => setRejecting(false)}>
          <p>Travelers cannot find it until you approve it again. Existing bookings stay.</p>
          <Field label="What should the host change?">{(p) => <textarea {...p} name="note" required maxLength={500} />}</Field>
        </Confirm>
      )}
    </article>
  );
}

const Properties = () => (
  <List
    from="hotels"
    placeholder="Property name"
    empty="No properties here."
    extra={(params, change) => (
      <select aria-label="Status" style={{ width: "auto" }} value={params.get("status") ?? ""} onChange={(e) => change("status", e.target.value)}>
        <option value="">Every status</option>
        <option value="pending">Waiting for approval</option>
        <option value="approved">Live</option>
        <option value="rejected">Needs changes</option>
      </select>
    )}
  >
    {(hotels, reload) => hotels.map((h) => <Property key={h._id} hotel={h} reload={reload} />)}
  </List>
);

function Users() {
  const [removing, setRemoving] = useState(null);
  return (
    <List from="users" placeholder="Username or email" empty="Nobody found.">
      {(users, reload) => (
        <>
          <table className="table">
            <thead><tr><th>Username</th><th>Email</th><th>Joined</th><th><span className="visually-hidden">Actions</span></th></tr></thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td data-label="Username">{u.username} {u.isAdmin && <span className="tag">Admin</span>}</td>
                  <td data-label="Email">{u.email} {!u.verified && <span className="tag warn">Not confirmed</span>}</td>
                  <td data-label="Joined">{formatMonth(u.createdAt)}</td>
                  <td>{!u.isAdmin && <button className="btn danger slim" onClick={() => setRemoving(u)}>Delete<span className="visually-hidden"> {u.username}</span></button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {removing && <DeleteUser user={removing} onClose={() => setRemoving(null)} reload={reload} />}
        </>
      )}
    </List>
  );
}

function DeleteUser({ user, onClose, reload }) {
  const remove = useAction(async () => {
    await api.delete(`/admin/users/${user._id}`);
    onClose();
    reload();
  });
  return (
    <Confirm title={`Delete ${user.username}?`} button="Delete account" action={remove} onClose={onClose}>
      <p>{user.email} can no longer sign in. Past bookings and reviews stay, without a name. This cannot be undone.</p>
    </Confirm>
  );
}

const Bookings = () => (
  <List from="bookings" placeholder="Booking code" empty="No bookings found.">
    {(bookings) => (
      <table className="table">
        <thead><tr><th>Code</th><th>Property</th><th>Guest</th><th>Stay</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b._id}>
              <td data-label="Code"><Link className="code" to={`/trips/${b._id}`}>{b.code}</Link></td>
              <td data-label="Property">{b.hotel.name}</td>
              <td data-label="Guest">{b.contact.name}</td>
              <td data-label="Stay">{formatDay(b.checkIn)} to {formatDay(b.checkOut)}</td>
              <td data-label="Total" className="num">{taka(b.total)}</td>
              <td><Status value={b.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </List>
);

const TABS = { properties: ["Properties", Properties], bookings: ["Bookings", Bookings], users: ["Users", Users] };

export default function Admin() {
  const { tab = "properties" } = useParams();
  if (!Object.hasOwn(TABS, tab)) return <NotFound />;
  const Tab = TABS[tab][1];
  return (
    <div className="page stack">
      <title>Admin | Alloggio</title>
      <h1>Admin</h1>
      <nav className="tabs" aria-label="Admin">
        {Object.entries(TABS).map(([key, [name]]) => (
          <Link key={key} to={`/admin/${key}`} className={key === tab ? "active" : ""} aria-current={key === tab ? "page" : undefined}>{name}</Link>
        ))}
      </nav>
      <Tab />
    </div>
  );
}
