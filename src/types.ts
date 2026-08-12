export type AssetType = 'STOCK' | 'FII' | 'OTHER';

export type TransactionType = 'BUY' | 'SELL';

export interface Transaction {
  id: string;
  ticker: string;
  assetType: AssetType;
  type: TransactionType;
  date: string; // YYYY-MM-DD
  quantity: number;
  price: number;
  costs: number;
  notes?: string;
  createdAt: string;
}

export interface QuoteData {
  symbol: string;
  shortName: string;
  price: number;
  currency: string;
  change: number;
  changePercent: number;
  previousClose: number;
  dayHigh: number;
  dayLow: number;
  fiftyTwoWeekHigh: number;
  fiftyTwoWeekLow: number;
  quoteType: string;
  updatedAt: string;
}

export interface AssetPosition {
  ticker: string;
  assetType: AssetType;
  name: string;
  quantity: number;
  averagePrice: number;
  totalInvested: number;
  currentPrice: number;
  currentValue: number;
  unrealizedProfitLoss: number;
  unrealizedProfitLossPct: number;
  dayChange: number;
  dayChangePercent: number;
  portfolioShare: number; // percentage of portfolio
  lastQuoteUpdate?: string;
  isCustomPrice?: boolean;
}

export interface RealizedSale {
  id: string;
  ticker: string;
  assetType: AssetType;
  date: string;
  quantitySold: number;
  sellPrice: number;
  averagePrice: number;
  costs: number;
  profit: number; // sellPrice * qty - (averagePrice * qty + costs)
}

export interface PortfolioSummary {
  totalInvested: number;
  currentValue: number;
  totalProfitLoss: number;
  totalProfitLossPct: number;
  totalDayChange: number;
  totalDayChangePct: number;
  stocksInvested: number;
  stocksCurrentValue: number;
  fiisInvested: number;
  fiisCurrentValue: number;
  realizedProfitTotal: number;
}
