import { useCallback, useEffect, useState } from "react";
import { api, messageOf } from "../api";

const kept = new Map(); // answers of this visit, by address

/**
 * Loads `url` (or nothing when it is null) and again whenever it changes. Old data stays while new data loads.
 * With `keep`, a page opened before shows its last answer at once and refreshes behind it. Only for pages
 * people read: a form filled from an old answer could save it back over a newer one.
 */
export default function useFetch(url, { keep = false } = {}) {
  const before = () => (keep && kept.get(url)) || null;
  const [state, setState] = useState(() => ({ data: before(), error: "", loading: Boolean(url) }));
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setState((old) => ({ data: before() ?? old.data, loading: true, error: "" }));
    api.get(url, { signal: controller.signal }).then(
      ({ data }) => {
        if (keep) kept.set(url, data);
        setState({ data, error: "", loading: false });
      },
      (err) => {
        if (controller.signal.aborted) return;
        setState({ data: null, error: messageOf(err), status: err.response?.status, loading: false });
      }
    );
    return () => controller.abort();
  }, [url, round]);

  const reload = useCallback(() => setRound((n) => n + 1), []);
  return { ...state, reload };
}
