import React from 'react';
import { useDashboardContext } from '../contexts/DashboardContext';
import DataProviderSelector from './DataProviderSelector';
import SearchComponent from './SearchComponent';
import CandlestickChart from './CandlestickChart';
import { DataProviderEnum } from '../types';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const {
    selectedProvider,
    selectedSymbol,
    chartData,
    isLoading,
    error,
    chartConfig,
    handleProviderChange,
    handleSymbolSelect,
    handleChartConfigChange,
    clearError
  } = useDashboardContext();

  const hasChartData = chartData.length > 0;
  const showChart = selectedSymbol && (hasChartData || isLoading);

  // Debug logging (remove in production)
  if (process.env.NODE_ENV === 'development') {
    console.log('Dashboard State:', {
      selectedSymbol: selectedSymbol?.symbol,
      chartDataLength: chartData.length,
      isLoading,
      error,
      showChart,
      hasChartData
    });
  }

  return (
    <div className="financial-dashboard">
      <div className="financial-dashboard-container">
        {/* Header Section */}
        <header className="dashboard-header">
          <div className="header-content">
            <h1 className="dashboard-title">Financial Chart Dashboard</h1>
            <p className="dashboard-subtitle">
              Search and analyze financial data with interactive charts
            </p>
          </div>
        </header>

        {/* Controls Section */}
        <section className="dashboard-controls">
          <div className="controls-container">
            {/* Data Provider Selection */}
            <div className="control-group">
              <label className="control-label">Data Provider</label>
              <DataProviderSelector
                selectedProvider={selectedProvider}
                onProviderChange={handleProviderChange}
                className="provider-selector"
              />
            </div>

            {/* Search Component */}
            <div className="control-group">
              <label className="control-label">
                {selectedProvider === DataProviderEnum.YAHOO ? 'Search Stocks' : 'Search Cryptocurrencies'}
              </label>
              <SearchComponent
                selectedProvider={selectedProvider}
                onSymbolSelect={handleSymbolSelect}
                className="search-component"
                disabled={selectedProvider === DataProviderEnum.COINGECKO}
              />
            </div>
          </div>
        </section>

        {/* Chart Section */}
        <section className="dashboard-chart-section">
          {showChart ? (
            <div className="chart-container">
              {/* Chart Header */}
              {selectedSymbol && (
                <div className="chart-header">
                  <div className="chart-title-group">
                    <h2 className="chart-title">
                      {selectedSymbol.symbol}
                    </h2>
                    <span className="chart-subtitle">
                      {selectedSymbol.name}
                    </span>
                    {selectedSymbol.exchange && (
                      <span className="chart-exchange">
                        {selectedSymbol.exchange}
                      </span>
                    )}
                  </div>
                  
                  {/* Chart Controls */}
                  <div className="chart-controls">
                    <div className="timeframe-selector">
                      <label className="timeframe-label">Timeframe:</label>
                      <select
                        value={chartConfig.timeframe}
                        onChange={(e) => handleChartConfigChange({ 
                          timeframe: e.target.value as any 
                        })}
                        className="timeframe-select"
                        disabled={isLoading}
                      >
                        <option value="1d">1 Day</option>
                        <option value="1w">1 Week</option>
                        <option value="1m">1 Month</option>
                        <option value="3m">3 Months</option>
                        <option value="1y">1 Year</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Chart Component */}
              <div className="chart-wrapper">
                <CandlestickChart
                  data={chartData}
                  config={chartConfig}
                  loading={isLoading}
                  error={error}
                />
              </div>
            </div>
          ) : (
            <div className="chart-placeholder">
              <div className="placeholder-content">
                <div className="placeholder-icon">
                  <svg width="64" height="64" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M3 3V21H21"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M9 9L12 6L16 10L20 6"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <h3 className="placeholder-title">Select a Financial Instrument</h3>
                <p className="placeholder-description">
                  Choose a data provider and search for stocks or cryptocurrencies to view interactive charts
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Error Display */}
        {error && (
          <div className="dashboard-error" role="alert">
            <div className="error-content">
              <div className="error-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                  <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" strokeWidth="2"/>
                  <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </div>
              <div className="error-message">
                <strong>Error:</strong> {error}
              </div>
              <button
                type="button"
                onClick={clearError}
                className="error-dismiss"
                aria-label="Dismiss error"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <line x1="18" y1="6" x2="6" y2="18" stroke="currentColor" strokeWidth="2"/>
                  <line x1="6" y1="6" x2="18" y2="18" stroke="currentColor" strokeWidth="2"/>
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;