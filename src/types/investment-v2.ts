export type InvestmentAssetCategory =
  | "CRYPTO"
  | "STOCK"
  | "DEPOSIT"
  | "INDEX"
  | "BOND"
  | "MUTUAL_FUND"
  | "FOREX"
  | "COMMODITY";

export type InvestmentInstrumentType =
  | "CRYPTO_ASSET"
  | "COMMON_STOCK"
  | "ETF"
  | "DEPOSIT"
  | "BOND"
  | "OPEN_END_FUND"
  | "INDEX_FUND"
  | "FOREIGN_CURRENCY"
  | "PHYSICAL_COMMODITY"
  | "DIGITAL_COMMODITY"
  | "COMMODITY_BENCHMARK"
  | "OTHER";

export type InvestmentValuationType =
  | "MARKET_PRICE"
  | "NAV"
  | "FX_RATE"
  | "ACCRUAL"
  | "MANUAL";

export type InvestmentTransactionType = "BUY" | "SELL" | "OPEN" | "CLOSE";

export type InvestmentEventType =
  | "DIVIDEND"
  | "INTEREST"
  | "COUPON"
  | "DISTRIBUTION"
  | "MATURITY"
  | "PRINCIPAL_RETURN";

export interface InvestmentAssetItem {
  id: string;
  userId: string;

  name: string;
  category: InvestmentAssetCategory;
  instrumentType: InvestmentInstrumentType;
  valuationType: InvestmentValuationType;

  symbol: string | null;
  providerSymbol: string | null;
  exchange: string | null;
  isin: string | null;
  issuer: string | null;
  underlyingIndex: string | null;

  unit: string | null;
  pricingUnit: string | null;

  marketCurrencyCode: string | null;

  manualPrice: number | null;
  manualPriceUpdatedAt: string | null;

  currentNav: number | null;
  navUpdatedAt: string | null;

