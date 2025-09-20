import React, { useState, useEffect } from 'react';
import './App.css';
import FileUpload from './components/FileUpload';
import ConflictReport from './components/ConflictReport';
import UsageCounter from './components/UsageCounter';
import ExternalMonitor from './components/ExternalMonitor';
import { Toaster, toast } from 'react-hot-toast';
import { FileText, AlertTriangle, Activity, DollarSign } from 'lucide-react';

function App() {
  const [analysisId, setAnalysisId] = useState(null);
  const [analysisResults, setAnalysisResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('upload');
  const [usageStats, setUsageStats] = useState(null);

  useEffect(() => {
    fetchUsageStats();
    const interval = setInterval(fetchUsageStats, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchUsageStats = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/usage/default_user');
      const data = await response.json();
      setUsageStats(data);
    } catch (error) {
      console.error('Failed to fetch usage stats:', error);
    }
  };

  const handleUploadComplete = (id) => {
    setAnalysisId(id);
    toast.success('Documents uploaded! Analysis in progress...');
    checkAnalysisStatus(id);
  };

  const checkAnalysisStatus = async (id) => {
    setLoading(true);
    let attempts = 0;
    const maxAttempts = 20;

    const checkStatus = async () => {
      try {
        const response = await fetch(`http://localhost:8000/api/analysis/${id}`);
        const data = await response.json();

        if (data.status === 'completed') {
          setAnalysisResults(data.results);
          setLoading(false);
          toast.success('Analysis completed!');
          fetchUsageStats(); // Update usage stats
        } else if (attempts < maxAttempts) {
          attempts++;
          setTimeout(checkStatus, 2000); // Check again after 2 seconds
        } else {
          setLoading(false);
          toast.error('Analysis timeout. Please try again.');
        }
      } catch (error) {
        setLoading(false);
        toast.error('Failed to fetch analysis results');
      }
    };

    checkStatus();
  };

  return (
    <div className="App">
      <Toaster position="top-right" />
      
      <header className="app-header">
        <div className="header-content">
          <div className="logo-section">
            <FileText size={32} className="logo-icon" />
            <h1>Smart Doc Checker Agent</h1>
          </div>
          
          <div className="header-stats">
            {usageStats && (
              <>
                <div className="stat-item">
                  <FileText size={20} />
                  <span>{usageStats.documents_analyzed} Docs</span>
                </div>
                <div className="stat-item">
                  <AlertTriangle size={20} />
                  <span>{usageStats.reports_generated} Reports</span>
                </div>
                <div className="stat-item">
                  <DollarSign size={20} />
                  <span>${usageStats.total_cost?.toFixed(2) || '0.00'}</span>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <nav className="tab-navigation">
        <button 
          className={`tab-button ${activeTab === 'upload' ? 'active' : ''}`}
          onClick={() => setActiveTab('upload')}
        >
          Upload & Analyze
        </button>
        <button 
          className={`tab-button ${activeTab === 'usage' ? 'active' : ''}`}
          onClick={() => setActiveTab('usage')}
        >
          Usage & Billing
        </button>
        <button 
          className={`tab-button ${activeTab === 'monitor' ? 'active' : ''}`}
          onClick={() => setActiveTab('monitor')}
        >
          External Monitor
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'upload' && (
          <div className="upload-section">
            {!analysisResults ? (
              <>
                <FileUpload onUploadComplete={handleUploadComplete} />
                {loading && (
                  <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Analyzing documents for contradictions...</p>
                  </div>
                )}
              </>
            ) : (
              <ConflictReport 
                results={analysisResults} 
                analysisId={analysisId}
                onNewAnalysis={() => {
                  setAnalysisResults(null);
                  setAnalysisId(null);
                }}
              />
            )}
          </div>
        )}

        {activeTab === 'usage' && (
          <UsageCounter stats={usageStats} />
        )}

        {activeTab === 'monitor' && (
          <ExternalMonitor />
        )}
      </main>

      <footer className="app-footer">
        <p>© 2024 Smart Doc Checker | Powered by AI, Flexprice & Pathway</p>
      </footer>
    </div>
  );
}

export default App;