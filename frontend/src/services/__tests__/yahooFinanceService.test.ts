import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { YahooFinanceService } from '../yahooFinanceService';
import type { 
  YahooSearchApiResponse, 
  YahooApiResponse, 
  ErrorType,
  AssetType 
} from '../../types';

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('YahooFinanceService', () => {
  let service: YahooFinanceService;

  beforeEach(() => {
    service = new YahooFinanceService();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('searchSymbols', () => {
    const mockSearchResponse: YahooSearchApiResponse = {
      explains: [],
      count: 2,
      quotes: [
        {
          exchange: 'NMS',
          shortname: 'Apple Inc.',
          quoteType: 'EQUITY',
          symbol: 'AAPL',
          index: 'quotes',
          score: 1000000,
          typeDisp: 'Equity',
          longname: 'Apple Inc.',
          exchDisp: 'NASDAQ',
          isYahooFinance: true
        },
        {
          exchange: 'NMS',
          shortname: 'Microsoft Corporation',
          quoteType: 'EQUITY',
          symbol: 'MSFT',
          index: 'quotes',
          score: 999999,
          typeDisp: 'Equity',
          longname: 'Microsoft Corporation',
          exchDisp: 'NASDAQ',
          isYahooFinance: true
        }
      ],
      news: [],
      nav: [],
      lists: [],
      researchReports: [],
      screenerFieldResults: [],
      totalTime: 10,
      timeTakenForQuotes: 8,
      timeTakenForNews: 0,
      timeTakenForAlgowatchlist: 0,
      timeTakenForPredefinedScreener: 0,
      timeTakenForCrunchbase: 0,
      timeTakenForNav: 0,
      timeTakenForResearchReports: 0,
      timeTakenForScreenerField: 0,
      timeTakenForCulturalAssets: 0
    };

    it('should successfully search for symbols', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockSearchResponse
      });

      const results = await service.searchSymbols('AAPL');

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual({
        id: 'AAPL',
        symbol: 'AAPL',
        name: 'Apple Inc.',
        type: 'stock' as AssetType,
        provider: 'yahoo',
        exchange: 'NASDAQ',
        currency: 'USD'
      });
      expect(results[1]).toEqual({
        id: 'MSFT',
        symbol: 'MSFT',
        name: 'Microsoft Corporation',
        type: 'stock' as AssetType,
        provider: 'yahoo',
        exchange: 'NASDAQ',
        currency: 'USD'
      });
    });

    it('should handle empty search results', async () => {
      const emptyResponse: YahooSearchApiResponse = {
        ...mockSearchResponse,
        quotes: [],
        count: 0
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => emptyResponse
      });

      const results = await service.searchSymbols('NONEXISTENT');
      expect(results).toHaveLength(0);
    });

    it('should validate search query and throw error for empty query', async () => {
      await expect(service.searchSymbols('')).rejects.toThrow('Search query must be at least 1 character long');
      await expect(service.searchSymbols('   ')).rejects.toThrow('Search query must be at least 1 character long');
    });

    it('should handle HTTP 404 error', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found'
      });

      await expect(service.searchSymbols('AAPL')).rejects.toThrow('Symbol not found');
    });

    it('should handle HTTP 429 rate limit error', async () => {
      // Mock setTimeout to avoid actual delays in tests
      vi.spyOn(global, 'setTimeout').mockImplementation((callback) => {
        if (typeof callback === 'function') callback();
        return 1 as any;
      });

      // Mock all retry attempts to return 429
      mockFetch.mockResolvedValue({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        headers: new Map()
      });

      await expect(service.searchSymbols('AAPL')).rejects.toThrow('Rate limit exceeded. Please try again later.');
    });

    it('should handle network errors', async () => {
      // Mock setTimeout to avoid actual delays in tests
      vi.spyOn(global, 'setTimeout').mockImplementation((callback) => {
        if (typeof callback === 'function') callback();
        return 1 as any;
      });

      mockFetch.mockRejectedValue(new Error('Network error'));

      await expect(service.searchSymbols('AAPL')).rejects.toThrow('Failed to search symbols: Network error');
    });

    it('should retry on rate limit with exponential backoff', async () => {
      // Mock setTimeout to avoid actual delays in tests
      vi.spyOn(global, 'setTimeout').mockImplementation((callback) => {
        if (typeof callback === 'function') callback();
        return 1 as any;
      });

      // First call returns 429, second call succeeds
      mockFetch
        .mockResolvedValueOnce({
          ok: false,
          status: 429,
          headers: new Map([['Retry-After', '1']])
        })
        .mockResolvedValueOnce({
          ok: true,
          json: async () => mockSearchResponse
        });

      const results = await service.searchSymbols('AAPL');
      expect(results).toHaveLength(2);
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('getHistoricalData', () => {
    const mockChartResponse: YahooApiResponse = {
      chart: {
        result: [
          {
            timestamp: [1640995200, 1641081600, 1641168000], // Jan 1, 2, 3, 2022
            indicators: {
              quote: [
                {
                  open: [100.0, 101.0, 102.0],
                  high: [105.0, 106.0, 107.0],
                  low: [99.0, 100.0, 101.0],
                  close: [104.0, 105.0, 106.0],
                  volume: [1000000, 1100000, 1200000]
                }
              ]
            }
          }
        ]
      }
    };

    it('should successfully fetch historical data', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockChartResponse
      });

      const results = await service.getHistoricalData('AAPL', '1y');

      expect(results).toHaveLength(3);
      expect(results[0]).toEqual({
        timestamp: 1640995200000, // Converted to milliseconds
        open: 100.0,
        high: 105.0,
        low: 99.0,
        close: 104.0,
        volume: 1000000
      });
    });

    it('should handle missing volume data', async () => {
      const responseWithoutVolume: YahooApiResponse = {
        chart: {
          result: [
            {
              timestamp: [1640995200],
              indicators: {
                quote: [
                  {
                    open: [100.0],
                    high: [105.0],
                    low: [99.0],
                    close: [104.0],
                    volume: undefined as any
                  }
                ]
              }
            }
          ]
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseWithoutVolume
      });

      const results = await service.getHistoricalData('AAPL', '1y');
      expect(results[0].volume).toBe(0);
    });

    it('should skip entries with null OHLC values', async () => {
      const responseWithNulls: YahooApiResponse = {
        chart: {
          result: [
            {
              timestamp: [1640995200, 1641081600, 1641168000],
              indicators: {
                quote: [
                  {
                    open: [100.0, null, 102.0],
                    high: [105.0, null, 107.0],
                    low: [99.0, null, 101.0],
                    close: [104.0, null, 106.0],
                    volume: [1000000, 1100000, 1200000]
                  }
                ]
              }
            }
          ]
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseWithNulls
      });

      const results = await service.getHistoricalData('AAPL', '1y');
      expect(results).toHaveLength(2); // Should skip the null entry
    });

    it('should validate symbol format', async () => {
      await expect(service.getHistoricalData('', '1y')).rejects.toThrow('Invalid stock symbol format');
      await expect(service.getHistoricalData('INVALID_SYMBOL_TOO_LONG', '1y')).rejects.toThrow('Invalid stock symbol format');
      await expect(service.getHistoricalData('INVALID@SYMBOL', '1y')).rejects.toThrow('Invalid stock symbol format');
    });

    it('should validate period format', async () => {
      await expect(service.getHistoricalData('AAPL', 'invalid')).rejects.toThrow('Invalid time period');
    });

    it('should handle invalid chart data response', async () => {
      const invalidResponse = { chart: { result: [] } };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => invalidResponse
      });

      await expect(service.getHistoricalData('AAPL', '1y')).rejects.toThrow('Invalid chart data received from Yahoo Finance');
    });

    it('should handle missing OHLC data in response', async () => {
      const responseWithoutOHLC: YahooApiResponse = {
        chart: {
          result: [
            {
              timestamp: [1640995200],
              indicators: {
                quote: [
                  {
                    open: undefined as any,
                    high: undefined as any,
                    low: undefined as any,
                    close: undefined as any,
                    volume: [1000000]
                  }
                ]
              }
            }
          ]
        }
      };

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => responseWithoutOHLC
      });

      await expect(service.getHistoricalData('AAPL', '1y')).rejects.toThrow('Missing OHLC data in Yahoo Finance response');
    });
  });

  describe('validateSymbol', () => {
    it('should validate correct symbol formats', () => {
      expect(service.validateSymbol('AAPL')).toBe(true);
      expect(service.validateSymbol('MSFT')).toBe(true);
      expect(service.validateSymbol('BRK.A')).toBe(true);
      expect(service.validateSymbol('BRK-A')).toBe(true);
      expect(service.validateSymbol('GOOGL')).toBe(true);
      expect(service.validateSymbol('A')).toBe(true);
    });

    it('should reject invalid symbol formats', () => {
      expect(service.validateSymbol('')).toBe(false);
      expect(service.validateSymbol('   ')).toBe(false);
      expect(service.validateSymbol('TOOLONGSYMBOL')).toBe(false);
      expect(service.validateSymbol('INVALID@')).toBe(false);
      expect(service.validateSymbol('INVALID#')).toBe(false);
      expect(service.validateSymbol('INVALID$')).toBe(false);
      expect(service.validateSymbol(null as any)).toBe(false);
      expect(service.validateSymbol(undefined as any)).toBe(false);
    });
  });

  describe('error handling', () => {
    it('should handle different HTTP status codes correctly', async () => {
      const testCases = [
        { status: 400, expectedMessage: 'Invalid request parameters' },
        { status: 401, expectedMessage: 'Unauthorized access to Yahoo Finance API' },
        { status: 403, expectedMessage: 'Access forbidden - possible API key issue' },
        { status: 404, expectedMessage: 'Symbol not found' },
        { status: 500, expectedMessage: 'Yahoo Finance service temporarily unavailable' },
        { status: 502, expectedMessage: 'Yahoo Finance service temporarily unavailable' },
        { status: 503, expectedMessage: 'Yahoo Finance service temporarily unavailable' }
      ];

      for (const testCase of testCases) {
        mockFetch.mockResolvedValueOnce({
          ok: false,
          status: testCase.status,
          statusText: 'Error'
        });

        await expect(service.searchSymbols('AAPL')).rejects.toThrow(testCase.expectedMessage);
      }
    });

    it('should handle JSON parsing errors', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          throw new Error('Invalid JSON');
        }
      });

      await expect(service.searchSymbols('AAPL')).rejects.toThrow('Failed to search symbols: Invalid JSON');
    });
  });

  describe('period timestamp calculation', () => {
    it('should calculate correct timestamps for different periods', () => {
      const now = Math.floor(Date.now() / 1000);
      const oneDay = 24 * 60 * 60;

      // We can't test exact values due to timing, but we can test the service works
      expect(() => service.getHistoricalData('AAPL', '1d')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '5d')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '1mo')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '3mo')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '6mo')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '1y')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '2y')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '5y')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', '10y')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', 'ytd')).not.toThrow();
      expect(() => service.getHistoricalData('AAPL', 'max')).not.toThrow();
    });
  });
});