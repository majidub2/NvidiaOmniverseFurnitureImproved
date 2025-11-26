import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { StockData, Insight, DashboardData } from '../types';

const API_BASE = 'http://localhost:5000/api';

const formatCurrency = (amount: number): string => {
  return `£${amount.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

const formatNumber = (number: number): string => {
  return number.toLocaleString('en-GB');
};

interface AnalyticsProps {
  stockData: StockData;
}

interface ProductStats {
  totalUnits: number;
  totalRevenue: number;
  avgWeeklySales: string;
  currentStock: number;
  chartMax: number;
}

const Analytics: React.FC<AnalyticsProps> = ({ stockData }) => {
  const [selectedProductCode, setSelectedProductCode] = useState<string>('');
  const [timePeriod, setTimePeriod] = useState<string>('all');
  const [insights, setInsights] = useState<Insight | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [metrics, setMetrics] = useState<DashboardData | null>(null);

  useEffect(() => {
    fetchOverallMetrics();
  }, []);

  const fetchOverallMetrics = async (): Promise<void> => {
    try {
      const response = await axios.get<DashboardData>(`${API_BASE}/analytics/dashboard`);
      setMetrics(response.data);
    } catch (error) {
      console.error('Error fetching metrics:', error);
    }
  };

  const handleGenerateInsights = async (): Promise<void> => {
    if (!selectedProductCode) {
      alert('Please select a product first');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post<{ insight: Insight }>(`${API_BASE}/analytics/insights`, {
        product_code: selectedProductCode,
        time_period: timePeriod
      });
      setInsights(response.data.insight);
    } catch (error) {
      console.error('Error generating insights:', error);
      alert('Failed to generate insights');
    }
    setLoading(false);
  };

  const handleAssignToTeam = async (): Promise<void> => {
    if (!insights || !insights.recommendation) return;
    
    try {
      await axios.post(`${API_BASE}/recommendations/create`, {
        action: insights.recommendation.action,
        reason: insights.recommendation.reason,
        product_code: insights.recommendation.product_code
      });
      alert('Recommendation added to Team tab! You can now assign it to a team member.');
    } catch (error) {
      console.error('Error creating recommendation:', error);
      alert('Failed to create recommendation');
    }
  };

  const getFilteredWeekData = (weeklyData: any[]) => {
    if (!weeklyData) return [];
    if (timePeriod === 'all') return weeklyData;
    
    const ranges: { [key: string]: [number, number] } = {
      'q1': [0, 3],
      'q2': [4, 7],
      'recent': [5, 7]
    };
    
    const [start, end] = ranges[timePeriod] || [0, weeklyData.length - 1];
    return weeklyData.slice(start, end + 1);
  };

  const calculateProductStats = (productData: any): ProductStats | null => {
    if (!productData || !productData.weekly_data) return null;

    const filteredData = getFilteredWeekData(productData.weekly_data);
    const totalUnits = filteredData.reduce((sum: number, week: any) => sum + week.units_sold, 0);
    const totalRevenue = filteredData.reduce((sum: number, week: any) => sum + week.revenue, 0);
    const avgWeeklySales = totalUnits / filteredData.length;
    const currentStock = productData.weekly_data[productData.weekly_data.length - 1].stock_level;

    const maxUnits = Math.max(...filteredData.map((w: any) => w.units_sold));
    const maxStock = Math.max(...filteredData.map((w: any) => w.stock_level));
    const chartMax = Math.max(maxUnits, maxStock) * 1.2;

    return {
      totalUnits,
      totalRevenue,
      avgWeeklySales: avgWeeklySales.toFixed(1),
      currentStock,
      chartMax: Math.ceil(chartMax / 5) * 5
    };
  };

  if (!metrics) {
    return <div className="loading">Loading analytics...</div>;
  }

  return (
    <div className="analytics-container">
      <h2 className="section-title">Analytics & Performance</h2>

      {/* Overall Store Metrics */}
      <div className="analytics-metrics-section">
        <h3>Store Overview</h3>
        <div className="metrics-grid">
          <div className="metric-card">
            <span className="metric-label">Total Sales</span>
            <span className="metric-value">{formatCurrency(metrics.metrics.total_sales / 10)}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Units Sold</span>
            <span className="metric-value">{formatNumber(Math.floor(metrics.metrics.total_units / 10))}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Transactions</span>
            <span className="metric-value">{formatNumber(Math.floor(metrics.metrics.total_transactions / 10))}</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Avg Transaction</span>
            <span className="metric-value">{formatCurrency(metrics.metrics.avg_transaction_value)}</span>
          </div>
        </div>
      </div>

      {/* Product Analysis Section */}
      <div className="product-analysis-section">
        <h3>Product Analysis</h3>

        {/* Clean Controls */}
        <div className="analytics-controls-clean">
          <div className="control-group">
            <label>Select Product</label>
            <select 
              value={selectedProductCode} 
              onChange={(e) => setSelectedProductCode(e.target.value)}
              className="select-clean"
            >
              <option value="">Choose a product...</option>
              {Object.keys(stockData).map(productCode => (
                <option key={productCode} value={productCode}>
                  {productCode} - {stockData[productCode].name}
                </option>
              ))}
            </select>
          </div>

          <div className="control-group">
            <label>Time Period</label>
            <select 
              value={timePeriod} 
              onChange={(e) => setTimePeriod(e.target.value)}
              className="select-clean"
            >
              <option value="all">All Weeks (Oct 1 - Nov 25)</option>
              <option value="q1">Weeks 1-4 (Oct 1 - Oct 28)</option>
              <option value="q2">Weeks 5-8 (Oct 29 - Nov 25)</option>
              <option value="recent">Recent (Weeks 6-8)</option>
            </select>
          </div>

          <button 
            className="btn-generate-insights"
            onClick={handleGenerateInsights}
            disabled={loading || !selectedProductCode}
          >
            {loading ? 'Generating...' : 'Generate AI Insights'}
          </button>
        </div>

        {/* Product Details & Chart */}
        {selectedProductCode && stockData[selectedProductCode] && (
          <>
            {/* Product Info Cards */}
            <div className="product-details-grid">
              <div className="detail-card">
                <span className="detail-label">Product</span>
                <span className="detail-value">{stockData[selectedProductCode].name}</span>
              </div>
              <div className="detail-card">
                <span className="detail-label">Category</span>
                <span className="detail-value">{stockData[selectedProductCode].category}</span>
              </div>
              <div className="detail-card">
                <span className="detail-label">Colour</span>
                <span className="detail-value">{stockData[selectedProductCode].colour}</span>
              </div>
              <div className="detail-card">
                <span className="detail-label">Price</span>
                <span className="detail-value">{formatCurrency(stockData[selectedProductCode].selling_price)}</span>
              </div>
              <div className="detail-card">
                <span className="detail-label">Margin</span>
                <span className="detail-value">{stockData[selectedProductCode].margin_percentage}%</span>
              </div>
            </div>

            {/* Stats */}
            {(() => {
              const stats = calculateProductStats(stockData[selectedProductCode]);
              return stats ? (
                <div className="product-stats-spaced">
                  <div className="stat-box">
                    <span className="stat-label">Avg Weekly Sales (Selected Period)</span>
                    <span className="stat-number">{stats.avgWeeklySales} units/week</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Total Units (Selected Period)</span>
                    <span className="stat-number">{formatNumber(stats.totalUnits)} units</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Total Revenue (Selected Period)</span>
                    <span className="stat-number">{formatCurrency(stats.totalRevenue)}</span>
                  </div>
                  <div className="stat-box">
                    <span className="stat-label">Current Stock</span>
                    <span className="stat-number">{stats.currentStock} units</span>
                  </div>
                </div>
              ) : null;
            })()}

            {/* Chart with Dynamic Y-axis */}
            <div className="chart-section">
              <h4>Performance Chart</h4>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={getFilteredWeekData(stockData[selectedProductCode].weekly_data)}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="week_start" />
                  <YAxis 
                    yAxisId="left"
                    domain={[0, calculateProductStats(stockData[selectedProductCode])?.chartMax || 'auto']}
                    label={{ value: 'Units', angle: -90, position: 'insideLeft' }}
                  />
                  <YAxis 
                    yAxisId="right" 
                    orientation="right"
                    domain={[0, calculateProductStats(stockData[selectedProductCode])?.chartMax || 'auto']}
                    label={{ value: 'Stock', angle: 90, position: 'insideRight' }}
                  />
                  <Tooltip />
                  <Legend />
                  <Line 
                    yAxisId="left"
                    type="monotone" 
                    dataKey="units_sold" 
                    stroke="#8B4513" 
                    strokeWidth={2}
                    name="Units Sold"
                  />
                  <Line 
                    yAxisId="right"
                    type="monotone" 
                    dataKey="stock_level" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    name="Stock Level"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </>
        )}
      </div>

      {/* AI Insights Section */}
      {insights && (
        <div className="insights-section">
          <h3>AI Analysis</h3>
          
          {/* Analysis Paragraph */}
          <div className="insight-analysis-box">
            <div className="insight-header-meta">
              <span className="insight-product">{insights.product_name}</span>
              <span className="insight-period">{insights.time_period}</span>
            </div>
            <p className="insight-paragraph">{insights.analysis}</p>
          </div>

          {/* Single Recommendation */}
          {insights.recommendation && (
            <div className="recommendation-box">
              <h4>Recommendation</h4>
              <div className="recommendation-content">
                <p className="recommendation-action"><strong>Action:</strong> {insights.recommendation.action}</p>
                <p className="recommendation-reason"><strong>Rationale:</strong> {insights.recommendation.reason}</p>
              </div>
              <button 
                className="action-btn primary"
                onClick={handleAssignToTeam}
              >
                Assign to Team
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stock Summary Table */}
      <div className="stock-summary-section">
        <h3>Stock Summary</h3>
        <div className="table-container">
          <table className="stock-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Name</th>
                <th>Category</th>
                <th>Colour</th>
                <th>Price</th>
                <th>Margin %</th>
                <th>Stock</th>
                <th>Avg Weekly Sales</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(stockData).map(([productCode, data]) => {
                const currentStock = data.weekly_data[data.weekly_data.length - 1].stock_level;
                const totalUnits = data.weekly_data.reduce((sum, w) => sum + w.units_sold, 0);
                const avgSales = (totalUnits / data.weekly_data.length).toFixed(1);
                const status = currentStock < 8 ? 'low-stock' : Number(avgSales) < 7 ? 'slow-mover' : 'good';
                
                return (
                  <tr key={productCode}>
                    <td><strong>{productCode}</strong></td>
                    <td>{data.name}</td>
                    <td>{data.category}</td>
                    <td>{data.colour}</td>
                    <td>{formatCurrency(data.selling_price)}</td>
                    <td>{data.margin_percentage}%</td>
                    <td className={status}>{currentStock}</td>
                    <td>{avgSales}</td>
                    <td>
                      <span className={`status-badge ${status}`}>
                        {status === 'low-stock' ? 'Low Stock' : 
                         status === 'slow-mover' ? 'Slow Mover' : 'Good'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
