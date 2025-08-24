// Application constants and configuration

// API Endpoints
export const API_ENDPOINTS = {
  YAHOO_SEARCH: 'https://query2.finance.yahoo.com/v1/finance/search',
  YAHOO_CHART: 'https://query1.finance.yahoo.com/v8/finance/chart',
  COINGECKO_SEARCH: 'https://api.coingecko.com/api/v3/search',
  COINGECKO_CHART: 'https://api.coingecko.com/api/v3/coins',
} as const;

// Default Configuration
export const DEFAULT_CONFIG = {
  SEARCH_DEBOUNCE_MS: 300,
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY_MS: 1000,
  DEFAULT_TIMEFRAME: '1d' as const,
  DEFAULT_PROVIDER: 'yahoo' as const,
} as const;

// Theme Configuration
export const THEME = {
  COLORS: {
    PRIMARY_BG: '#0a0a0a',
    SECONDARY_BG: '#1a1a1a',
    CARD_BG: '#2a2a2a',
    BORDER: '#3a3a3a',
    TEXT_PRIMARY: '#ffffff',
    TEXT_SECONDARY: '#b0b0b0',
    SUCCESS: '#00d4aa',
    DANGER: '#ff4757',
    WARNING: '#ffa502',
    INFO: '#3742fa',
  },
  BORDER_RADIUS: '8px',
  TRANSITION_DURATION: '200ms',
} as const;

// Chart Configuration
export const CHART_CONFIG = {
  DEFAULT_HEIGHT: 400,
  MIN_HEIGHT: 300,
  VOLUME_HEIGHT_RATIO: 0.3,
  GRID_COLOR: '#3a3a3a',
  UP_COLOR: '#00d4aa',
  DOWN_COLOR: '#ff4757',
} as const;