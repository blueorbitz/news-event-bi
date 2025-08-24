import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { DataProvider, SearchResult } from '../types';
import { DataProviderEnum } from '../types';
import { yahooFinanceService } from '../services/yahooFinanceService';
import './SearchComponent.css';

interface SearchComponentProps {
  selectedProvider: DataProvider;
  onSymbolSelect: (symbol: SearchResult) => void;
  className?: string;
  disabled?: boolean;
}

const SearchComponent: React.FC<SearchComponentProps> = ({
  selectedProvider,
  onSymbolSelect,
  className = '',
  disabled = false
}) => {
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Dynamic placeholder text based on provider
  const getPlaceholderText = useCallback(() => {
    switch (selectedProvider) {
      case DataProviderEnum.YAHOO:
        return 'Search stocks (e.g., AAPL, MSFT, TSLA)...';
      case DataProviderEnum.COINGECKO:
        return 'Cryptocurrency search coming soon...';
      default:
        return 'Search financial instruments...';
    }
  }, [selectedProvider]);



  // Debounced search function
  const debouncedSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim() || selectedProvider === DataProviderEnum.COINGECKO) {
      setSearchResults([]);
      setIsDropdownOpen(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      let results: SearchResult[] = [];
      
      if (selectedProvider === DataProviderEnum.YAHOO) {
        results = await yahooFinanceService.searchSymbols(searchQuery);
      }
      
      setSearchResults(results);
      setIsDropdownOpen(results.length > 0);
      setSelectedIndex(-1);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Search failed';
      setError(errorMessage);
      setSearchResults([]);
      setIsDropdownOpen(false);
    } finally {
      setIsLoading(false);
    }
  }, [selectedProvider]);

  // Handle input change with debouncing
  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setError(null);

    // Clear existing timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Set new timeout for debounced search (300ms delay)
    debounceTimeoutRef.current = setTimeout(() => {
      debouncedSearch(value);
    }, 300);
  }, [debouncedSearch]);

  // Handle result selection
  const handleResultSelect = useCallback((result: SearchResult) => {
    setQuery(result.symbol);
    setIsDropdownOpen(false);
    setSelectedIndex(-1);
    onSymbolSelect(result);
  }, [onSymbolSelect]);

  // Handle keyboard navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isDropdownOpen || searchResults.length === 0) {
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < searchResults.length - 1 ? prev + 1 : 0
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev > 0 ? prev - 1 : searchResults.length - 1
        );
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && selectedIndex < searchResults.length) {
          handleResultSelect(searchResults[selectedIndex]);
        }
        break;
      case 'Escape':
        setIsDropdownOpen(false);
        setSelectedIndex(-1);
        searchInputRef.current?.blur();
        break;
    }
  }, [isDropdownOpen, searchResults, selectedIndex, handleResultSelect]);

  // Handle input focus
  const handleInputFocus = useCallback(() => {
    if (searchResults.length > 0) {
      setIsDropdownOpen(true);
    }
  }, [searchResults.length]);

  // Handle input blur (with delay to allow for result clicks)
  const handleInputBlur = useCallback(() => {
    setTimeout(() => {
      setIsDropdownOpen(false);
      setSelectedIndex(-1);
    }, 150);
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
        setSelectedIndex(-1);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Clear search when provider changes
  useEffect(() => {
    setQuery('');
    setSearchResults([]);
    setIsDropdownOpen(false);
    setError(null);
    setSelectedIndex(-1);
  }, [selectedProvider]);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);

  const isCoingeckoSelected = selectedProvider === DataProviderEnum.COINGECKO;
  const isInputDisabled = disabled || isCoingeckoSelected;

  return (
    <div className={`search-component ${className}`}>
      <div className="search-input-container">
        <div className="search-input-wrapper">
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={handleInputFocus}
            onBlur={handleInputBlur}
            placeholder={getPlaceholderText()}
            disabled={isInputDisabled}
            className={`search-input ${error ? 'error' : ''} ${isLoading ? 'loading' : ''}`}
            aria-label="Search financial instruments"
            aria-expanded={isDropdownOpen}
            aria-haspopup="listbox"
            aria-autocomplete="list"
            autoComplete="off"
          />
          
          <div className="search-input-icons">
            {isLoading && (
              <div className="loading-spinner" aria-label="Searching...">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path
                    d="M12 2V6M12 18V22M4.93 4.93L7.76 7.76M16.24 16.24L19.07 19.07M2 12H6M18 12H22M4.93 19.07L7.76 16.24M16.24 7.76L19.07 4.93"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            )}
            
            <div className="search-icon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="11" cy="11" r="8" stroke="currentColor" strokeWidth="2"/>
                <path d="m21 21-4.35-4.35" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="search-error" role="alert">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
              <line x1="15" y1="9" x2="9" y2="15" stroke="currentColor" strokeWidth="2"/>
              <line x1="9" y1="9" x2="15" y2="15" stroke="currentColor" strokeWidth="2"/>
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Coingecko Placeholder Message */}
        {isCoingeckoSelected && (
          <div className="coingecko-placeholder">
            <div className="placeholder-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2"/>
                <path d="M8 12h8M12 8v8" stroke="currentColor" strokeWidth="2"/>
              </svg>
            </div>
            <p>Cryptocurrency search is coming soon!</p>
            <span>We're working on integrating Coingecko data. Stay tuned for updates.</span>
          </div>
        )}
      </div>

      {/* Search Results Dropdown */}
      {isDropdownOpen && searchResults.length > 0 && !isCoingeckoSelected && (
        <div ref={dropdownRef} className="search-dropdown" role="listbox">
          {searchResults.map((result, index) => (
            <button
              key={result.id}
              type="button"
              className={`search-result-item ${index === selectedIndex ? 'selected' : ''}`}
              onClick={() => handleResultSelect(result)}
              role="option"
              aria-selected={index === selectedIndex}
            >
              <div className="result-main">
                <div className="result-symbol">{result.symbol}</div>
                <div className="result-name">{result.name}</div>
              </div>
              <div className="result-meta">
                {result.exchange && (
                  <span className="result-exchange">{result.exchange}</span>
                )}
                <span className="result-type">{result.type}</span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default SearchComponent;