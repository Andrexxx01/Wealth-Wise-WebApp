"use client";

import { SlidersHorizontal, Download } from "lucide-react";
import type { ReactNode } from "react";
import HistoryClearAllButton from "@/components/dashboard/history-clear-all-button";
import HistoryFilterPanel from "@/components/dashboard/history-filter-panel";
import HistorySearchInput from "@/components/dashboard/history-search-input";

type HistoryControlsProps = {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  resultCount: number;
  totalCount: number;
  recordLabel: string;
  hasActiveFilter: boolean;
  showClearAllButton: boolean;
  onResetFilters: () => void;
  onClearAll: () => void;
  sortControl?: ReactNode;
  children: ReactNode;
  compact?: boolean;
  hasActiveSort?: boolean;
  reportControl?: ReactNode;
};

export default function HistoryControls({
  searchQuery,
  onSearchChange,
  searchPlaceholder,
  resultCount,
  totalCount,
  recordLabel,
  hasActiveFilter,
  showClearAllButton,
  onResetFilters,
  onClearAll,
  sortControl,
  children,
  compact = false,
  hasActiveSort = false,
  reportControl,
}: HistoryControlsProps) {
  const searchControl = <HistorySearchInput
        value={searchQuery}
        onChange={onSearchChange}
        placeholder={searchPlaceholder}
        resultCount={resultCount}
        totalCount={totalCount}
        recordLabel={recordLabel}
      />;
  if (compact) return <div className="ww-ledger-toolbar">
    {searchControl}
    <div className="ww-ledger-tools">
      <details className="ww-ledger-disclosure" open={hasActiveFilter || hasActiveSort ? true : undefined}>
        <summary><SlidersHorizontal size={16} />Filters & sorting{(hasActiveFilter || hasActiveSort) && <span className="ww-ledger-active">Active</span>}</summary>
        <div className="ww-ledger-filter-body"><HistoryFilterPanel hasActiveFilter={hasActiveFilter} onResetFilters={onResetFilters}>{children}</HistoryFilterPanel>{sortControl}</div>
      </details>
      {reportControl && <details className="ww-ledger-disclosure"><summary><Download size={16} />Export & PDF report</summary><div className="ww-ledger-report-body">{reportControl}</div></details>}
    </div>
    <HistoryClearAllButton isVisible={showClearAllButton} onClearAll={onClearAll} />
  </div>;
  return (
    <div className="space-y-4">
      {searchControl}

      <HistoryFilterPanel
        hasActiveFilter={hasActiveFilter}
        onResetFilters={onResetFilters}
      >
        {children}
      </HistoryFilterPanel>

      {sortControl ? (
        <div className="rounded-[28px] border border-slate-200 bg-white p-4">
          {sortControl}
        </div>
      ) : null}

      <HistoryClearAllButton
        isVisible={showClearAllButton}
        onClearAll={onClearAll}
      />
    </div>
  );
}
