import React from 'react';
import { DashboardProvider } from '../contexts/DashboardContext';
import Dashboard from './Dashboard';

/**
 * Dashboard Page component that provides the dashboard context
 * This is the main entry point for the financial chart dashboard
 */
const DashboardPage: React.FC = () => {
  return (
    <DashboardProvider>
      <Dashboard />
    </DashboardProvider>
  );
};

export default DashboardPage;