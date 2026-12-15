import type { ChartHistoryTarget } from "@/lib/finance-chart-history";
import type { UserCurrency } from "@/types/user-subscription";
import type { ReactNode } from "react";

export type SummaryCardTone = "default" | "positive" | "warning" | "danger";

export type SummaryCardProps = {
  label: string;
  value: string;
  helper?: string;
  tone?: SummaryCardTone;
};

export type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
};

export type BarChartItem = {
  month?: string;
  label: string;
  value: number;
  amount?: number;
};

export type GroupedBarChartItem = {
  month?: string;
  label: string;
  primaryValue: number;
  secondaryValue: number;
  primaryAmount?: number;
  secondaryAmount?: number;
};

export type ChartCardProps = {
  eyebrow?: string;
  title: string;
  badge?: string;
  children: ReactNode;
};

export type BarChartMockProps = {
  data: BarChartItem[];
  previousData?: BarChartItem[] | null;
  historyTargets?: ChartHistoryTarget[];
  currency?: UserCurrency;
  label?: string;
};

export type GroupedBarChartMockProps = {
  data: GroupedBarChartItem[];
  previousData?: GroupedBarChartItem[] | null;
  historyTargets?: ChartHistoryTarget[];
  currency?: UserCurrency;
  primaryLabel?: string;
  secondaryLabel?: string;
};

export type DashboardCardHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
  badge?: string;
  className?: string;
};

export type DashboardListItemTone =
  | "default"
  | "positive"
  | "warning"
  | "danger";

export type DashboardListItemProps = {
  title: string;
  subtitle?: string;
  value?: string;
  meta?: string;
  tone?: DashboardListItemTone;
  className?: string;
  children?: ReactNode;
};