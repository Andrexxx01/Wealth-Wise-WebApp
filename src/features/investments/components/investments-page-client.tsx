"use client";

import "@/components/dashboard/investment-ui.css";
import InvestmentTransactionRow from "@/components/dashboard/investment-transaction-row";
import { ChartNoAxesCombined } from "lucide-react";

import FinanceDataStatus from "@/components/dashboard/finance-data-status";

import { useCurrentUser } from "@/features/auth/components/current-user-provider";
import { hasMatchingInvestmentCurrency } from "@/lib/investment-currency-consistency";
import Link from "next/link";

import ChartCategoryFilter from "@/components/dashboard/chart-category-filter";
import { convertCurrencyWithUsdRates } from "@/lib/currency-conversion";
import { findFinanceMonthBucketIndex } from "@/lib/finance-period";
import ChartMonthRangeControls from "@/components/dashboard/chart-month-range-controls";
import useChartMonthRange from "@/hooks/use-chart-month-range";
import { useRef, useState } from "react";

import { BarChartMock } from "@/components/dashboard/bar-chart-mock";
import ChartCard from "@/components/dashboard/chart-card";
import DashboardCardHeader from "@/components/dashboard/dashboard-card-header";
import DashboardListItem from "@/components/dashboard/dashboard-list-item";
import EmptyState from "@/components/dashboard/empty-state";
import SectionHeader from "@/components/dashboard/section-header";
import SummaryCard from "@/components/dashboard/summary-card";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

import { useFinance } from "@/features/finance/components/finance-provider";

import AddInvestmentV2Dialog from "@/features/investments/components/add-investment-v2-dialog";

import { buildInvestmentV2Allocation } from "@/features/investments/lib/investment-v2-allocation";

import { buildInvestmentV2ContributionChartData } from "@/lib/finance-charts";

import { formatCurrency, formatDate } from "@/lib/formatters";

import RecordActionButtons from "@/components/dashboard/record-action-buttons";

import EditInvestmentTransactionV2Dialog from "@/features/investments/components/edit-investment-transaction-v2-dialog";

import { InvestmentV2ApiError } from "@/features/investments/api/investment-v2-api";

import useEditRecordDialog from "@/hooks/use-edit-record-dialog";

import type {
  InvestmentAssetCategory,
  InvestmentRecentTransactionV2Item,
  InvestmentValuationItem,
} from "@/types/investment-v2";
import { formatInvestmentV2Category } from "@/lib/finance-labels";
import EditInvestmentAssetV2Dialog from "@/features/investments/components/edit-investment-asset-v2-dialog";
import AddInvestmentEventV2Dialog from "@/features/investments/components/add-investment-event-v2-dialog";

type InvestmentAssetStatusFilter = "ACTIVE" | "CLOSED" | "SETTLED" | "ALL";
type InvestmentAssetCategoryFilter = InvestmentAssetCategory | "ALL";
type InvestmentAssetSort = "VALUE_DESC" | "GAIN_DESC" | "NAME_ASC";

const INVESTMENTS_PER_PAGE = 6;

const INVESTMENT_CATEGORY_FILTER_OPTIONS: Array<{
  value: InvestmentAssetCategoryFilter;
  label: string;
}> = [
  { value: "ALL", label: "All categories" },
  { value: "CRYPTO", label: "Crypto" },
  { value: "STOCK", label: "Stock" },
  { value: "DEPOSIT", label: "Deposit" },
  { value: "INDEX", label: "Index" },
  { value: "BOND", label: "Bond" },
  { value: "MUTUAL_FUND", label: "Mutual fund" },
  { value: "FOREX", label: "Forex" },
  { value: "COMMODITY", label: "Commodity" },
];

function getInvestmentAssetStatus(
  asset: InvestmentValuationItem,
): Exclude<InvestmentAssetStatusFilter, "ALL"> {
  const isDeposit =
    asset.instrumentType === "DEPOSIT" && asset.positionKind === "PRINCIPAL";

  if (isDeposit) {
    const hasOutstandingInterest =
      (asset.depositUnpaidAccruedInterest ?? 0) > 0.000001;

    if ((asset.principalBalance ?? 0) <= 0 && !hasOutstandingInterest) {
      return "SETTLED";
    }

    return "ACTIVE";
  }

  return asset.isClosed ? "CLOSED" : "ACTIVE";
}

function formatInvestmentTransactionType(
  type: "BUY" | "SELL" | "OPEN" | "CLOSE",
) {
  switch (type) {
    case "BUY":
      return "Buy";

    case "SELL":
      return "Sell";

    case "OPEN":
      return "Open";

    case "CLOSE":
      return "Close";
  }
}

function formatInvestmentTransactionAmount(
  amount: number,
  currencyCode: string,
) {
  const normalizedCurrency = currencyCode.trim().toUpperCase();

  try {
    if (normalizedCurrency === "IDR") {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: normalizedCurrency,
        maximumFractionDigits: 0,
      }).format(amount);
    }

    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: normalizedCurrency,
    }).format(amount);
  } catch {
    return `${normalizedCurrency} ${amount.toLocaleString()}`;
  }
}

function formatInvestmentTransactionQuantity(quantity: number) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 18,
  }).format(quantity);
}

