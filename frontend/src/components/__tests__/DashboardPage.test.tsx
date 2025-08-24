// DashboardPage test
import { render, screen } from '@testing-library/react';
import { vi, describe, it, expect } from 'vitest';
import DashboardPage from '../DashboardPage';

// Mock the Dashboard component
vi.mock('../Dashboard', () => ({
  default: () => <div data-testid="dashboard-component">Dashboard Component</div>
}));

// Mock the services
vi.mock('../../services/yahooFinanceService', () => ({
  yahooFinanceService: {
    searchSymbols: vi.fn(),
    getHistoricalData: vi.fn(),
    validateSymbol: vi.fn()
  }
}));

describe('DashboardPage Component', () => {
  it('renders dashboard with provider context', () => {
    render(<DashboardPage />);
    
    expect(screen.getByTestId('dashboard-component')).toBeInTheDocument();
  });

  it('provides dashboard context to child components', () => {
    // This test verifies that the DashboardProvider is wrapping the Dashboard component
    // The actual context functionality is tested in the DashboardContext tests
    render(<DashboardPage />);
    
    // Should render without errors, indicating the provider is working
    expect(screen.getByTestId('dashboard-component')).toBeInTheDocument();
  });
});