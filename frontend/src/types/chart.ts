// Chart-specific types for the financial dashboard
import type { ErrorInfo } from 'react';

// Data Provider Types
export type DataProvider = 'yahoo' | 'coingecko';

export enum DataProviderEnum {
  YAHOO = 'yahoo',
  COINGECKO = 'coingecko'
}

// Asset Types
export enum AssetType {
  STOCK = 'stock',
  CRYPTO = 'crypto'
}

// Chart Timeframes
export enum ChartTimeframe {
  ONE_DAY = '1d',
  ONE_WEEK = '1w',
  ONE_MONTH = '1m',
  THREE_MONTHS = '3m',
  ONE_YEAR = '1y'
}

// Loading States
export enum LoadingState {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error'
}

// Search Results
export interface SearchResult {
  id: string;
  symbol: string;
  name: string;
  type: AssetType;
  provider: DataProvider;
  exchange?: string;
  currency?: string;
}

// Candlestick Data
export interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Chart Configuration
export interface ChartConfig {
  timeframe: ChartTimeframe;
  showVolume: boolean;
  showGrid: boolean;
  theme: 'dark'; // Fixed to dark theme
  height?: number;
  width?: number;
}

// Application State
export interface AppState {
  selectedProvider: DataProvider;
  selectedSymbol: SearchResult | null;
  chartData: CandlestickData[];
  isLoading: boolean;
  error: string | null;
  chartConfig: ChartConfig;
}

// API Response Models
export interface YahooApiResponse {
  chart: {
    result: Array<{
      timestamp: number[];
      indicators: {
        quote: Array<{
          open: number[];
          high: number[];
          low: number[];
          close: number[];
          volume: number[];
        }>;
      };
    }>;
  };
}

export interface CoingeckoApiResponse {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}

// Yahoo Finance Search Response
export interface YahooSearchApiResponse {
  explains: any[];
  count: number;
  quotes: Array<{
    exchange: string;
    shortname: string;
    quoteType: string;
    symbol: string;
    index: string;
    score: number;
    typeDisp: string;
    longname: string;
    exchDisp: string;
    isYahooFinance: boolean;
  }>;
  news: any[];
  nav: any[];
  lists: any[];
  researchReports: any[];
  screenerFieldResults: any[];
  totalTime: number;
  timeTakenForQuotes: number;
  timeTakenForNews: number;
  timeTakenForAlgowatchlist: number;
  timeTakenForPredefinedScreener: number;
  timeTakenForCrunchbase: number;
  timeTakenForNav: number;
  timeTakenForResearchReports: number;
  timeTakenForScreenerField: number;
  timeTakenForCulturalAssets: number;
}

// Coingecko Search Response
export interface CoingeckoSearchApiResponse {
  coins: Array<{
    id: string;
    name: string;
    api_symbol: string;
    symbol: string;
    market_cap_rank: number;
    thumb: string;
    large: string;
  }>;
  exchanges: any[];
  icos: any[];
  categories: any[];
  nfts: any[];
}

// Error Types and Enums
export enum ErrorType {
  NETWORK = 'network',
  VALIDATION = 'validation',
  API_LIMIT = 'api_limit',
  CORS = 'cors',
  INVALID_SYMBOL = 'invalid_symbol',
  DATA_PARSING = 'data_parsing',
  RATE_LIMIT = 'rate_limit',
  UNKNOWN = 'unknown'
}

export enum ApiErrorCode {
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  NOT_FOUND = 'NOT_FOUND',
  RATE_LIMITED = 'RATE_LIMITED',
  SERVER_ERROR = 'SERVER_ERROR',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  INVALID_REQUEST = 'INVALID_REQUEST'
}

export interface ApiError {
  message: string;
  code?: ApiErrorCode;
  status?: number;
  timestamp?: number;
}

export interface AppError {
  type: ErrorType;
  message: string;
  details?: string;
  timestamp: number;
  retryable: boolean;
}

// Error Boundary State
export interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}