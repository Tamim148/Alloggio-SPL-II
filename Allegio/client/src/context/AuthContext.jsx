import { createContext, useContext, useEffect, useState } from "react";
import { api, messageOf } from "../api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ ready: false, user: null, google: false, advisor: false, error: "" });
  const setUser = (user) => setState((old) => ({ ...old, user }));

  useEffect(() => {
    api.get("/auth/me").then(
      ({ data }) => setState({ ready: true, error: "", ...data }),
      (err) => setState((old) => ({ ...old, ready: true, error: messageOf(err) }))
    );
  }, []);

  return <AuthContext.Provider value={{ ...state, setUser }}>{children}</AuthContext.Provider>;
}
