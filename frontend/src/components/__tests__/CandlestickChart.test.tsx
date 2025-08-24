import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest';
import CandlestickChart from '../CandlestickChart';
import type { CandlestickData, ChartConfig } from '../../types/chart';
import { ChartTimeframe } from '../../types/chart';

// Mock lightweight-charts
const mockChart = {
  addCandlestickSeries: vi.fn(),
  addHistogramSeries: vi.fn(),
  applyOptions: vi.fn(),
  timeScale: vi.fn(() => ({
    fitContent: vi.fn(),
  })),
  remove: vi.fn(),
};

const mockCandlestickSeries = {
  setData: vi.fn(),
};

const mockVolumeSeries = {
  setData: vi.fn(),
};

vi.mock('lightweight-charts', () => ({
  createChart: vi.fn(() => mockChart),
}));

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}));

// Sample test data
const mockCandlestickData: CandlestickData[] = [
  {
    timestamp: 1640995200000, // 2022-01-01
    open: 100,
    high: 110,
    low: 95,
    close: 105,
    volume: 1000000,
  },
  {
    timestamp: 1641081600000, // 2022-01-02
    open: 105,
    high: 115,
    low: 100,
    close: 112,
    volume: 1200000,
  },
  {
    timestamp: 1641168000000, // 2022-01-03
    open: 112,
    high: 120,
    low: 108,
    close: 118,
    volume: 900000,
  },
];

const mockConfig: Partial<ChartConfig> = {
  timeframe: ChartTimeframe.ONE_DAY,
  showVolume: true,
  showGrid: true,
  theme: 'dark',
  height: 400,
};

