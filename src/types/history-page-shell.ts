import type { ReactNode } from "react";

export type HistoryPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  backHref: string;
  backLabel: string;
  isEmpty: boolean;
  isLoading?: boolean;
  error?: string | null;
  emptyTitle: string;
  emptyDescription: string;
  emptyActionHref: string;
  emptyActionLabel: string;
  toolbar?: ReactNode;
  children: ReactNode;
};
