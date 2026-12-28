import { faBars, faXmark } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Outlet, ScrollRestoration, useLocation } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../context/AuthContext";
import useAction from "../hooks/useAction";
import { AdvisorPane, AdvisorProvider, useAdvisor } from "./Advisor";
import { Loading } from "./ui";

function Header() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location]);
  const signOut = useAction(async () => {
    await api.post("/auth/logout");
    window.location.assign("/"); // a full load, so nothing of this person stays in memory
  });

  return (
    <header className="site-header on-dark">
      <div className="bar">
        <Link to="/" className="brand"><img src="/favicon.svg" alt="" />Alloggio</Link>
        <button className="menu-btn" aria-expanded={open} aria-controls="site-nav" aria-label="Menu" onClick={() => setOpen(!open)}>
          <FontAwesomeIcon icon={open ? faXmark : faBars} />
        </button>
        <nav id="site-nav" className={open ? "site-nav open" : "site-nav"}>
          {user?.isAdmin && <NavLink to="/admin">Admin</NavLink>}
          <NavLink to="/host">{user ? "Hosting" : "List your property"}</NavLink>
          {user ? (
            <>
              <NavLink to="/trips">My trips</NavLink>
              <NavLink to="/account">{user.username}</NavLink>
              <button onClick={signOut.run} disabled={signOut.busy}>Sign out</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Sign in</NavLink>
              <Link to="/register" className="signup">Register</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}

function VerifyBanner() {
  const { user } = useAuth();
  const [sent, setSent] = useState(false);
  const resend = useAction(async () => {
    await api.post("/auth/resend-verification");
    setSent(true);
  });
  if (!user || user.verified) return null;
  return (
    <div className="banner" role="status">
      <div className="row">
        {sent ? `We sent a new link to ${user.email}.` : `Confirm ${user.email} to book or list a property. We sent you a link.`}
        {!sent && <button className="link-btn" onClick={resend.run} disabled={resend.busy}>Send it again</button>}
        {resend.error}
      </div>
    </div>
  );
}

function Site() {
  const { open, beside } = useAdvisor();
  return (
    <div className={open ? "site with-pane" : "site"} inert={open && !beside}>
      <a className="skip" href="#main">Skip to content</a>
      <Header />
      <VerifyBanner />
      <main id="main" tabIndex={-1}><Outlet /></main>
      <footer className="site-footer on-dark">
        <div className="row">
          <span>Alloggio. Stays across Bangladesh, paid at the property.</span>
          <Link to="/hotels">All stays</Link>
          <Link to="/host">List your property</Link>
          <Link to="/photo-credits">Photo credits</Link>
        </div>
      </footer>
      <ScrollRestoration />
    </div>
  );
}

export default function Layout() {
  const { advisor } = useAuth();
  return (
    <AdvisorProvider>
      <Site />
      {advisor && <AdvisorPane />}
    </AdvisorProvider>
  );
}

/** Screens behind sign-in. Brings people back to where they were going. */
export function RequireUser({ admin = false }) {
  const { ready, user, error } = useAuth();
  const { pathname, search } = useLocation();
  if (!ready) return <Loading />;
  if (error) return <div className="page"><p className="note error" role="alert">{error}</p></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (admin && !user.isAdmin) return <div className="page"><p className="note error" role="alert">Only admins can open this page.</p></div>;
  return <Outlet />;
}
