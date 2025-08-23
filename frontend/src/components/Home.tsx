import React, { useState } from 'react';
import { apiClient, ErrorHandler } from '../services';
import type { ApiResponse } from '../services';

const Home: React.FC = () => {
  const [apiData, setApiData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testApiCall = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Example API call - this will fail until backend is implemented
      const response: ApiResponse = await apiClient.get('/api/test');
      setApiData(response.data);
    } catch (err) {
      const errorMessage = ErrorHandler.handleApiError(err);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Welcome to Vite + React + PHP Webapp</h1>
      <p>This is the home page of your full-stack application.</p>
      
      <div style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '4px' }}>
        <h3>API Service Layer Demo</h3>
        <p>Click the button below to test the API service layer:</p>
        
        <button 
          onClick={testApiCall} 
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
          {loading ? 'Testing...' : 'Test API Call'}
        </button>
        
        {error && (
          <div style={{ marginTop: '1rem', padding: '0.5rem', backgroundColor: '#f8d7da', color: '#721c24', borderRadius: '4px' }}>
            <strong>Error:</strong> {error}
          </div>
        )}
        
        {apiData && (
          <div style={{ marginTop: '1rem', padding: '0.5rem', backgroundColor: '#d4edda', color: '#155724', borderRadius: '4px' }}>
            <strong>Success:</strong> <pre>{JSON.stringify(apiData, null, 2)}</pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;