function getDeleteInvestmentTransactionErrorMessage(error: unknown) {
  if (error instanceof InvestmentV2ApiError) {
    if (
      error.data &&
      typeof error.data === "object" &&
      "reason" in error.data
    ) {
      const reason = (
        error.data as {
          reason?: unknown;
        }
      ).reason;

      if (typeof reason === "string" && reason.trim()) {
        return `${error.message} ${reason}`;
      }
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Failed to delete investment transaction.";
}

function getDeleteInvestmentAssetErrorMessage(error: unknown) {
  if (error instanceof InvestmentV2ApiError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Failed to delete investment asset.";
}

export default function InvestmentsPageClient() {
  const { currentUser } = useCurrentUser();
  const { refreshInvestmentPortfolioV2 } = useFinance();
  const chartRange = useChartMonthRange(INVESTMENT_CATEGORY_FILTER_OPTIONS);
  const { category: chartCategory, changeCategory: setChartCategory } = chartRange;
  const chartCategoryOptions = INVESTMENT_CATEGORY_FILTER_OPTIONS.filter((option) => option.value !== "ALL");
  const chartCategoryLabel = chartCategoryOptions.find((option) => option.value === chartCategory)?.label ?? "All categories";
  const [isAddInvestmentOpen, setIsAddInvestmentOpen] = useState(false);

  const [selectedEventAsset, setSelectedEventAsset] =
    useState<InvestmentValuationItem | null>(null);

  const [isAddInvestmentEventOpen, setIsAddInvestmentEventOpen] =
    useState(false);

  const {
    selectedRecord: selectedTransaction,
    isEditDialogOpen: isEditTransactionOpen,
    openEditDialog: handleOpenEditTransaction,
    handleEditDialogOpenChange: handleEditTransactionOpenChange,
  } = useEditRecordDialog<InvestmentRecentTransactionV2Item>();

  const {
    selectedRecord: selectedAsset,
    isEditDialogOpen: isEditAssetOpen,
    openEditDialog: handleOpenEditAsset,
    handleEditDialogOpenChange: handleEditAssetOpenChange,
  } = useEditRecordDialog<InvestmentValuationItem>();

  const [transactionActionError, setTransactionActionError] = useState<
    string | null
  >(null);

  const assetDeletePending = useRef(false);
  const [isDeletingAsset, setIsDeletingAsset] = useState(false);
  const [assetActionError, setAssetActionError] = useState<string | null>(null);

  const [assetSearchQuery, setAssetSearchQuery] = useState("");
  const [assetStatusFilter, setAssetStatusFilter] =
    useState<InvestmentAssetStatusFilter>("ACTIVE");
  const [assetCategoryFilter, setAssetCategoryFilter] =
    useState<InvestmentAssetCategoryFilter>("ALL");
  const [assetSort, setAssetSort] =
    useState<InvestmentAssetSort>("VALUE_DESC");
  const [assetPage, setAssetPage] = useState(1);

  const {
    investmentPortfolioV2,
    isInvestmentPortfolioV2Loading,
    investmentPortfolioV2Error: portfolioRequestError,

    investmentTransactionsV2,
    isInvestmentTransactionsV2Loading,
    investmentTransactionsV2Error,

    investmentContributionsV2,
    isInvestmentContributionsV2Loading,
    investmentContributionsV2Error,

    deleteInvestmentTransactionV2,
    deleteInvestmentAssetV2,
  } = useFinance();

  // =====================================================
  // PORTFOLIO SUMMARY
  // =====================================================

  const currencyMismatch = investmentPortfolioV2 !== null && !hasMatchingInvestmentCurrency(investmentPortfolioV2, currentUser.currency);
  const investmentPortfolioV2Error = portfolioRequestError ?? (currencyMismatch ? "Portfolio currency differs from your account view. Use Reload account above to synchronise preferences." : null);
  const portfolioSummary = currencyMismatch ? null : investmentPortfolioV2?.summary ?? null;

  const portfolioAssets = currencyMismatch ? [] : investmentPortfolioV2?.data ?? [];

  const normalizedAssetSearch = assetSearchQuery.trim().toLowerCase();

  const filteredPortfolioAssets = portfolioAssets
    .filter((asset) => {
      const matchesSearch =
        normalizedAssetSearch.length === 0 ||
        [
          asset.name,
          asset.symbol,
          asset.providerSymbol,
          asset.exchange,
          asset.issuer,
          formatInvestmentV2Category(asset.category),
        ]
          .filter((value): value is string => Boolean(value))
          .some((value) => value.toLowerCase().includes(normalizedAssetSearch));

      const matchesStatus =
        assetStatusFilter === "ALL" ||
        getInvestmentAssetStatus(asset) === assetStatusFilter;

      const matchesCategory =
        assetCategoryFilter === "ALL" || asset.category === assetCategoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    })
    .sort((left, right) => {
      if (assetSort === "NAME_ASC") {
        return left.name.localeCompare(right.name);
      }

      if (assetSort === "GAIN_DESC") {
        const leftGain = left.totalGainLoss ?? Number.NEGATIVE_INFINITY;
        const rightGain = right.totalGainLoss ?? Number.NEGATIVE_INFINITY;

        return rightGain === leftGain ? 0 : rightGain > leftGain ? 1 : -1;
      }

      const leftValue = left.marketValue ?? Number.NEGATIVE_INFINITY;
      const rightValue = right.marketValue ?? Number.NEGATIVE_INFINITY;

      return rightValue === leftValue ? 0 : rightValue > leftValue ? 1 : -1;
    });

  const totalAssetPages = Math.max(
    1,
    Math.ceil(filteredPortfolioAssets.length / INVESTMENTS_PER_PAGE),
  );

  const currentAssetPage = Math.min(assetPage, totalAssetPages);

  const paginatedPortfolioAssets = filteredPortfolioAssets.slice(
    (currentAssetPage - 1) * INVESTMENTS_PER_PAGE,
    currentAssetPage * INVESTMENTS_PER_PAGE,
  );

  const assetResultStart =
    filteredPortfolioAssets.length === 0
      ? 0
      : (currentAssetPage - 1) * INVESTMENTS_PER_PAGE + 1;

  const assetResultEnd = Math.min(
    currentAssetPage * INVESTMENTS_PER_PAGE,
    filteredPortfolioAssets.length,
  );

  const hasAssetFilters =
    assetSearchQuery.trim().length > 0 ||
    assetStatusFilter !== "ACTIVE" ||
    assetCategoryFilter !== "ALL" ||
    assetSort !== "VALUE_DESC";

  const hasPortfolioAssets = (portfolioSummary?.totalAssets ?? 0) > 0;

  const hasValuedAssets = (portfolioSummary?.valuedAssets ?? 0) > 0;

  const hasUnvaluedAssets = (portfolioSummary?.unvaluedAssets ?? 0) > 0;

  const isPortfolioSummaryReady =
    !isInvestmentPortfolioV2Loading &&
    !investmentPortfolioV2Error &&
    portfolioSummary !== null;

  const portfolioDisplayCurrency = currentUser.currency;

  // =====================================================
  // PORTFOLIO ALLOCATION
  // =====================================================

  const investmentAllocation = buildInvestmentV2Allocation(
    portfolioAssets,
  );

  // =====================================================
  // INVESTMENT CONTRIBUTION CHART
  // =====================================================

  const contributionFxRates =
    investmentPortfolioV2?.meta.fxRates.rates ?? null;

  const chartContributions = investmentContributionsV2.filter((item) => chartCategory === "ALL" || item.category === chartCategory);
  const chartFxReady = contributionFxRates !== null && chartContributions.every((item) =>
    findFinanceMonthBucketIndex(chartRange.monthBuckets, item.transactedAt) < 0 || convertCurrencyWithUsdRates({
      amount: item.grossAmount + item.feeAmount, fromCurrency: item.currencyCode,
      toCurrency: portfolioDisplayCurrency, usdRates: contributionFxRates,
    }) !== null,
  );

  const investmentContributionChartData =
    contributionFxRates !== null
      ? buildInvestmentV2ContributionChartData({
          contributions: chartContributions,

          displayCurrency: portfolioDisplayCurrency,

          fxRates: contributionFxRates,
          monthBuckets: chartRange.monthBuckets,
        })
      : [];

  const previousContributionChartData =
    contributionFxRates !== null
      ? buildInvestmentV2ContributionChartData({
          contributions: chartContributions,

          displayCurrency: portfolioDisplayCurrency,

          fxRates: contributionFxRates,
          monthBuckets: chartRange.previousMonthBuckets,
        })
      : [];
  const previousContributionFxReady = contributionFxRates !== null && chartContributions.every((item) =>
    findFinanceMonthBucketIndex(chartRange.previousMonthBuckets, item.transactedAt) < 0 || convertCurrencyWithUsdRates({
      amount: item.grossAmount + item.feeAmount, fromCurrency: item.currencyCode,
      toCurrency: portfolioDisplayCurrency, usdRates: contributionFxRates,
    }) !== null,
  );


  const canShowInvestmentChart =
    !isInvestmentContributionsV2Loading &&
    !investmentContributionsV2Error &&
    isPortfolioSummaryReady && chartFxReady;

  const recentInvestmentTransactions = investmentTransactionsV2.slice(0, 10);

  async function handleDeleteTransaction(
    transaction: InvestmentRecentTransactionV2Item,
  ) {
    try {
      setTransactionActionError(null);

      await deleteInvestmentTransactionV2(transaction.assetId, transaction.id);
    } catch (error) {
      console.error("Failed to delete investment transaction:", error);

      setTransactionActionError(
        getDeleteInvestmentTransactionErrorMessage(error),
      );
    }
  }

  async function handleDeleteAsset(assetId: string, assetName: string) {
    if (assetDeletePending.current) return;
    const confirmed = window.confirm(
      `Delete ${assetName} permanently?\n\n` +
        "This will delete the investment asset together with all of its transactions and events. This action cannot be undone.",
    );

    if (!confirmed) {
      return;
    }

    assetDeletePending.current = true;
    setIsDeletingAsset(true);
    try {
      setAssetActionError(null);

      await deleteInvestmentAssetV2(assetId);
    } catch (error) {
      console.error("Failed to delete investment asset:", error);

      setAssetActionError(getDeleteInvestmentAssetErrorMessage(error));
    } finally {
      assetDeletePending.current = false;
      setIsDeletingAsset(false);
    }
  }

  function handleOpenInvestmentEvent(asset: InvestmentValuationItem) {
    setAssetActionError(null);

    setSelectedEventAsset(asset);

    setIsAddInvestmentEventOpen(true);
  }

  function handleInvestmentEventOpenChange(open: boolean) {
    setIsAddInvestmentEventOpen(open);

    if (!open) {
      setSelectedEventAsset(null);
    }
  }

  function resetAssetPage() {
    setAssetPage(1);
  }

  function clearAssetFilters() {
    setAssetSearchQuery("");
    setAssetStatusFilter("ACTIVE");
    setAssetCategoryFilter("ALL");
    setAssetSort("VALUE_DESC");
    resetAssetPage();
  }

  return (
    <>
      <div data-investment-page className="space-y-8">
        {/* =================================================
            HEADER
        ================================================= */}

        <SectionHeader
          eyebrow="Investment Overview"
          title="Track your investment activity"
          description="Record your investment purchases, transaction fees, asset quantities, and contribution history in one place."
          action={
            <div className="flex flex-wrap gap-3">
              <Button asChild variant="outline" className="h-12 rounded-2xl border-slate-300 bg-white px-6 font-semibold text-slate-900 hover:bg-slate-100">
                <Link href="/investments/history">Investment History</Link>
              </Button>
              <Button type="button" onClick={() => setIsAddInvestmentOpen(true)} className="h-12 rounded-2xl bg-emerald-600 px-6 font-semibold text-white hover:bg-emerald-700">
                Add Investment
              </Button>
            </div>
          }
        />

        {currencyMismatch && <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-800">
          <h2 className="font-semibold">Portfolio currency needs synchronisation</h2>
          <p className="mt-2 text-sm">Portfolio values do not match your current display currency ({currentUser.currency}). Reload the page to apply your saved account preferences. Unsaved form changes will be lost.</p>
          <Button type="button" variant="outline" className="mt-3" onClick={() => window.location.reload()}>Reload account</Button>
        </div>}

        {/* =================================================
            PORTFOLIO SUMMARY
        ================================================= */}

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            label="Portfolio Value"
            value={
              !isPortfolioSummaryReady
                ? "—"
                : hasPortfolioAssets && !hasValuedAssets
                  ? "—"
                  : formatCurrency(
                      portfolioSummary.totalMarketValue,
                      portfolioDisplayCurrency,
                    )
            }
            helper={
              isInvestmentPortfolioV2Loading
                ? "Loading portfolio valuation..."
                : investmentPortfolioV2Error
                  ? "Portfolio valuation is currently unavailable."
                  : !portfolioSummary
                    ? "Portfolio data is unavailable."
                    : portfolioSummary.totalAssets === 0
                      ? "No investment assets yet"
                      : hasUnvaluedAssets
                        ? `${portfolioSummary.valuedAssets} of ${portfolioSummary.totalAssets} assets valued — market value is partial`
                        : `${portfolioSummary.valuedAssets} of ${portfolioSummary.totalAssets} assets valued`
            }
          />

          <SummaryCard
            label="Cost Basis"
            value={
              isPortfolioSummaryReady
                ? formatCurrency(
                    portfolioSummary.totalCostBasis,
                    portfolioDisplayCurrency,
                  )
                : "—"
            }
            helper="Remaining cost basis from recorded investment transactions"
          />

          <SummaryCard
            label="Unrealized Gain/Loss"
            value={
              !isPortfolioSummaryReady ||
              (hasPortfolioAssets && !hasValuedAssets)
                ? "—"
                : formatCurrency(
                    portfolioSummary.totalUnrealizedGainLoss,
                    portfolioDisplayCurrency,
                  )
            }
            helper={
              hasUnvaluedAssets
                ? "Calculated from assets with available valuation only"
                : "Current value minus remaining cost basis"
            }
            tone={
              isPortfolioSummaryReady && hasValuedAssets
                ? portfolioSummary.totalUnrealizedGainLoss > 0
                  ? "positive"
                  : portfolioSummary.totalUnrealizedGainLoss < 0
                    ? "danger"
                    : "default"
                : "default"
            }
          />

          <SummaryCard
            label="Unrealized Return"
            value={
              !isPortfolioSummaryReady ||
              portfolioSummary.unrealizedReturnPercentage === null
                ? "—"
                : `${portfolioSummary.unrealizedReturnPercentage.toFixed(2)}%`
            }
            helper={
              hasUnvaluedAssets
                ? "Return based on assets with available valuation only"
                : "Unrealized gain/loss relative to remaining cost basis"
            }
            tone={
              isPortfolioSummaryReady &&
              portfolioSummary.unrealizedReturnPercentage !== null
                ? portfolioSummary.unrealizedReturnPercentage > 0
                  ? "positive"
                  : portfolioSummary.unrealizedReturnPercentage < 0
                    ? "danger"
                    : "default"
                : "default"
            }
          />

          <SummaryCard
            label="Net Realized Income"
            value={
              isPortfolioSummaryReady
                ? formatCurrency(
                    portfolioSummary.totalNetRealizedIncome,
                    portfolioDisplayCurrency,
                  )
                : "—"
            }
            helper="Dividends, interest, coupons, and distributions after recorded fees and tax"
            tone={
              isPortfolioSummaryReady
                ? portfolioSummary.totalNetRealizedIncome > 0
                  ? "positive"
                  : portfolioSummary.totalNetRealizedIncome < 0
                    ? "danger"
                    : "default"
                : "default"
            }
          />

          <SummaryCard
            label="Total Investment Return"
            value={
              isPortfolioSummaryReady
                ? formatCurrency(
                    portfolioSummary.totalInvestmentReturn,
                    portfolioDisplayCurrency,
                  )
                : "—"
            }
            helper="Capital gain/loss plus net realized investment income"
            tone={
              isPortfolioSummaryReady
                ? portfolioSummary.totalInvestmentReturn > 0
                  ? "positive"
                  : portfolioSummary.totalInvestmentReturn < 0
                    ? "danger"
                    : "default"
                : "default"
            }
          />
        </section>

        {/* =================================================
            CONTRIBUTIONS + ALLOCATION
        ================================================= */}

        <section className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[1.4fr_0.8fr]">
          <ChartCard
            eyebrow="Investment Activity"
            title="Investment Contributions"
            badge={chartRange.label}
          >
            <ChartMonthRangeControls range={chartRange} />
            <ChartCategoryFilter value={chartCategory} options={chartCategoryOptions} onChange={setChartCategory} />
            <p className="mb-4 text-sm text-slate-500">Showing {chartCategoryLabel} contributions in the applied range, including purchases for closed assets. Portfolio cards and asset-list filters are independent.</p>
            {isInvestmentContributionsV2Loading ? (
              <div className="rounded-[28px] border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm text-slate-500">
                  Loading investment contributions...
                </p>
              </div>
            ) : investmentContributionsV2Error ? (
              <div className="rounded-[28px] border border-red-200 bg-red-50 p-6">
                <p className="text-sm text-red-700">
                  {investmentContributionsV2Error}
                </p>
              </div>
            ) : canShowInvestmentChart ? (
              <>
                <BarChartMock historyTargets={[{ kind: "investments", category: chartCategory }]} key={chartCategory} data={investmentContributionChartData} previousData={previousContributionFxReady ? previousContributionChartData : null} currency={portfolioDisplayCurrency} label={`Contributions — ${chartCategoryLabel}`} />
                {!investmentContributionChartData.some((month) => (month.amount ?? 0) !== 0) && <p role="status" className="mt-3 text-sm text-slate-500">No contributions for this category in the applied month range.</p>}
              </>
            ) : (
              <EmptyState
                title="Chart data unavailable"
                description={investmentPortfolioV2Error ?? "Waiting for portfolio data and complete currency rates for the selected contributions. Reload the page if needed."}
                action={
                  <Button
                    type="button"
                    onClick={() => setIsAddInvestmentOpen(true)}
                    className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                  >
                    Add Investment
                  </Button>
                }
              />
            )}
          </ChartCard>

          <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
            <CardContent className="p-6">
              <DashboardCardHeader
                eyebrow="Investment Allocation"
                title="Portfolio Allocation"
              />

              {!isPortfolioSummaryReady ? (
                <FinanceDataStatus label="Portfolio allocation" isLoading={isInvestmentPortfolioV2Loading || portfolioSummary === null} error={investmentPortfolioV2Error} onRetry={!currencyMismatch && investmentPortfolioV2Error ? refreshInvestmentPortfolioV2 : undefined} />
              ) : investmentAllocation.length > 0 ? (
                <div className="space-y-4">
                  {investmentAllocation.map((item) => (
                    <DashboardListItem
                      key={item.category}
                      title={item.name}
                      subtitle={`${item.percentage.toFixed(
                        2,
                      )}% of current portfolio`}
                      value={formatCurrency(
                        item.marketValue,
                        portfolioDisplayCurrency,
                      )}
                      className="border-none bg-slate-50 p-4"
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No portfolio allocation yet"
                  description="Portfolio allocation will appear after your investment assets have an available market valuation."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddInvestmentOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      Add Investment
                    </Button>
                  }
                />
              )}
            </CardContent>
          </Card>
        </section>

        {/* =================================================
            INVESTMENT ASSETS
        ================================================= */}

        <section>
          <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
            <CardContent className="space-y-5 p-6">
              <DashboardCardHeader
                eyebrow="Portfolio"
                title="Your Investments"
                description="Search and filter active, closed, and settled investments without showing every card at once."
              />

              {!isInvestmentPortfolioV2Loading &&
              !investmentPortfolioV2Error &&
              portfolioAssets.length > 0 ? (
                <div className="space-y-3 rounded-[24px] border border-slate-200 bg-slate-50 p-4">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Search
                      </span>
                      <input
                        type="search"
                        value={assetSearchQuery}
                        onChange={(event) => {
                          setAssetSearchQuery(event.target.value);
                          resetAssetPage();
                        }}
                        placeholder="Name, symbol, exchange..."
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      />
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Status
                      </span>
                      <select
                        value={assetStatusFilter}
                        onChange={(event) => {
                          setAssetStatusFilter(
                            event.target.value as InvestmentAssetStatusFilter,
                          );
                          resetAssetPage();
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      >
                        <option value="ACTIVE">Active / Open</option>
                        <option value="CLOSED">Closed</option>
                        <option value="SETTLED">Settled</option>
                        <option value="ALL">All statuses</option>
                      </select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Category
                      </span>
                      <select
                        value={assetCategoryFilter}
                        onChange={(event) => {
                          setAssetCategoryFilter(
                            event.target.value as InvestmentAssetCategoryFilter,
                          );
                          resetAssetPage();
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      >
                        {INVESTMENT_CATEGORY_FILTER_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1.5">
                      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Sort
                      </span>
                      <select
                        value={assetSort}
                        onChange={(event) => {
                          setAssetSort(event.target.value as InvestmentAssetSort);
                          resetAssetPage();
                        }}
                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
                      >
                        <option value="VALUE_DESC">
                          Market value: high to low
                        </option>
                        <option value="GAIN_DESC">
                          Total P/L: high to low
                        </option>
                        <option value="NAME_ASC">Name: A to Z</option>
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-col gap-2 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between">
                    <p>
                      Showing {assetResultStart}–{assetResultEnd} of{" "}
                      {filteredPortfolioAssets.length} matching investments
                    </p>

                    {hasAssetFilters ? (
                      <button
                        type="button"
                        onClick={clearAssetFilters}
                        className="w-fit font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        Reset filters
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {assetActionError ? (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3">
                  <p className="text-sm font-medium leading-6 text-red-700">
                    {assetActionError}
                  </p>
                </div>
              ) : null}

              {isInvestmentPortfolioV2Loading ? (
                <div className="rounded-[24px] border border-slate-200 bg-slate-50 p-5">
                  <p className="text-sm text-slate-500">
                    Loading investment assets...
                  </p>
                </div>
              ) : null}

              {!isInvestmentPortfolioV2Loading && investmentPortfolioV2Error ? (
                <div className="rounded-[24px] border border-red-200 bg-red-50 p-5">
                  <p className="text-sm text-red-700">
                    {investmentPortfolioV2Error}
                  </p>
                </div>
              ) : null}

              {!isInvestmentPortfolioV2Loading &&
              !investmentPortfolioV2Error &&
              portfolioAssets.length === 0 ? (
                <EmptyState
                  title="No investment assets yet"
                  description="Add your first investment asset to start tracking holdings, cost basis, and portfolio performance."
                  action={
                    <Button
                      type="button"
                      onClick={() => setIsAddInvestmentOpen(true)}
                      className="h-11 rounded-2xl bg-emerald-600 px-5 font-semibold text-white hover:bg-emerald-700"
                    >
                      Add Investment
                    </Button>
                  }
                />
              ) : null}

              {!isInvestmentPortfolioV2Loading &&
              !investmentPortfolioV2Error &&
              portfolioAssets.length > 0 &&
              filteredPortfolioAssets.length === 0 ? (
                <EmptyState
                  title="No investments match these filters"
                  description="Try a different search, status, or category filter."
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={clearAssetFilters}
                    >
                      Reset Filters
                    </Button>
                  }
                />
              ) : null}

              {!isInvestmentPortfolioV2Loading &&
              !investmentPortfolioV2Error &&
              paginatedPortfolioAssets.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                    {paginatedPortfolioAssets.map((asset) => {
                    const assetTitle =
                      asset.category === "FOREX"
                        ? asset.name
                        : asset.symbol
                          ? `${asset.name} (${asset.symbol})`
                          : asset.name;

                    const supportsInvestmentEvents =
                      asset.instrumentType === "DEPOSIT" ||
                      asset.instrumentType === "BOND" ||
                      asset.instrumentType === "COMMON_STOCK" ||
                      asset.instrumentType === "ETF" ||
                      asset.instrumentType === "OPEN_END_FUND" ||
                      asset.instrumentType === "INDEX_FUND";

                    const categoryLabel = formatInvestmentV2Category(
                      asset.category,
                    );

                    const positionUnit =
                      asset.category === "COMMODITY" &&
                      (asset.instrumentType === "PHYSICAL_COMMODITY" ||
                        asset.instrumentType === "DIGITAL_COMMODITY" ||
                        asset.instrumentType === "COMMODITY_BENCHMARK")
                        ? asset.unit === "GRAM"
                          ? "g"
                          : asset.unit === "TROY_OUNCE"
                            ? "oz t"
                            : asset.unit === "BARREL"
                              ? "bbl"
                              : asset.unit === "KILOGRAM"
                                ? "kg"
                                : asset.unit === "POUND"
                                  ? "lb"
                                  : asset.unit ?? asset.symbol ?? "units"
                        : asset.symbol ?? asset.unit ?? "units";

                    const positionValue =
                      asset.positionKind === "QUANTITY"
                        ? asset.quantity !== null
                          ? `${formatInvestmentTransactionQuantity(
                              asset.quantity,
                            )} ${positionUnit}`
                          : "—"
                        : asset.principalBalance !== null &&
                            asset.transactionCurrencyCode
                          ? formatInvestmentTransactionAmount(
                              asset.principalBalance,
                              asset.transactionCurrencyCode,
                            )
                          : "—";

                    const marketValue =
                      asset.marketValue !== null
                        ? formatCurrency(
                            asset.marketValue,
                            asset.displayCurrency,
                          )
                        : "—";

                    const costBasis =
                      asset.costBasisInDisplayCurrency !== null
                        ? formatCurrency(
                            asset.costBasisInDisplayCurrency,
                            asset.displayCurrency,
                          )
                        : "—";

                    const unrealizedGainLoss =
                      asset.unrealizedGainLoss !== null
                        ? formatCurrency(
                            asset.unrealizedGainLoss,
                            asset.displayCurrency,
                          )
                        : "—";

                    const unrealizedReturn =
                      asset.unrealizedReturnPercentage !== null
                        ? `${asset.unrealizedReturnPercentage.toFixed(2)}%`
                        : null;

                    const unrealizedTone =
                      asset.unrealizedGainLoss === null
                        ? "text-slate-900"
                        : asset.unrealizedGainLoss > 0
                          ? "text-emerald-600"
                          : asset.unrealizedGainLoss < 0
                            ? "text-red-600"
                            : "text-slate-900";

                    const realizedGainLoss =
                      asset.realizedGainLossInDisplayCurrency !== null
                        ? formatCurrency(
                            asset.realizedGainLossInDisplayCurrency,
                            asset.displayCurrency,
                          )
                        : "—";

                    const realizedTone =
                      asset.realizedGainLossInDisplayCurrency === null
                        ? "text-slate-900"
                        : asset.realizedGainLossInDisplayCurrency > 0
                          ? "text-emerald-600"
                          : asset.realizedGainLossInDisplayCurrency < 0
                            ? "text-red-600"
                            : "text-slate-900";

                    const totalGainLoss =
                      asset.totalGainLoss !== null
                        ? formatCurrency(
                            asset.totalGainLoss,
                            asset.displayCurrency,
                          )
                        : "—";

                    const totalGainLossTone =
                      asset.totalGainLoss === null
                        ? "text-slate-900"
                        : asset.totalGainLoss > 0
                          ? "text-emerald-600"
                          : asset.totalGainLoss < 0
                            ? "text-red-600"
                            : "text-slate-900";

                    const isDeposit =
                      asset.instrumentType === "DEPOSIT" &&
                      asset.positionKind === "PRINCIPAL";

                    const isManualValuation =
                      asset.positionKind === "QUANTITY" &&
                      asset.valuationType === "MANUAL" &&
                      !asset.isClosed;

                    const manualPrice =
                      isManualValuation &&
                      asset.manualPrice !== null &&
                      asset.marketPriceCurrencyCode !== null
                        ? formatInvestmentTransactionAmount(
                            asset.manualPrice,
                            asset.marketPriceCurrencyCode,
                          )
                        : null;

                    const manualPriceUpdatedAt =
                      isManualValuation && asset.manualPriceUpdatedAt
                        ? formatDate(asset.manualPriceUpdatedAt)
                        : null;

                    const isCommodityManualValuation =
                      isManualValuation &&
                      asset.category === "COMMODITY" &&
                      (asset.instrumentType === "PHYSICAL_COMMODITY" ||
                        asset.instrumentType === "DIGITAL_COMMODITY");

                    const commodityProvider = isCommodityManualValuation
                      ? asset.issuer
                      : null;

                    const isNavValuation =
                      asset.positionKind === "QUANTITY" &&
                      asset.valuationType === "NAV" &&
                      !asset.isClosed;

                    const currentNav =
                      isNavValuation &&
                      asset.currentNav !== null &&
                      asset.marketPriceCurrencyCode !== null
                        ? formatInvestmentTransactionAmount(
                            asset.currentNav,
                            asset.marketPriceCurrencyCode,
                          )
                        : null;

                    const navUpdatedAt =
                      isNavValuation && asset.navUpdatedAt
                        ? formatDate(asset.navUpdatedAt)
                        : null;

                    const isForexMarketValuation =
                      asset.positionKind === "QUANTITY" &&
                      asset.valuationType === "FX_RATE" &&
                      !asset.isClosed;

                    const isCommodityBenchmarkValuation =
                      asset.positionKind === "QUANTITY" &&
                      asset.category === "COMMODITY" &&
                      (asset.instrumentType === "PHYSICAL_COMMODITY" ||
                        asset.instrumentType === "DIGITAL_COMMODITY" ||
                        asset.instrumentType === "COMMODITY_BENCHMARK") &&
                      asset.valuationType === "MARKET_PRICE" &&
                      !asset.isClosed;

                    const commodityPricingUnitLabel =
                      isCommodityBenchmarkValuation
                        ? asset.pricingUnit === "TROY_OUNCE"
                          ? "Troy oz"
                          : asset.pricingUnit === "BARREL"
                            ? "Barrel"
                            : asset.pricingUnit === "POUND"
                              ? "lb"
                              : asset.pricingUnit ?? "Unit"
                        : null;

                    const isAutomaticMarketValuation =
                      asset.positionKind === "QUANTITY" &&
                      (asset.valuationType === "MARKET_PRICE" ||
                        asset.valuationType === "FX_RATE") &&
                      !asset.isClosed;

                    const automaticMarketPrice =
                      isAutomaticMarketValuation &&
                      asset.marketPrice !== null &&
                      asset.marketPriceCurrencyCode !== null
                        ? isForexMarketValuation
                          ? `${asset.marketPrice.toLocaleString("en-US", {
                              minimumFractionDigits: 4,
                              maximumFractionDigits: 6,
                            })} ${asset.marketPriceCurrencyCode} / ${asset.symbol ?? "unit"}`
                          : formatInvestmentTransactionAmount(
                              asset.marketPrice,
                              asset.marketPriceCurrencyCode,
                            )
                        : null;

                    const automaticMarketSource =
                      isAutomaticMarketValuation && asset.marketSource
                        ? asset.marketSource === "yahoo"
                          ? "Yahoo Finance"
                          : asset.marketSource === "coinbase"
                            ? "Coinbase"
                            : asset.marketSource
                        : null;

                    const automaticMarketPriceAsOf =
                      isAutomaticMarketValuation && asset.marketPriceAsOf
                        ? formatDate(asset.marketPriceAsOf)
                        : null;

                    const depositCurrency = asset.transactionCurrencyCode;

                    const depositAccruedValue =
                      isDeposit &&
                      asset.depositAccruedValue !== null &&
                      depositCurrency
                        ? formatInvestmentTransactionAmount(
                            asset.depositAccruedValue,
                            depositCurrency,
                          )
                        : null;

                    const depositGrossAccruedInterest =
                      isDeposit &&
                      asset.depositGrossAccruedInterest !== null &&
                      depositCurrency
                        ? formatInvestmentTransactionAmount(
                            asset.depositGrossAccruedInterest,
                            depositCurrency,
                          )
                        : null;

                    const depositRealizedGrossInterest =
                      isDeposit &&
                      asset.depositRealizedGrossInterest !== null &&
                      depositCurrency
                        ? formatInvestmentTransactionAmount(
                            asset.depositRealizedGrossInterest,
                            depositCurrency,
                          )
                        : null;

                    const depositUnpaidAccruedInterest =
                      isDeposit &&
                      asset.depositUnpaidAccruedInterest !== null &&
                      depositCurrency
                        ? formatInvestmentTransactionAmount(
                            asset.depositUnpaidAccruedInterest,
                            depositCurrency,
                          )
                        : null;

                    const depositRate =
                      isDeposit && asset.annualInterestRate !== null
                        ? `${asset.annualInterestRate.toFixed(2)}% p.a.`
                        : null;

                    const depositMaturity =
                      isDeposit && asset.maturityDate
                        ? formatDate(asset.maturityDate)
                        : null;

                    const isMaturedDeposit =
                      isDeposit &&
                      !asset.isClosed &&
                      asset.maturityDate !== null &&
                      asset.marketPriceAsOf !== null &&
                      new Date(asset.marketPriceAsOf).getTime() >=
                        new Date(asset.maturityDate).getTime();

                    const hasOutstandingDepositInterest =
                      isDeposit &&
                      (asset.depositUnpaidAccruedInterest ?? 0) > 0.000001;

                    let assetStatusLabel: string;

                    let assetStatusClassName: string;

                    if (isDeposit) {
                      if (
                        (asset.principalBalance ?? 0) <= 0 &&
                        !hasOutstandingDepositInterest
                      ) {
                        assetStatusLabel = "Settled";

                        assetStatusClassName =
                          "w-fit rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600";
                      } else if (
                        (asset.principalBalance ?? 0) <= 0 &&
                        hasOutstandingDepositInterest
                      ) {
                        assetStatusLabel = "Principal Closed";

                        assetStatusClassName =
                          "w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700";
                      } else if (isMaturedDeposit) {
                        assetStatusLabel = "Matured";

                        assetStatusClassName =
                          "w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700";
                      } else {
                        assetStatusLabel = "Active";

                        assetStatusClassName =
                          "w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700";
                      }
                    } else {
                      assetStatusLabel = asset.isClosed ? "Closed" : "Open";

                      assetStatusClassName = asset.isClosed
                        ? "w-fit rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-bold text-slate-600"
                        : "w-fit rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700";
                    }

                    const isFullySettledDeposit =
                      isDeposit &&
                      (asset.principalBalance ?? 0) <= 0 &&
                      !hasOutstandingDepositInterest;

                    const canRecordInvestmentEvent =
                      supportsInvestmentEvents &&
                      (!isFullySettledDeposit ||
                        (asset.maturityDate !== null &&
                          !asset.maturityRecorded));

                    return (
                      <div
                        key={asset.assetId}
                        className="ww-asset-card rounded-[28px] border border-slate-200 bg-slate-50 p-5"
                      >
                        <div className="ww-asset-heading flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                          <div className="ww-asset-identity"><span className="ww-asset-icon" aria-hidden="true"><ChartNoAxesCombined size={20} /></span><div>
                            <p className="text-base font-bold text-slate-900">
                              {assetTitle}
                            </p>

                            <p className="mt-1 text-sm font-medium text-slate-500">
                              {categoryLabel}
                            </p>
                          </div></div>

                          <span className={assetStatusClassName}>
                            {assetStatusLabel}
                          </span>
                        </div>

                        <div className="ww-asset-metrics mt-5 grid grid-cols-2 gap-3">
                          <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              {asset.positionKind === "QUANTITY"
                                ? "Holding"
                                : "Principal"}
                            </p>

                            <p className="mt-2 wrap-break-words text-sm font-bold text-slate-900">
                              {positionValue}
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Market Value
                            </p>

                            <p className="mt-2 text-sm font-bold text-slate-900">
                              {marketValue}
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Cost Basis
                            </p>

                            <p className="mt-2 text-sm font-bold text-slate-900">
                              {costBasis}
                            </p>
                          </div>

                          <div className="rounded-2xl border border-slate-200 bg-white p-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                              Unrealized P/L
                            </p>

                            <p
                              className={`mt-2 text-sm font-bold ${unrealizedTone}`}
                            >
                              {unrealizedGainLoss}

                              {unrealizedReturn ? ` (${unrealizedReturn})` : ""}
                            </p>
                          </div>

                          {asset.positionKind === "QUANTITY" ? (
                            <>
                              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                  Realized P/L
                                </p>
                                <p
                                  className={`mt-2 text-sm font-bold ${realizedTone}`}
                                >
                                  {realizedGainLoss}
                                </p>
                              </div>

                              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                  Total P/L
                                </p>
                                <p
                                  className={`mt-2 text-sm font-bold ${totalGainLossTone}`}
                                >
                                  {totalGainLoss}
                                </p>
                              </div>
                            </>
                          ) : null}
                        </div>

                        {(isManualValuation || isNavValuation || isAutomaticMarketValuation || isDeposit) && <details className="ww-asset-details"><summary>Valuation & income details</summary><div>
                        {isManualValuation ? (
                          <div className="mt-4 rounded-[24px] border border-slate-200 bg-white p-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                              {isCommodityManualValuation
                                ? "Provider / Manual Valuation"
                                : "Manual Valuation"}
                            </p>

                            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  {isCommodityManualValuation
                                    ? "Current Buyback Price / Gram"
                                    : "Current Price / Unit"}
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {manualPrice ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Last Updated
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {manualPriceUpdatedAt ?? "—"}
                                </p>
                              </div>

                              {isCommodityManualValuation ? (
                                <div>
                                  <p className="text-xs font-medium text-slate-500">
                                    Provider / Platform
                                  </p>
                                  <p className="mt-1 text-sm font-bold text-slate-900">
                                    {commodityProvider ?? "Manual"}
                                  </p>
                                </div>
                              ) : null}
                            </div>
                          </div>
                        ) : null}

                        {isNavValuation ? (
                          <div className="mt-4 rounded-[24px] border border-slate-200 bg-white p-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                              NAV Valuation
                            </p>

                            <div className="mt-3 grid grid-cols-2 gap-4">
                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Current NAV / Unit
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {currentNav ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Last Updated
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {navUpdatedAt ?? "—"}
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {isAutomaticMarketValuation ? (
                          <div className="mt-4 rounded-[24px] border border-slate-200 bg-white p-4">
                            <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                              Market Data
                            </p>

                            <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  {isForexMarketValuation
                                    ? "Current Rate"
                                    : isCommodityBenchmarkValuation
                                      ? `Current Price / ${commodityPricingUnitLabel ?? "Unit"}`
                                      : "Current Price / Unit"}
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {automaticMarketPrice ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Source
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {automaticMarketSource ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  {isForexMarketValuation
                                    ? "Rate As Of"
                                    : "Price As Of"}
                                </p>
                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {automaticMarketPriceAsOf ?? "—"}
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        {isDeposit ? (
                          <div className="mt-4 rounded-[24px] border border-slate-200 bg-white p-4">
                            <div className="flex flex-col gap-1">
                              <p className="text-xs font-bold uppercase tracking-wide text-slate-400">
                                Deposit Details
                              </p>

                              <p className="text-sm font-semibold text-slate-700">
                                Accrual-based valuation
                              </p>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4">
                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Accrued Value
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {depositAccruedValue ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Interest Rate
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {depositRate ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Gross Accrued Interest
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {depositGrossAccruedInterest ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Gross Interest Received
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {depositRealizedGrossInterest ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Unpaid Accrued Interest
                                </p>

                                <p className="mt-1 text-sm font-bold text-emerald-600">
                                  {depositUnpaidAccruedInterest ?? "—"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-medium text-slate-500">
                                  Maturity
                                </p>

                                <p className="mt-1 text-sm font-bold text-slate-900">
                                  {depositMaturity ?? "—"}
                                </p>
                              </div>
                            </div>
                          </div>
                        ) : null}

                        </div></details>}

                        {isMaturedDeposit ? (
                          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                            <p className="text-xs font-bold text-amber-800">
                              Principal still open
                            </p>

                            <p className="mt-1 text-xs leading-5 text-amber-700">
                              This deposit has reached its maturity date, but
                              the principal is still recorded as open. Record a
                              Close transaction when the principal is returned.
                            </p>
                          </div>
                        ) : null}

                        {isDeposit &&
                        (asset.principalBalance ?? 0) <= 0 &&
                        hasOutstandingDepositInterest ? (
                          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                            <p className="text-xs font-bold text-amber-800">
                              Interest still outstanding
                            </p>

                            <p className="mt-1 text-xs leading-5 text-amber-700">
                              The principal has already been returned, but some
                              accrued interest is still recorded as unpaid.
                              Record an Interest event when the remaining
                              interest is received.
                            </p>
                          </div>
                        ) : null}

                        {asset.valuationStatus !== "VALUED" ? (
                          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                            <p className="text-xs font-semibold text-amber-700">
                              {isManualValuation && asset.manualPrice === null
                                ? "Enter a current price in Edit Asset to value this manual-price investment."
                                : "Current market valuation is unavailable for this asset."}
                            </p>
                          </div>
                        ) : null}
                        <div className="ww-asset-actions mt-5 flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
                          {canRecordInvestmentEvent ? (
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                handleOpenInvestmentEvent(asset);
                              }}
                              className="h-10 rounded-xl bg-white px-4 font-semibold"
                            >
                              Record Event
                            </Button>
                          ) : null}

                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setAssetActionError(null);

                              handleOpenEditAsset(asset);
                            }}
                            className="h-10 rounded-xl bg-white px-4 font-semibold"
                          >
                            Edit Asset
                          </Button>

                          <Button
                            type="button"
                            variant="outline"
                            disabled={isDeletingAsset}
                            onClick={() => {
                              void handleDeleteAsset(asset.assetId, assetTitle);
                            }}
                            className="h-10 rounded-xl border-red-200 bg-white px-4 font-semibold text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            Delete Asset
                          </Button>
                        </div>
                      </div>
                    );
                    })}
                  </div>

                  {totalAssetPages > 1 ? (
                    <div className="flex flex-col gap-3 rounded-[20px] border border-slate-200 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        Page {currentAssetPage} of {totalAssetPages}
                      </p>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          disabled={currentAssetPage <= 1}
                          onClick={() =>
                            setAssetPage((current) => Math.max(1, current - 1))
                          }
                          className="h-10 rounded-xl px-4"
                        >
                          Previous
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          disabled={currentAssetPage >= totalAssetPages}
                          onClick={() =>
                            setAssetPage((current) =>
                              Math.min(totalAssetPages, current + 1),
                            )
                          }
                          className="h-10 rounded-xl px-4"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}
            </CardContent>
          </Card>
        </section>

        {/* =================================================
            RECENT TRANSACTIONS
        ================================================= */}

        <section>
          <Card>
            <CardContent className="space-y-5 p-6">
              <DashboardCardHeader
                eyebrow="Investment Activity"
                title="Recent Transactions"
              />

              {transactionActionError ? (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3">
                  <p className="text-sm font-medium leading-6 text-red-700">
                    {transactionActionError}
                  </p>
                </div>
              ) : null}

              {isInvestmentTransactionsV2Loading ? (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Loading investment transactions...
                  </p>
                </div>
              ) : null}

              {!isInvestmentTransactionsV2Loading &&
              investmentTransactionsV2Error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <p className="text-sm text-red-700">
                    {investmentTransactionsV2Error}
                  </p>
                </div>
              ) : null}

              {!isInvestmentTransactionsV2Loading &&
              !investmentTransactionsV2Error &&
              recentInvestmentTransactions.length === 0 ? (
                <EmptyState
                  title="No investment transactions yet"
                  description="Your investment purchases, sales, deposits, and principal transactions will appear here."
                  action={
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsAddInvestmentOpen(true)}
                    >
                      Add Investment
                    </Button>
                  }
                />
              ) : null}

              {!isInvestmentTransactionsV2Loading &&
              !investmentTransactionsV2Error &&
              recentInvestmentTransactions.length > 0 ? (
                <div className="space-y-3">
                  {recentInvestmentTransactions.map((transaction) => {
                    const transactionType = formatInvestmentTransactionType(
                      transaction.type,
                    );

                    const assetTitle = transaction.assetSymbol
                      ? `${transaction.assetName} (${transaction.assetSymbol})`
                      : transaction.assetName;

                    const quantityText =
                      transaction.quantity !== null
                        ? `${formatInvestmentTransactionQuantity(
                            transaction.quantity,
                          )} ${transaction.assetSymbol ?? "units"}`
                        : null;

                    const feeText =
                      transaction.feeAmount > 0
                        ? formatInvestmentTransactionAmount(
                            transaction.feeAmount,
                            transaction.currencyCode,
                          )
                        : null;

                    return (
                      <InvestmentTransactionRow key={transaction.id} title={assetTitle}
                        type={transaction.type} typeLabel={transactionType}
                        categoryLabel={formatInvestmentV2Category(transaction.category)}
                        value={formatInvestmentTransactionAmount(transaction.grossAmount, transaction.currencyCode)}
                        date={formatDate(transaction.transactedAt)} quantity={quantityText} fee={feeText}
                        actions={<RecordActionButtons
                          className="mt-4"
                          onEdit={() => {
                            setTransactionActionError(null);

                            handleOpenEditTransaction(transaction);
                          }}
                          onDelete={() => handleDeleteTransaction(transaction)}
                          deleteConfirmMessage="Are you sure you want to delete this investment transaction? The transaction will only be deleted if the remaining investment history stays valid."
                        />} />
                    );
                  })}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </section>
      </div>

      {/* =================================================
          ADD INVESTMENT V2 DIALOG
      ================================================= */}

      <AddInvestmentV2Dialog
        open={isAddInvestmentOpen}
        onOpenChange={setIsAddInvestmentOpen}
      />

      <AddInvestmentEventV2Dialog
        open={isAddInvestmentEventOpen}
        onOpenChange={handleInvestmentEventOpenChange}
        asset={selectedEventAsset}
      />

      <EditInvestmentAssetV2Dialog
        open={isEditAssetOpen}
        onOpenChange={handleEditAssetOpenChange}
        asset={selectedAsset}
      />

      <EditInvestmentTransactionV2Dialog
        open={isEditTransactionOpen}
        onOpenChange={handleEditTransactionOpenChange}
        transaction={selectedTransaction}
      />
    </>
  );
}
