import type { BarChartMockProps, GroupedBarChartMockProps } from "@/types/ui";

export function BarChartMock({ data }: BarChartMockProps) {
  return (
    <div className="overflow-x-auto rounded-[28px] bg-slate-50 p-6">
      <div className="flex h-72 gap-4" style={{ minWidth: data.length > 6 ? data.length * 72 : undefined }}>
        {data.map((item) => (
          <div
            key={item.label}
            className="flex h-full flex-1 flex-col items-center gap-3"
          >
            <div className="flex min-h-0 w-full flex-1 items-end">
              <div
                className="w-full rounded-t-2xl bg-emerald-500"
                style={{ height: `${item.value}%` }}
              />
            </div>

            <span className="shrink-0 whitespace-nowrap text-sm font-medium text-slate-500">
              {item.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GroupedBarChartMock({
  data,
  primaryLabel = "Income",
  secondaryLabel = "Expense",
}: GroupedBarChartMockProps) {
  return (
    <div className="overflow-x-auto rounded-[28px] bg-slate-50 p-6">
      <div className="flex h-72 gap-4" style={{ minWidth: data.length > 6 ? data.length * 72 : undefined }}>
        {data.map((item) => (
          <div
            key={item.label}
            className="flex h-full flex-1 flex-col items-center gap-3"
          >
            <div className="flex min-h-0 w-full flex-1 items-end justify-center gap-1">
              <div
                className="w-full rounded-t-2xl bg-emerald-500"
                style={{ height: `${item.primaryValue}%` }}
              />

              <div
                className="w-full rounded-t-2xl bg-slate-300"
                style={{ height: `${item.secondaryValue}%` }}
              />
            </div>

            <span className="whitespace-nowrap text-sm font-medium text-slate-500">
              {item.label}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center gap-6 text-sm text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-emerald-500" />
          {primaryLabel}
        </div>

        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-slate-300" />
          {secondaryLabel}
        </div>
      </div>
    </div>
  );
}
