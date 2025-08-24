/**
 * Service configuration for development and production
 * 
 * This file allows easy switching between mock and real services
 * for development and testing purposes.
 */

import { yahooFinanceService } from '../services/yahooFinanceService';
import { mockYahooFinanceService } from '../services/mockYahooFinanceService';

// Configuration flags
const isDevelopment = import.meta.env.DEV;
const useMockServices = import.meta.env.VITE_USE_MOCK_SERVICES === 'true' || isDevelopment;

/**
 * Get the appropriate Yahoo Finance service based on configuration
 * 
 * In development mode or when VITE_USE_MOCK_SERVICES=true, 
 * uses mock service to avoid CORS and ad-blocker issues.
 * 
 * In production, uses real Yahoo Finance service (requires backend proxy).
 */
export const getYahooFinanceService = () => {
  if (useMockServices) {
    console.log('🔧 Using Mock Yahoo Finance Service for development');
    return mockYahooFinanceService;
  } else {
    console.log('🌐 Using Real Yahoo Finance Service');
    return yahooFinanceService;
  }
};

/**
 * Service configuration object
 */
export const serviceConfig = {
  useMockServices,
  isDevelopment,
  yahooFinance: getYahooFinanceService(),
};

export default serviceConfig;