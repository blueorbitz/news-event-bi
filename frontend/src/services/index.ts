// Export API client and error handling utilities
export { default as apiClient } from './apiClient';
export { ErrorHandler, withErrorHandling } from './errorHandler';
export { default as ApiService } from './apiService';

// Re-export types for convenience
export type {
  ApiResponse,
  ApiError,
  HttpMethod,
  RequestConfig,
} from '../types/api';

export { ApiClientError } from '../types/api';