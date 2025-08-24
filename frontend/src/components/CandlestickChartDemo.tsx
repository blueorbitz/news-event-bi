import React, { useState, useEffect } from 'react';
import CandlestickChart from './CandlestickChart';
import type { CandlestickData, ChartConfig } from '../types/chart';
import { ChartTimeframe } from '../types/chart';
import './CandlestickChartDemo.css';

// Generate sample data for demonstration
const generateSampleData = (days: number = 30): CandlestickData[] => {
  const data: CandlestickData[] = [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  let currentPrice = 100 + Math.random() * 50; // Start between $100-150
  
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Generate realistic price movement
    const volatility = 0.02; // 2% daily volatility
    const trend = (Math.random() - 0.5) * 0.01; // Small trend component
    const change = (Math.random() - 0.5) * volatility + trend;
    
    const open = currentPrice;
    const close = open * (1 + change);
    const high = Math.max(open, close) * (1 + Math.random() * 0.01);
    const low = Math.min(open, close) * (1 - Math.random() * 0.01);
    const volume = Math.floor(Math.random() * 2000000) + 500000; // 500K - 2.5M volume
    
    data.push({
      timestamp: date.getTime(),
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume,
    });
    
    currentPrice = close;
  }
  
  return data;
};

const CandlestickChartDemo: React.FC = () => {
  const [data, setData] = useState<CandlestickData[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [config, setConfig] = useState<Partial<ChartConfig>>({
    timeframe: ChartTimeframe.ONE_DAY,
    showVolume: true,
    showGrid: true,
    theme: 'dark',
    height: 400,
  });

  // Load sample data
  const loadSampleData = () => {
    setLoading(true);
    setError(null);
    
    // Simulate API delay
    setTimeout(() => {
      try {
        const sampleData = generateSampleData(60); // 60 days of data
        setData(sampleData);
        setLoading(false);
      } catch (err) {
        setError('Failed to generate sample data');
        setLoading(false);
      }
    }, 1000);
  };

  // Simulate error
  const simulateError = () => {
    setLoading(false);
    setData([]);
    setError('Network connection failed. Please check your internet connection and try again.');
  };

  // Clear data
  const clearData = () => {
    setData([]);
    setError(null);
    setLoading(false);
  };

  // Load data on mount
  useEffect(() => {
    loadSampleData();
  }, []);

  return (
    <div className="candlestick-chart-demo">
      <div className="candlestick-chart-demo__header">
        <h2 className="candlestick-chart-demo__title">
          CandlestickChart Component Demo
        </h2>
        <p className="candlestick-chart-demo__description">
          Interactive demonstration of the CandlestickChart component with dark theme, 
          volume indicators, and professional styling.
        </p>
      </div>

      <div className="candlestick-chart-demo__controls">
        <div className="candlestick-chart-demo__control-group">
          <h3>Chart Actions</h3>
          <div className="candlestick-chart-demo__buttons">
            <button 
              className="candlestick-chart-demo__button candlestick-chart-demo__button--primary"
              onClick={loadSampleData}
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load Sample Data'}
            </button>
            <button 
              className="candlestick-chart-demo__button candlestick-chart-demo__button--danger"
              onClick={simulateError}
            >
              Simulate Error
            </button>
            <button 
              className="candlestick-chart-demo__button candlestick-chart-demo__button--secondary"
              onClick={clearData}
            >
              Clear Data
            </button>
          </div>
        </div>

        <div className="candlestick-chart-demo__control-group">
          <h3>Chart Configuration</h3>
          <div className="candlestick-chart-demo__config">
            <label className="candlestick-chart-demo__checkbox">
              <input
                type="checkbox"
                checked={config.showVolume}
                onChange={(e) => setConfig(prev => ({ ...prev, showVolume: e.target.checked }))}
              />
              <span>Show Volume</span>
            </label>
            <label className="candlestick-chart-demo__checkbox">
              <input
                type="checkbox"
                checked={config.showGrid}
                onChange={(e) => setConfig(prev => ({ ...prev, showGrid: e.target.checked }))}
              />
              <span>Show Grid</span>
            </label>
            <label className="candlestick-chart-demo__select-label">
              <span>Height:</span>
              <select
                value={config.height}
                onChange={(e) => setConfig(prev => ({ ...prev, height: Number(e.target.value) }))}
                className="candlestick-chart-demo__select"
              >
                <option value={300}>300px</option>
                <option value={400}>400px</option>
                <option value={500}>500px</option>
                <option value={600}>600px</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="candlestick-chart-demo__chart-container">
        <CandlestickChart
          data={data}
          config={config}
          loading={loading}
          error={error}
          onRetry={loadSampleData}
          className="candlestick-chart-demo__chart"
        />
      </div>

      <div className="candlestick-chart-demo__info">
        <div className="candlestick-chart-demo__info-section">
          <h3>Features Demonstrated</h3>
          <ul>
            <li>Dark theme with professional color scheme</li>
            <li>Interactive candlestick chart with OHLC data</li>
            <li>Volume indicators with semi-transparent bars</li>
            <li>Zoom, pan, and touch interactions</li>
            <li>Loading skeleton with smooth animations</li>
            <li>Error handling with retry functionality</li>
            <li>Empty state for no data scenarios</li>
            <li>Responsive design for mobile devices</li>
            <li>Configurable grid lines and volume display</li>
            <li>Automatic data sorting and validation</li>
          </ul>
        </div>

        <div className="candlestick-chart-demo__info-section">
          <h3>Chart Interactions</h3>
          <ul>
            <li><strong>Mouse Wheel:</strong> Zoom in/out on the chart</li>
            <li><strong>Click & Drag:</strong> Pan across the timeline</li>
            <li><strong>Touch Gestures:</strong> Pinch to zoom, swipe to pan (mobile)</li>
            <li><strong>Crosshair:</strong> Hover to see precise values</li>
            <li><strong>Auto-fit:</strong> Chart automatically fits all data on load</li>
          </ul>
        </div>

        {data.length > 0 && (
          <div className="candlestick-chart-demo__info-section">
            <h3>Current Data Stats</h3>
            <div className="candlestick-chart-demo__stats">
              <div className="candlestick-chart-demo__stat">
                <span className="candlestick-chart-demo__stat-label">Data Points:</span>
                <span className="candlestick-chart-demo__stat-value">{data.length}</span>
              </div>
              <div className="candlestick-chart-demo__stat">
                <span className="candlestick-chart-demo__stat-label">Price Range:</span>
                <span className="candlestick-chart-demo__stat-value">
                  ${Math.min(...data.map(d => d.low)).toFixed(2)} - ${Math.max(...data.map(d => d.high)).toFixed(2)}
                </span>
              </div>
              <div className="candlestick-chart-demo__stat">
                <span className="candlestick-chart-demo__stat-label">Avg Volume:</span>
                <span className="candlestick-chart-demo__stat-value">
                  {(data.reduce((sum, d) => sum + d.volume, 0) / data.length / 1000000).toFixed(2)}M
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CandlestickChartDemo;