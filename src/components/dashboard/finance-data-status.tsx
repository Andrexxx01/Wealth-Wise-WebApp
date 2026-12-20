"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type FinanceDataStatusProps = {
  label: string;
  onRetry?: () => Promise<void>;
  isLoading?: boolean;
  error?: string | null;
  waitingForConversion?: boolean;
};

export default function FinanceDataStatus({ label, isLoading = false, error, waitingForConversion = false, onRetry }: FinanceDataStatusProps) {
  const retryingRef = useRef(false);
  const [retrying, setRetrying] = useState(false);
  const [retryError, setRetryError] = useState<string | null>(null);
  const visibleError = error ?? retryError;
  async function retry() {
    if (!onRetry || isLoading || retryingRef.current) return;
    retryingRef.current = true;
    setRetrying(true); setRetryError(null);
    try { await onRetry(); }
    catch { setRetryError("Unable to retry this request."); }
    finally { retryingRef.current = false; setRetrying(false); }
  }
  if (!isLoading && !visibleError && !waitingForConversion && !retrying) return null;
  return (
    <div role={visibleError ? "alert" : "status"} aria-busy={retrying || (!visibleError && (isLoading || waitingForConversion))}
      className={`rounded-2xl border p-5 ${visibleError ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
      <p className="text-sm font-semibold">{visibleError ? `${label} unavailable` : isLoading ? `Loading ${label.toLowerCase()}…` : `Preparing ${label.toLowerCase()}…`}</p>
      <p className="mt-2 text-sm">{visibleError ? `${visibleError}${onRetry ? " Use Try again to reload these records." : " Refresh the page to try again."}` : waitingForConversion && !isLoading ? "Waiting for currency conversion. Your recorded transactions are unchanged." : "Waiting for your records. This does not mean your history is empty."}</p>
      {visibleError && onRetry && <Button type="button" variant="outline" className="mt-3" disabled={isLoading || retrying} onClick={() => void retry()}>{retrying || isLoading ? "Retrying…" : "Try again"}</Button>}
    </div>
  );
}
