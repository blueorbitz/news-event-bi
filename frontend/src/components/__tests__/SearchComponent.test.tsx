import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import SearchComponent from '../SearchComponent';
import { DataProviderEnum, AssetType } from '../../types';
import type { SearchResult } from '../../types';
import { serviceConfig } from '../../config/services';
// Mock the service configuration
vi.mock('../../config/services', () => ({
  serviceConfig: {
    useMockServices: true,
    isDevelopment: true,
    yahooFinance: {
      searchSymbols: vi.fn(),
      validateSymbol: vi.fn(),
      getHistoricalData: vi.fn(),
    },
  },
}));

describe('SearchComponent', () => {
  const mockOnSymbolSelect = vi.fn();
  
  const mockSearchResults: SearchResult[] = [
    {
      id: 'AAPL',
      symbol: 'AAPL',
      name: 'Apple Inc.',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO,
      exchange: 'NASDAQ',
      currency: 'USD'
    },
    {
      id: 'MSFT',
      symbol: 'MSFT',
      name: 'Microsoft Corporation',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO,
      exchange: 'NASDAQ',
      currency: 'USD'
    },
    {
      id: 'TSLA',
      symbol: 'TSLA',
      name: 'Tesla, Inc.',
      type: AssetType.STOCK,
      provider: DataProviderEnum.YAHOO,
      exchange: 'NASDAQ',
      currency: 'USD'
    }
  ];

  const defaultProps = {
    selectedProvider: DataProviderEnum.YAHOO as const,
    onSymbolSelect: mockOnSymbolSelect,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(serviceConfig.yahooFinance.validateSymbol).mockReturnValue(true);
    vi.mocked(serviceConfig.yahooFinance.searchSymbols).mockResolvedValue(mockSearchResults);
  });

  describe('Rendering', () => {
    it('renders search input with correct placeholder for Yahoo Finance', () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('placeholder', 'Search stocks (e.g., AAPL, MSFT, TSLA)...');
    });

    it('renders search input with correct placeholder for Coingecko', () => {
      render(<SearchComponent {...defaultProps} selectedProvider={DataProviderEnum.COINGECKO} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('placeholder', 'Cryptocurrency search coming soon...');
    });

    it('renders search icon', () => {
      render(<SearchComponent {...defaultProps} />);
      
      const searchIcon = screen.getByRole('textbox').parentElement?.querySelector('.search-icon');
      expect(searchIcon).toBeInTheDocument();
    });

    it('applies custom className', () => {
      const { container } = render(<SearchComponent {...defaultProps} className="custom-class" />);
      
      expect(container.firstChild).toHaveClass('search-component', 'custom-class');
    });
  });

  describe('Yahoo Finance Provider', () => {
    it('enables input when Yahoo Finance is selected', () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      expect(input).not.toBeDisabled();
    });

    it('performs search after typing', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      
      await userEvent.type(input, 'AAPL');
      
      // Wait for debounced search
      await waitFor(() => {
        expect(serviceConfig.yahooFinance.searchSymbols).toHaveBeenCalledWith('AAPL');
      }, { timeout: 1000 });
    });

    it('displays search results in dropdown', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'A');
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      // Check if all results are displayed
      mockSearchResults.forEach(result => {
        expect(screen.getByText(result.symbol)).toBeInTheDocument();
        expect(screen.getByText(result.name)).toBeInTheDocument();
      });
    });

    it('calls onSymbolSelect when result is clicked', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'AAPL');
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      const firstResult = screen.getByText('AAPL').closest('button');
      expect(firstResult).toBeInTheDocument();
      
      await userEvent.click(firstResult!);
      
      expect(mockOnSymbolSelect).toHaveBeenCalledWith(mockSearchResults[0]);
    });

    it('handles search errors gracefully', async () => {
      const errorMessage = 'Network error';
      vi.mocked(serviceConfig.yahooFinance.searchSymbols).mockRejectedValue(new Error(errorMessage));
      
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'INVALID');
      
      await waitFor(() => {
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      }, { timeout: 1000 });
    });
  });

  describe('Coingecko Provider', () => {
    it('disables input when Coingecko is selected', () => {
      render(<SearchComponent {...defaultProps} selectedProvider={DataProviderEnum.COINGECKO} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
    });

    it('shows coming soon message for Coingecko', () => {
      render(<SearchComponent {...defaultProps} selectedProvider={DataProviderEnum.COINGECKO} />);
      
      expect(screen.getByText('Cryptocurrency search is coming soon!')).toBeInTheDocument();
      expect(screen.getByText("We're working on integrating Coingecko data. Stay tuned for updates.")).toBeInTheDocument();
    });

    it('does not perform search when Coingecko is selected', () => {
      render(<SearchComponent {...defaultProps} selectedProvider={DataProviderEnum.COINGECKO} />);
      
      const input = screen.getByRole('textbox');
      
      // Input should be disabled
      expect(input).toBeDisabled();
      expect(serviceConfig.yahooFinance.searchSymbols).not.toHaveBeenCalled();
    });
  });

  describe('Keyboard Navigation', () => {
    it('navigates results with arrow keys', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'A');
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      // Press arrow down
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      
      const firstResult = screen.getAllByRole('option')[0];
      expect(firstResult).toHaveClass('selected');
      
      // Press arrow down again
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      
      const secondResult = screen.getAllByRole('option')[1];
      expect(secondResult).toHaveClass('selected');
      expect(firstResult).not.toHaveClass('selected');
    });

    it('selects result with Enter key', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'A');
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      // Navigate to first result and press Enter
      fireEvent.keyDown(input, { key: 'ArrowDown' });
      fireEvent.keyDown(input, { key: 'Enter' });
      
      expect(mockOnSymbolSelect).toHaveBeenCalledWith(mockSearchResults[0]);
    });

    it('closes dropdown with Escape key', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'A');
      
      await waitFor(() => {
        expect(screen.getByRole('listbox')).toBeInTheDocument();
      }, { timeout: 1000 });
      
      fireEvent.keyDown(input, { key: 'Escape' });
      
      await waitFor(() => {
        expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
      });
    });
  });

  describe('Input Validation', () => {
    it('calls search service for valid input', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'AAPL');
      
      await waitFor(() => {
        expect(serviceConfig.yahooFinance.searchSymbols).toHaveBeenCalledWith('AAPL');
      }, { timeout: 1000 });
    });

    it('does not search for empty queries', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.clear(input);
      await userEvent.type(input, '   '); // Only spaces
      
      // Wait a bit to ensure no search is triggered
      await new Promise(resolve => setTimeout(resolve, 400));
      
      expect(serviceConfig.yahooFinance.searchSymbols).not.toHaveBeenCalled();
    });
  });

  describe('Provider Changes', () => {
    it('clears search when provider changes', () => {
      const { rerender } = render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox') as HTMLInputElement;
      fireEvent.change(input, { target: { value: 'AAPL' } });
      
      expect(input.value).toBe('AAPL');
      
      // Change provider
      rerender(<SearchComponent {...defaultProps} selectedProvider={DataProviderEnum.COINGECKO} />);
      
      expect(input.value).toBe('');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-label', 'Search financial instruments');
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(input).toHaveAttribute('aria-haspopup', 'listbox');
      expect(input).toHaveAttribute('aria-autocomplete', 'list');
    });

    it('updates aria-expanded when dropdown opens', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'A');
      
      await waitFor(() => {
        expect(input).toHaveAttribute('aria-expanded', 'true');
      }, { timeout: 1000 });
    });

    it('has proper role attributes for dropdown and options', async () => {
      render(<SearchComponent {...defaultProps} />);
      
      const input = screen.getByRole('textbox');
      await userEvent.type(input, 'A');
      
      await waitFor(() => {
        const dropdown = screen.getByRole('listbox');
        expect(dropdown).toBeInTheDocument();
        
        const options = screen.getAllByRole('option');
        expect(options.length).toBeGreaterThan(0);
      }, { timeout: 1000 });
    });
  });

  describe('Disabled State', () => {
    it('disables input when disabled prop is true', () => {
      render(<SearchComponent {...defaultProps} disabled={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
    });

    it('does not perform search when disabled', () => {
      render(<SearchComponent {...defaultProps} disabled={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
      expect(serviceConfig.yahooFinance.searchSymbols).not.toHaveBeenCalled();
    });
  });
});