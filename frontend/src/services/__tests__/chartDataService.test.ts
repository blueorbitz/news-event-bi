import { describe, it, expect, beforeEach } from 'vitest';
import { ChartDataService } from '../chartDataService';
import type { YahooApiResponse, CoingeckoApiResponse, CandlestickData } from '../../types';

describe('ChartDataService', () => {
  let service: ChartDataService;

  beforeEach(() => {
    service = new ChartDataService();
  });

  describe('transformToChartFormat', () => {
    it('should transform Yahoo Finance data correctly', () => {
      const mockYahooData: YahooApiResponse = {
        chart: {
          result: [{
            timestamp: [1640995200, 1641081600, 1641168000],
            indicators: {
              quote: [{
                open: [150.0, 152.0, 148.0],
                high: [155.0, 157.0, 153.0],
                low: [149.0, 151.0, 147.0],
                close: [154.0, 156.0, 152.0],
                volume: [1000000, 1200000, 900000]
              }]
            }
          }]
        }
      };

      const result = service.transformToChartFormat(mockYahooData, 'yahoo');

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        timestamp: 1640995200000, // Converted to milliseconds
        open: 150.0,
        high: 155.0,
        low: 149.0,
        close: 154.0,
        volume: 1000000
      });
    });

    it('should transform Coingecko data correctly', () => {
      const mockCoingeckoData: CoingeckoApiResponse = {
        prices: [
          [1640995200000, 47000.5],
          [1641081600000, 48000.0],
          [1641168000000, 46500.0]
        ],
        market_caps: [
          [1640995200000, 890000000000],
          [1641081600000, 910000000000],
          [1641168000000, 880000000000]
        ],
        total_volumes: [
          [1640995200000, 25000000000],
          [1641081600000, 28000000000],
          [1641168000000, 22000000000]
        ]
      };

      const result = service.transformToChartFormat(mockCoingeckoData, 'coingecko');

      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        timestamp: 1640995200000,
        open: 47000.5,
        high: 47000.5,
        low: 47000.5,
        close: 47000.5,
        volume: 25000000000
      });
    });

    it('should throw error for unsupported provider', () => {
      const mockData = {};
      
      expect(() => {
        service.transformToChartFormat(mockData, 'unsupported' as any);
      }).toThrow('Unsupported data provider: unsupported');
    });

    it('should handle invalid Yahoo Finance response structure', () => {
      const invalidData = {
        chart: {
          result: []
        }
      };

      expect(() => {
        service.transformToChartFormat(invalidData, 'yahoo');
      }).toThrow('Invalid Yahoo Finance API response structure');
    });

    it('should handle invalid Coingecko response structure', () => {
      const invalidData = {
        prices: []
      };

      expect(() => {
        service.transformToChartFormat(invalidData, 'coingecko');
      }).toThrow('No price data found in Coingecko response');
    });
  });

  describe('Yahoo Finance data transformation', () => {
    it('should skip null values in Yahoo data', () => {
      const mockYahooData: YahooApiResponse = {
        chart: {
          result: [{
            timestamp: [1640995200, 1641081600, 1641168000],
            indicators: {
              quote: [{
                open: [150.0, null, 148.0],
                high: [155.0, null, 153.0],
                low: [149.0, null, 147.0],
                close: [154.0, null, 152.0],
                volume: [1000000, null, 900000]
              }]
            }
          }]
        }
      };

      const result = service.transformToChartFormat(mockYahooData, 'yahoo');

      expect(result).toHaveLength(2); // Should skip the null entry
      expect(result[0].timestamp).toBe(1640995200000);
      expect(result[1].timestamp).toBe(1641168000000);
    });

    it('should handle missing volume data', () => {
      const mockYahooData: YahooApiResponse = {
        chart: {
          result: [{
            timestamp: [1640995200],
            indicators: {
              quote: [{
                open: [150.0],
                high: [155.0],
                low: [149.0],
                close: [154.0],
                volume: undefined as any
              }]
            }
          }]
        }
      };

      const result = service.transformToChartFormat(mockYahooData, 'yahoo');

      expect(result).toHaveLength(1);
      expect(result[0].volume).toBe(0);
    });

    it('should validate OHLC relationships', () => {
      const mockYahooData: YahooApiResponse = {
        chart: {
          result: [{
            timestamp: [1640995200, 1641081600],
            indicators: {
              quote: [{
                open: [150.0, 150.0],
                high: [140.0, 155.0], // Invalid: high < open
                low: [149.0, 149.0],
                close: [154.0, 154.0],
                volume: [1000000, 1000000]
              }]
            }
          }]
        }
      };

      const result = service.transformToChartFormat(mockYahooData, 'yahoo');

      expect(result).toHaveLength(1); // Should skip invalid OHLC entry
      expect(result[0].timestamp).toBe(1641081600000);
    });

    it('should throw error for mismatched array lengths', () => {
      const mockYahooData: YahooApiResponse = {
        chart: {
          result: [{
            timestamp: [1640995200, 1641081600],
            indicators: {
              quote: [{
                open: [150.0], // Different length
                high: [155.0, 157.0],
                low: [149.0, 151.0],
                close: [154.0, 156.0],
                volume: [1000000, 1200000]
              }]
            }
          }]
        }
      };

      expect(() => {
        service.transformToChartFormat(mockYahooData, 'yahoo');
      }).toThrow('Mismatched array lengths in Yahoo Finance response');
    });
  });

  describe('Coingecko data transformation', () => {
    it('should handle missing volume data in Coingecko response', () => {
      const mockCoingeckoData: CoingeckoApiResponse = {
        prices: [
          [1640995200000, 47000.5]
        ],
        market_caps: [
          [1640995200000, 890000000000]
        ],
        total_volumes: undefined as any
      };

      const result = service.transformToChartFormat(mockCoingeckoData, 'coingecko');

      expect(result).toHaveLength(1);
      expect(result[0].volume).toBe(0);
    });

    it('should skip invalid price entries', () => {
      const mockCoingeckoData: CoingeckoApiResponse = {
        prices: [
          [1640995200000, 47000.5],
          [null as any, 48000.0], // Invalid timestamp
          [1641168000000, null as any], // Invalid price
          [1641254400000, 46500.0]
        ],
        market_caps: [],
        total_volumes: []
      };

      const result = service.transformToChartFormat(mockCoingeckoData, 'coingecko');

      expect(result).toHaveLength(2); // Should skip invalid entries
      expect(result[0].timestamp).toBe(1640995200000);
      expect(result[1].timestamp).toBe(1641254400000);
    });
  });

  describe('validateChartData', () => {
    it('should validate correct chart data', () => {
      const validData: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        }
      ];

      expect(service.validateChartData(validData)).toBe(true);
    });

    it('should reject empty array', () => {
      expect(service.validateChartData([])).toBe(false);
    });

    it('should reject invalid OHLC relationships', () => {
      const invalidData: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 140.0, // Invalid: high < open
          low: 149.0,
          close: 154.0,
          volume: 1000000
        }
      ];

      expect(service.validateChartData(invalidData)).toBe(false);
    });

    it('should reject negative prices', () => {
      const invalidData: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: -150.0, // Invalid: negative price
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        }
      ];

      expect(service.validateChartData(invalidData)).toBe(false);
    });

    it('should reject invalid timestamps', () => {
      const invalidData: CandlestickData[] = [
        {
          timestamp: -1, // Invalid timestamp
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        }
      ];

      expect(service.validateChartData(invalidData)).toBe(false);
    });

    it('should reject negative volume', () => {
      const invalidData: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: -1000000 // Invalid: negative volume
        }
      ];

      expect(service.validateChartData(invalidData)).toBe(false);
    });
  });

  describe('normalizeData', () => {
    it('should remove duplicate timestamps', () => {
      const dataWithDuplicates: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        },
        {
          timestamp: 1640995200000, // Duplicate timestamp
          open: 151.0,
          high: 156.0,
          low: 150.0,
          close: 155.0,
          volume: 1100000
        },
        {
          timestamp: 1641081600000,
          open: 152.0,
          high: 157.0,
          low: 151.0,
          close: 156.0,
          volume: 1200000
        }
      ];

      const result = service.normalizeData(dataWithDuplicates);

      expect(result).toHaveLength(2);
      // Should keep the last occurrence of duplicate timestamp
      expect(result[0].open).toBe(151.0);
    });

    it('should sort data by timestamp', () => {
      const unsortedData: CandlestickData[] = [
        {
          timestamp: 1641081600000,
          open: 152.0,
          high: 157.0,
          low: 151.0,
          close: 156.0,
          volume: 1200000
        },
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        }
      ];

      const result = service.normalizeData(unsortedData);

      expect(result[0].timestamp).toBe(1640995200000);
      expect(result[1].timestamp).toBe(1641081600000);
    });

    it('should remove extreme outliers', () => {
      const dataWithOutliers: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        },
        {
          timestamp: 1641081600000,
          open: 1600.0, // >10x outlier
          high: 1650.0,
          low: 1590.0,
          close: 1640.0,
          volume: 1200000
        },
        {
          timestamp: 1641168000000,
          open: 152.0,
          high: 157.0,
          low: 151.0,
          close: 156.0,
          volume: 900000
        }
      ];

      const result = service.normalizeData(dataWithOutliers);

      expect(result).toHaveLength(2); // Should remove the outlier
      expect(result.find(d => d.timestamp === 1641081600000)).toBeUndefined();
    });

    it('should handle empty array', () => {
      const result = service.normalizeData([]);
      expect(result).toEqual([]);
    });

    it('should handle array with less than 3 items (no outlier removal)', () => {
      const smallData: CandlestickData[] = [
        {
          timestamp: 1640995200000,
          open: 150.0,
          high: 155.0,
          low: 149.0,
          close: 154.0,
          volume: 1000000
        },
        {
          timestamp: 1641081600000,
          open: 1500.0, // Would be outlier but array too small
          high: 1550.0,
          low: 1490.0,
          close: 1540.0,
          volume: 1200000
        }
      ];

      const result = service.normalizeData(smallData);

      expect(result).toHaveLength(2); // Should keep all items
    });
  });

  describe('error handling', () => {
    it('should create proper AppError for validation errors', () => {
      try {
        service.transformToChartFormat({}, 'invalid' as any);
      } catch (error: any) {
        expect(error.name).toBe('AppError');
        expect(error.type).toBe('validation');
        expect(error.retryable).toBe(false);
        expect(error.timestamp).toBeTypeOf('number');
      }
    });

    it('should create proper AppError for data parsing errors', () => {
      const invalidYahooData = {
        chart: {
          result: [{
            timestamp: [],
            indicators: {
              quote: [{
                open: [],
                high: [],
                low: [],
                close: []
              }]
            }
          }]
        }
      };

      try {
        service.transformToChartFormat(invalidYahooData, 'yahoo');
      } catch (error: any) {
        expect(error.name).toBe('AppError');
        expect(error.type).toBe('data_parsing');
        expect(error.retryable).toBe(false);
      }
    });
  });
});