import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Navigation, Home, About, DataProviderSelectorDemo, CandlestickChartDemo } from './components';
import './App.css';

const App: React.FC = () => {
  return (
    <Router>
      <div className="app">
        <Navigation />
        <main style={{ padding: '0 1rem' }}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/demo" element={<DataProviderSelectorDemo />} />
            <Route path="/chart-demo" element={<CandlestickChartDemo />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
