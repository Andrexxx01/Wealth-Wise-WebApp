"use client";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";

import HistoryCsvExport from "@/components/dashboard/history-csv-export";

import type { ChartHistorySeed } from "@/lib/finance-chart-history";

import "@/components/dashboard/ledger-ui.css";
import LedgerRecord from "@/components/dashboard/ledger-record";
import HistoryFilterSelect from "@/components/dashboard/history-filter-select";
import HistoryPageShell from "@/components/dashboard/history-page-shell";
import RecordActionButtons from "@/components/dashboard/record-action-buttons";
import { useFinance } from "@/features/finance/components/finance-provider";
import EditExpenseDialog from "@/features/expenses/components/edit-expense-dialog";
import useEditRecordDialog from "@/hooks/use-edit-record-dialog";
import useHistoryFilters from "@/hooks/use-history-filters";
import useHistorySearch from "@/hooks/use-history-search";
import { doesExpenseMatchSearch } from "@/lib/finance-history-search";
import { sortExpenseHistoryItems } from "@/lib/finance-history-sorters";
import { formatExpenseCategory, formatExpenseType } from "@/lib/finance-labels";
import { formatCurrency, formatDate } from "@/lib/formatters";
import type { ExpenseItem } from "@/types/expense";
import {
  doesExpensePassFilters,
  expenseCategoryFilterOptions,
  expenseInitialFilters,
  expenseTypeFilterOptions,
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
import { useConvertedFinanceItems } from "@/features/finance/hooks/use-converted-finance-items";

export default function ExpensesHistoryPageClient({ initialChartFilters }: { initialChartFilters?: ChartHistorySeed }) {
  const { refreshExpenses } = useFinance();
  const {
    selectedRecord: selectedExpense,
    isEditDialogOpen: isEditExpenseOpen,
    openEditDialog: handleOpenEditExpense,
    handleEditDialogOpenChange: handleEditDialogChange,
  } = useEditRecordDialog<ExpenseItem>();

  const { expenseItems, updateExpense, deleteExpense, isExpenseLoading, expenseError } = useFinance();

  const {
    expenseItems: convertedExpenseItems,
    displayCurrency,
    isExpenseConversionReady: isCurrencyConversionReady,
    exchangeRateError, isExchangeRateLoading, refreshExchangeRate,
  } = useConvertedFinanceItems();

  const convertedExpenseById = new Map(
    convertedExpenseItems.map((item) => [item.id, item]),
  );

  const sortedExpenseItems = sortExpenseHistoryItems(expenseItems);

  const {
    searchQuery,
    setSearchQuery,
    resetSearch,
    filteredItems: searchMatchedExpenseItems,
    hasSearchQuery,
  } = useHistorySearch(sortedExpenseItems, doesExpenseMatchSearch);

  const {
    filters,
    setFilter,
    resetFilters,
    filteredItems: filteredExpenseItems,
    hasActiveFilter,
  } = useHistoryFilters(
    searchMatchedExpenseItems,
    expenseInitialFilters,
    doesExpensePassFilters,
    { ...expenseInitialFilters, ...initialChartFilters },
  );

  const {
    sortValue,
    setSortValue,
    resetSort,
    hasActiveSort,
    sortedItems: visibleExpenseItems,
  } = useHistorySort({
    items: filteredExpenseItems,
    getDateValue: (item) => item.spentAt,
    getAmountValue: (item) =>
      isCurrencyConversionReady
        ? (convertedExpenseById.get(item.id)?.amount ?? 0)
        : 0,
  });

  const handleClearAll = useHistoryClearAll({
    resetSearch,
    resetFilters,
    resetSort,
  });

  const isFiltering = hasSearchQuery || hasActiveFilter;
  const hasActiveControls = isFiltering || hasActiveSort;

  const totalVisibleExpenses = visibleExpenseItems.reduce((total, item) => {
    const convertedItem = convertedExpenseById.get(item.id);

    return total + (convertedItem?.amount ?? 0);
  }, 0);

  const averageVisibleExpense =
    visibleExpenseItems.length > 0
      ? totalVisibleExpenses / visibleExpenseItems.length
      : 0;

  return (
    <div data-ledger-page>
      <HistoryPageShell
        onRetry={refreshExpenses}
        isLoading={isExpenseLoading}
        error={expenseError}
        eyebrow="Expense History"
        title="All expense records"
        description="Review every spending record you have added to WealthWise."
        backHref="/expenses"
        backLabel="Back to Expenses"
        isEmpty={filteredExpenseItems.length === 0}
        emptyTitle={
          isFiltering ? "No matching expense records" : "No expense records yet"
        }
        emptyDescription={
          isFiltering
            ? "Try changing your search keyword, category filter, type filter, or date range."
            : "Your full expense history will appear here after you add spending records."
        }
        emptyActionHref="/expenses"
        emptyActionLabel="Add Expense"
        toolbar={
          <HistoryControls
            compact
            hasActiveSort={hasActiveSort}
            reportControl={<HistoryCsvExport reportFilters={{ ...filters, search: searchQuery, sort: sortValue }} kind="expenses" rows={visibleExpenseItems} disabled={isExpenseLoading || !!expenseError} />}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Search expenses by title, category, amount, or date..."
            resultCount={filteredExpenseItems.length}
            totalCount={sortedExpenseItems.length}
            recordLabel="expense records"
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
              options={expenseCategoryFilterOptions}
            />

            <HistoryFilterSelect
              label="Type"
              value={filters.type}
              onChange={(value) => setFilter("type", value)}
              options={expenseTypeFilterOptions}
            />

            <HistoryDateRangeFilter
              dateFrom={filters.dateFrom}
              dateTo={filters.dateTo}
              onDateFromChange={(value) => setFilter("dateFrom", value)}
              onDateToChange={(value) => setFilter("dateTo", value)}
            />

          </HistoryControls>
        }
      >
        {!isCurrencyConversionReady && <FinanceDataStatus label="Currency conversion" isLoading={isExchangeRateLoading} error={exchangeRateError}
          waitingForConversion onRetry={refreshExchangeRate} />}
        <HistorySummaryGrid
          items={[
            {
              label: "Total Expenses",
              value: isCurrencyConversionReady && !isExpenseLoading && !expenseError
                ? formatCurrency(totalVisibleExpenses, displayCurrency)
                : "—",
              description: "Total amount from visible records.",
            },
            {
              label: "Records",
              value: String(visibleExpenseItems.length),
              description: "Expense records currently shown.",
            },
            {
              label: "Average Expense",
              value: isCurrencyConversionReady && !isExpenseLoading && !expenseError
                ? formatCurrency(averageVisibleExpense, displayCurrency)
                : "—",
              description: "Average amount per visible record.",
            },
          ]}
        />

        {visibleExpenseItems.map((item) => (
          <LedgerRecord
            key={item.id} kind="expense" title={item.title}
            category={item.category} categoryLabel={formatExpenseCategory(item.category)}
            detail={formatExpenseType(item.type)}
            value={formatCurrency(item.amount, item.currency)} date={formatDate(item.spentAt)}
            actions={<RecordActionButtons
              className="mt-4"
              onEdit={() => handleOpenEditExpense(item)}
              onDelete={() => deleteExpense(item.id)}
              deleteConfirmMessage="Are you sure you want to delete this expense record?"
            />}
          />
        ))}
      </HistoryPageShell>

      <EditExpenseDialog
        open={isEditExpenseOpen}
        onOpenChange={handleEditDialogChange}
        expense={selectedExpense}
        onUpdateExpense={updateExpense}
      />
    </div>
  );
}
