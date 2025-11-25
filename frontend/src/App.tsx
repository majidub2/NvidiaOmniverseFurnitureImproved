import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';
import Dashboard from './components/Dashboard';
import Analytics from './components/Analytics';
import TeamManagement from './components/TeamManagement';
import SceneControl from './components/SceneControl';
import { StockData } from './types';

const API_BASE = process.env.REACT_APP_API_BASE || 'http://localhost:5000/api';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [stockData, setStockData] = useState<StockData>({});
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchStockData();
  }, []);

  const fetchStockData = async (): Promise<void> => {
    try {
      const response = await axios.get<StockData>(`${API_BASE}/stock/all`);
      setStockData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching stock data:', error);
      setLoading(false);
    }
  };

  const renderActiveTab = (): JSX.Element => {
    if (loading) {
      return (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading inventory data...</p>
        </div>
      );
    }

    switch (activeTab) {
      case 'dashboard':
        return <Dashboard stockData={stockData} />;
      case 'analytics':
        return <Analytics stockData={stockData} />;
      case 'team':
        return <TeamManagement />;
      case 'scene':
        return <SceneControl />;
      default:
        return <Dashboard stockData={stockData} />;
    }
  };

  return (
    <div className="App">
      <header className="app-header">
        <div className="header-content">
          <h1>AI Visual Merchandiser</h1>
          <p className="subtitle">Powered by Google Gemini AI & NVIDIA Omniverse</p>
        </div>
      </header>

      <nav className="app-nav">
        <button
          className={`nav-button ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button
          className={`nav-button ${activeTab === 'analytics' ? 'active' : ''}`}
          onClick={() => setActiveTab('analytics')}
        >
          Analytics
        </button>
        <button
          className={`nav-button ${activeTab === 'team' ? 'active' : ''}`}
          onClick={() => setActiveTab('team')}
        >
          Team Management
        </button>
        <button
          className={`nav-button ${activeTab === 'scene' ? 'active' : ''}`}
          onClick={() => setActiveTab('scene')}
        >
          3D Scene
        </button>
      </nav>

      <main className="app-main">
        {renderActiveTab()}
      </main>

      <footer className="app-footer">
        <p>© 2024 AI Visual Merchandiser - Infosys Demo Project</p>
      </footer>
    </div>
  );
};

export default App;
