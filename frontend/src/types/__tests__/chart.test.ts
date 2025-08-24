// Basic type validation tests for chart types

import type { 
  DataProvider, 
  SearchResult, 
  CandlestickData, 
  ChartConfig, 
  AppState 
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
      type: 'stock',
      provider: 'yahoo'
    };
    
    expect(searchResult.id).toBe('AAPL');
    expect(searchResult.type).toBe('stock');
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
      timeframe: '1d',
      showVolume: true,
      showGrid: true,
      theme: 'dark'
    };
    
    expect(config.theme).toBe('dark');
    expect(config.showVolume).toBe(true);
  });

  it('should define AppState interface correctly', () => {
    const appState: AppState = {
      selectedProvider: 'yahoo',
      selectedSymbol: null,
      chartData: [],
      isLoading: false,
      error: null,
      chartConfig: {
        timeframe: '1d',
        showVolume: true,
        showGrid: true,
        theme: 'dark'
      }
    };
    
    expect(appState.selectedProvider).toBe('yahoo');
    expect(appState.isLoading).toBe(false);
  });
});