import React, { useState, useEffect } from 'react';
import { ApiService, ErrorHandler } from '../services';

interface ServerInfo {
  isOnline: boolean;
  health?: {
    status: string;
    serverTime: string;
    phpVersion: string;
  };
  error?: string;
}

const About: React.FC = () => {
  const [serverInfo, setServerInfo] = useState<ServerInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkServerStatus = async () => {
      try {
        const info = await ApiService.getServerInfo();
        setServerInfo(info);
      } catch (error) {
        setServerInfo({
          isOnline: false,
          error: ErrorHandler.handleApiError(error)
        });
      } finally {
        setLoading(false);
      }
    };

    checkServerStatus();
  }, []);

  const refreshServerStatus = async () => {
    setLoading(true);
    try {
      const info = await ApiService.getServerInfo();
      setServerInfo(info);
    } catch (error) {
      setServerInfo({
        isOnline: false,
        error: ErrorHandler.handleApiError(error)
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>About</h1>
      <p>This is a full-stack web application built with:</p>
      <ul>
        <li>Frontend: Vite + React + TypeScript</li>
        <li>Backend: PHP (minimalistic)</li>
      </ul>

      <div style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '4px' }}>
        <h3>Backend Server Status</h3>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
          <button 
            onClick={refreshServerStatus}
            disabled={loading}
            style={{ 
              padding: '0.5rem 1rem', 
              backgroundColor: '#17a2b8', 
              color: 'white', 
              border: 'none', 
              borderRadius: '4px',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Checking...' : 'Refresh Status'}
          </button>
          
          {serverInfo && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.5rem',
              padding: '0.5rem 1rem',
              borderRadius: '4px',
              backgroundColor: serverInfo.isOnline ? '#d4edda' : '#f8d7da',
              color: serverInfo.isOnline ? '#155724' : '#721c24'
            }}>
              <span style={{ fontSize: '1.2em' }}>
                {serverInfo.isOnline ? '🟢' : '🔴'}
              </span>
              <strong>
                {serverInfo.isOnline ? 'Online' : 'Offline'}
              </strong>
            </div>
          )}
        </div>

        {loading && (
          <div style={{ padding: '0.5rem', backgroundColor: '#fff3cd', color: '#856404', borderRadius: '4px' }}>
            Checking server status...
          </div>
        )}

        {serverInfo && !loading && (
          <div>
            {serverInfo.isOnline && serverInfo.health ? (
              <div style={{ 
                padding: '1rem', 
                backgroundColor: '#f8f9fa', 
                borderRadius: '4px',
                border: '1px solid #dee2e6'
              }}>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>Server Information</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '0.5rem 1rem', fontSize: '0.9em' }}>
                  <strong>Status:</strong>
                  <span>{serverInfo.health.status}</span>
                  
                  <strong>Server Time:</strong>
                  <span>{serverInfo.health.serverTime}</span>
                  
                  <strong>PHP Version:</strong>
                  <span>{serverInfo.health.phpVersion}</span>
                </div>
              </div>
            ) : (
              <div style={{ 
                padding: '1rem', 
                backgroundColor: '#f8d7da', 
                color: '#721c24',
                borderRadius: '4px',
                border: '1px solid #f5c6cb'
              }}>
                <h4 style={{ margin: '0 0 0.5rem 0' }}>Connection Error</h4>
                <p style={{ margin: 0 }}>
                  {serverInfo.error || 'Unable to connect to the backend server.'}
                </p>
                <p style={{ margin: '0.5rem 0 0 0', fontSize: '0.9em' }}>
                  Make sure the PHP backend server is running on <code>http://localhost:8000</code>
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{ marginTop: '2rem', padding: '1rem', border: '1px solid #ccc', borderRadius: '4px' }}>
        <h3>API Architecture</h3>
        <p>The frontend communicates with the backend through a well-structured API service layer:</p>
        
        <div style={{ marginTop: '1rem' }}>
          <h4>Frontend API Layer</h4>
          <ul style={{ fontSize: '0.9em' }}>
            <li><strong>ApiClient:</strong> Low-level HTTP client with fetch API</li>
            <li><strong>ApiService:</strong> High-level service with business logic</li>
            <li><strong>ErrorHandler:</strong> Centralized error handling and logging</li>
            <li><strong>TypeScript Types:</strong> Type-safe API contracts</li>
          </ul>
        </div>

        <div style={{ marginTop: '1rem' }}>
          <h4>Backend Features</h4>
          <ul style={{ fontSize: '0.9em' }}>
            <li><strong>CORS Support:</strong> Configured for development environment</li>
            <li><strong>JSON Handling:</strong> Request/response processing</li>
            <li><strong>Route Parameters:</strong> Dynamic URL parameter extraction</li>
            <li><strong>Error Responses:</strong> Standardized error format</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default About;