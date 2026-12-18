"use client";

import ProfileAvatarForm from "@/features/profile/components/profile-avatar-form";
import ProfileDetailsForm from "@/features/profile/components/profile-details-form";
import DashboardCardHeader from "@/components/dashboard/dashboard-card-header";
import DashboardListItem from "@/components/dashboard/dashboard-list-item";
import SectionHeader from "@/components/dashboard/section-header";
import SummaryCard from "@/components/dashboard/summary-card";
import { Card, CardContent } from "@/components/ui/card";
import { useCurrentUser } from "@/features/auth/components/current-user-provider";
import { useFinanceSummary } from "@/features/finance/hooks/use-finance-summary";
import PlanBadge from "@/features/subscription/components/plan-badge";
import { formatCurrency, formatPercentage } from "@/lib/formatters";
import type { SummaryCardProps } from "@/types/ui";
import type { SubscriptionStatus } from "@/types/user-subscription";

function getInitials(fullName: string) {
  const words = fullName.trim().split(" ").filter(Boolean);

  return words
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();
}

function formatSubscriptionStatus(status: SubscriptionStatus) {
  return status
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function getAccountDescription(
  plan: "FREE" | "PRO",
  subscriptionStatus: SubscriptionStatus,
) {
  if (plan === "PRO" && subscriptionStatus === "ACTIVE") {
    return "Your Pro subscription is currently active.";
  }

  if (plan === "PRO") {
    return `Pro account with ${formatSubscriptionStatus(
      subscriptionStatus,
    )} subscription status.`;
  }

  return "You are currently using the WealthWise Free plan.";
}

export default function ProfilePageClient() {
  const { currentUser } = useCurrentUser();

  const {
    netWorth,
    isNetWorthReady, isIncomeSummaryReady, isExpenseSummaryReady, isLoanSummaryReady, isCashFlowSummaryReady, isPortfolioValuationReady,
    totalIncome,
    totalExpenses,
    portfolioValue,
    totalLoanBalance,
    savingsRate,
    financialHealthScore,
  } = useFinanceSummary();

  const displayName = currentUser.name.trim() || "User";
  const initials = getInitials(displayName) || "U";

  const accountDescription = getAccountDescription(
    currentUser.plan,
    currentUser.subscriptionStatus,
  );

  const profileSummaryCards: SummaryCardProps[] = [
    {
      label: "Net Worth",
      value: isNetWorthReady ? formatCurrency(netWorth, currentUser.currency) : "—",
      helper: "Recorded cash + investments − debt; zero opening cash assumed",
      tone: !isNetWorthReady ? "default" : netWorth >= 0 ? "positive" : "danger",
    },
    {
      label: "Savings Rate",
      value: isCashFlowSummaryReady && totalIncome > 0 ? formatPercentage(savingsRate) : "—",
      helper: isCashFlowSummaryReady && totalIncome > 0 ? "Current monthly ratio" : "Requires monthly income",
      tone:
        !isCashFlowSummaryReady || totalIncome <= 0
          ? "default"
          : savingsRate >= 0
            ? "positive"
            : "danger",
    },
    {
      label: "Portfolio Value",
      value: isPortfolioValuationReady ? formatCurrency(portfolioValue, currentUser.currency) : "—",
      helper: "Current investment value",
      tone: isPortfolioValuationReady && portfolioValue > 0 ? "positive" : "default",
    },
    {
      label: "Debt Balance",
      value: isLoanSummaryReady ? formatCurrency(totalLoanBalance, currentUser.currency) : "—",
      helper: "Outstanding liabilities",
    },
  ];

  return (
    <div className="space-y-8">
      <SectionHeader
        eyebrow="Profile"
        title="Your profile"
        description="Review your WealthWise account information, subscription plan, and current financial overview."
      />

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-[32px] bg-emerald-600 text-3xl font-black text-white shadow-lg shadow-emerald-100">
                {currentUser.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={currentUser.image}
                    alt={displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <h2 className="mt-5 text-2xl font-black tracking-tight text-slate-900">
                {displayName}
              </h2>

              <p className="mt-2 break-all text-sm font-medium text-slate-500">
                {currentUser.email || "No email available"}
              </p>

              <div className="mt-5">
                <PlanBadge plan={currentUser.plan} />
              </div>

              <p className="mt-3 max-w-sm text-sm leading-6 text-slate-500">
                {accountDescription}
              </p>
            </div>

            <ProfileAvatarForm key={`${currentUser.id}-${currentUser.image ? "photo" : "initials"}`} />

            <ProfileDetailsForm key={`${currentUser.id}-${currentUser.name}`} />

            <div className="mt-8 space-y-4">
              <DashboardListItem
                title="Account Plan"
                value={`${currentUser.plan} Plan`}
                className="border-none bg-slate-50 p-4"
              />

              <DashboardListItem
                title="Subscription Status"
                value={formatSubscriptionStatus(currentUser.subscriptionStatus)}
                className="border-none bg-slate-50 p-4"
              />

              <DashboardListItem
                title="Data Storage"
                value="Neon PostgreSQL"
                meta="Persistent cloud database"
                className="border-none bg-slate-50 p-4"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <DashboardCardHeader
              eyebrow="Account Summary"
              title="Financial profile overview"
              description="A quick summary of your current financial data inside WealthWise."
            />

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {profileSummaryCards.map((card) => (
                <SummaryCard
                  key={card.label}
                  label={card.label}
                  value={card.value}
                  helper={card.helper}
                  tone={card.tone}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <DashboardCardHeader
              eyebrow="Financial Health"
              title={financialHealthScore.scoreLabel}
              description={financialHealthScore.summary}
            />

            <div className={`rounded-[28px] p-6 ${financialHealthScore.isAvailable ? "bg-linear-to-r from-emerald-500 to-green-600 text-white" : "bg-slate-100 text-slate-700"}`}>
              <p className="text-sm font-semibold text-inherit">
                Current Assessment
              </p>

              <h3 className="mt-2 text-4xl font-black">
                {financialHealthScore.label}
              </h3>

              <p className="mt-3 text-sm leading-6 text-inherit">
                {financialHealthScore.summary}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-[32px] border-slate-200 bg-white shadow-none">
          <CardContent className="p-6">
            <DashboardCardHeader
              eyebrow="Monthly Activity"
              title="Income vs Expenses"
            />

            <div className="space-y-4">
              <DashboardListItem
                title="Monthly Income"
                value={isIncomeSummaryReady ? formatCurrency(totalIncome, currentUser.currency) : "—"}
                tone={isIncomeSummaryReady ? "positive" : "default"}
                className="border-none bg-slate-50 p-4"
              />

              <DashboardListItem
                title="Monthly Expenses"
                value={isExpenseSummaryReady ? formatCurrency(totalExpenses, currentUser.currency) : "—"}
                className="border-none bg-slate-50 p-4"
              />

              <DashboardListItem
                title="Current Balance"
                value={isCashFlowSummaryReady ? formatCurrency(totalIncome - totalExpenses, currentUser.currency) : "—"}
                tone={!isCashFlowSummaryReady ? "default" : totalIncome - totalExpenses >= 0 ? "positive" : "danger"}
                className="border-none bg-slate-50 p-4"
              />
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
