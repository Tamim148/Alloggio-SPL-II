import { useCallback, useEffect, useState } from "react";
import { api, messageOf } from "../api";

/** Loads `url` (or nothing when it is null) and again whenever it changes. Old data stays while new data loads. */
export default function useFetch(url) {
  const [state, setState] = useState({ data: null, error: "", loading: Boolean(url) });
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setState((old) => ({ ...old, loading: true, error: "" }));
    api.get(url, { signal: controller.signal }).then(
      ({ data }) => setState({ data, error: "", loading: false }),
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
