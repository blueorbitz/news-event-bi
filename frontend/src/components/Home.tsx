import React, { useState } from 'react';
import { apiClient, ErrorHandler, ApiService } from '../services';
import { useApi } from '../hooks';
import type { ApiResponse } from '../services';

interface TestResult {
  endpoint: string;
  method: string;
  success: boolean;
  data?: any;
  error?: string;
  timestamp: string;
}

const Home: React.FC = () => {
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [jsonInput, setJsonInput] = useState('{"name": "John Doe", "email": "john@example.com"}');

  const addTestResult = (result: TestResult) => {
    setTestResults(prev => [result, ...prev.slice(0, 4)]); // Keep last 5 results
  };

  const testHealthCheck = async () => {
    setLoading(true);
    const timestamp = new Date().toLocaleTimeString();
    
    try {
      const response: ApiResponse = await apiClient.get('/api/health');
      addTestResult({
        endpoint: '/api/health',
        method: 'GET',
        success: true,
        data: response.data,
        timestamp
      });
    } catch (err) {
      const errorMessage = ErrorHandler.handleApiError(err);
      addTestResult({
        endpoint: '/api/health',
        method: 'GET',
        success: false,
        error: errorMessage,
        timestamp
      });
    } finally {
      setLoading(false);
    }
  };

  const testParameterRoute = async () => {
    setLoading(true);
    const timestamp = new Date().toLocaleTimeString();
    const testId = Math.floor(Math.random() * 1000);
    
    try {
      const response: ApiResponse = await apiClient.get(`/api/test/${testId}`);
      addTestResult({
        endpoint: `/api/test/${testId}`,
        method: 'GET',
        success: true,
        data: response.data,
        timestamp
      });
    } catch (err) {
      const errorMessage = ErrorHandler.handleApiError(err);
      addTestResult({
        endpoint: `/api/test/${testId}`,
        method: 'GET',
        success: false,
        error: errorMessage,
        timestamp
      });
    } finally {
      setLoading(false);
    }
  };

  const testMultipleParameters = async () => {
    setLoading(true);
    const timestamp = new Date().toLocaleTimeString();
    const userId = Math.floor(Math.random() * 100);
    const postId = Math.floor(Math.random() * 1000);
    
    try {
      const response: ApiResponse = await apiClient.get(`/api/users/${userId}/posts/${postId}`);
      addTestResult({
        endpoint: `/api/users/${userId}/posts/${postId}`,
        method: 'GET',
        success: true,
        data: response.data,
        timestamp
      });
    } catch (err) {
      const errorMessage = ErrorHandler.handleApiError(err);
      addTestResult({
        endpoint: `/api/users/${userId}/posts/${postId}`,
        method: 'GET',
        success: false,
        error: errorMessage,
        timestamp
      });
    } finally {
      setLoading(false);
    }
  };

  const testJsonPost = async () => {
    setLoading(true);
    const timestamp = new Date().toLocaleTimeString();
    
    try {
      const jsonData = JSON.parse(jsonInput);
      const response: ApiResponse = await apiClient.post('/api/test/json', jsonData);
      addTestResult({
        endpoint: '/api/test/json',
        method: 'POST',
        success: true,
        data: response.data,
        timestamp
      });
    } catch (err) {
      const errorMessage = ErrorHandler.handleApiError(err);
      addTestResult({
        endpoint: '/api/test/json',
        method: 'POST',
        success: false,
        error: errorMessage,
        timestamp
      });
    } finally {
      setLoading(false);
    }
  };

  const testNonExistentRoute = async () => {
    setLoading(true);
    const timestamp = new Date().toLocaleTimeString();
    
    try {
      const response: ApiResponse = await apiClient.get('/api/nonexistent');
      addTestResult({
        endpoint: '/api/nonexistent',
        method: 'GET',
        success: true,
        data: response.data,
        timestamp
      });
    } catch (err) {
      const errorMessage = ErrorHandler.handleApiError(err);
      addTestResult({
        endpoint: '/api/nonexistent',
        method: 'GET',
        success: false,
        error: errorMessage,
        timestamp
      });
    } finally {
      setLoading(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
  };

  return (
    <div>
      <h1>Welcome to Vite + React + PHP Webapp</h1>
      <p>This is the home page of your full-stack application.</p>
      
      <div style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '4px' }}>
        <h3>API Service Layer Demo</h3>
        <p>Test different API endpoints to verify frontend-backend communication:</p>
        
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
          <button 
            onClick={testHealthCheck} 
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#28a745', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            Health Check
          </button>
          
          <button 
            onClick={testParameterRoute} 
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#007bff', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            Test Parameters
          </button>
          
          <button 
            onClick={testMultipleParameters} 
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#6f42c1', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            Multiple Params
          </button>
          
          <button 
            onClick={testNonExistentRoute} 
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#dc3545', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            Test 404
          </button>
          
          <button 
            onClick={clearResults} 
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#6c757d', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            Clear Results
          </button>
        </div>

        <div style={{ marginBottom: '1rem' }}>
          <h4>Test JSON POST Request</h4>
          <textarea
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            style={{ 
              width: '100%', 
              height: '80px', 
              padding: '0.5rem',
              border: '1px solid #ccc',
              borderRadius: '4px',
              fontFamily: 'monospace'
            }}
            placeholder="Enter JSON data to send"
          />
          <button 
            onClick={testJsonPost} 
            disabled={loading}
            style={{ 
              marginTop: '0.5rem',
              padding: '0.5rem 1rem', 
              backgroundColor: '#fd7e14', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            Send JSON POST
          </button>
        </div>

        {loading && (
          <div style={{ padding: '0.5rem', backgroundColor: '#fff3cd', color: '#856404', borderRadius: '4px', marginBottom: '1rem' }}>
            <strong>Loading...</strong> Making API request...
          </div>
        )}
        
        {testResults.length > 0 && (
          <div>
            <h4>Test Results (Latest First)</h4>
            {testResults.map((result, index) => (
              <div 
                key={index}
                style={{ 
                  marginBottom: '1rem', 
                  padding: '0.75rem', 
                  backgroundColor: result.success ? '#d4edda' : '#f8d7da', 
                  color: result.success ? '#155724' : '#721c24', 
                  borderRadius: '4px',
                  border: `1px solid ${result.success ? '#c3e6cb' : '#f5c6cb'}`
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <strong>{result.method} {result.endpoint}</strong>
                  <small>{result.timestamp}</small>
                </div>
                
                {result.success ? (
                  <div>
                    <strong>✅ Success</strong>
                    <pre style={{ 
                      marginTop: '0.5rem', 
                      padding: '0.5rem', 
                      backgroundColor: 'rgba(255,255,255,0.3)', 
                      borderRadius: '4px',
                      fontSize: '0.85em',
                      overflow: 'auto'
                    }}>
                      {JSON.stringify(result.data, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <div>
                    <strong>❌ Error:</strong> {result.error}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '4px' }}>
        <h3>React Hooks API Demo</h3>
        <p>This section demonstrates using React hooks for API calls:</p>
        <HealthCheckDemo />
      </div>
    </div>
  );
};

// Separate component to demonstrate hooks usage
const HealthCheckDemo: React.FC = () => {
  const { data, loading, error, execute } = useApi(() => ApiService.checkHealth(), false);

  return (
    <div style={{ padding: '1rem', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
      <h4>Health Check with useApi Hook</h4>
      <button 
        onClick={execute}
        disabled={loading}
        style={{ 
          padding: '0.5rem 1rem', 
          backgroundColor: '#20c997', 
          color: 'white', 
          border: 'none', 
          borderRadius: '4px',
          cursor: loading ? 'not-allowed' : 'pointer',
          marginBottom: '1rem'
        }}
      >
        {loading ? 'Checking...' : 'Check Health (Hook)'}
      </button>

      {error && (
        <div style={{ 
          padding: '0.5rem', 
          backgroundColor: '#f8d7da', 
          color: '#721c24', 
          borderRadius: '4px',
          marginBottom: '1rem'
        }}>
          <strong>Error:</strong> {error}
        </div>
      )}

      {data && (
        <div style={{ 
          padding: '0.5rem', 
          backgroundColor: '#d4edda', 
          color: '#155724', 
          borderRadius: '4px'
        }}>
          <strong>✅ Backend is healthy!</strong>
          <div style={{ marginTop: '0.5rem', fontSize: '0.9em' }}>
            <div>Status: {data.status}</div>
            <div>Server Time: {data.serverTime}</div>
            <div>PHP Version: {data.phpVersion}</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;