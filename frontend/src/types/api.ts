// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data: T;
  message: string;
  timestamp: string;
}

export interface ApiError {
  success: false;
  error: {
    code: number;
    message: string;
  };
  timestamp: string;
}

// HTTP Method Types
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

// Request Configuration
export interface RequestConfig {
  method?: HttpMethod;
  headers?: Record<string, string>;
  body?: any;
}

// API Client Error Types
export class ApiClientError extends Error {
  status: number;
  response?: ApiError;

  constructor(
    message: string,
    status: number,
    response?: ApiError
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.response = response;
  }
}