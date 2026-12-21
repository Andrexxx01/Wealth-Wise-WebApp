"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { getExchangeRate } from "@/features/currency/api/exchange-rate-api";
import { useFinanceLoader } from "@/features/finance/hooks/use-finance-loader";

type ExchangeRateContextValue = {
  usdToIdrRate: number | null;
  isExchangeRateLoading: boolean;
  exchangeRateError: string | null;
  refreshExchangeRate: () => Promise<void>;
};
const ExchangeRateContext = createContext<ExchangeRateContextValue | null>(null);
async function loadRate() { return (await getExchangeRate()).rate; }

export default function ExchangeRateProvider({ children }: { children: ReactNode }) {
  const [usdToIdrRate, setRate] = useState<number | null>(null);
  const [isExchangeRateLoading, setLoading] = useState(true);
  const [exchangeRateError, setError] = useState<string | null>(null);
  const { refresh: refreshExchangeRate } = useFinanceLoader<number | null>(loadRate, setRate, setLoading, setError, "Failed to load exchange rate.");
  return <ExchangeRateContext.Provider value={{ usdToIdrRate, isExchangeRateLoading, exchangeRateError, refreshExchangeRate }}>{children}</ExchangeRateContext.Provider>;
}

export function useExchangeRate() {
  const value = useContext(ExchangeRateContext);
  if (!value) throw new Error("useExchangeRate must be used inside ExchangeRateProvider.");
  return value;
}
