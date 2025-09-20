import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  PieChart, Pie, Cell, ResponsiveContainer 
} from 'recharts';
import { FileText, FileCheck, DollarSign, TrendingUp } from 'lucide-react';
import './UsageCounter.css';

const UsageCounter = ({ stats }) => {
  if (!stats) {
    return <div className="loading">Loading usage statistics...</div>;
  }

  const costData = [
    { name: 'Documents', value: stats.documents_analyzed * 0.50, count: stats.documents_analyzed },
    { name: 'Reports', value: stats.reports_generated * 1.00, count: stats.reports_generated }
  ];

  const COLORS = ['#3b82f6', '#10b981'];

  const monthlyData = [
    { month: 'Current', documents: stats.documents_analyzed, reports: stats.reports_generated }
  ];

  return (
    <div className="usage-counter">
      <div className="usage-header">
        <h2>Usage & Billing Dashboard</h2>
        <p>Track your document analysis usage and costs</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#eff6ff' }}>
            <FileText size={24} color="#3b82f6" />
          </div>
          <div className="stat-content">
            <h3>{stats.documents_analyzed}</h3>
            <p>Documents Analyzed</p>
            <span className="stat-cost">${(stats.documents_analyzed * 0.50).toFixed(2)}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#f0fdf4' }}>
            <FileCheck size={24} color="#10b981" />
          </div>
          <div className="stat-content">
            <h3>{stats.reports_generated}</h3>
            <p>Reports Generated</p>
            <span className="stat-cost">${(stats.reports_generated * 1.00).toFixed(2)}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fef3c7' }}>
            <DollarSign size={24} color="#f59e0b" />
          </div>
          <div className="stat-content">
            <h3>${stats.total_cost?.toFixed(2) || '0.00'}</h3>
            <p>Total Cost</p>
            <span className="stat-cost">All Time</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon" style={{ backgroundColor: '#fce7f3' }}>
            <TrendingUp size={24} color="#ec4899" />
          </div>
          <div className="stat-content">
            <h3>${stats.current_month_cost?.toFixed(2) || '0.00'}</h3>
            <p>This Month</p>
            <span className="stat-cost">Current Period</span>
          </div>
        </div>
      </div>

      <div className="charts-container">
        <div className="chart-card">
          <h3>Cost Breakdown</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={costData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value, count }) => `${name}: $${value.toFixed(2)} (${count})`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {costData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-card">
          <h3>Usage Overview</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="documents" fill="#3b82f6" name="Documents" />
              <Bar dataKey="reports" fill="#10b981" name="Reports" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="pricing-info">
        <h3>Pricing Information</h3>
        <div className="pricing-table">
          <div className="pricing-row">
            <span>Document Analysis</span>
            <span className="price">$0.50 per document</span>
          </div>
          <div className="pricing-row">
            <span>Report Generation</span>
            <span className="price">$1.00 per report</span>
          </div>
          <div className="pricing-row">
            <span>External Monitoring</span>
            <span className="price">Included</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UsageCounter;