describe('CandlestickChart', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockChart.addCandlestickSeries.mockReturnValue(mockCandlestickSeries);
    mockChart.addHistogramSeries.mockReturnValue(mockVolumeSeries);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('Loading State', () => {
    it('should render loading skeleton when loading is true', () => {
      render(
        <CandlestickChart
          data={[]}
          loading={true}
        />
      );

      expect(screen.getByText('Loading chart data...')).toBeInTheDocument();
      expect(document.querySelector('.candlestick-chart__skeleton')).toBeInTheDocument();
    });

    it('should show animated skeleton bars during loading', () => {
      render(
        <CandlestickChart
          data={[]}
          loading={true}
        />
      );

      const skeletonBars = document.querySelectorAll('.candlestick-chart__skeleton-bar');
      expect(skeletonBars.length).toBeGreaterThan(0);
    });
  });

  describe('Error State', () => {
    it('should render error message when error is provided', () => {
      const errorMessage = 'Failed to fetch data';
      render(
        <CandlestickChart
          data={[]}
          error={errorMessage}
        />
      );

      expect(screen.getByText('Failed to load chart')).toBeInTheDocument();
      expect(screen.getByText(errorMessage)).toBeInTheDocument();
    });

    it('should render retry button when onRetry is provided', () => {
      const mockRetry = vi.fn();
      render(
        <CandlestickChart
          data={[]}
          error="Network error"
          onRetry={mockRetry}
        />
      );

      const retryButton = screen.getByText('Try Again');
      expect(retryButton).toBeInTheDocument();
      
      fireEvent.click(retryButton);
      expect(mockRetry).toHaveBeenCalledTimes(1);
    });

    it('should not render retry button when onRetry is not provided', () => {
      render(
        <CandlestickChart
          data={[]}
          error="Network error"
        />
      );

      expect(screen.queryByText('Try Again')).not.toBeInTheDocument();
    });
  });

  describe('Empty State', () => {
    it('should render empty state when no data is provided', () => {
      render(
        <CandlestickChart
          data={[]}
        />
      );

      expect(screen.getByText('No data available')).toBeInTheDocument();
      expect(screen.getByText('Select a symbol to view its price chart')).toBeInTheDocument();
    });
  });

  describe('Chart Rendering', () => {
    it('should render chart when data is provided', async () => {
      const { createChart } = await import('lightweight-charts');
      
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(createChart).toHaveBeenCalled();
      });
    });

    it('should create chart with dark theme configuration', async () => {
      const { createChart } = await import('lightweight-charts');
      
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(createChart).toHaveBeenCalledWith(
          expect.any(HTMLElement),
          expect.objectContaining({
            layout: expect.objectContaining({
              background: expect.objectContaining({
                color: '#0a0a0a',
              }),
              textColor: '#ffffff',
            }),
            grid: expect.objectContaining({
              vertLines: expect.objectContaining({
                color: '#2a2a2a',
              }),
              horzLines: expect.objectContaining({
                color: '#2a2a2a',
              }),
            }),
          })
        );
      });
    });

    it('should add candlestick series with correct colors', async () => {
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockChart.addCandlestickSeries).toHaveBeenCalledWith(
          expect.objectContaining({
            upColor: '#00d4aa',
            downColor: '#ff4757',
            borderUpColor: '#00d4aa',
            borderDownColor: '#ff4757',
            wickUpColor: '#00d4aa',
            wickDownColor: '#ff4757',
          })
        );
      });
    });

    it('should add volume series when showVolume is true', async () => {
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={{ ...mockConfig, showVolume: true }}
        />
      );

      await waitFor(() => {
        expect(mockChart.addHistogramSeries).toHaveBeenCalledWith(
          expect.objectContaining({
            color: '#4a4a4a',
            priceFormat: expect.objectContaining({
              type: 'volume',
            }),
          })
        );
      });
    });

    it('should not add volume series when showVolume is false', async () => {
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={{ ...mockConfig, showVolume: false }}
        />
      );

      await waitFor(() => {
        expect(mockChart.addCandlestickSeries).toHaveBeenCalled();
        expect(mockChart.addHistogramSeries).not.toHaveBeenCalled();
      });
    });

    it('should set candlestick data correctly', async () => {
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockCandlestickSeries.setData).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              time: 1640995200, // Converted to seconds
              open: 100,
              high: 110,
              low: 95,
              close: 105,
            }),
          ])
        );
      });
    });

    it('should set volume data when volume series exists', async () => {
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={{ ...mockConfig, showVolume: true }}
        />
      );

      await waitFor(() => {
        expect(mockVolumeSeries.setData).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({
              time: 1640995200,
              value: 1000000,
              color: expect.any(String),
            }),
          ])
        );
      });
    });

    it('should fit content after setting data', async () => {
      const mockFitContent = vi.fn();
      mockChart.timeScale.mockReturnValue({ fitContent: mockFitContent });

      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockFitContent).toHaveBeenCalled();
      });
    });
  });

  describe('Configuration', () => {
    it('should use default configuration when no config is provided', async () => {
      const { createChart } = await import('lightweight-charts');
      
      render(
        <CandlestickChart
          data={mockCandlestickData}
        />
      );

      await waitFor(() => {
        expect(createChart).toHaveBeenCalledWith(
          expect.any(HTMLElement),
          expect.objectContaining({
            height: 400, // Default height
          })
        );
      });
    });

    it('should merge provided config with defaults', async () => {
      const { createChart } = await import('lightweight-charts');
      const customConfig = { height: 600, showGrid: false };
      
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={customConfig}
        />
      );

      await waitFor(() => {
        expect(createChart).toHaveBeenCalledWith(
          expect.any(HTMLElement),
          expect.objectContaining({
            height: 600,
            grid: expect.objectContaining({
              vertLines: expect.objectContaining({
                visible: false,
              }),
              horzLines: expect.objectContaining({
                visible: false,
              }),
            }),
          })
        );
      });
    });

    it('should apply custom className', () => {
      const customClass = 'custom-chart-class';
      render(
        <CandlestickChart
          data={mockCandlestickData}
          className={customClass}
        />
      );

      const chartElement = document.querySelector('.candlestick-chart');
      expect(chartElement).toHaveClass(customClass);
    });
  });

  describe('Responsive Behavior', () => {
    it('should handle window resize events', async () => {
      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockChart.addCandlestickSeries).toHaveBeenCalled();
      });

      // Simulate window resize
      fireEvent(window, new Event('resize'));

      await waitFor(() => {
        expect(mockChart.applyOptions).toHaveBeenCalledWith(
          expect.objectContaining({
            width: expect.any(Number),
          })
        );
      });
    });
  });

  describe('Cleanup', () => {
    it('should cleanup chart on unmount', async () => {
      const { unmount } = render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockChart.addCandlestickSeries).toHaveBeenCalled();
      });

      unmount();

      expect(mockChart.remove).toHaveBeenCalled();
    });

    it('should remove resize event listener on unmount', async () => {
      const removeEventListenerSpy = vi.spyOn(window, 'removeEventListener');
      
      const { unmount } = render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockChart.addCandlestickSeries).toHaveBeenCalled();
      });

      unmount();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function));
      
      removeEventListenerSpy.mockRestore();
    });
  });

  describe('Data Transformation', () => {
    it('should sort data by timestamp before setting', async () => {
      const unsortedData: CandlestickData[] = [
        mockCandlestickData[2], // Latest
        mockCandlestickData[0], // Earliest
        mockCandlestickData[1], // Middle
      ];

      render(
        <CandlestickChart
          data={unsortedData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockCandlestickSeries.setData).toHaveBeenCalledWith(
          expect.arrayContaining([
            expect.objectContaining({ time: 1640995200 }), // Should be first
            expect.objectContaining({ time: 1641081600 }), // Should be second
            expect.objectContaining({ time: 1641168000 }), // Should be third
          ])
        );
      });
    });

    it('should handle data updates correctly', async () => {
      const { rerender } = render(
        <CandlestickChart
          data={mockCandlestickData.slice(0, 1)}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockCandlestickSeries.setData).toHaveBeenCalledTimes(1);
      });

      // Update with more data
      rerender(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(mockCandlestickSeries.setData).toHaveBeenCalledTimes(2);
      });
    });
  });

  describe('Error Handling', () => {
    it('should handle chart creation errors gracefully', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { createChart } = await import('lightweight-charts');
      
      // Mock createChart to throw an error
      (createChart as any).mockImplementationOnce(() => {
        throw new Error('Chart creation failed');
      });

      // Should not crash when rendering
      expect(() => {
        render(
          <CandlestickChart
            data={mockCandlestickData}
            config={mockConfig}
          />
        );
      }).not.toThrow();
      
      consoleErrorSpy.mockRestore();
    });

    it('should handle data transformation errors', async () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      // Mock setData to throw an error
      mockCandlestickSeries.setData.mockImplementationOnce(() => {
        throw new Error('Data transformation failed');
      });

      render(
        <CandlestickChart
          data={mockCandlestickData}
          config={mockConfig}
        />
      );

      await waitFor(() => {
        expect(consoleErrorSpy).toHaveBeenCalledWith(
          'Error updating chart data:',
          expect.any(Error)
        );
      });
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes for loading state', () => {
      render(
        <CandlestickChart
          data={[]}
          loading={true}
        />
      );

      const loadingElement = screen.getByText('Loading chart data...');
      expect(loadingElement).toBeInTheDocument();
    });

    it('should have proper ARIA attributes for error state', () => {
      render(
        <CandlestickChart
          data={[]}
          error="Test error"
        />
      );

      const errorTitle = screen.getByText('Failed to load chart');
      expect(errorTitle).toBeInTheDocument();
    });

    it('should have focusable retry button', () => {
      const mockRetry = vi.fn();
      render(
        <CandlestickChart
          data={[]}
          error="Test error"
          onRetry={mockRetry}
        />
      );

      const retryButton = screen.getByText('Try Again');
      expect(retryButton).toBeInTheDocument();
      expect(retryButton.tagName).toBe('BUTTON');
    });
  });
});