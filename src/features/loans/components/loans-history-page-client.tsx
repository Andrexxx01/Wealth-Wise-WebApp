"use client";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";

import HistoryCsvExport from "@/components/dashboard/history-csv-export";

import DashboardListItem from "@/components/dashboard/dashboard-list-item";
import HistoryFilterSelect from "@/components/dashboard/history-filter-select";
import HistoryPageShell from "@/components/dashboard/history-page-shell";
import RecordActionButtons from "@/components/dashboard/record-action-buttons";
import { useFinance } from "@/features/finance/components/finance-provider";
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";
import EditLoanDialog from "@/features/loans/components/edit-loan-dialog";
import useEditRecordDialog from "@/hooks/use-edit-record-dialog";
import useHistoryFilters from "@/hooks/use-history-filters";
import useHistorySearch from "@/hooks/use-history-search";
import { doesLoanMatchSearch } from "@/lib/finance-history-search";
import { sortLoanHistoryItems } from "@/lib/finance-history-sorters";
import { formatLoanCategory, formatLoanStatus } from "@/lib/finance-labels";
import { formatCurrency, formatDate } from "@/lib/formatters";
import type { LoanItem } from "@/types/loan";
import {
  doesLoanPassFilters,
  loanCategoryFilterOptions,
  loanInitialFilters,
  loanStatusFilterOptions,
} from "@/lib/finance-history-filters";
import HistoryControls from "@/components/dashboard/history-controls";
import HistoryDateRangeFilter from "@/components/dashboard/history-date-range-filter";
import HistorySortSelect from "@/components/dashboard/history-sort-select";
import useHistorySort from "@/hooks/use-history-sort";
import {
  historySortOptions,
  type HistorySortValue,
} from "@/lib/history-sort-options";
import useHistoryClearAll from "@/hooks/use-history-clear-all";
import HistorySummaryGrid from "@/components/dashboard/history-summary-grid";

