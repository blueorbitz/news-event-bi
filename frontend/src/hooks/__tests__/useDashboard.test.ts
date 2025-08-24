import { renderHook, act } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import { useDashboard } from '../useDashboard';
import { DataProviderEnum, ChartTimeframe, AssetType } from '../../types';
import * as yahooFinanceService from '../../services/yahooFinanceService';

// Mock the Yahoo Finance service
vi.mock('../../services/yahooFinanceService', () => ({
  yahooFinanceService: {
    searchSymbols: vi.fn(),
    getHistoricalData: vi.fn(),
    validateSymbol: vi.fn()
  }
}));

describe('useDashboard Hook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('initializes with default state', () => {
    const { result } = renderHook(() => useDashboard());

    expect(result.current.selectedProvider).toBe(DataProviderEnum.YAHOO);
    expect(result.current.selectedSymbol).toBeNull();
    expect(result.current.chartData).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.chartConfig).toEqual({
      timeframe: ChartTimeframe.ONE_DAY,
      showVolume: true,
      showGrid: true,
      theme: 'dark'
    });
  });

  it('handles provider change', () => {
    const { result } = renderHook(() => useDashboard());

    act(() => {
      result.current.handleProviderChange(DataProviderEnum.COINGECKO);
    });

    expect(result.current.selectedProvider).toBe(DataProviderEnum.COINGECKO);
    expect(result.current.selectedSymbol).toBeNull();
    expect(result.current.chartData).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('handles symbol selection and fetches data for Yahoo Finance', async () => {
    const mockSymbol = {
      id: 'AAPL',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO,
      exchange: 'NASDAQ'
    };

    const mockChartData = [
      {
        timestamp: Date.now(),
        open: 150,
        high: 155,
        low: 148,
        close: 152,
        volume: 1000000
      }
    ];

    vi.mocked(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .mockResolvedValue(mockChartData);

    const { result } = renderHook(() => useDashboard());

    await act(async () => {
      await result.current.handleSymbolSelect(mockSymbol);
    });

    expect(result.current.selectedSymbol).toEqual(mockSymbol);
    expect(result.current.chartData).toEqual(mockChartData);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
    expect(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .toHaveBeenCalledWith('AAPL', ChartTimeframe.ONE_DAY);
  });

  it('handles API errors during symbol selection', async () => {
    const mockSymbol = {
      id: 'INVALID',
      symbol: 'INVALID',
      name: 'Invalid Symbol',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO
    };

    const mockError = new Error('Symbol not found');
    vi.mocked(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .mockRejectedValue(mockError);

    const { result } = renderHook(() => useDashboard());

    await act(async () => {
      await result.current.handleSymbolSelect(mockSymbol);
    });

    expect(result.current.selectedSymbol).toEqual(mockSymbol);
    expect(result.current.chartData).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBe('Symbol not found');
  });

  it('handles chart config changes', () => {
    const { result } = renderHook(() => useDashboard());

    act(() => {
      result.current.handleChartConfigChange({
        timeframe: ChartTimeframe.ONE_WEEK,
        showVolume: false
      });
    });

    expect(result.current.chartConfig).toEqual({
      timeframe: ChartTimeframe.ONE_WEEK,
      showVolume: false,
      showGrid: true,
      theme: 'dark'
    });
  });

  it('refetches data when timeframe changes', async () => {
    const mockSymbol = {
      id: 'AAPL',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO
    };

    const mockChartData = [
      {
        timestamp: Date.now(),
        open: 150,
        high: 155,
        low: 148,
        close: 152,
        volume: 1000000
      }
    ];

    vi.mocked(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .mockResolvedValue(mockChartData);

    const { result } = renderHook(() => useDashboard());

    // First select a symbol
    await act(async () => {
      await result.current.handleSymbolSelect(mockSymbol);
    });

    // Clear the mock to track new calls
    vi.clearAllMocks();
    vi.mocked(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .mockResolvedValue(mockChartData);

    // Change timeframe
    await act(async () => {
      result.current.handleChartConfigChange({
        timeframe: ChartTimeframe.ONE_WEEK
      });
    });

    // Should refetch data with new timeframe
    expect(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .toHaveBeenCalledWith('AAPL', ChartTimeframe.ONE_WEEK);
  });

  it('clears error when clearError is called', () => {
    const { result } = renderHook(() => useDashboard());

    // Set an error first
    act(() => {
      result.current.handleSymbolSelect({
        id: 'test',
        symbol: 'test',
        name: 'test',
        type: AssetType.STOCK,
        provider: DataProviderEnum.YAHOO
      });
    });

    // Clear the error
    act(() => {
      result.current.clearError();
    });

    expect(result.current.error).toBeNull();
  });

  it('clears all data when clearData is called', () => {
    const { result } = renderHook(() => useDashboard());

    // Set some data first
    act(() => {
      result.current.handleProviderChange(DataProviderEnum.COINGECKO);
    });

    // Clear all data
    act(() => {
      result.current.clearData();
    });

    expect(result.current.selectedSymbol).toBeNull();
    expect(result.current.chartData).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('sets loading state during symbol selection', async () => {
    const mockSymbol = {
      id: 'AAPL',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO
    };

    // Mock a delayed response
    let resolvePromise: (value: any) => void;
    const delayedPromise = new Promise((resolve) => {
      resolvePromise = resolve;
    });

    vi.mocked(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .mockReturnValue(delayedPromise as any);

    const { result } = renderHook(() => useDashboard());

    // Start symbol selection
    act(() => {
      result.current.handleSymbolSelect(mockSymbol);
    });

    // Should be loading
    expect(result.current.isLoading).toBe(true);

    // Resolve the promise
    await act(async () => {
      resolvePromise!([]);
    });

    // Should no longer be loading
    expect(result.current.isLoading).toBe(false);
  });

  it('does not fetch data for Coingecko provider', async () => {
    const mockSymbol = {
      id: 'bitcoin',
      symbol: 'BTC',
      name: 'Bitcoin',
      type: AssetType.CRYPTO,
      provider: DataProviderEnum.COINGECKO
    };

    const { result } = renderHook(() => useDashboard());

    await act(async () => {
      await result.current.handleSymbolSelect(mockSymbol);
    });

    expect(result.current.selectedSymbol).toEqual(mockSymbol);
    expect(result.current.chartData).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    expect(yahooFinanceService.yahooFinanceService.getHistoricalData)
      .not.toHaveBeenCalled();
  });
});