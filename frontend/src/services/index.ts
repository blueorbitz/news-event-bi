// Export API client and error handling utilities
export { default as apiClient } from './apiClient';
export { ErrorHandler, withErrorHandling } from './errorHandler';

// Re-export types for convenience
export type {
  ApiResponse,
  ApiError,
  HttpMethod,
  RequestConfig,
} from '../types/api';

export { ApiClientError } from '../types/api';