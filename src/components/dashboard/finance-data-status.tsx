type FinanceDataStatusProps = {
  label: string;
  isLoading?: boolean;
  error?: string | null;
  waitingForConversion?: boolean;
};

export default function FinanceDataStatus({ label, isLoading = false, error, waitingForConversion = false }: FinanceDataStatusProps) {
  if (!isLoading && !error && !waitingForConversion) return null;
  return (
    <div role={error ? "alert" : "status"} aria-busy={!error && (isLoading || waitingForConversion)}
      className={`rounded-2xl border p-5 ${error ? "border-red-200 bg-red-50 text-red-700" : "border-slate-200 bg-slate-50 text-slate-700"}`}>
      <p className="text-sm font-semibold">{error ? `${label} unavailable` : isLoading ? `Loading ${label.toLowerCase()}…` : `Preparing ${label.toLowerCase()}…`}</p>
      <p className="mt-2 text-sm">{error ? `${error} Refresh the page to try again.` : waitingForConversion && !isLoading ? "Waiting for currency conversion. Your recorded transactions are unchanged." : "Waiting for your records. This does not mean your history is empty."}</p>
    </div>
  );
}
