# Design Document

## Overview

The frontend chart dashboard will be built as a React application using TypeScript and Vite. The system will provide a minimalist, modern single-page interface with a dark theme where users can select data providers (Yahoo Finance or Coingecko), search for financial instruments, and view interactive candlestick charts. The design emphasizes clean lines, subtle animations, and a professional dark aesthetic optimized for financial data visualization. All data fetching will be performed client-side using direct API calls to the respective providers.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[User Interface] --> B[Data Provider Selector]
    A --> C[Search Component]
    A --> D[Chart Component]
    
    B --> E[Provider Service Layer]
    C --> E
    D --> E
    
    E --> F[Yahoo Finance API]
    E --> G[Coingecko API]
    
    H[State Management] --> A
    H --> E
```

### Component Architecture

The application will follow a modular component architecture with clear separation of concerns:

- **Presentation Layer**: React components for UI rendering
- **Service Layer**: API integration and data transformation
- **State Management**: React hooks for application state
- **Type System**: TypeScript interfaces for type safety

## Components and Interfaces

### Core Components

#### 1. Dashboard Component (`Dashboard.tsx`)
- Main container component that orchestrates the entire interface
- Manages global application state
- Handles provider selection and search coordination

#### 2. DataProviderSelector Component (`DataProviderSelector.tsx`)
- Minimalist toggle/tab interface for selecting between Yahoo Finance and Coingecko
- Clean, modern toggle design with smooth transitions
- Subtle provider-specific accent colors and minimal icons
- Emits provider change events to parent component

#### 3. SearchComponent (`SearchComponent.tsx`)
- Clean, modern search input with subtle dark theme styling
- Minimalist dropdown for search suggestions with smooth animations
- Dynamic placeholder text that adapts based on selected provider
- Implements debounced search with real-time suggestions
- Validates input based on provider requirements (stock symbols vs crypto IDs)
- Displays search results with clean typography and subtle hover states

#### 4. CandlestickChart Component (`CandlestickChart.tsx`)
- Renders professional dark-themed candlestick charts using a charting library
- Clean, minimal chart design with subtle grid lines and professional color scheme
- Displays OHLC data with volume indicators in matching dark theme
- Supports smooth zoom, pan, and touch interactions
- Modern loading skeleton and clean error states
- Customized dark theme with green/red candlesticks and subtle accent colors

#### 5. LoadingSpinner Component (`LoadingSpinner.tsx`)
- Reusable loading indicator component
- Used during data fetching operations

#### 6. ErrorMessage Component (`ErrorMessage.tsx`)
- Displays user-friendly error messages
- Supports different error types (network, validation, API limits)

### Service Layer

#### 1. Yahoo Finance Service (`yahooFinanceService.ts`)
```typescript
interface YahooFinanceService {
  searchSymbols(query: string): Promise<SearchResult[]>;
  getHistoricalData(symbol: string, period: string): Promise<CandlestickData[]>;
  validateSymbol(symbol: string): boolean;
}
```

#### 2. Coingecko Service (`coingeckoService.ts`)
```typescript
interface CoingeckoService {
  searchCoins(query: string): Promise<SearchResult[]>;
  getHistoricalData(coinId: string, days: number): Promise<CandlestickData[]>;
  validateCoinId(coinId: string): boolean;
}
```

#### 3. Chart Data Service (`chartDataService.ts`)
```typescript
interface ChartDataService {
  transformToChartFormat(rawData: any[], provider: DataProvider): CandlestickData[];
  calculateTechnicalIndicators(data: CandlestickData[]): TechnicalIndicators;
}
```

## Data Models

### Core Data Types

```typescript
// Data Provider Types
type DataProvider = 'yahoo' | 'coingecko';

// Search Results
interface SearchResult {
  id: string;
  symbol: string;
  name: string;
  type: 'stock' | 'crypto';
  provider: DataProvider;
}

// Candlestick Data
interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Chart Configuration
interface ChartConfig {
  timeframe: '1d' | '1w' | '1m' | '3m' | '1y';
  showVolume: boolean;
  showGrid: boolean;
  theme: 'dark'; // Fixed to dark theme
}

// Application State
interface AppState {
  selectedProvider: DataProvider;
  selectedSymbol: SearchResult | null;
  chartData: CandlestickData[];
  isLoading: boolean;
  error: string | null;
  chartConfig: ChartConfig;
}
```

### API Response Models

```typescript
// Yahoo Finance API Response
interface YahooApiResponse {
  chart: {
    result: Array<{
      timestamp: number[];
      indicators: {
        quote: Array<{
          open: number[];
          high: number[];
          low: number[];
          close: number[];
          volume: number[];
        }>;
      };
    }>;
  };
}

