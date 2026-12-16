import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import { ErrorNote, Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import useAction from "../hooks/useAction";

/** Where to go after signing in. Only addresses on this site. */
function useNext() {
  const [params] = useSearchParams();
  const next = params.get("next") ?? "";
  return /^\/(?![/\\])/.test(next) ? next : "/";
}
const withNext = (path, next) => (next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`);

const Page = ({ title, children }) => (
  <div className="page narrow stack">
    <title>{`${title} | Alloggio`}</title>
    <h1>{title}</h1>
    {children}
  </div>
);

const NewPassword = ({ label = "Password", name = "password" }) => (
  <Field label={label} hint="At least 8 characters.">
    {(props) => <input {...props} name={name} type="password" required minLength={8} maxLength={72} autoComplete="new-password" />}
  </Field>
);

function Google() {
  const { google } = useAuth();
  return google ? <a className="btn plain wide" href="/api/auth/google">Continue with Google</a> : null;
}

export function Login() {
  const { ready, user, setUser } = useAuth();
  const [params] = useSearchParams();
  const next = useNext();
  const submit = useAction(async (e) => {
    const { data } = await api.post("/auth/login", Object.fromEntries(new FormData(e.target)));
    setUser(data.user); // the redirect below then takes over
  });
  if (ready && user) return <Navigate to={next} replace />;
  return (
    <Page title="Sign in">
      {params.get("error") === "google" && <ErrorNote>Google sign-in did not work. Try again, or use your password.</ErrorNote>}
      <form className="stack" onSubmit={submit.run}>
        <Field label="Username or email">
          {(props) => <input {...props} name="login" required maxLength={254} autoComplete="username" autoCapitalize="none" />}
        </Field>
        <Field label="Password">
          {(props) => <input {...props} name="password" type="password" required maxLength={200} autoComplete="current-password" />}
        </Field>
        <Link to="/forgot-password">Forgot your password?</Link>
        <ErrorNote>{submit.error}</ErrorNote>
        <button className="btn wide" aria-busy={submit.busy} disabled={submit.busy}>Sign in</button>
      </form>
      <Google />
      <p>New here? <Link to={withNext("/register", next)}>Create an account</Link></p>
    </Page>
  );
}

export function Register() {
  const { ready, user, setUser } = useAuth();
  const next = useNext();
  const submit = useAction(async (e) => {
    const { data } = await api.post("/auth/register", Object.fromEntries(new FormData(e.target)));
    setUser(data.user);
  });
  if (ready && user) return <Navigate to={next} replace />;
  return (
    <Page title="Create your account">
      <form className="stack" onSubmit={submit.run}>
        <Field label="Username" hint="Shown next to your reviews.">
          {(props) => <input {...props} name="username" required minLength={3} maxLength={30} autoComplete="username" />}
        </Field>
        <Field label="Email" hint="We send a link to confirm it.">
          {(props) => <input {...props} name="email" type="email" required maxLength={254} autoComplete="email" />}
        </Field>
        <NewPassword />
        <ErrorNote>{submit.error}</ErrorNote>
        <button className="btn wide" aria-busy={submit.busy} disabled={submit.busy}>Create account</button>
      </form>
      <Google />
      <p>Already have an account? <Link to={withNext("/login", next)}>Sign in</Link></p>
    </Page>
  );
}

/** Asks for a click, because some mail programs open links by themselves and would use it up. */
export function VerifyEmail() {
  const [params] = useSearchParams();
  const { user, setUser } = useAuth();
  const [done, setDone] = useState(false);
  const submit = useAction(async () => {
    await api.post("/auth/verify-email", { token: params.get("token") });
    if (user) setUser((await api.get("/auth/me")).data.user);
    setDone(true);
  });
  return (
    <Page title={done ? "Email confirmed" : "Confirm your email"}>
      {done ? (
        <>
          <p>You can now book stays and list properties.</p>
          <Link className="btn" to={user ? "/hotels" : "/login"}>{user ? "Find a stay" : "Sign in"}</Link>
        </>
      ) : (
        <form className="stack" onSubmit={submit.run}>
          <p>One click and your account is ready.</p>
          <ErrorNote>{submit.error}</ErrorNote>
          <button className="btn" aria-busy={submit.busy} disabled={submit.busy}>Confirm my email</button>
        </form>
      )}
    </Page>
  );
}

export function ForgotPassword() {
  const [sentTo, setSentTo] = useState("");
  const submit = useAction(async (e) => {
    const email = new FormData(e.target).get("email");
    await api.post("/auth/forgot-password", { email });
    setSentTo(email);
  });
  return (
    <Page title="Reset your password">
      {sentTo ? (
        <p className="note" role="status">If {sentTo} has an account, a link is on its way. It works for 1 hour.</p>
      ) : (
        <form className="stack" onSubmit={submit.run}>
          <p>Tell us your email address and we will send you a link.</p>
          <Field label="Email">{(props) => <input {...props} name="email" type="email" required maxLength={254} autoComplete="email" />}</Field>
          <ErrorNote>{submit.error}</ErrorNote>
          <button className="btn" aria-busy={submit.busy} disabled={submit.busy}>Send the link</button>
        </form>
      )}
      <Link to="/login">Back to sign in</Link>
    </Page>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const submit = useAction(async (e) => {
    await api.post("/auth/reset-password", { token: params.get("token"), password: new FormData(e.target).get("password") });
    setUser(null); // the server signed out every device
    navigate("/login", { replace: true });
  });
  return (
    <Page title="Choose a new password">
      <form className="stack" onSubmit={submit.run}>
        <p>You will be signed out everywhere and can then sign in with the new password.</p>
        <NewPassword label="New password" />
        <ErrorNote>{submit.error}</ErrorNote>
        <button className="btn" aria-busy={submit.busy} disabled={submit.busy}>Save password</button>
      </form>
      <Link to="/forgot-password">Ask for a new link</Link>
    </Page>
  );
}
