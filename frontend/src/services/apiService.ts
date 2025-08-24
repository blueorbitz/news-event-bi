import { apiClient } from './apiClient';
import { ErrorHandler } from './errorHandler';
import type { ApiResponse } from '../types/api';

/**
 * High-level API service that provides convenient methods for common operations
 * This service wraps the basic API client with specific business logic
 */
export class ApiService {
  /**
   * Check if the backend server is healthy and responsive
   */
  static async checkHealth(): Promise<{
    status: string;
    serverTime: string;
    phpVersion: string;
  }> {
    try {
      const response: ApiResponse = await apiClient.get('/api/health');
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'Health Check');
      throw error;
    }
  }

  /**
   * Test route with a single parameter
   */
  static async testWithParameter(id: string | number): Promise<{
    message: string;
    id: string;
    idType: string;
    allParams: Record<string, any>;
  }> {
    try {
      const response: ApiResponse = await apiClient.get(`/api/test/${id}`);
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'Parameter Test');
      throw error;
    }
  }

  /**
   * Test route with multiple parameters
   */
  static async testWithMultipleParameters(
    userId: string | number, 
    postId: string | number
  ): Promise<{
    message: string;
    userId: string;
    postId: string;
    allParams: Record<string, any>;
  }> {
    try {
      const response: ApiResponse = await apiClient.get(`/api/users/${userId}/posts/${postId}`);
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'Multiple Parameters Test');
      throw error;
    }
  }

  /**
   * Send JSON data to the backend for processing
   */
  static async sendJsonData(data: Record<string, any>): Promise<{
    message: string;
    receivedData: Record<string, any>;
    dataKeys: string[];
    requestMethod: string;
  }> {
    try {
      const response: ApiResponse = await apiClient.post('/api/test/json', data);
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'JSON POST Test');
      throw error;
    }
  }

  /**
   * Generic method to make any API call with error handling
   */
  static async makeRequest<T = any>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    endpoint: string,
    data?: any,
    context?: string
  ): Promise<T> {
    try {
      let response: ApiResponse<T>;
      
      switch (method) {
        case 'GET':
          response = await apiClient.get<T>(endpoint);
          break;
        case 'POST':
          response = await apiClient.post<T>(endpoint, data);
          break;
        case 'PUT':
          response = await apiClient.put<T>(endpoint, data);
          break;
        case 'DELETE':
          response = await apiClient.delete<T>(endpoint);
          break;
        default:
          throw new Error(`Unsupported HTTP method: ${method}`);
      }
      
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, context || `${method} ${endpoint}`);
      throw error;
    }
  }

  /**
   * Test connectivity to the backend
   * Returns true if backend is reachable, false otherwise
   */
  static async testConnectivity(): Promise<boolean> {
    try {
      await this.checkHealth();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get backend server information
   */
  static async getServerInfo(): Promise<{
    isOnline: boolean;
    health?: {
      status: string;
      serverTime: string;
      phpVersion: string;
    };
    error?: string;
  }> {
    try {
      const health = await this.checkHealth();
      return {
        isOnline: true,
        health
      };
    } catch (error) {
      return {
        isOnline: false,
        error: ErrorHandler.handleApiError(error)
      };
    }
  }

  /**
   * Yahoo Finance API methods
   */
  
  /**
   * Search for stock symbols using Yahoo Finance
   */
  static async searchYahooSymbols(query: string): Promise<{
    quotes: any[];
    count: number;
    query: string;
  }> {
    try {
      const response: ApiResponse = await apiClient.get(`/api/yahoo/search?q=${encodeURIComponent(query)}`);
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'Yahoo Finance Search');
      throw error;
    }
  }

  /**
   * Get historical data for a stock symbol
   */
  static async getYahooHistoricalData(symbol: string, period: string = '1y'): Promise<{
    chart: {
      result: any[];
    };
  }> {
    try {
      const response: ApiResponse = await apiClient.get(`/api/yahoo/chart/${symbol}?period=${encodeURIComponent(period)}`);
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'Yahoo Finance Historical Data');
      throw error;
    }
  }

  /**
   * Validate a stock symbol
   */
  static async validateYahooSymbol(symbol: string): Promise<{
    symbol: string;
    valid: boolean;
  }> {
    try {
      const response: ApiResponse = await apiClient.get(`/api/yahoo/validate/${symbol}`);
      return response.data;
    } catch (error) {
      ErrorHandler.logError(error, 'Yahoo Finance Symbol Validation');
      throw error;
    }
  }
}

export default ApiService;