export default function LoansHistoryPageClient() {
  const { refreshLoans } = useFinance();
  const {
    selectedRecord: selectedLoan,
    isEditDialogOpen: isEditLoanOpen,
    openEditDialog: handleOpenEditLoan,
    handleEditDialogOpenChange: handleEditDialogChange,
  } = useEditRecordDialog<LoanItem>();

  const { loanItems, updateLoan, deleteLoan, isLoanLoading, loanError } = useFinance();

  const {
    loanItems: convertedLoanItems,
    displayCurrency,
    isLoanConversionReady: isCurrencyConversionReady,
    exchangeRateError, isExchangeRateLoading, refreshExchangeRate,
  } = useConvertedFinanceItems();

  const sortedLoanItems = sortLoanHistoryItems(loanItems);

  const {
    searchQuery,
    setSearchQuery,
    resetSearch,
    filteredItems: searchMatchedLoanItems,
    hasSearchQuery,
  } = useHistorySearch(sortedLoanItems, doesLoanMatchSearch);

  const {
    filters,
    setFilter,
    resetFilters,
    filteredItems: filteredLoanItems,
    hasActiveFilter,
  } = useHistoryFilters(
    searchMatchedLoanItems,
    loanInitialFilters,
    doesLoanPassFilters,
  );

  const {
    sortValue,
    setSortValue,
    resetSort,
    hasActiveSort,
    sortedItems: visibleLoanItems,
  } = useHistorySort({
    items: filteredLoanItems,
    getDateValue: (item) => item.dueDate ?? item.createdAt,
    getAmountValue: (item) => item.remainingBalance,
  });

  const handleClearAll = useHistoryClearAll({
    resetSearch,
    resetFilters,
    resetSort,
  });

  const isFiltering = hasSearchQuery || hasActiveFilter;
  const hasActiveControls = isFiltering || hasActiveSort;

  const convertedLoanById = new Map(
    convertedLoanItems.map((item) => [item.id, item]),
  );

  const visibleConvertedLoanItems = visibleLoanItems
    .map((item) => convertedLoanById.get(item.id))
    .filter((item): item is LoanItem => Boolean(item));

  const totalRemainingBalance = visibleConvertedLoanItems.reduce(
    (total, item) => total + item.remainingBalance,
    0,
  );

  const averageRemainingBalance =
    visibleConvertedLoanItems.length > 0
      ? totalRemainingBalance / visibleConvertedLoanItems.length
      : 0;

  return (
    <>
      <HistoryPageShell
        onRetry={refreshLoans}
        isLoading={isLoanLoading}
        error={loanError}
        eyebrow="Loan History"
        title="All loan records"
        description="Review every loan account you have added to WealthWise."
        backHref="/loans"
        backLabel="Back to Loans"
        isEmpty={filteredLoanItems.length === 0}
        emptyTitle={
          isFiltering ? "No matching loan records" : "No loan records yet"
        }
        emptyDescription={
          isFiltering
            ? "Try changing your search keyword, category filter, status filter, or due date range."
            : "Your full loan history will appear here after you add loan accounts."
        }
        emptyActionHref="/loans"
        emptyActionLabel="Add Loan"
        toolbar={
          <HistoryControls
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search loans by title, lender, category, amount, or date..."
            resultCount={filteredLoanItems.length}
            totalCount={sortedLoanItems.length}
            recordLabel="loan records"
            hasActiveFilter={hasActiveFilter}
            showClearAllButton={hasActiveControls}
            onResetFilters={resetFilters}
            onClearAll={handleClearAll}
            sortControl={
              <HistorySortSelect
                value={sortValue}
                onChange={(value) => setSortValue(value as HistorySortValue)}
                options={historySortOptions}
              />
            }
          >
            <HistoryFilterSelect
              label="Category"
              value={filters.category}
              onChange={(value) => setFilter("category", value)}
              options={loanCategoryFilterOptions}
            />

            <HistoryFilterSelect
              label="Status"
              value={filters.status}
              onChange={(value) => setFilter("status", value)}
              options={loanStatusFilterOptions}
            />

            <HistoryDateRangeFilter
              fromLabel="Due Date From"
              toLabel="Due Date To"
              dateFrom={filters.dateFrom}
              dateTo={filters.dateTo}
              onDateFromChange={(value) => setFilter("dateFrom", value)}
              onDateToChange={(value) => setFilter("dateTo", value)}
            />
            <HistoryCsvExport reportFilters={{ ...filters, search: searchQuery, sort: sortValue }} kind="loans" rows={visibleLoanItems} disabled={isLoanLoading || !!loanError} />
          </HistoryControls>
        }
      >
        {!isCurrencyConversionReady && <FinanceDataStatus label="Currency conversion" isLoading={isExchangeRateLoading} error={exchangeRateError}
          waitingForConversion onRetry={refreshExchangeRate} />}
        <HistorySummaryGrid
          items={[
            {
              label: "Remaining Balance",
              value: isCurrencyConversionReady && !isLoanLoading && !loanError
                ? formatCurrency(totalRemainingBalance, displayCurrency)
                : "—",
              description: "Outstanding balance from visible records.",
            },
            {
              label: "Records",
              value: String(visibleLoanItems.length),
              description: "Loan records currently shown.",
            },
            {
              label: "Average Balance",
              value: isCurrencyConversionReady && !isLoanLoading && !loanError
                ? formatCurrency(averageRemainingBalance, displayCurrency)
                : "—",
              description: "Average remaining balance.",
            },
          ]}
        />

        {visibleLoanItems.map((item) => (
          <DashboardListItem
            key={item.id}
            title={item.title}
            subtitle={`${item.lenderName} • ${formatLoanCategory(
              item.category,
            )}`}
            value={formatCurrency(item.remainingBalance, item.currency)}
            meta={`Monthly ${formatCurrency(item.monthlyPayment, item.currency)} • ${
              item.dueDate ? formatDate(item.dueDate) : "No due date"
            }`}
            tone={item.status === "PAID_OFF" ? "positive" : "default"}
          >
            <div className="mt-2 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-slate-500">
                Status: {formatLoanStatus(item.status)}
              </p>

              <RecordActionButtons
                onEdit={() => handleOpenEditLoan(item)}
                onDelete={() => deleteLoan(item.id)}
                deleteConfirmMessage="Delete this loan and all linked payments? Their recorded cash deductions will also be removed."
              />
            </div>
          </DashboardListItem>
        ))}
      </HistoryPageShell>

      <EditLoanDialog
        open={isEditLoanOpen}
        onOpenChange={handleEditDialogChange}
        loan={selectedLoan}
        onUpdateLoan={updateLoan}
      />
    </>
  );
}
