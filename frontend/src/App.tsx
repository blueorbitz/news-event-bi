import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navigation, Home, About, DataProviderSelectorDemo, CandlestickChartDemo, DashboardPage } from './components';
import './App.css';

const App: React.FC = () => {
  return (
    <Router>
      <div className="app">
        <Navigation />
        <Routes>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/*" element={
            <main style={{ padding: '0 1rem' }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/about" element={<About />} />
                <Route path="/demo" element={<DataProviderSelectorDemo />} />
                <Route path="/chart-demo" element={<CandlestickChartDemo />} />
              </Routes>
            </main>
          } />
        </Routes>
      </div>
    </Router>
  );
};

export default App;
