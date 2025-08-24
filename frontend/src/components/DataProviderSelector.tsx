import React from 'react';
import type { DataProvider } from '../types';
import { DataProviderEnum } from '../types';

interface DataProviderSelectorProps {
  selectedProvider: DataProvider;
  onProviderChange: (provider: DataProvider) => void;
  className?: string;
}

const DataProviderSelector: React.FC<DataProviderSelectorProps> = ({
  selectedProvider,
  onProviderChange,
  className = ''
}) => {
  const handleProviderClick = (provider: DataProvider) => {
    onProviderChange(provider);
  };

  return (
    <div className={`data-provider-selector ${className}`}>
      <div className="provider-tabs">
        <button
          type="button"
          className={`provider-tab ${selectedProvider === DataProviderEnum.YAHOO ? 'active' : ''}`}
          onClick={() => handleProviderClick(DataProviderEnum.YAHOO)}
          aria-pressed={selectedProvider === DataProviderEnum.YAHOO}
        >
          <div className="provider-icon yahoo-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M12 2L13.09 8.26L20 9L13.09 9.74L12 16L10.91 9.74L4 9L10.91 8.26L12 2Z"
                fill="currentColor"
              />
            </svg>
          </div>
          <span className="provider-label">Yahoo Finance</span>
        </button>
        
        <button
          type="button"
          className={`provider-tab ${selectedProvider === DataProviderEnum.COINGECKO ? 'active' : ''}`}
          onClick={() => handleProviderClick(DataProviderEnum.COINGECKO)}
          aria-pressed={selectedProvider === DataProviderEnum.COINGECKO}
        >
          <div className="provider-icon coingecko-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="2"/>
            </svg>
          </div>
          <span className="provider-label">Coingecko</span>
          <span className="coming-soon-badge">Coming Soon</span>
        </button>
      </div>
      
      {selectedProvider === DataProviderEnum.COINGECKO && (
        <div className="coming-soon-message">
          <p>Cryptocurrency data integration is coming soon. Stay tuned for updates!</p>
        </div>
      )}
    </div>
  );
};

export default DataProviderSelector;