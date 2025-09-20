import React, { useState } from 'react';
import { AlertTriangle, CheckCircle, Download, RefreshCw, FileText } from 'lucide-react';
import { toast } from 'react-hot-toast';
import './ConflictReport.css';

const ConflictReport = ({ results, analysisId, onNewAnalysis }) => {
  const [generatingReport, setGeneratingReport] = useState(false);
  const [report, setReport] = useState(null);

  const getSeverityColor = (severity) => {
    switch(severity?.toLowerCase()) {
      case 'high': return '#ef4444';
      case 'medium': return '#f59e0b';
      case 'low': return '#10b981';
      default: return '#6b7280';
    }
  };

  const generateReport = async () => {
    setGeneratingReport(true);
    try {
      const response = await fetch('http://localhost:8000/api/generate-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          analysis_id: analysisId,
          user_id: 'default_user'
        })
      });

      if (response.ok) {
        const reportData = await response.json();
        setReport(reportData);
        toast.success('Report generated successfully!');
      } else {
        throw new Error('Failed to generate report');
      }
    } catch (error) {
      toast.error('Failed to generate report');
      console.error('Report generation error:', error);
    } finally {
      setGeneratingReport(false);
    }
  };

  const downloadReport = () => {
    if (!report) return;

    const reportContent = JSON.stringify(report, null, 2);
    const blob = new Blob([reportContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `conflict_report_${report.report_id}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const conflicts = results?.conflicts || [];

  return (
    <div className="conflict-report">
      <div className="report-header">
        <div className="header-left">
          <h2>Analysis Results</h2>
          <p>Found {conflicts.length} potential conflicts</p>
        </div>
        <div className="header-actions">
          <button className="action-btn" onClick={onNewAnalysis}>
            <RefreshCw size={16} />
            New Analysis
          </button>
          {!report ? (
            <button 
              className="action-btn primary"
              onClick={generateReport}
              disabled={generatingReport}
            >
              <FileText size={16} />
              {generatingReport ? 'Generating...' : 'Generate Report'}
            </button>
          ) : (
            <button className="action-btn success" onClick={downloadReport}>
              <Download size={16} />
              Download Report
            </button>
          )}
        </div>
      </div>

      {conflicts.length === 0 ? (
        <div className="no-conflicts">
          <CheckCircle size={48} color="#10b981" />
          <h3>No Conflicts Detected</h3>
          <p>All documents appear to be consistent with each other.</p>
        </div>
      ) : (
        <div className="conflicts-list">
          {conflicts.map((conflict, index) => (
            <div key={index} className="conflict-card">
              <div className="conflict-header">
                <div className="conflict-type">
                  <AlertTriangle 
                    size={20} 
                    color={getSeverityColor(conflict.severity)}
                  />
                  <span className="type-label">{conflict.type}</span>
                </div>
                <span 
                  className="severity-badge"
                  style={{ backgroundColor: getSeverityColor(conflict.severity) }}
                >
                  {conflict.severity}
                </span>
              </div>

              <div className="conflict-body">
                <p className="conflict-description">{conflict.description}</p>
                
                {conflict.documents && (
                  <div className="documents-involved">
                    <strong>Documents:</strong> {conflict.documents.join(', ')}
                  </div>
                )}

                {conflict.statement1 && conflict.statement2 && (
                  <div className="statements-comparison">
                    <div className="statement">
                      <strong>Document 1:</strong>
                      <p>{conflict.statement1}</p>
                    </div>
                    <div className="statement">
                      <strong>Document 2:</strong>
                      <p>{conflict.statement2}</p>
                    </div>
                  </div>
                )}

                {conflict.suggestion && (
                  <div className="suggestion">
                    <strong>Suggested Resolution:</strong>
                    <p>{conflict.suggestion}</p>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {report && (
        <div className="report-summary">
          <h3>Report Summary</h3>
          <div className="summary-stats">
            <div className="stat">
              <span className="stat-value">{report.summary.total_conflicts}</span>
              <span className="stat-label">Total Conflicts</span>
            </div>
            <div className="stat">
              <span className="stat-value" style={{ color: '#ef4444' }}>
                {report.summary.high_severity}
              </span>
              <span className="stat-label">High Severity</span>
            </div>
            <div className="stat">
              <span className="stat-value" style={{ color: '#f59e0b' }}>
                {report.summary.medium_severity}
              </span>
              <span className="stat-label">Medium Severity</span>
            </div>
            <div className="stat">
              <span className="stat-value" style={{ color: '#10b981' }}>
                {report.summary.low_severity}
              </span>
              <span className="stat-label">Low Severity</span>
            </div>
          </div>

          {report.recommendations && (
            <div className="recommendations">
              <h4>Recommendations</h4>
              <ul>
                {report.recommendations.map((rec, index) => (
                  <li key={index}>{rec}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ConflictReport;