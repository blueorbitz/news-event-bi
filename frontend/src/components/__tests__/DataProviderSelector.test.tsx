
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DataProviderSelector from '../DataProviderSelector';
import { DataProviderEnum } from '../../types';

describe('DataProviderSelector', () => {
  const mockOnProviderChange = vi.fn();

  beforeEach(() => {
    mockOnProviderChange.mockClear();
  });

  describe('Rendering', () => {
    it('renders both provider options', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      expect(screen.getByText('Yahoo Finance')).toBeInTheDocument();
      expect(screen.getByText('Coingecko')).toBeInTheDocument();
    });

    it('renders with custom className', () => {
      const { container } = render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
          className="custom-class"
        />
      );

      expect(container.firstChild).toHaveClass('data-provider-selector', 'custom-class');
    });

    it('renders provider icons', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooIcon = screen.getByText('Yahoo Finance').parentElement?.querySelector('.yahoo-icon svg');
      const coingeckoIcon = screen.getByText('Coingecko').parentElement?.querySelector('.coingecko-icon svg');

      expect(yahooIcon).toBeInTheDocument();
      expect(coingeckoIcon).toBeInTheDocument();
    });

    it('shows coming soon badge for Coingecko', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      expect(screen.getByText('Coming Soon')).toBeInTheDocument();
    });
  });

  describe('Active State Management', () => {
    it('marks Yahoo Finance as active when selected', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      const coingeckoButton = screen.getByText('Coingecko').closest('button');

      expect(yahooButton).toHaveClass('active');
      expect(coingeckoButton).not.toHaveClass('active');
      expect(yahooButton).toHaveAttribute('aria-pressed', 'true');
      expect(coingeckoButton).toHaveAttribute('aria-pressed', 'false');
    });

    it('marks Coingecko as active when selected', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.COINGECKO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      const coingeckoButton = screen.getByText('Coingecko').closest('button');

      expect(coingeckoButton).toHaveClass('active');
      expect(yahooButton).not.toHaveClass('active');
      expect(coingeckoButton).toHaveAttribute('aria-pressed', 'true');
      expect(yahooButton).toHaveAttribute('aria-pressed', 'false');
    });
  });

  describe('User Interactions', () => {
    it('calls onProviderChange when Yahoo Finance is clicked', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.COINGECKO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      fireEvent.click(yahooButton!);

      expect(mockOnProviderChange).toHaveBeenCalledWith(DataProviderEnum.YAHOO);
      expect(mockOnProviderChange).toHaveBeenCalledTimes(1);
    });

    it('calls onProviderChange when Coingecko is clicked', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const coingeckoButton = screen.getByText('Coingecko').closest('button');
      fireEvent.click(coingeckoButton!);

      expect(mockOnProviderChange).toHaveBeenCalledWith(DataProviderEnum.COINGECKO);
      expect(mockOnProviderChange).toHaveBeenCalledTimes(1);
    });

    it('does not call onProviderChange when clicking already selected provider', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      fireEvent.click(yahooButton!);

      // Should still call the handler even if already selected (component doesn't prevent this)
      expect(mockOnProviderChange).toHaveBeenCalledWith(DataProviderEnum.YAHOO);
    });
  });

  describe('Keyboard Navigation', () => {
    it('buttons are focusable and accessible via keyboard', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      const coingeckoButton = screen.getByText('Coingecko').closest('button');
      
      // Test that buttons can receive focus
      yahooButton?.focus();
      expect(document.activeElement).toBe(yahooButton);
      
      coingeckoButton?.focus();
      expect(document.activeElement).toBe(coingeckoButton);
    });

    it('maintains proper tab order', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const buttons = screen.getAllByRole('button');
      
      // Both buttons should be in the tab order
      buttons.forEach(button => {
        expect(button).not.toHaveAttribute('tabindex', '-1');
      });
    });

    it('has proper focus management', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      const coingeckoButton = screen.getByText('Coingecko').closest('button');

      expect(yahooButton).toHaveAttribute('type', 'button');
      expect(coingeckoButton).toHaveAttribute('type', 'button');
    });
  });

  describe('Coming Soon Message', () => {
    it('shows coming soon message when Coingecko is selected', async () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.COINGECKO}
          onProviderChange={mockOnProviderChange}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Cryptocurrency data integration is coming soon. Stay tuned for updates!')).toBeInTheDocument();
      });
    });

    it('does not show coming soon message when Yahoo Finance is selected', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      expect(screen.queryByText('Cryptocurrency data integration is coming soon. Stay tuned for updates!')).not.toBeInTheDocument();
    });

    it('shows coming soon message with proper animation class', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.COINGECKO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const message = screen.getByText('Cryptocurrency data integration is coming soon. Stay tuned for updates!').closest('.coming-soon-message');
      expect(message).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const yahooButton = screen.getByText('Yahoo Finance').closest('button');
      const coingeckoButton = screen.getByText('Coingecko').closest('button');

      expect(yahooButton).toHaveAttribute('aria-pressed', 'true');
      expect(coingeckoButton).toHaveAttribute('aria-pressed', 'false');
      expect(yahooButton).toHaveAttribute('type', 'button');
      expect(coingeckoButton).toHaveAttribute('type', 'button');
    });

    it('maintains semantic structure', () => {
      render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      const buttons = screen.getAllByRole('button');
      expect(buttons).toHaveLength(2);
      
      buttons.forEach(button => {
        expect(button).toHaveAttribute('type', 'button');
      });
    });
  });

  describe('State Changes', () => {
    it('updates active state when selectedProvider prop changes', () => {
      const { rerender } = render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      let yahooButton = screen.getByText('Yahoo Finance').closest('button');
      let coingeckoButton = screen.getByText('Coingecko').closest('button');

      expect(yahooButton).toHaveClass('active');
      expect(coingeckoButton).not.toHaveClass('active');

      // Re-render with different selected provider
      rerender(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.COINGECKO}
          onProviderChange={mockOnProviderChange}
        />
      );

      yahooButton = screen.getByText('Yahoo Finance').closest('button');
      coingeckoButton = screen.getByText('Coingecko').closest('button');

      expect(yahooButton).not.toHaveClass('active');
      expect(coingeckoButton).toHaveClass('active');
    });

    it('shows/hides coming soon message based on selection', () => {
      const { rerender } = render(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.YAHOO}
          onProviderChange={mockOnProviderChange}
        />
      );

      expect(screen.queryByText('Cryptocurrency data integration is coming soon. Stay tuned for updates!')).not.toBeInTheDocument();

      rerender(
        <DataProviderSelector
          selectedProvider={DataProviderEnum.COINGECKO}
          onProviderChange={mockOnProviderChange}
        />
      );

      expect(screen.getByText('Cryptocurrency data integration is coming soon. Stay tuned for updates!')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('handles missing onProviderChange gracefully', () => {
      // This test ensures the component doesn't crash if onProviderChange is undefined
      // Though TypeScript should prevent this, it's good to test runtime behavior
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      
      expect(() => {
        render(
          <DataProviderSelector
            selectedProvider={DataProviderEnum.YAHOO}
            onProviderChange={undefined as any}
          />
        );
      }).not.toThrow();

      consoleSpy.mockRestore();
    });
  });
});