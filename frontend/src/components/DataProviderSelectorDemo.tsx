import React, { useState } from 'react';
import DataProviderSelector from './DataProviderSelector';
import SearchComponent from './SearchComponent';
import type { DataProvider, SearchResult } from '../types';
import { DataProviderEnum } from '../types';

/**
 * Demo component to showcase DataProviderSelector and SearchComponent functionality
 * This can be used for testing and development purposes
 */
const DataProviderSelectorDemo: React.FC = () => {
  const [selectedProvider, setSelectedProvider] = useState<DataProvider>(DataProviderEnum.YAHOO);
  const [selectedSymbol, setSelectedSymbol] = useState<SearchResult | null>(null);

  const handleProviderChange = (provider: DataProvider) => {
    setSelectedProvider(provider);
    setSelectedSymbol(null); // Clear selection when provider changes
    console.log('Provider changed to:', provider);
  };

  const handleSymbolSelect = (symbol: SearchResult) => {
    setSelectedSymbol(symbol);
    console.log('Symbol selected:', symbol);
  };

  return (
    <div className="demo-container">
      <div className="container">
        {/* Header */}
        <div className="demo-header">
          <h1 className="demo-title">Financial Dashboard Components Demo</h1>
          <p className="demo-subtitle">
            Test the data provider selector and search functionality with real Yahoo Finance data
          </p>
        </div>

        {/* Data Provider Selector Section */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Data Provider Selector</h2>
            <p className="card-subtitle">
              Select between Yahoo Finance and Coingecko data providers
            </p>
          </div>
          
          <div className="card-body">
            <DataProviderSelector
              selectedProvider={selectedProvider}
              onProviderChange={handleProviderChange}
            />
            
            <div className="demo-info">
              <h3>Current Selection</h3>
              <div className="selection-info">
                <span className="label">Selected Provider:</span>
                <span className={`value ${selectedProvider}`}>
                  {selectedProvider === DataProviderEnum.YAHOO ? 'Yahoo Finance' : 'Coingecko'}
                </span>
              </div>
              
              <div className="provider-details">
                {selectedProvider === DataProviderEnum.YAHOO ? (
                  <div className="provider-info yahoo">
                    <h4>Yahoo Finance</h4>
                    <ul>
                      <li>✅ Stock market data</li>
                      <li>✅ Real-time search</li>
                      <li>✅ Historical price data</li>
                      <li>✅ Company information</li>
                    </ul>
                  </div>
                ) : (
                  <div className="provider-info coingecko">
                    <h4>Coingecko</h4>
                    <ul>
                      <li>🚧 Cryptocurrency data</li>
                      <li>🚧 Market cap information</li>
                      <li>🚧 Price history</li>
                      <li>🚧 Coming soon...</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Search Component Section */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Search Component</h2>
            <p className="card-subtitle">
              Search for financial instruments with real-time suggestions
            </p>
          </div>
          
          <div className="card-body">
            <SearchComponent
              selectedProvider={selectedProvider}
              onSymbolSelect={handleSymbolSelect}
            />

            {selectedSymbol && (
              <div className="selected-symbol-section">
                <h3>Selected Symbol</h3>
                <div className="selected-symbol-card">
                  <div className="symbol-header">
                    <span className="symbol-ticker">{selectedSymbol.symbol}</span>
                    <span className="symbol-provider">{selectedSymbol.provider}</span>
                  </div>
                  <div className="symbol-name">{selectedSymbol.name}</div>
                  <div className="symbol-meta">
                    <span className="symbol-type">{selectedSymbol.type}</span>
                    {selectedSymbol.exchange && (
                      <span className="symbol-exchange">{selectedSymbol.exchange}</span>
                    )}
                    {selectedSymbol.currency && (
                      <span className="symbol-currency">{selectedSymbol.currency}</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="search-features">
              <h3>Search Features</h3>
              <div className="features-grid">
                <div className="feature-item">
                  <span className="feature-icon">⚡</span>
                  <span className="feature-text">Debounced search (500ms)</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">🔍</span>
                  <span className="feature-text">Real-time suggestions</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">⌨️</span>
                  <span className="feature-text">Keyboard navigation</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">♿</span>
                  <span className="feature-text">Accessibility support</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">📱</span>
                  <span className="feature-text">Responsive design</span>
                </div>
                <div className="feature-item">
                  <span className="feature-icon">🎨</span>
                  <span className="feature-text">Dark theme</span>
                </div>
              </div>
            </div>

            <div className="demo-instructions">
              <h3>Try It Out</h3>
              <ul>
                <li>Type stock symbols like <code>AAPL</code>, <code>MSFT</code>, or <code>TSLA</code></li>
                <li>Use arrow keys to navigate search results</li>
                <li>Press Enter to select or click on a result</li>
                <li>Switch to Coingecko to see the coming soon message</li>
                <li>Test keyboard shortcuts: Escape to close dropdown</li>
              </ul>
            </div>

            <div className="dev-notice">
              <h3>Development Notice</h3>
              <p>
                🔧 Currently using <strong>mock data</strong> to avoid CORS and ad-blocker issues. 
                The search functionality works exactly the same as it would with real Yahoo Finance data.
              </p>
              <p>
                For production deployment, you'll need a backend proxy to handle Yahoo Finance API calls.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataProviderSelectorDemo;