// Chart-specific types for the financial dashboard

// Data Provider Types
export type DataProvider = 'yahoo' | 'coingecko';

// Search Results
export interface SearchResult {
  id: string;
  symbol: string;
  name: string;
  type: 'stock' | 'crypto';
  provider: DataProvider;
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
  timeframe: '1d' | '1w' | '1m' | '3m' | '1y';
  showVolume: boolean;
  showGrid: boolean;
  theme: 'dark'; // Fixed to dark theme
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

// Error Types
export interface ApiError {
  message: string;
  code?: string;
  status?: number;
}

export type ErrorType = 'network' | 'validation' | 'api_limit' | 'cors' | 'unknown';

export interface AppError {
  type: ErrorType;
  message: string;
  details?: string;
}