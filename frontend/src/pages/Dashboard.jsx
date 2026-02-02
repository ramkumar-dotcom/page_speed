import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { settingsAPI } from '../services/api';
import './Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scriptStatus, setScriptStatus] = useState(null);
  const [verification, setVerification] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchScriptStatus();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await settingsAPI.getSettings();
      setSettings(response.data.settings);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchScriptStatus = async () => {
    try {
      const response = await settingsAPI.getScriptStatus();
      setScriptStatus(response.data);
    } catch (error) {
      console.error('Failed to fetch script status:', error);
    }
  };

  const handleVerifyInstallation = async (url = null) => {
    setVerifying(true);
    setVerification(null);
    try {
      const response = await settingsAPI.verifyInstallation(url || customUrl || null);
      setVerification(response.data);
      // Also refresh the ping status
      fetchScriptStatus();
    } catch (error) {
      setVerification({
        verified: false,
        status: 'error',
        message: error.response?.data?.message || 'Verification failed. Please try again.'
      });
    } finally {
      setVerifying(false);
    }
  };

  const getVerificationIcon = (status) => {
    switch (status) {
      case 'installed': return '✅';
      case 'wrong_key': return '⚠️';
      case 'not_found': return '❌';
      case 'unreachable': return '🌐';
      case 'timeout': return '⏱️';
      default: return '❓';
    }
  };

  const getVerificationColor = (status) => {
    switch (status) {
      case 'installed': return 'verification-success';
      case 'wrong_key': return 'verification-warning';
      default: return 'verification-error';
    }
  };

  const getActivityIcon = (status) => {
    switch (status) {
      case 'active': return '🟢';
      case 'recent': return '🟡';
      case 'inactive': return '🟠';
      case 'stale': return '🔴';
      default: return '⚪';
    }
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="dashboard">
      <header className="dashboard-header">
        <div>
          <h1>Dashboard</h1>
          <p>Welcome back, {user?.companyName || user?.email}</p>
        </div>
        <div className="quick-actions">
          <Link to="/playground" className="btn btn-primary">🧪 Try Playground</Link>
          <Link to="/settings" className="btn btn-secondary">Configure Settings</Link>
          <Link to="/integration" className="btn btn-secondary">Integration</Link>
        </div>
      </header>

      {/* Script Verification Card */}
      <section className="script-status-section">
        <div className="script-status-card">
          <div className="verification-section">
            <h2>🔍 Verify Script Installation</h2>
            <p className="section-description">
              Check if SpeedBoost is correctly installed on your website
            </p>
            
            <div className="verify-controls">
              {user?.websiteUrl ? (
                <div className="verify-row">
                  <button 
                    onClick={() => handleVerifyInstallation(user.websiteUrl)} 
                    className="btn btn-primary verify-btn"
                    disabled={verifying}
                  >
                    {verifying ? (
                      <>
                        <span className="spinner"></span>
                        Verifying...
                      </>
                    ) : (
                      '✓ Verify Now'
                    )}
                  </button>
                  <span className="verify-url">{user.websiteUrl}</span>
                </div>
              ) : null}
              
              <div className="verify-custom">
                {!showUrlInput && !user?.websiteUrl ? (
                  <button 
                    onClick={() => setShowUrlInput(true)} 
                    className="btn btn-secondary"
                  >
                    Enter Website URL to Verify
                  </button>
                ) : showUrlInput || !user?.websiteUrl ? (
                  <div className="url-input-row">
                    <input
                      type="url"
                      placeholder="https://yourwebsite.com"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      className="url-input"
                    />
                    <button 
                      onClick={() => handleVerifyInstallation()} 
                      className="btn btn-primary"
                      disabled={verifying || !customUrl}
                    >
                      {verifying ? 'Verifying...' : 'Verify'}
                    </button>
                    {user?.websiteUrl && (
                      <button 
                        onClick={() => setShowUrlInput(false)} 
                        className="btn btn-secondary"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                ) : (
                  <button 
                    onClick={() => setShowUrlInput(true)} 
                    className="btn-link"
                  >
                    Or verify a different URL
                  </button>
                )}
              </div>
            </div>

            {/* Verification Result */}
            {verification && (
              <div className={`verification-result ${getVerificationColor(verification.status)}`}>
                <span className="verification-icon">{getVerificationIcon(verification.status)}</span>
                <div className="verification-details">
                  <p className="verification-message">{verification.message}</p>
                  {verification.url && (
                    <p className="verification-url">Checked: {verification.url}</p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Activity Status */}
          <div className="activity-section">
            <h3>📊 Script Activity</h3>
            <div className="activity-status">
              <span className="activity-indicator">{getActivityIcon(scriptStatus?.status)}</span>
              <span className="activity-text">{scriptStatus?.statusMessage}</span>
            </div>
            
            {scriptStatus?.stats && scriptStatus.stats.totalPings > 0 && (
              <div className="script-stats">
                <div className="stat-item">
                  <span className="stat-value">{scriptStatus.stats.pingsLast24h}</span>
                  <span className="stat-label">Pings (24h)</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{scriptStatus.stats.uniqueDomains?.length || 0}</span>
                  <span className="stat-label">Domains</span>
                </div>
                <div className="stat-item">
                  <span className="stat-value">{scriptStatus.stats.totalPings}</span>
                  <span className="stat-label">Total Pings</span>
                </div>
                {scriptStatus.stats.lastPing && (
                  <div className="stat-item last-seen">
                    <span className="stat-label">Last Activity</span>
                    <span className="stat-value-small">
                      {scriptStatus.stats.lastPing.domain || 'Unknown domain'}
                    </span>
                    <span className="stat-time">
                      {new Date(scriptStatus.stats.lastPing.pingedAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Help section if not verified */}
          {(!verification || verification.status !== 'installed') && (
            <div className="install-prompt">
              <p>📦 Need help installing the script?</p>
              <Link to="/integration" className="btn btn-primary">Get Installation Code</Link>
            </div>
          )}
        </div>
      </section>

      <div className="dashboard-grid">
        <div className="status-card">
          <div className="status-icon">{settings?.enabled ? '✅' : '⏸️'}</div>
          <div className="status-info">
            <h3>Optimization Status</h3>
            <p className={settings?.enabled ? 'status-active' : 'status-inactive'}>
              {settings?.enabled ? 'Active' : 'Paused'}
            </p>
          </div>
        </div>

        <div className="status-card">
          <div className="status-icon">🔑</div>
          <div className="status-info">
            <h3>API Key</h3>
            <code className="api-key-preview">{user?.apiKey?.substring(0, 15)}...</code>
          </div>
        </div>

        <div className="status-card">
          <div className="status-icon">🌐</div>
          <div className="status-info">
            <h3>Website</h3>
            <p>{user?.websiteUrl || 'Not configured'}</p>
          </div>
        </div>
      </div>

      <section className="features-status">
        <h2>Active Optimizations</h2>
        <div className="features-grid">
          <div className={`feature-status ${settings?.lazyLoadImages ? 'active' : ''}`}>
            <span className="feature-indicator"></span>
            <span>Lazy Load Images</span>
          </div>
          <div className={`feature-status ${settings?.lazyLoadVideos ? 'active' : ''}`}>
            <span className="feature-indicator"></span>
            <span>Lazy Load Videos</span>
          </div>
          <div className={`feature-status ${settings?.minifyCss ? 'active' : ''}`}>
            <span className="feature-indicator"></span>
            <span>CSS Optimization</span>
          </div>
          <div className={`feature-status ${settings?.minifyJs ? 'active' : ''}`}>
            <span className="feature-indicator"></span>
            <span>JS Optimization</span>
          </div>
          <div className={`feature-status ${settings?.deferJs ? 'active' : ''}`}>
            <span className="feature-indicator"></span>
            <span>Defer JavaScript</span>
          </div>
          <div className={`feature-status ${settings?.preconnectOrigins?.length > 0 ? 'active' : ''}`}>
            <span className="feature-indicator"></span>
            <span>Preconnect Hints ({settings?.preconnectOrigins?.length || 0})</span>
          </div>
        </div>
      </section>

      <section className="quick-start">
        <h2>Quick Start Guide</h2>
        <div className="steps">
          <div className="step">
            <div className="step-number">1</div>
            <div className="step-content">
              <h4>Configure Settings</h4>
              <p>Enable the optimizations you want for your website</p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">2</div>
            <div className="step-content">
              <h4>Copy Integration Code</h4>
              <p>Get the script tag from the Integration page</p>
            </div>
          </div>
          <div className="step">
            <div className="step-number">3</div>
            <div className="step-content">
              <h4>Add to Your Website</h4>
              <p>Paste the script just before the closing &lt;/head&gt; tag</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
