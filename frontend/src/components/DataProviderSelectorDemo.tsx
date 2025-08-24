import React, { useState } from 'react';
import DataProviderSelector from './DataProviderSelector';
import type { DataProvider } from '../types';
import { DataProviderEnum } from '../types';

/**
 * Demo component to showcase DataProviderSelector functionality
 * This can be used for testing and development purposes
 */
const DataProviderSelectorDemo: React.FC = () => {
  const [selectedProvider, setSelectedProvider] = useState<DataProvider>(DataProviderEnum.YAHOO);

  const handleProviderChange = (provider: DataProvider) => {
    setSelectedProvider(provider);
    console.log('Provider changed to:', provider);
  };

  return (
    <div className="demo-container">
      <div className="container">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Data Provider Selector Demo</h2>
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
                      <li>Stock market data</li>
                      <li>Real-time quotes</li>
                      <li>Historical price data</li>
                      <li>Company information</li>
                    </ul>
                  </div>
                ) : (
                  <div className="provider-info coingecko">
                    <h4>Coingecko</h4>
                    <ul>
                      <li>Cryptocurrency data</li>
                      <li>Market cap information</li>
                      <li>Price history</li>
                      <li>Coming soon...</li>
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DataProviderSelectorDemo;