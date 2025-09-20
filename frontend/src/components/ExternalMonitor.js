import React, { useState, useEffect } from 'react';
import { Activity, PlayCircle, StopCircle, RefreshCw, Bell, ExternalLink } from 'lucide-react';
import { toast } from 'react-hot-toast';
import './ExternalMonitor.css';

const ExternalMonitor = () => {
  const [monitoring, setMonitoring] = useState(false);
  const [updates, setUpdates] = useState([]);
  const [sourceUrl, setSourceUrl] = useState('https://college.edu/rules');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (monitoring) {
      const interval = setInterval(fetchUpdates, 10000); // Check every 10 seconds
      return () => clearInterval(interval);
    }
  }, [monitoring]);

  const startMonitoring = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/api/monitor/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source_url: sourceUrl })
      });

      if (response.ok) {
        setMonitoring(true);
        toast.success('External monitoring started');
        fetchUpdates();
      } else {
        throw new Error('Failed to start monitoring');
      }
    } catch (error) {
      toast.error('Failed to start monitoring');
      console.error('Monitoring error:', error);
    } finally {
      setLoading(false);
    }
  };

  const stopMonitoring = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/monitor/stop', {
        method: 'POST'
      });

      if (response.ok) {
        setMonitoring(false);
        toast.success('Monitoring stopped');
      }
    } catch (error) {
      toast.error('Failed to stop monitoring');
    }
  };

  const fetchUpdates = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/monitor/updates');
      const data = await response.json();
      
      if (data.updates && data.updates.length > updates.length) {
        const newUpdates = data.updates.slice(0, data.updates.length - updates.length);
        if (newUpdates.length > 0) {
          toast('New external update detected!', { icon: '🔔' });
        }
      }
      
      setUpdates(data.updates || []);
    } catch (error) {
      console.error('Failed to fetch updates:', error);
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className="external-monitor">
      <div className="monitor-header">
        <h2>External Document Monitor</h2>
        <p>Monitor external documents for changes that might create new conflicts</p>
      </div>

      <div className="monitor-control">
        <div className="url-input-group">
          <label>External Document URL</label>
          <div className="input-with-icon">
            <ExternalLink size={20} />
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="Enter URL to monitor"
              disabled={monitoring}
            />
          </div>
        </div>

        <div className="control-buttons">
          {!monitoring ? (
            <button 
              className="control-btn start"
              onClick={startMonitoring}
              disabled={loading}
            >
              <PlayCircle size={20} />
              {loading ? 'Starting...' : 'Start Monitoring'}
            </button>
          ) : (
            <button 
              className="control-btn stop"
              onClick={stopMonitoring}
            >
              <StopCircle size={20} />
              Stop Monitoring
            </button>
          )}
          
          <button 
            className="control-btn refresh"
            onClick={fetchUpdates}
            disabled={!monitoring}
          >
            <RefreshCw size={20} />
            Refresh
          </button>
        </div>
      </div>

      <div className="monitor-status">
        <div className={`status-indicator ${monitoring ? 'active' : ''}`}>
          <Activity size={20} />
          <span>Status: {monitoring ? 'Active' : 'Inactive'}</span>
        </div>
        
        {monitoring && (
          <div className="monitoring-info">
            <p>Monitoring: {sourceUrl}</p>
            <p>Updates found: {updates.length}</p>
          </div>
        )}
      </div>

      {updates.length > 0 && (
        <div className="updates-section">
          <h3>
            <Bell size={20} />
            Recent Updates
          </h3>
          
          <div className="updates-list">
            {updates.map((update, index) => (
              <div key={index} className="update-card">
                <div className="update-header">
                  <span className="update-type">{update.type}</span>
                  <span className="update-time">
                    {formatTimestamp(update.timestamp)}
                  </span>
                </div>
                
                <div className="update-body">
                  <p className="update-document">
                    <strong>Document:</strong> {update.document}
                  </p>
                  
                  {update.changes && update.changes.map((change, idx) => (
                    <div key={idx} className="change-item">
                      <span className="change-field">{change.field}:</span>
                      <span className="old-value">{change.old_value}</span>
                      <span className="arrow">→</span>
                      <span className="new-value">{change.new_value}</span>
                    </div>
                  ))}
                </div>
                
                <div className="update-footer">
                  <button className="analyze-btn">
                    Analyze Impact
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {monitoring && updates.length === 0 && (
        <div className="no-updates">
          <Activity size={48} />
          <p>No external updates detected yet</p>
          <small>Updates will appear here when external documents change</small>
        </div>
      )}
    </div>
  );
};

export default ExternalMonitor;