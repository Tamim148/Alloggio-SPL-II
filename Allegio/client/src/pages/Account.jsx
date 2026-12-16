import { useState } from "react";
import { api } from "../api";
import { ErrorNote, Field } from "../components/ui";
import { useAuth } from "../context/AuthContext";
import { formatMonth } from "../format";
import useAction from "../hooks/useAction";

export default function Account() {
  const { user, setUser } = useAuth();
  const [news, setNews] = useState("");
  const save = async (changes, message) => {
    setNews("");
    const { data } = await api.patch("/auth/me", changes);
    setUser(data.user);
    setNews(message);
  };
  const rename = useAction((e) => save({ username: new FormData(e.target).get("username") }, "Username saved."));
  const password = useAction(async (e) => {
    await save(Object.fromEntries(new FormData(e.target)), "Password changed. Your other devices are signed out.");
    e.target.reset();
  });

  return (
    <div className="page narrow stack stack-l">
      <title>Account | Alloggio</title>
      <header className="stack stack-s">
        <h1>Your account</h1>
        <p className="muted">{user.email} ({user.verified ? "confirmed" : "not confirmed yet"}). Member since {formatMonth(user.createdAt)}.</p>
      </header>
      {news && <p className="note" role="status">{news}</p>}
      <form className="stack" onSubmit={rename.run}>
        <Field label="Username">
          {(props) => <input {...props} name="username" required minLength={3} maxLength={30} defaultValue={user.username} autoComplete="username" />}
        </Field>
        <ErrorNote>{rename.error}</ErrorNote>
        <div><button className="btn plain" aria-busy={rename.busy} disabled={rename.busy}>Save username</button></div>
      </form>
      <hr />
      <form className="stack" onSubmit={password.run}>
        <h2>Change password</h2>
        <Field label="Current password" hint="Leave empty if you have only used Google to sign in.">
          {(props) => <input {...props} name="currentPassword" type="password" maxLength={200} autoComplete="current-password" />}
        </Field>
        <Field label="New password" hint="At least 8 characters.">
          {(props) => <input {...props} name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />}
        </Field>
        <ErrorNote>{password.error}</ErrorNote>
        <div><button className="btn plain" aria-busy={password.busy} disabled={password.busy}>Change password</button></div>
      </form>
    </div>
  );
}
