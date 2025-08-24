import React, { useState } from 'react';
import SearchComponent from './SearchComponent';
import DataProviderSelector from './DataProviderSelector';
import type { DataProvider, SearchResult } from '../types';
import { DataProviderEnum } from '../types';
import './SearchComponentDemo.css';

const SearchComponentDemo: React.FC = () => {
  const [selectedProvider, setSelectedProvider] = useState<DataProvider>(DataProviderEnum.YAHOO);
  const [selectedSymbol, setSelectedSymbol] = useState<SearchResult | null>(null);

  const handleProviderChange = (provider: DataProvider) => {
    setSelectedProvider(provider);
    setSelectedSymbol(null); // Clear selection when provider changes
  };

  const handleSymbolSelect = (symbol: SearchResult) => {
    setSelectedSymbol(symbol);
  };

  return (
    <div className="search-demo">
      <div className="search-demo-container">
        <h2>Search Component Demo</h2>
        <p className="search-demo-description">
          Test the search functionality with different data providers. 
          Yahoo Finance is fully functional, while Coingecko shows a coming soon message.
        </p>

        <div className="search-demo-controls">
          <DataProviderSelector
            selectedProvider={selectedProvider}
            onProviderChange={handleProviderChange}
          />

          <SearchComponent
            selectedProvider={selectedProvider}
            onSymbolSelect={handleSymbolSelect}
          />
        </div>

        {selectedSymbol && (
          <div className="search-demo-result">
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

        <div className="search-demo-features">
          <h3>Features Demonstrated</h3>
          <ul>
            <li>✅ Debounced search (500ms delay)</li>
            <li>✅ Real-time search suggestions</li>
            <li>✅ Keyboard navigation (arrow keys, Enter, Escape)</li>
            <li>✅ Provider-specific placeholders</li>
            <li>✅ Error handling and loading states</li>
            <li>✅ Accessibility support (ARIA attributes)</li>
            <li>✅ Dark theme styling</li>
            <li>✅ Responsive design</li>
            <li>✅ Input validation</li>
            <li>✅ Coming soon message for Coingecko</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SearchComponentDemo;