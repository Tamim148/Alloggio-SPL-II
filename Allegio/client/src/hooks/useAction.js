import { useState } from "react";
import { messageOf } from "../api";

/** Wraps something that changes data: tracks `busy`, catches the error message, ignores double clicks. */
export default function useAction(action) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (...args) => {
    args[0]?.preventDefault?.();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await action(...args);
    } catch (err) {
      if (!err.isAxiosError) console.error(err);
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };
  return { run, busy, error };
}
