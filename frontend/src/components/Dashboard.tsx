import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { StockData, DashboardData, CategoryChartData } from '../types';

const API_BASE = 'http://localhost:5000/api';

const formatCurrency = (amount: number): string => {
  return `£${amount.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatNumber = (number: number): string => {
  return number.toLocaleString('en-GB');
};

interface DashboardProps {
  stockData: StockData;
}

const Dashboard: React.FC<DashboardProps> = ({ stockData }) => {
  const [metrics, setMetrics] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async (): Promise<void> => {
    try {
      const response = await axios.get<DashboardData>(`${API_BASE}/analytics/dashboard`);
      setMetrics(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setLoading(false);
    }
  };

  if (loading || !metrics) {
    return <div className="loading">Loading dashboard...</div>;
  }

  const categoryData: CategoryChartData[] = [
    { category: 'Chairs', sales: (metrics.category_performance?.Chairs || 0) / 10 },
    { category: 'Sofas', sales: (metrics.category_performance?.Sofas || 0) / 10 },
    { category: 'Tables', sales: (metrics.category_performance?.Tables || 0) / 10 }
  ];

  return (
    <div className="dashboard-modern">
      
      {/* Hero Metrics */}
      <div className="hero-metrics">
        <div className="hero-metric-card">
          <div className="hero-metric-label">Total Sales</div>
          <div className="hero-metric-value">{formatCurrency(metrics.metrics.total_sales / 10)}</div>
          <div className="hero-metric-change positive">↑ 12.5% from last period</div>
        </div>
        
        <div className="hero-metric-card">
          <div className="hero-metric-label">Units Sold</div>
          <div className="hero-metric-value">{formatNumber(Math.floor(metrics.metrics.total_units / 10))}</div>
          <div className="hero-metric-change positive">↑ 8.3% from last period</div>
        </div>
        
        <div className="hero-metric-card">
          <div className="hero-metric-label">Avg Transaction Value</div>
          <div className="hero-metric-value">{formatCurrency(metrics.metrics.avg_transaction_value)}</div>
          <div className="hero-metric-change positive">↑ 5.2% from last period</div>
        </div>
      </div>

      {/* Alerts Section */}
      {(metrics.alerts?.slow_movers?.length > 0 || metrics.alerts?.low_stock?.length > 0) && (
        <div className="alerts-modern">
          <h3>Alerts Requiring Attention</h3>
          <div className="alert-cards">
            {metrics.alerts?.low_stock?.length > 0 && (
              <div className="alert-card urgent">
                <div className="alert-header">
                  <span className="alert-icon"></span>
                  <strong>Low Inventory</strong>
                </div>
                <p>{metrics.alerts.low_stock.length} items have fewer than 8 units in stock</p>
                <div className="alert-items">
                  {metrics.alerts.low_stock.slice(0, 3).map(item => (
                    <div key={item.product_code} className="alert-item-row">
                      <span>{item.name}</span>
                      <span className="alert-stock-level">{item.current_stock} units</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {metrics.alerts?.slow_movers?.length > 0 && (
              <div className="alert-card warning">
                <div className="alert-header">
                  <span className="alert-icon"></span>
                  <strong>Underperforming Items</strong>
                </div>
                <p>{metrics.alerts.slow_movers.length} items averaging below 7 units per week</p>
                <div className="alert-items">
                  {metrics.alerts.slow_movers.slice(0, 3).map(item => (
                    <div key={item.product_code} className="alert-item-row">
                      <span>{item.name}</span>
                      <span className="alert-stock-level">{item.avg_weekly_sales}/week</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="dashboard-grid">
        
        {/* Top Performers */}
        <div className="dashboard-section">
          <h3>Top Performing Products</h3>
          <div className="top-performers-list">
            {metrics.top_performers.slice(0, 5).map((item, index) => (
              <div key={item.product_code} className="performer-row">
                <div className="performer-rank-badge">{index + 1}</div>
                <div className="performer-details">
                  <div className="performer-name">{item.name}</div>
                  <div className="performer-meta">{item.category} • {item.colour}</div>
                </div>
                <div className="performer-stats">
                  <div className="stat-value">{formatNumber(Math.floor(item.total_units / 10))}</div>
                  <div className="stat-label">units</div>
                </div>
                <div className="performer-stats">
                  <div className="stat-value">{formatCurrency(item.total_revenue / 10)}</div>
                  <div className="stat-label">revenue</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Category Performance Chart */}
        <div className="dashboard-section">
          <h3>Sales by Category</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="category" />
              <YAxis />
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
              <Legend />
              <Bar dataKey="sales" fill="#8B4513" name="Sales (£)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
