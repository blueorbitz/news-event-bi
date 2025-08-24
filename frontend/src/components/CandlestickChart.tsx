import React, { useEffect, useRef, useState } from 'react';
import { createChart } from 'lightweight-charts';
import type { IChartApi, CandlestickData as LightweightCandlestickData, UTCTimestamp } from 'lightweight-charts';
import type { CandlestickData, ChartConfig } from '../types/chart';
import { ChartTimeframe } from '../types/chart';
import './CandlestickChart.css';

interface CandlestickChartProps {
  data: CandlestickData[];
  config?: Partial<ChartConfig>;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  className?: string;
}

export const CandlestickChart: React.FC<CandlestickChartProps> = ({
  data,
  config = {},
  loading = false,
  error = null,
  onRetry,
  className = ''
}) => {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candlestickSeriesRef = useRef<any>(null);
  const volumeSeriesRef = useRef<any>(null);
  const [isChartReady, setIsChartReady] = useState(false);

  // Default chart configuration with dark theme
  const defaultConfig: ChartConfig = {
    timeframe: ChartTimeframe.ONE_DAY,
    showVolume: true,
    showGrid: true,
    theme: 'dark',
    height: 400,
    width: undefined,
    ...config
  };

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current || loading || error) {
      return;
    }

    try {
      // Create chart with dark theme configuration
      const chart = createChart(chartContainerRef.current, {
      width: defaultConfig.width || chartContainerRef.current.clientWidth,
      height: defaultConfig.height || 400,
      layout: {
        background: {
          color: '#0a0a0a', // --color-bg-primary
        },
        textColor: '#ffffff', // --color-text-primary
        fontSize: 12,
        fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      },
      grid: {
        vertLines: {
          color: defaultConfig.showGrid ? '#2a2a2a' : 'transparent', // --color-chart-grid
          style: 0, // Solid line
          visible: defaultConfig.showGrid,
        },
        horzLines: {
          color: defaultConfig.showGrid ? '#2a2a2a' : 'transparent', // --color-chart-grid
          style: 0, // Solid line
          visible: defaultConfig.showGrid,
        },
      },
      crosshair: {
        mode: 1, // Normal crosshair
        vertLine: {
          color: '#4a4a4a', // --color-chart-axis
          width: 1,
          style: 3, // Dashed line
          visible: true,
          labelVisible: true,
        },
        horzLine: {
          color: '#4a4a4a', // --color-chart-axis
          width: 1,
          style: 3, // Dashed line
          visible: true,
          labelVisible: true,
        },
      },
      rightPriceScale: {
        borderColor: '#3a3a3a', // --color-border-primary
        textColor: '#b0b0b0', // --color-text-secondary
        entireTextOnly: false,
        visible: true,
        scaleMargins: {
          top: 0.1,
          bottom: defaultConfig.showVolume ? 0.3 : 0.1,
        },
      },
      timeScale: {
        borderColor: '#3a3a3a', // --color-border-primary
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 12,
        barSpacing: 8,
        fixLeftEdge: false,
        lockVisibleTimeRangeOnResize: true,
        rightBarStaysOnScroll: true,
        borderVisible: true,
        visible: true,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: true,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
      kineticScroll: {
        touch: true,
        mouse: false,
      },
    });

    // Create candlestick series with dark theme colors
    const candlestickSeries = (chart as any).addCandlestickSeries({
      upColor: '#00d4aa', // --color-chart-green (success)
      downColor: '#ff4757', // --color-chart-red (danger)
      borderUpColor: '#00d4aa',
      borderDownColor: '#ff4757',
      wickUpColor: '#00d4aa',
      wickDownColor: '#ff4757',
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    });

    // Create volume series if enabled
    let volumeSeries: any = null;
    if (defaultConfig.showVolume) {
      volumeSeries = (chart as any).addHistogramSeries({
        color: '#4a4a4a', // --color-chart-axis (subtle volume bars)
        priceFormat: {
          type: 'volume',
        },
        priceScaleId: 'volume',
        scaleMargins: {
          top: 0.7,
          bottom: 0,
        },
      });
    }

    // Store references
    chartRef.current = chart;
    candlestickSeriesRef.current = candlestickSeries;
    volumeSeriesRef.current = volumeSeries;
    setIsChartReady(true);

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current && chart) {
        chart.applyOptions({
          width: chartContainerRef.current.clientWidth,
        });
      }
    };

    window.addEventListener('resize', handleResize);

      // Cleanup function
      return () => {
        window.removeEventListener('resize', handleResize);
        if (chart) {
          chart.remove();
        }
        chartRef.current = null;
        candlestickSeriesRef.current = null;
        volumeSeriesRef.current = null;
        setIsChartReady(false);
      };
    } catch (err) {
      console.error('Error initializing chart:', err);
      setIsChartReady(false);
    }
  }, [loading, error, defaultConfig.showGrid, defaultConfig.showVolume, defaultConfig.height, defaultConfig.width]);

  // Update chart data
  useEffect(() => {
    if (!isChartReady || !candlestickSeriesRef.current || !data.length) {
      return;
    }

    try {
      // Transform data to lightweight-charts format
      const chartData: LightweightCandlestickData[] = data.map(item => ({
        time: (item.timestamp / 1000) as UTCTimestamp, // Convert to seconds
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }));

      // Sort data by time to ensure proper ordering
      chartData.sort((a, b) => (a.time as number) - (b.time as number));

      // Set candlestick data
      candlestickSeriesRef.current.setData(chartData);

      // Set volume data if volume series exists
      if (volumeSeriesRef.current && defaultConfig.showVolume) {
        const volumeData = data.map(item => ({
          time: (item.timestamp / 1000) as UTCTimestamp,
          value: item.volume,
          color: item.close >= item.open ? '#00d4aa40' : '#ff475740', // Semi-transparent colors
        }));

        volumeData.sort((a, b) => (a.time as number) - (b.time as number));
        volumeSeriesRef.current.setData(volumeData);
      }

      // Fit content to show all data
      if (chartRef.current) {
        chartRef.current.timeScale().fitContent();
      }
    } catch (err) {
      console.error('Error updating chart data:', err);
    }
  }, [data, isChartReady, defaultConfig.showVolume]);

  // Loading state
  if (loading) {
    return (
      <div className={`candlestick-chart ${className}`}>
        <div className="candlestick-chart__container">
          <div className="candlestick-chart__loading">
            <div className="candlestick-chart__skeleton">
              <div className="candlestick-chart__skeleton-header"></div>
              <div className="candlestick-chart__skeleton-body">
                <div className="candlestick-chart__skeleton-bars">
                  {Array.from({ length: 20 }).map((_, i) => (
                    <div key={i} className="candlestick-chart__skeleton-bar" style={{ height: `${Math.random() * 60 + 20}%` }}></div>
                  ))}
                </div>
              </div>
              <div className="candlestick-chart__skeleton-footer"></div>
            </div>
            <div className="candlestick-chart__loading-text">
              Loading chart data...
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className={`candlestick-chart ${className}`}>
        <div className="candlestick-chart__container">
          <div className="candlestick-chart__error">
            <div className="candlestick-chart__error-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="15" y1="9" x2="9" y2="15"></line>
                <line x1="9" y1="9" x2="15" y2="15"></line>
              </svg>
            </div>
            <h3 className="candlestick-chart__error-title">Failed to load chart</h3>
            <p className="candlestick-chart__error-message">{error}</p>
            {onRetry && (
              <button 
                className="candlestick-chart__retry-button"
                onClick={onRetry}
                type="button"
              >
                Try Again
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Empty state
  if (!data.length) {
    return (
      <div className={`candlestick-chart ${className}`}>
        <div className="candlestick-chart__container">
          <div className="candlestick-chart__empty">
            <div className="candlestick-chart__empty-icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18"></path>
                <path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"></path>
              </svg>
            </div>
            <h3 className="candlestick-chart__empty-title">No data available</h3>
            <p className="candlestick-chart__empty-message">
              Select a symbol to view its price chart
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Chart render
  return (
    <div className={`candlestick-chart ${className}`}>
      <div className="candlestick-chart__container">
        <div 
          ref={chartContainerRef} 
          className="candlestick-chart__canvas"
          style={{ height: defaultConfig.height }}
        />
      </div>
    </div>
  );
};

export default CandlestickChart;