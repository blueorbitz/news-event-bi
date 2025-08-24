import type { 
  SearchResult, 
  CandlestickData, 
  YahooSearchApiResponse, 
  YahooApiResponse,
  DataProvider,
  AppError
} from '../types';

import { ErrorType, AssetType } from '../types';
import { ApiService } from './apiService';

/**
 * Yahoo Finance API Service
 * Handles API calls to Yahoo Finance endpoints through the backend API service
 */
export class YahooFinanceService {
  private readonly provider: DataProvider = 'yahoo';

  /**
   * Search for stock symbols using Yahoo Finance search API
   * @param query - Search query (stock symbol or company name)
   * @returns Promise<SearchResult[]> - Array of search results
   */
  async searchSymbols(query: string): Promise<SearchResult[]> {
    if (!this.validateSearchQuery(query)) {
      throw this.createError(
        ErrorType.VALIDATION,
        'Search query must be at least 1 character long',
        true
      );
    }

    try {
      const data = await ApiService.searchYahooSymbols(query.trim());
      return this.transformSearchResults(data);

    } catch (error) {
      if (error instanceof Error && error.name === 'AppError') {
        throw error;
      }
      
      throw this.createError(
        ErrorType.NETWORK,
        `Failed to search symbols: ${error instanceof Error ? error.message : 'Unknown error'}`,
        true
      );
    }
  }

  /**
   * Get historical OHLCV data for a stock symbol
   * @param symbol - Stock symbol (e.g., 'AAPL', 'MSFT')
   * @param period - Time period ('1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max')
   * @returns Promise<CandlestickData[]> - Array of candlestick data
   */
  async getHistoricalData(symbol: string, period: string = '1y'): Promise<CandlestickData[]> {
    if (!this.validateSymbol(symbol)) {
      throw this.createError(
        ErrorType.INVALID_SYMBOL,
        'Invalid stock symbol format',
        false
      );
    }

    if (!this.validatePeriod(period)) {
      throw this.createError(
        ErrorType.VALIDATION,
        'Invalid time period. Supported periods: 1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max',
        false
      );
    }

    try {
      const data = await ApiService.getYahooHistoricalData(symbol.toUpperCase(), period);
      return this.transformChartData(data);

    } catch (error) {
      if (error instanceof Error && error.name === 'AppError') {
        throw error;
      }
      
      throw this.createError(
        ErrorType.NETWORK,
        `Failed to fetch historical data for ${symbol}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        true
      );
    }
  }

  /**
   * Validate stock symbol format
   * @param symbol - Stock symbol to validate
   * @returns boolean - True if valid
   */
  validateSymbol(symbol: string): boolean {
    if (!symbol || typeof symbol !== 'string') {
      return false;
    }

    const trimmedSymbol = symbol.trim();
    
    // Basic validation: 1-5 characters, letters and numbers, optionally with dots or hyphens
    const symbolRegex = /^[A-Za-z0-9.-]{1,10}$/;
    return symbolRegex.test(trimmedSymbol);
  }

  /**
   * Validate search query
   * @param query - Search query to validate
   * @returns boolean - True if valid
   */
  private validateSearchQuery(query: string): boolean {
    return Boolean(query && typeof query === 'string' && query.trim().length > 0);
  }

  /**
   * Validate time period
   * @param period - Time period to validate
   * @returns boolean - True if valid
   */
  private validatePeriod(period: string): boolean {
    const validPeriods = ['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max'];
    return validPeriods.includes(period);
  }

  /**
   * Transform Yahoo Finance search response to SearchResult array
   * @param data - Backend API response containing search results
   * @returns SearchResult[] - Transformed search results
   */
  private transformSearchResults(data: any): SearchResult[] {
    // Backend returns { quotes: [...], count: number, query: string }
    if (!data.quotes || !Array.isArray(data.quotes)) {
      return [];
    }

    return data.quotes
      .filter((quote: any) => quote.symbol && quote.name)
      .map((quote: any) => ({
        id: quote.symbol,
        symbol: quote.symbol,
        name: quote.name,
        type: AssetType.STOCK, // Backend always returns 'stock' type
        provider: this.provider,
        exchange: quote.exchange,
        currency: quote.currency || 'USD'
      }))
      .slice(0, 10); // Limit to 10 results
  }

  /**
   * Transform Yahoo Finance chart response to CandlestickData array
   * @param data - Backend API response containing chart data
   * @returns CandlestickData[] - Transformed candlestick data
   */
  private transformChartData(data: any): CandlestickData[] {
    // Backend returns the chart data in the same format as Yahoo Finance API
    if (!data.chart?.result?.[0]) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Invalid chart data received from backend',
        true
      );
    }

    const result = data.chart.result[0];
    const timestamps = result.timestamp;
    const quotes = result.indicators?.quote?.[0];

    if (!timestamps || !quotes) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Missing timestamp or quote data in backend response',
        true
      );
    }

    const { open, high, low, close, volume } = quotes;

    if (!open || !high || !low || !close) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Missing OHLC data in backend response',
        true
      );
    }

    const candlestickData: CandlestickData[] = [];

    for (let i = 0; i < timestamps.length; i++) {
      // Skip entries with null values
      if (
        open[i] === null || 
        high[i] === null || 
        low[i] === null || 
        close[i] === null
      ) {
        continue;
      }

      candlestickData.push({
        timestamp: timestamps[i], // Backend already converts to milliseconds
        open: Number(open[i]),
        high: Number(high[i]),
        low: Number(low[i]),
        close: Number(close[i]),
        volume: volume?.[i] ? Number(volume[i]) : 0
      });
    }

    return candlestickData;
  }



  /**
   * Create a standardized AppError
   * @param type - Error type
   * @param message - Error message
   * @param retryable - Whether the error is retryable
   * @returns AppError - Formatted error
   */
  private createError(type: ErrorType, message: string, retryable: boolean): AppError {
    const error = new Error(message) as Error & { name: string };
    error.name = 'AppError';
    
    return Object.assign(error, {
      type,
      message,
      timestamp: Date.now(),
      retryable
    }) as AppError;
  }


}

// Export singleton instance
export const yahooFinanceService = new YahooFinanceService();
export default yahooFinanceService;