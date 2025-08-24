import React from 'react';
import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import { DashboardProvider, useDashboardContext } from '../DashboardContext';
import { DataProviderEnum } from '../../types';

// Mock the useDashboard hook
vi.mock('../../hooks/useDashboard', () => ({
  useDashboard: () => ({
    selectedProvider: DataProviderEnum.YAHOO,
    selectedSymbol: null,
    chartData: [],
    isLoading: false,
    error: null,
    chartConfig: {
      timeframe: '1d',
      showVolume: true,
      showGrid: true,
      theme: 'dark'
    },
    handleProviderChange: vi.fn(),
    handleSymbolSelect: vi.fn(),
    handleChartConfigChange: vi.fn(),
    clearError: vi.fn(),
    clearData: vi.fn()
  })
}));

// Test component that uses the context
const TestComponent: React.FC = () => {
  const context = useDashboardContext();
  
  return (
    <div>
      <div data-testid="provider">{context.selectedProvider}</div>
      <div data-testid="loading">{context.isLoading ? 'loading' : 'not-loading'}</div>
      <div data-testid="error">{context.error || 'no-error'}</div>
      <div data-testid="symbol">{context.selectedSymbol?.symbol || 'no-symbol'}</div>
      <div data-testid="chart-data-length">{context.chartData.length}</div>
    </div>
  );
};

// Test component that tries to use context outside provider
const TestComponentOutsideProvider: React.FC = () => {
  try {
    useDashboardContext();
    return <div>Should not render</div>;
  } catch (error) {
    return <div data-testid="error-message">{(error as Error).message}</div>;
  }
};

describe('DashboardContext', () => {
  it('provides dashboard state to child components', () => {
    render(
      <DashboardProvider>
        <TestComponent />
      </DashboardProvider>
    );

    expect(screen.getByTestId('provider')).toHaveTextContent(DataProviderEnum.YAHOO);
    expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    expect(screen.getByTestId('error')).toHaveTextContent('no-error');
    expect(screen.getByTestId('symbol')).toHaveTextContent('no-symbol');
    expect(screen.getByTestId('chart-data-length')).toHaveTextContent('0');
  });

  it('throws error when useDashboardContext is used outside provider', () => {
    render(<TestComponentOutsideProvider />);

    expect(screen.getByTestId('error-message')).toHaveTextContent(
      'useDashboardContext must be used within a DashboardProvider'
    );
  });

  it('allows multiple child components to access the same context', () => {
    render(
      <DashboardProvider>
        <TestComponent />
        <TestComponent />
      </DashboardProvider>
    );

    const providerElements = screen.getAllByTestId('provider');
    expect(providerElements).toHaveLength(2);
    providerElements.forEach(element => {
      expect(element).toHaveTextContent(DataProviderEnum.YAHOO);
    });
  });

  it('provides all required context methods', () => {
    const TestMethodsComponent: React.FC = () => {
      const context = useDashboardContext();
      
      return (
        <div>
          <div data-testid="has-provider-change">
            {typeof context.handleProviderChange === 'function' ? 'yes' : 'no'}
          </div>
          <div data-testid="has-symbol-select">
            {typeof context.handleSymbolSelect === 'function' ? 'yes' : 'no'}
          </div>
          <div data-testid="has-config-change">
            {typeof context.handleChartConfigChange === 'function' ? 'yes' : 'no'}
          </div>
          <div data-testid="has-clear-error">
            {typeof context.clearError === 'function' ? 'yes' : 'no'}
          </div>
          <div data-testid="has-clear-data">
            {typeof context.clearData === 'function' ? 'yes' : 'no'}
          </div>
        </div>
      );
    };

    render(
      <DashboardProvider>
        <TestMethodsComponent />
      </DashboardProvider>
    );

    expect(screen.getByTestId('has-provider-change')).toHaveTextContent('yes');
    expect(screen.getByTestId('has-symbol-select')).toHaveTextContent('yes');
    expect(screen.getByTestId('has-config-change')).toHaveTextContent('yes');
    expect(screen.getByTestId('has-clear-error')).toHaveTextContent('yes');
    expect(screen.getByTestId('has-clear-data')).toHaveTextContent('yes');
  });
});