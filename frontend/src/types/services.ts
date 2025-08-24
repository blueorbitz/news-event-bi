// Service interface types for data providers

import type { SearchResult, CandlestickData } from './chart';

// Yahoo Finance Service Interface
export interface YahooFinanceService {
  searchSymbols(query: string): Promise<SearchResult[]>;
  getHistoricalData(symbol: string, period: string): Promise<CandlestickData[]>;
  validateSymbol(symbol: string): boolean;
}

// Coingecko Service Interface
export interface CoingeckoService {
  searchCoins(query: string): Promise<SearchResult[]>;
  getHistoricalData(coinId: string, days: number): Promise<CandlestickData[]>;
  validateCoinId(coinId: string): boolean;
}

// Chart Data Service Interface
export interface ChartDataService {
  transformToChartFormat(rawData: unknown[], provider: string): CandlestickData[];
  validateChartData(data: CandlestickData[]): boolean;
}

// Technical Indicators (for future use)
export interface TechnicalIndicators {
  sma?: number[];
  ema?: number[];
  rsi?: number[];
  macd?: {
    macd: number[];
    signal: number[];
    histogram: number[];
  };
}