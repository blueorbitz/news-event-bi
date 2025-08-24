import type { 
  CandlestickData, 
  YahooApiResponse, 
  CoingeckoApiResponse,
  DataProvider,
  AppError
} from '../types';

import { ErrorType } from '../types';

/**
 * Chart Data Transformation Service
 * Handles transformation of API responses from different providers into standardized chart format
 */
export class ChartDataService {
  
  /**
   * Transform raw API data to standardized chart format
   * @param rawData - Raw API response data
   * @param provider - Data provider ('yahoo' or 'coingecko')
   * @returns CandlestickData[] - Standardized candlestick data
   */
  transformToChartFormat(rawData: unknown, provider: DataProvider): CandlestickData[] {
    try {
      switch (provider) {
        case 'yahoo':
          return this.transformYahooData(rawData as YahooApiResponse);
        case 'coingecko':
          return this.transformCoingeckoData(rawData as CoingeckoApiResponse);
        default:
          throw this.createError(
            ErrorType.VALIDATION,
            `Unsupported data provider: ${provider}`,
            false
          );
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AppError') {
        throw error;
      }
      
      throw this.createError(
        ErrorType.DATA_PARSING,
        `Failed to transform data for provider ${provider}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        false
      );
    }
  }

  /**
   * Transform Yahoo Finance API response to CandlestickData array
   * @param data - Yahoo Finance API response
   * @returns CandlestickData[] - Transformed candlestick data
   */
  private transformYahooData(data: YahooApiResponse): CandlestickData[] {
    // Validate Yahoo API response structure
    if (!this.isValidYahooResponse(data)) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Invalid Yahoo Finance API response structure',
        false
      );
    }

    const result = data.chart.result[0];
    const timestamps = result.timestamp;
    const quotes = result.indicators.quote[0];
    const { open, high, low, close, volume } = quotes;

    // Validate required data arrays
    if (!timestamps || !open || !high || !low || !close) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Missing required OHLC data in Yahoo Finance response',
        false
      );
    }

    // Validate array lengths match
    if (!this.validateArrayLengths([timestamps, open, high, low, close])) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Mismatched array lengths in Yahoo Finance response',
        false
      );
    }

    const candlestickData: CandlestickData[] = [];

    for (let i = 0; i < timestamps.length; i++) {
      // Skip entries with null or invalid values
      if (!this.isValidOHLCEntry(open[i], high[i], low[i], close[i])) {
        continue;
      }

      const candlestick: CandlestickData = {
        timestamp: timestamps[i] * 1000, // Convert to milliseconds
        open: this.safeParseNumber(open[i]),
        high: this.safeParseNumber(high[i]),
        low: this.safeParseNumber(low[i]),
        close: this.safeParseNumber(close[i]),
        volume: volume?.[i] ? this.safeParseNumber(volume[i]) : 0
      };

      // Validate OHLC relationships
      if (this.validateOHLCRelationships(candlestick)) {
        candlestickData.push(candlestick);
      }
    }

    if (candlestickData.length === 0) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'No valid candlestick data found in Yahoo Finance response',
        false
      );
    }

    return this.sortByTimestamp(candlestickData);
  }

  /**
   * Transform Coingecko API response to CandlestickData array
   * @param data - Coingecko API response
   * @returns CandlestickData[] - Transformed candlestick data
   */
  private transformCoingeckoData(data: CoingeckoApiResponse): CandlestickData[] {
    // Validate Coingecko API response structure
    if (!this.isValidCoingeckoResponse(data)) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'Invalid Coingecko API response structure',
        false
      );
    }

    const { prices, total_volumes } = data;

    if (!prices || prices.length === 0) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'No price data found in Coingecko response',
        false
      );
    }

    const candlestickData: CandlestickData[] = [];

    // Coingecko provides price points, we need to aggregate them into OHLC
    // For simplicity, we'll use the price as open/high/low/close for each data point
    // In a real implementation, you'd want to aggregate multiple price points into proper OHLC candles
    for (let i = 0; i < prices.length; i++) {
      const [timestamp, price] = prices[i];
      
      if (!this.isValidTimestamp(timestamp) || !this.isValidPrice(price)) {
        continue;
      }

      const volume = total_volumes?.[i]?.[1] || 0;

      const candlestick: CandlestickData = {
        timestamp: Math.floor(timestamp), // Coingecko timestamps are already in milliseconds
        open: this.safeParseNumber(price),
        high: this.safeParseNumber(price),
        low: this.safeParseNumber(price),
        close: this.safeParseNumber(price),
        volume: this.safeParseNumber(volume)
      };

      candlestickData.push(candlestick);
    }

    if (candlestickData.length === 0) {
      throw this.createError(
        ErrorType.DATA_PARSING,
        'No valid candlestick data found in Coingecko response',
        false
      );
    }

    return this.sortByTimestamp(candlestickData);
  }

  /**
   * Validate that the transformed chart data is valid
   * @param data - Array of candlestick data to validate
   * @returns boolean - True if data is valid
   */
  validateChartData(data: CandlestickData[]): boolean {
    if (!Array.isArray(data) || data.length === 0) {
      return false;
    }

    return data.every(candle => {
      return (
        this.isValidTimestamp(candle.timestamp) &&
        this.isValidPrice(candle.open) &&
        this.isValidPrice(candle.high) &&
        this.isValidPrice(candle.low) &&
        this.isValidPrice(candle.close) &&
        this.isValidVolume(candle.volume) &&
        this.validateOHLCRelationships(candle)
      );
    });
  }

  /**
   * Normalize data by removing outliers and invalid entries
   * @param data - Array of candlestick data
   * @returns CandlestickData[] - Normalized data
   */
  normalizeData(data: CandlestickData[]): CandlestickData[] {
    if (!Array.isArray(data) || data.length === 0) {
      return [];
    }

    // Remove duplicates based on timestamp
    const uniqueData = this.removeDuplicateTimestamps(data);
    
    // Sort by timestamp
    const sortedData = this.sortByTimestamp(uniqueData);
    
    // Remove extreme outliers (prices that are more than 10x different from adjacent candles)
    return this.removeOutliers(sortedData);
  }

  /**
   * Validate Yahoo Finance API response structure
   */
  private isValidYahooResponse(data: unknown): data is YahooApiResponse {
    if (!data || typeof data !== 'object') return false;
    
    const response = data as any;
    return (
      response.chart &&
      Array.isArray(response.chart.result) &&
      response.chart.result.length > 0 &&
      response.chart.result[0].timestamp &&
      response.chart.result[0].indicators &&
      response.chart.result[0].indicators.quote &&
      Array.isArray(response.chart.result[0].indicators.quote) &&
      response.chart.result[0].indicators.quote.length > 0
    );
  }

  /**
   * Validate Coingecko API response structure
   */
  private isValidCoingeckoResponse(data: unknown): data is CoingeckoApiResponse {
    if (!data || typeof data !== 'object') return false;
    
    const response = data as any;
    return (
      response.prices &&
      Array.isArray(response.prices)
    );
  }

  /**
   * Validate that all arrays have the same length
   */
  private validateArrayLengths(arrays: unknown[][]): boolean {
    if (arrays.length === 0) return false;
    
    const firstLength = arrays[0]?.length;
    return arrays.every(arr => Array.isArray(arr) && arr.length === firstLength);
  }

  /**
   * Validate OHLC entry values
   */
  private isValidOHLCEntry(open: unknown, high: unknown, low: unknown, close: unknown): boolean {
    return (
      open !== null && open !== undefined &&
      high !== null && high !== undefined &&
      low !== null && low !== undefined &&
      close !== null && close !== undefined &&
      !isNaN(Number(open)) &&
      !isNaN(Number(high)) &&
      !isNaN(Number(low)) &&
      !isNaN(Number(close))
    );
  }

  /**
   * Validate OHLC relationships (high >= low, etc.)
   */
  private validateOHLCRelationships(candle: CandlestickData): boolean {
    const { open, high, low, close } = candle;
    
    return (
      high >= Math.max(open, close) &&
      low <= Math.min(open, close) &&
      high >= low &&
      open > 0 && high > 0 && low > 0 && close > 0
    );
  }

  /**
   * Validate timestamp
   */
  private isValidTimestamp(timestamp: unknown): boolean {
    const ts = Number(timestamp);
    return !isNaN(ts) && ts > 0 && ts < Date.now() + 86400000; // Not more than 1 day in the future
  }

  /**
   * Validate price value
   */
  private isValidPrice(price: unknown): boolean {
    const p = Number(price);
    return !isNaN(p) && p > 0 && p < Number.MAX_SAFE_INTEGER;
  }

  /**
   * Validate volume value
   */
  private isValidVolume(volume: unknown): boolean {
    const v = Number(volume);
    return !isNaN(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER;
  }

  /**
   * Safely parse number with fallback
   */
  private safeParseNumber(value: unknown): number {
    const parsed = Number(value);
    return isNaN(parsed) ? 0 : parsed;
  }

  /**
   * Sort candlestick data by timestamp
   */
  private sortByTimestamp(data: CandlestickData[]): CandlestickData[] {
    return [...data].sort((a, b) => a.timestamp - b.timestamp);
  }

  /**
   * Remove duplicate timestamps, keeping the last occurrence
   */
  private removeDuplicateTimestamps(data: CandlestickData[]): CandlestickData[] {
    const timestampMap = new Map<number, CandlestickData>();
    
    data.forEach(candle => {
      timestampMap.set(candle.timestamp, candle);
    });
    
    return Array.from(timestampMap.values());
  }

  /**
   * Remove extreme outliers from the dataset
   */
  private removeOutliers(data: CandlestickData[]): CandlestickData[] {
    if (data.length < 3) return data;

    return data.filter((candle, index) => {
      // Don't filter first and last candles
      if (index === 0 || index === data.length - 1) return true;

      const prevCandle = data[index - 1];
      const nextCandle = data[index + 1];
      
      const avgPrice = (prevCandle.close + nextCandle.close) / 2;
      const priceRatio = candle.close / avgPrice;
      
      // Remove candles that are more than 10x different from surrounding candles
      // Check both directions: too high or too low
      return priceRatio <= 10 && priceRatio >= 0.1;
    });
  }

  /**
   * Create a standardized AppError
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
export const chartDataService = new ChartDataService();
export default chartDataService;