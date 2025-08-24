import { useState, useCallback, useEffect } from 'react';
import type { 
  DataProvider, 
  SearchResult, 
  CandlestickData, 
  ChartConfig, 
  AppState
} from '../types';
import { DataProviderEnum, ChartTimeframe } from '../types';
import { yahooFinanceService } from '../services/yahooFinanceService';

// Mock data generator for testing
const generateMockData = (): CandlestickData[] => {
  const data: CandlestickData[] = [];
  const basePrice = 150;
  const now = Date.now();
  const oneDay = 24 * 60 * 60 * 1000;
  
  for (let i = 30; i >= 0; i--) {
    const timestamp = now - (i * oneDay);
    const open = basePrice + (Math.random() - 0.5) * 20;
    const close = open + (Math.random() - 0.5) * 10;
    const high = Math.max(open, close) + Math.random() * 5;
    const low = Math.min(open, close) - Math.random() * 5;
    const volume = Math.floor(Math.random() * 1000000) + 500000;
    
    data.push({
      timestamp,
      open,
      high,
      low,
      close,
      volume
    });
  }
  
  return data;
};

/**
 * Custom hook for managing dashboard state and provider selection
 */
export const useDashboard = () => {
  const [selectedProvider, setSelectedProvider] = useState<DataProvider>(DataProviderEnum.YAHOO);
  const [selectedSymbol, setSelectedSymbol] = useState<SearchResult | null>(null);
  const [chartData, setChartData] = useState<CandlestickData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chartConfig, setChartConfig] = useState<ChartConfig>({
    timeframe: ChartTimeframe.ONE_DAY,
    showVolume: true,
    showGrid: true,
    theme: 'dark'
  });

  // Handle provider change
  const handleProviderChange = useCallback((provider: DataProvider) => {
    setSelectedProvider(provider);
    // Clear current selection when switching providers
    setSelectedSymbol(null);
    setChartData([]);
    setError(null);
  }, []);

  // Handle symbol selection and fetch chart data
  const handleSymbolSelect = useCallback(async (symbol: SearchResult) => {
    if (process.env.NODE_ENV === 'development') {
      console.log('handleSymbolSelect called with:', symbol);
    }
    
    setSelectedSymbol(symbol);
    setIsLoading(true);
    setError(null);

    try {
      let data: CandlestickData[] = [];
      
      if (symbol.provider === DataProviderEnum.YAHOO) {
        if (process.env.NODE_ENV === 'development') {
          console.log('Fetching data for symbol:', symbol.symbol, 'timeframe:', chartConfig.timeframe);
        }
        
        try {
          data = await yahooFinanceService.getHistoricalData(symbol.symbol, chartConfig.timeframe);
        } catch (apiError) {
          // If API fails, use mock data for development (but not in tests)
          if (process.env.NODE_ENV === 'development' && !process.env.VITEST) {
            console.warn('API failed, using mock data:', apiError);
            data = generateMockData();
          } else {
            throw apiError;
          }
        }
        
        if (process.env.NODE_ENV === 'development') {
          console.log('Received data:', data.length, 'points');
        }
      }
      // Coingecko implementation will be added later
      
      setChartData(data);
    } catch (err) {
      if (process.env.NODE_ENV === 'development') {
        console.error('Error fetching chart data:', err);
      }
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch chart data';
      setError(errorMessage);
      setChartData([]);
    } finally {
      setIsLoading(false);
    }
  }, [chartConfig.timeframe]);

  // Handle chart config changes
  const handleChartConfigChange = useCallback((newConfig: Partial<ChartConfig>) => {
    setChartConfig(prev => ({ ...prev, ...newConfig }));
  }, []);

  // Refetch data when timeframe changes
  useEffect(() => {
    if (selectedSymbol) {
      handleSymbolSelect(selectedSymbol);
    }
  }, [chartConfig.timeframe]); // Only depend on timeframe to avoid infinite loop

  // Clear error when provider changes (but not when symbol changes, as symbol selection might cause errors)
  useEffect(() => {
    setError(null);
  }, [selectedProvider]);

  const appState: AppState = {
    selectedProvider,
    selectedSymbol,
    chartData,
    isLoading,
    error,
    chartConfig
  };

  return {
    // State
    ...appState,
    
    // Actions
    handleProviderChange,
    handleSymbolSelect,
    handleChartConfigChange,
    
    // Utilities
    clearError: () => setError(null),
    clearData: () => {
      setSelectedSymbol(null);
      setChartData([]);
      setError(null);
    }
  };
};

export type DashboardHook = ReturnType<typeof useDashboard>;