  annualInterestRate: number | null;
  couponRate: number | null;
  faceValue: number | null;
  maturityDate: string | null;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface InvestmentTransactionItem {
  id: string;

  userId: string;
  assetId: string;

  type: InvestmentTransactionType;

  quantity: number | null;

  grossAmount: number;
  feeAmount: number;

  currencyCode: string;

  transactedAt: string;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface InvestmentEventItem {
  id: string;

  userId: string;
  assetId: string;

  type: InvestmentEventType;

  grossAmount: number | null;
  feeAmount: number;
  taxAmount: number;

  currencyCode: string | null;

  occurredAt: string;

  notes: string | null;

  createdAt: string;
  updatedAt: string;
}

export interface InvestmentAssetWithTransactionsItem extends InvestmentAssetItem {
  transactions: InvestmentTransactionItem[];
  events: InvestmentEventItem[];
}

export type InvestmentPositionKind = "QUANTITY" | "PRINCIPAL";

export interface InvestmentHoldingItem {
  assetId: string;
  userId: string;

  name: string;
  symbol: string | null;
  providerSymbol: string | null;

  exchange: string | null;
  isin: string | null;
  issuer: string | null;
  underlyingIndex: string | null;

  unit: string | null;
  pricingUnit: string | null;

  marketCurrencyCode: string | null;
  manualPrice: number | null;
  manualPriceUpdatedAt: string | null;
  currentNav: number | null;
  navUpdatedAt: string | null;
  annualInterestRate: number | null;
  couponRate: number | null;
  faceValue: number | null;
  maturityDate: string | null;
  notes: string | null;

  category: InvestmentAssetCategory;
  instrumentType: InvestmentInstrumentType;
  valuationType: InvestmentValuationType;

  positionKind: InvestmentPositionKind;

  transactionCurrencyCode: string | null;

  quantity: number | null;
  principalBalance: number | null;

  remainingCostBasis: number;
  averageCostPerUnit: number | null;

  realizedGainLoss: number;

  totalFees: number;

  netTransactionCashFlow: number;

  isClosed: boolean;
}

import type { UserCurrency } from "@/types/user-subscription";
import type { MarketPriceItem } from "@/types/market-price";
import type { FxRatesByCurrency } from "@/types/fx-rate";

export type InvestmentValuationStatus =
  | "VALUED"
  | "PRICE_UNAVAILABLE"
  | "UNSUPPORTED_VALUATION"
  | "UNSUPPORTED_CURRENCY";

export interface InvestmentValuationItem extends InvestmentHoldingItem {
  displayCurrency: UserCurrency;

  marketPrice: number | null;
  marketPriceCurrencyCode: string | null;

  marketValue: number | null;

  costBasisInDisplayCurrency: number | null;
  depositAccrualStartAt: string | null;
  depositAccrualEndAt: string | null;

  depositGrossAccruedInterest: number | null;

  depositRealizedGrossInterest: number | null;

  depositUnpaidAccruedInterest: number | null;

  depositAccruedValue: number | null;

  depositRealizedInterestExceedsAccrual: boolean | null;
  realizedGainLossInDisplayCurrency: number | null;
  unrealizedGainLoss: number | null;
  unrealizedReturnPercentage: number | null;

  eventIncomeCurrencyCode: string | null;

  grossRealizedIncome: number;
  eventFees: number;
  eventTax: number;
  netRealizedIncome: number;

  cashIncomeEventCount: number;

  maturityRecorded: boolean;
  maturityOccurredAt: string | null;

  totalGainLoss: number | null;

  marketSource: MarketPriceItem["source"] | "manual" | "nav" | null;
  marketPriceAsOf: string | null;

  valuationStatus: InvestmentValuationStatus;
}

export interface InvestmentPortfolioSummaryItem {
  displayCurrency: UserCurrency;

  totalAssets: number;
  valuedAssets: number;
  unvaluedAssets: number;

  totalMarketValue: number;
  totalCostBasis: number;

  totalRealizedGainLoss: number;
  totalUnrealizedGainLoss: number;
  totalGainLoss: number;

  totalGrossRealizedIncome: number;

  totalEventFeesInDisplayCurrency: number;
  totalEventTaxInDisplayCurrency: number;

  totalNetRealizedIncome: number;

  totalInvestmentReturn: number;

  unrealizedReturnPercentage: number | null;

  totalFeesInDisplayCurrency: number;

  openAssets: number;
  closedAssets: number;
}

export interface InvestmentValuationsMeta {
  displayCurrency: UserCurrency;

  /*
   * Backward-compatible USD/IDR rate used by the
   * existing income/expense currency layer.
   */
  exchangeRate: {
    base: "USD";
    quote: "IDR";
    rate: number;
  };

  /*
   * USD-base rate table used by Investment V2.
   *
   * Example:
   * rates.JPY = 158
   * means 1 USD = 158 JPY.
   */
  fxRates: {
    base: "USD";
    rates: FxRatesByCurrency;
    asOf: string | null;
  };

  marketPriceAsOf: string;
}

export interface InvestmentValuationsResponse {
  data: InvestmentValuationItem[];

  summary: InvestmentPortfolioSummaryItem;

  meta: InvestmentValuationsMeta;
}

export type CreateInvestmentTransactionV2Payload = {
  type: InvestmentTransactionType;

  quantity: number | null;

  grossAmount: number;
  feeAmount: number;

  currencyCode: string;

  transactedAt: string;

  notes: string | null;
};

export type CreateInvestmentAssetV2Payload = {
  name: string;

  category: InvestmentAssetCategory;
  instrumentType: InvestmentInstrumentType;
  valuationType: InvestmentValuationType;

  symbol: string | null;
  providerSymbol: string | null;
  exchange: string | null;
  isin: string | null;
  issuer: string | null;
  underlyingIndex: string | null;

  unit: string | null;
  pricingUnit: string | null;

  marketCurrencyCode: string | null;

  manualPrice: number | null;
  currentNav: number | null;

  annualInterestRate: number | null;
  couponRate: number | null;
  faceValue: number | null;
  maturityDate: string | null;

  notes: string | null;

  initialTransaction: {
    type: "BUY" | "OPEN";

    quantity: number | null;

    grossAmount: number;
    feeAmount: number;

    currencyCode: string;

    transactedAt: string;

    notes: string | null;
  };
};

export type InvestmentRecentTransactionV2Item = {
  id: string;

  assetId: string;

  assetName: string;
  assetSymbol: string | null;

  category: InvestmentAssetCategory;
  instrumentType: InvestmentInstrumentType;

  type: InvestmentTransactionType;

  quantity: number | null;

  grossAmount: number;
  feeAmount: number;

  currencyCode: string;

  transactedAt: string;

  notes: string | null;
};

export type InvestmentRecentTransactionsV2Response = {
  data: InvestmentRecentTransactionV2Item[];
};

export type InvestmentContributionV2Item = {
  id: string;
  category: InvestmentAssetCategory;

  type: "BUY" | "OPEN";

  grossAmount: number;
  feeAmount: number;

  currencyCode: string;

  transactedAt: string;
};

export type InvestmentContributionsV2Response = {
  data: InvestmentContributionV2Item[];
};

export type UpdateInvestmentAssetV2Payload = {
  name?: string;

  exchange?: string | null;
  isin?: string | null;
  issuer?: string | null;
  underlyingIndex?: string | null;

  manualPrice?: number | null;
  currentNav?: number | null;

  notes?: string | null;
};

export type CreateInvestmentEventV2Payload = {
  type: InvestmentEventType;

  grossAmount: number | null;

  feeAmount: number;
  taxAmount: number;

  currencyCode: string | null;

  occurredAt: string;

  notes: string | null;
};