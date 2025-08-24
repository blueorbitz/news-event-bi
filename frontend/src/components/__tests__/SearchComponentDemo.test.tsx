import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import SearchComponentDemo from '../SearchComponentDemo';

// Mock the services
vi.mock('../../services/yahooFinanceService', () => ({
  yahooFinanceService: {
    getHistoricalData: vi.fn(),
  },
}));

// Mock the CandlestickChart component
vi.mock('../CandlestickChart', () => ({
  default: ({ data, loading, error, onRetry }: any) => (
    <div data-testid="candlestick-chart">
      {loading && <div>Chart Loading...</div>}
      {error && (
        <div>
          <div>Chart Error: {error}</div>
          {onRetry && <button onClick={onRetry}>Retry Chart</button>}
        </div>
      )}
      {data.length > 0 && <div>Chart with {data.length} data points</div>}
      {!loading && !error && data.length === 0 && <div>No chart data</div>}
    </div>
  ),
}));

// Mock the SearchComponent
vi.mock('../SearchComponent', () => ({
  default: ({ onSymbolSelect }: any) => (
    <div data-testid="search-component">
      <button
        onClick={() =>
          onSymbolSelect({
            id: 'AAPL',
            symbol: 'AAPL',
            name: 'Apple Inc.',
            type: 'stock',
            provider: 'yahoo',
            exchange: 'NASDAQ',
            currency: 'USD',
          })
        }
      >
        Select AAPL
      </button>
    </div>
  ),
}));

// Mock the DataProviderSelector
vi.mock('../DataProviderSelector', () => ({
  default: ({ selectedProvider, onProviderChange }: any) => (
    <div data-testid="provider-selector">
      <button onClick={() => onProviderChange('yahoo')}>Yahoo Finance</button>
      <button onClick={() => onProviderChange('coingecko')}>Coingecko</button>
      <div>Selected: {selectedProvider}</div>
    </div>
  ),
}));

describe('SearchComponentDemo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render the demo page with all components', () => {
    render(<SearchComponentDemo />);

    expect(screen.getByText('Search Component Demo')).toBeInTheDocument();
    expect(screen.getByTestId('provider-selector')).toBeInTheDocument();
    expect(screen.getByTestId('search-component')).toBeInTheDocument();
  });

  it('should show selected symbol information when a symbol is selected', async () => {
    const { yahooFinanceService } = await import('../../services/yahooFinanceService');
    (yahooFinanceService.getHistoricalData as any).mockResolvedValue([
      {
        timestamp: 1640995200000,
        open: 100,
        high: 110,
        low: 95,
        close: 105,
        volume: 1000000,
      },
    ]);

    render(<SearchComponentDemo />);

    // Select a symbol
    fireEvent.click(screen.getByText('Select AAPL'));

    // Should show symbol information
    await waitFor(() => {
      expect(screen.getByText('Selected Symbol')).toBeInTheDocument();
      expect(screen.getByText('AAPL')).toBeInTheDocument();
      expect(screen.getByText('Apple Inc.')).toBeInTheDocument();
    });
  });

  it('should load and display chart when Yahoo Finance symbol is selected', async () => {
    const { yahooFinanceService } = await import('../../services/yahooFinanceService');
    const mockData = [
      {
        timestamp: 1640995200000,
        open: 100,
        high: 110,
        low: 95,
        close: 105,
        volume: 1000000,
      },
    ];
    (yahooFinanceService.getHistoricalData as any).mockResolvedValue(mockData);

    render(<SearchComponentDemo />);

    // Select a symbol
    fireEvent.click(screen.getByText('Select AAPL'));

    // Should show loading state first
    await waitFor(() => {
      expect(screen.getByText('Chart Loading...')).toBeInTheDocument();
    });

    // Should show chart with data
    await waitFor(() => {
      expect(screen.getByText('Chart with 1 data points')).toBeInTheDocument();
    });

    // Should call the service with correct parameters
    expect(yahooFinanceService.getHistoricalData).toHaveBeenCalledWith('AAPL', '1y');
  });

  it('should show coming soon message for Coingecko provider', async () => {
    render(<SearchComponentDemo />);

    // Switch to Coingecko
    fireEvent.click(screen.getByText('Coingecko'));

    // Select a symbol (this would be a crypto symbol in real usage)
    fireEvent.click(screen.getByText('Select AAPL'));

    // Should show coming soon message instead of chart
    await waitFor(() => {
      expect(screen.getByText('Chart Coming Soon')).toBeInTheDocument();
      expect(screen.getByText(/Cryptocurrency charts will be available/)).toBeInTheDocument();
    });
  });

  it('should handle chart loading errors gracefully', async () => {
    const { yahooFinanceService } = await import('../../services/yahooFinanceService');
    (yahooFinanceService.getHistoricalData as any).mockRejectedValue(
      new Error('Network error')
    );

    render(<SearchComponentDemo />);

    // Select a symbol
    fireEvent.click(screen.getByText('Select AAPL'));

    // Should show error state
    await waitFor(() => {
      expect(screen.getByText('Chart Error: Network error')).toBeInTheDocument();
      expect(screen.getByText('Retry Chart')).toBeInTheDocument();
    });
  });

  it('should show retry button when chart loading fails', async () => {
    const { yahooFinanceService } = await import('../../services/yahooFinanceService');
    (yahooFinanceService.getHistoricalData as any).mockRejectedValue(
      new Error('Network error')
    );

    render(<SearchComponentDemo />);

    // Select a symbol
    fireEvent.click(screen.getByText('Select AAPL'));

    // Should show error state with retry button
    await waitFor(() => {
      expect(screen.getByText('Chart Error: Network error')).toBeInTheDocument();
      expect(screen.getByText('Retry Chart')).toBeInTheDocument();
    });
  });

  it('should clear chart data when provider changes', async () => {
    const { yahooFinanceService } = await import('../../services/yahooFinanceService');
    (yahooFinanceService.getHistoricalData as any).mockResolvedValue([
      {
        timestamp: 1640995200000,
        open: 100,
        high: 110,
        low: 95,
        close: 105,
        volume: 1000000,
      },
    ]);

    render(<SearchComponentDemo />);

    // Select a symbol with Yahoo Finance
    fireEvent.click(screen.getByText('Select AAPL'));

    // Wait for chart to load
    await waitFor(() => {
      expect(screen.getByText('Chart with 1 data points')).toBeInTheDocument();
    });

    // Switch to Coingecko
    fireEvent.click(screen.getByText('Coingecko'));

    // Chart should be cleared and symbol should be cleared
    await waitFor(() => {
      expect(screen.queryByText('Selected Symbol')).not.toBeInTheDocument();
      expect(screen.queryByTestId('candlestick-chart')).not.toBeInTheDocument();
    });
  });

  it('should display features list', () => {
    render(<SearchComponentDemo />);

    expect(screen.getByText('Features Demonstrated')).toBeInTheDocument();
    expect(screen.getByText(/Debounced search/)).toBeInTheDocument();
    expect(screen.getByText(/Real-time search suggestions/)).toBeInTheDocument();
    expect(screen.getByText(/Dark theme styling/)).toBeInTheDocument();
  });
});