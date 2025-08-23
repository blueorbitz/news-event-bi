import { ApiClientError } from '../types/api';

/**
 * Error handling utilities for API calls
 */
export class ErrorHandler {
  /**
   * Handles API errors and returns user-friendly messages
   */
  static handleApiError(error: unknown): string {
    if (error instanceof ApiClientError) {
      // Handle specific HTTP status codes
      switch (error.status) {
        case 400:
          return error.response?.error.message || 'Invalid request. Please check your input.';
        case 401:
          return 'Authentication required. Please log in.';
        case 403:
          return 'Access denied. You do not have permission to perform this action.';
        case 404:
          return 'The requested resource was not found.';
        case 500:
          return 'Server error. Please try again later.';
        case 0:
          return 'Network error. Please check your connection.';
        default:
          return error.message || 'An unexpected error occurred.';
      }
    }

    if (error instanceof Error) {
      return error.message;
    }

    return 'An unknown error occurred.';
  }

  /**
   * Logs errors for debugging purposes
   */
  static logError(error: unknown, context?: string): void {
    const prefix = context ? `[${context}]` : '[API Error]';
    
    if (error instanceof ApiClientError) {
      console.error(`${prefix} Status: ${error.status}`, {
        message: error.message,
        response: error.response,
        stack: error.stack,
      });
    } else {
      console.error(`${prefix}`, error);
    }
  }

  /**
   * Determines if an error is retryable
   */
  static isRetryableError(error: unknown): boolean {
    if (error instanceof ApiClientError) {
      // Retry on server errors and network errors
      return error.status >= 500 || error.status === 0;
    }
    return false;
  }

  /**
   * Creates a standardized error response for UI components
   */
  static createErrorResponse(error: unknown, context?: string): {
    message: string;
    isRetryable: boolean;
    originalError: unknown;
  } {
    const message = this.handleApiError(error);
    const isRetryable = this.isRetryableError(error);
    
    // Log the error for debugging
    this.logError(error, context);

    return {
      message,
      isRetryable,
      originalError: error,
    };
  }
}

/**
 * Higher-order function to wrap API calls with error handling
 */
export function withErrorHandling<T extends any[], R>(
  apiCall: (...args: T) => Promise<R>,
  context?: string
) {
  return async (...args: T): Promise<R | null> => {
    try {
      return await apiCall(...args);
    } catch (error) {
      const errorResponse = ErrorHandler.createErrorResponse(error, context);
      
      // You can customize this behavior based on your needs
      // For now, we'll re-throw the error with additional context
      throw new Error(errorResponse.message);
    }
  };
}