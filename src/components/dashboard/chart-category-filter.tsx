"use client";

type CategoryOption = { value: string; label: string };

export default function ChartCategoryFilter({ value, options, onChange }: {
  value: string;
  options: readonly CategoryOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="mb-4 space-y-2">
      <label className="block text-sm font-medium text-slate-900">
        Chart category
        <select
          value={value}
          onChange={(event) => {
            const selected = event.target.value;
            if (selected === "ALL" || options.some((option) => option.value === selected)) onChange(selected);
          }}
          className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 sm:max-w-xs"
        >
          <option value="ALL">All categories</option>
          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <p className="text-sm text-slate-500">Category changes apply immediately to this chart, its range summary, and CSV export.</p>
    </div>
  );
}
