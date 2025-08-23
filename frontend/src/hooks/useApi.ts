import React, { useState, useCallback } from 'react';
import { ApiService, ErrorHandler } from '../services';

interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

interface UseApiReturn<T> extends UseApiState<T> {
  execute: () => Promise<void>;
  reset: () => void;
}

/**
 * Custom hook for making API calls with loading and error state management
 */
export function useApi<T = any>(
  apiCall: () => Promise<T>,
  executeOnMount: boolean = false
): UseApiReturn<T> {
  const [state, setState] = useState<UseApiState<T>>({
    data: null,
    loading: false,
    error: null,
  });

  const execute = useCallback(async () => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    
    try {
      const result = await apiCall();
      setState({
        data: result,
        loading: false,
        error: null,
      });
    } catch (error) {
      const errorMessage = ErrorHandler.handleApiError(error);
      setState({
        data: null,
        loading: false,
        error: errorMessage,
      });
    }
  }, [apiCall]);

  const reset = useCallback(() => {
    setState({
      data: null,
      loading: false,
      error: null,
    });
  }, []);

  // Execute on mount if requested
  React.useEffect(() => {
    if (executeOnMount) {
      execute();
    }
  }, [execute, executeOnMount]);

  return {
    ...state,
    execute,
    reset,
  };
}

/**
 * Hook specifically for health check API calls
 */
export function useHealthCheck(executeOnMount: boolean = true) {
  return useApi(() => ApiService.checkHealth(), executeOnMount);
}

/**
 * Hook for server connectivity testing
 */
export function useConnectivityTest() {
  return useApi(() => ApiService.testConnectivity(), false);
}

/**
 * Hook for sending JSON data
 */
export function useJsonPost() {
  const [requestData, setRequestData] = useState<Record<string, any> | null>(null);
  
  const apiCall = useCallback(async () => {
    if (!requestData) {
      throw new Error('No data to send');
    }
    return ApiService.sendJsonData(requestData);
  }, [requestData]);

  const { data, loading, error, execute, reset } = useApi(apiCall, false);

  const sendData = useCallback(async (data: Record<string, any>) => {
    setRequestData(data);
    // Execute will be triggered by the useEffect in useApi when requestData changes
    await execute();
  }, [execute]);

  return {
    data,
    loading,
    error,
    sendData,
    reset,
  };
}

export default useApi;