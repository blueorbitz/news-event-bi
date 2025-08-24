import type { 
  SearchResult, 
  CandlestickData, 
  YahooSearchApiResponse, 
  YahooApiResponse,
  DataProvider,
  AppError
} from '../types';

import { ErrorType, AssetType } from '../types';

/**
 * Yahoo Finance API Service
 * Handles direct API calls to Yahoo Finance endpoints for stock data
 */
export class YahooFinanceService {
  private readonly searchBaseUrl = 'https://query2.finance.yahoo.com/v1/finance/search';
  private readonly chartBaseUrl = 'https://query1.finance.yahoo.com/v8/finance/chart';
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
      const searchParams = new URLSearchParams({
        q: query.trim(),
        quotesCount: '10',
        newsCount: '0',
        enableFuzzyQuery: 'false'
      });

      const response = await this.fetchWithRetry(
        `${this.searchBaseUrl}?${searchParams.toString()}`,
        {
          method: 'GET',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        }
      );

      if (!response.ok) {
        throw this.handleHttpError(response);
      }

      const data: YahooSearchApiResponse = await response.json();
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
      const searchParams = new URLSearchParams({
        interval: '1d',
        period1: this.getPeriodStartTimestamp(period).toString(),
        period2: Math.floor(Date.now() / 1000).toString(),
        events: 'history'
      });

      const response = await this.fetchWithRetry(
        `${this.chartBaseUrl}/${symbol.toUpperCase()}?${searchParams.toString()}`,
        {
          method: 'GET',
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
          }
        }
      );

      if (!response.ok) {
        throw this.handleHttpError(response);
      }

      const data: YahooApiResponse = await response.json();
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
    return query && typeof query === 'string' && query.trim().length > 0;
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
   * @param data - Yahoo Finance search API response
   * @returns SearchResult[] - Transformed search results
   */
  private transformSearchResults(data: YahooSearchApiResponse): SearchResult[] {
    if (!data.quotes || !Array.isArray(data.quotes)) {
      return [];
    }

    return data.quotes
      .filter(quote => quote.symbol && quote.shortname)
      .map(quote => ({
        id: quote.symbol,
        symbol: quote.symbol,
        name: quote.shortname || quote.longname || quote.symbol,
        type: AssetType.STOCK,
        provider: this.provider,
        exchange: quote.exchDisp || quote.exchange,
        currency: 'USD' // Yahoo Finance primarily deals with USD
      }))
      .slice(0, 10); // Limit to 10 results
  }

  /**
   * Transform Yahoo Finance chart response to CandlestickData array
   * @param data - Yahoo Finance chart API response
   * @returns CandlestickData[] - Transformed candlestick data
   */
  private transformChartData(data: YahooApiResponse): CandlestickData[] {
    if (!data.chart?.result?.[0]) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Invalid chart data received from Yahoo Finance',
        true
      );
    }

    const result = data.chart.result[0];
    const timestamps = result.timestamp;
    const quotes = result.indicators?.quote?.[0];

    if (!timestamps || !quotes) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Missing timestamp or quote data in Yahoo Finance response',
        true
      );
    }

    const { open, high, low, close, volume } = quotes;

    if (!open || !high || !low || !close) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Missing OHLC data in Yahoo Finance response',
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
        timestamp: timestamps[i] * 1000, // Convert to milliseconds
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
   * Get start timestamp for a given period
   * @param period - Time period
   * @returns number - Start timestamp in seconds
   */
  private getPeriodStartTimestamp(period: string): number {
    const now = Math.floor(Date.now() / 1000);
    const oneDay = 24 * 60 * 60;

    switch (period) {
      case '1d':
        return now - oneDay;
      case '5d':
        return now - (5 * oneDay);
      case '1mo':
        return now - (30 * oneDay);
      case '3mo':
        return now - (90 * oneDay);
      case '6mo':
        return now - (180 * oneDay);
      case '1y':
        return now - (365 * oneDay);
      case '2y':
        return now - (2 * 365 * oneDay);
      case '5y':
        return now - (5 * 365 * oneDay);
      case '10y':
        return now - (10 * 365 * oneDay);
      case 'ytd':
        // Start of current year
        const currentYear = new Date().getFullYear();
        return Math.floor(new Date(currentYear, 0, 1).getTime() / 1000);
      case 'max':
        // 20 years ago (Yahoo Finance limitation)
        return now - (20 * 365 * oneDay);
      default:
        return now - (365 * oneDay); // Default to 1 year
    }
  }

  /**
   * Fetch with retry logic and exponential backoff
   * @param url - URL to fetch
   * @param options - Fetch options
   * @param maxRetries - Maximum number of retries
   * @returns Promise<Response> - Fetch response
   */
  private async fetchWithRetry(
    url: string, 
    options: RequestInit, 
    maxRetries: number = 3
  ): Promise<Response> {
    let lastError: Error;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await fetch(url, options);
        
        // If rate limited, wait and retry
        if (response.status === 429 && attempt < maxRetries) {
          const retryAfter = response.headers.get('Retry-After');
          const waitTime = retryAfter ? parseInt(retryAfter) * 1000 : Math.pow(2, attempt) * 1000;
          
          await this.sleep(waitTime);
          continue;
        }

        return response;
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown fetch error');
        
        // Don't retry on the last attempt
        if (attempt === maxRetries) {
          break;
        }

        // Exponential backoff: wait 1s, 2s, 4s
        await this.sleep(Math.pow(2, attempt) * 1000);
      }
    }

    throw lastError!;
  }

  /**
   * Handle HTTP errors and create appropriate AppError
   * @param response - HTTP response
   * @returns AppError - Formatted error
   */
  private handleHttpError(response: Response): AppError {
    switch (response.status) {
      case 400:
        return this.createError(
          ErrorType.VALIDATION,
          'Invalid request parameters',
          false
        );
      case 401:
        return this.createError(
          ErrorType.API_LIMIT,
          'Unauthorized access to Yahoo Finance API',
          false
        );
      case 403:
        return this.createError(
          ErrorType.API_LIMIT,
          'Access forbidden - possible API key issue',
          false
        );
      case 404:
        return this.createError(
          ErrorType.INVALID_SYMBOL,
          'Symbol not found',
          false
        );
      case 429:
        return this.createError(
          ErrorType.RATE_LIMIT,
          'Rate limit exceeded. Please try again later.',
          true
        );
      case 500:
      case 502:
      case 503:
      case 504:
        return this.createError(
          ErrorType.NETWORK,
          'Yahoo Finance service temporarily unavailable',
          true
        );
      default:
        return this.createError(
          ErrorType.UNKNOWN,
          `HTTP ${response.status}: ${response.statusText}`,
          response.status >= 500
        );
    }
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

  /**
   * Sleep utility for retry delays
   * @param ms - Milliseconds to sleep
   * @returns Promise<void>
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const yahooFinanceService = new YahooFinanceService();
export default yahooFinanceService;