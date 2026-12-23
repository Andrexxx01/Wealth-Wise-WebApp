"use client";

import { useRef, useState, type FormEvent } from "react";

/** Lock before async validation so repeated submit events cannot race each other. */
export default function useFormSubmission() {
  const pending = useRef(false);
  const [isSubmitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(event: FormEvent<HTMLFormElement>, operation: () => Promise<void>) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSubmitting(true);
    setError(null);
    try { await operation(); }
    catch { setError("Unable to submit this form. Your entries are preserved. Please try again."); }
    finally { pending.current = false; setSubmitting(false); }
  }

  return { isSubmitting, error, clearError: () => setError(null), isPending: () => pending.current, run };
}