// Coingecko API Response
interface CoingeckoApiResponse {
  prices: [number, number][];
  market_caps: [number, number][];
  total_volumes: [number, number][];
}
```

## Error Handling

### Error Types and Handling Strategy

1. **Network Errors**
   - Implement retry logic with exponential backoff
   - Display user-friendly "connection issue" messages
   - Provide manual retry options

2. **API Rate Limiting**
   - Detect rate limit responses (429 status codes)
   - Implement request queuing and throttling
   - Display appropriate wait time messages

3. **Invalid Symbols/IDs**
   - Client-side validation before API calls
   - Clear error messages for invalid inputs
   - Suggestions for correct format

4. **CORS Issues**
   - Use proxy services or CORS-enabled endpoints
   - Fallback to alternative data sources if needed
   - Clear messaging about browser limitations

5. **Data Parsing Errors**
   - Robust error handling in data transformation
   - Fallback to cached data when possible
   - Log errors for debugging

### Error Boundary Implementation

```typescript
interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ChartErrorBoundary extends Component<Props, ErrorBoundaryState> {
  // Catches JavaScript errors anywhere in the child component tree
  // Provides fallback UI and error reporting
}
```

## Testing Strategy

### Unit Testing
- **Components**: Test rendering, props handling, and user interactions
- **Services**: Test API calls, data transformation, and error handling
- **Hooks**: Test state management and side effects
- **Utilities**: Test validation functions and data formatters

### Integration Testing
- **API Integration**: Test actual API calls with mock responses
- **Component Integration**: Test component communication and data flow
- **Error Scenarios**: Test error handling across component boundaries

### End-to-End Testing
- **User Workflows**: Test complete user journeys from provider selection to chart display
- **Cross-browser Testing**: Ensure compatibility across major browsers
- **Responsive Testing**: Verify functionality on different screen sizes

### Testing Tools
- **Jest**: Unit and integration testing framework
- **React Testing Library**: Component testing utilities
- **MSW (Mock Service Worker)**: API mocking for tests
- **Cypress**: End-to-end testing (optional)

## Technical Implementation Details

### Charting Library Selection
**Recommended**: Lightweight Chart by TradingView
- Pros: Optimized for financial data, good performance, TypeScript support
- Cons: Limited customization compared to D3.js
- Alternative: Chart.js with financial plugin

### API Integration Approach

#### Yahoo Finance
- **Search Endpoint**: `https://query2.finance.yahoo.com/v1/finance/search`
  - Parameters: `q` (query), `quotesCount`, `newsCount`, `enableFuzzyQuery`
- **Chart Data Endpoint**: `https://query1.finance.yahoo.com/v8/finance/chart/{symbol}`
  - Parameters: `interval` (1d), `period1` (from timestamp), `period2` (to timestamp), `events`
- Handle CORS issues with proxy or browser extensions for development
- Handle rate limiting (typically 60 requests/hour)
- Error handling for invalid symbols and API errors

#### Coingecko
- Use official Coingecko API (free tier: 50 calls/minute)
- No authentication required for basic endpoints
- Built-in CORS support

### State Management
- Use React's built-in useState and useContext for global state
- Custom hooks for complex state logic
- Consider Zustand for more complex state management if needed

### Performance Optimizations
- Implement debounced search (300ms delay)
- Memoize expensive calculations with useMemo
- Lazy load chart components
- Implement virtual scrolling for large datasets
- Cache API responses with appropriate TTL

### Design System & Theme

#### Dark Theme Specifications
- **Primary Background**: `#0a0a0a` (near black)
- **Secondary Background**: `#1a1a1a` (dark gray)
- **Card/Panel Background**: `#2a2a2a` (medium gray)
- **Border Colors**: `#3a3a3a` (subtle borders)
- **Text Primary**: `#ffffff` (white)
- **Text Secondary**: `#b0b0b0` (light gray)
- **Accent Colors**: 
  - Success/Green: `#00d4aa` (mint green)
  - Danger/Red: `#ff4757` (coral red)
  - Warning/Yellow: `#ffa502` (orange)
  - Info/Blue: `#3742fa` (electric blue)

#### Minimalist Design Principles
- **Clean Layout**: Generous white space, minimal visual clutter
- **Typography**: Single font family (Inter or similar), clear hierarchy
- **Iconography**: Simple, outlined icons with consistent stroke width
- **Animations**: Subtle micro-interactions, smooth transitions (200-300ms)
- **Shadows**: Minimal use, soft glows for depth on dark backgrounds

#### Modern UI Elements
- **Buttons**: Rounded corners (8px), subtle hover states, no heavy shadows
- **Input Fields**: Clean borders, focus states with accent colors
- **Cards**: Subtle background elevation, minimal borders
- **Charts**: Clean grid lines, professional color palette for candlesticks
- **Loading States**: Skeleton screens and smooth progress indicators

### Responsive Design Strategy
- Mobile-first approach using CSS Grid and Flexbox
- Breakpoints: 320px (mobile), 768px (tablet), 1024px (desktop)
- Touch-friendly chart interactions on mobile devices
- Collapsible navigation for mobile (hamburger menu)
- Adaptive chart sizing and touch gestures for mobile trading