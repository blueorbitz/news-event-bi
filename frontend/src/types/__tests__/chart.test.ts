// Basic type validation tests for chart types

import type { 
  DataProvider, 
  SearchResult, 
  CandlestickData, 
  ChartConfig, 
  AppState,
  AppError
} from '../chart';

import { 
  DataProviderEnum, 
  AssetType, 
  ChartTimeframe, 
  ErrorType, 
  ApiErrorCode,
  LoadingState 
} from '../chart';

// Test type definitions compile correctly
describe('Chart Types', () => {
  it('should define DataProvider type correctly', () => {
    const provider: DataProvider = 'yahoo';
    expect(['yahoo', 'coingecko']).toContain(provider);
  });

  it('should define SearchResult interface correctly', () => {
    const searchResult: SearchResult = {
      id: 'AAPL',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO,
      exchange: 'NASDAQ',
      currency: 'USD'
    };
    
    expect(searchResult.id).toBe('AAPL');
    expect(searchResult.type).toBe(AssetType.STOCK);
    expect(searchResult.provider).toBe(DataProviderEnum.YAHOO);
  });

  it('should define CandlestickData interface correctly', () => {
    const candlestick: CandlestickData = {
      timestamp: 1640995200000,
      open: 100.0,
      high: 105.0,
      low: 99.0,
      close: 103.0,
      volume: 1000000
    };
    
    expect(candlestick.timestamp).toBe(1640995200000);
    expect(candlestick.close).toBe(103.0);
  });

  it('should define ChartConfig interface correctly', () => {
    const config: ChartConfig = {
      timeframe: ChartTimeframe.ONE_DAY,
      showVolume: true,
      showGrid: true,
      theme: 'dark',
      height: 400,
      width: 800
    };
    
    expect(config.theme).toBe('dark');
    expect(config.showVolume).toBe(true);
    expect(config.timeframe).toBe(ChartTimeframe.ONE_DAY);
  });

  it('should define AppState interface correctly', () => {
    const appState: AppState = {
      selectedProvider: DataProviderEnum.YAHOO,
      selectedSymbol: null,
      chartData: [],
      isLoading: false,
      error: null,
      chartConfig: {
        timeframe: ChartTimeframe.ONE_DAY,
        showVolume: true,
        showGrid: true,
        theme: 'dark'
      }
    };
    
    expect(appState.selectedProvider).toBe(DataProviderEnum.YAHOO);
    expect(appState.isLoading).toBe(false);
  });

  it('should define enums correctly', () => {
    expect(DataProviderEnum.YAHOO).toBe('yahoo');
    expect(DataProviderEnum.COINGECKO).toBe('coingecko');
    
    expect(AssetType.STOCK).toBe('stock');
    expect(AssetType.CRYPTO).toBe('crypto');
    
    expect(ChartTimeframe.ONE_DAY).toBe('1d');
    expect(ChartTimeframe.ONE_WEEK).toBe('1w');
    expect(ChartTimeframe.ONE_MONTH).toBe('1m');
    
    expect(ErrorType.NETWORK).toBe('network');
    expect(ErrorType.VALIDATION).toBe('validation');
    expect(ErrorType.API_LIMIT).toBe('api_limit');
    
    expect(ApiErrorCode.UNAUTHORIZED).toBe('UNAUTHORIZED');
    expect(ApiErrorCode.RATE_LIMITED).toBe('RATE_LIMITED');
    
    expect(LoadingState.IDLE).toBe('idle');
    expect(LoadingState.LOADING).toBe('loading');
  });

  it('should define AppError interface correctly', () => {
    const appError: AppError = {
      type: ErrorType.NETWORK,
      message: 'Network connection failed',
      details: 'Unable to reach Yahoo Finance API',
      timestamp: Date.now(),
      retryable: true
    };
    
    expect(appError.type).toBe(ErrorType.NETWORK);
    expect(appError.retryable).toBe(true);
    expect(typeof appError.timestamp).toBe('number');
  });
});