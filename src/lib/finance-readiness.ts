/** Keep unavailable data distinct from a valid zero balance. */
export function withSummaryReadiness<T extends { value: string }>(items: T[], readiness: boolean[]): T[] {
  return items.map((item, index) => readiness[index] ? item : {
    ...item,
    value: "—",
    ...("helper" in item ? { helper: "Waiting for complete records and currency conversion." } : {}),
    ...("meta" in item ? { meta: "Data unavailable" } : {}),
    ...("tone" in item ? { tone: "default" } : {}),
  });
}
