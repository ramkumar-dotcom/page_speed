import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { settingsAPI } from '../services/api';
import './Playground.css';

const Playground = () => {
  const { user } = useAuth();
  const iframeRef = useRef(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [iframeKey, setIframeKey] = useState(0);

  const demoUrl = `http://localhost:5001/api/tool/demo?key=${user?.apiKey}`;

  useEffect(() => {
    fetchSettings();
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

  const handleToggle = async (field) => {
    const newSettings = {
      ...settings,
      [field]: !settings[field]
    };
    setSettings(newSettings);
    
    setSaving(true);
    try {
      await settingsAPI.updateSettings(newSettings);
    } catch (error) {
      console.error('Failed to save settings:', error);
      // Revert on error
      setSettings(settings);
    } finally {
      setSaving(false);
    }
  };

  const reloadDemo = () => {
    setIframeKey(prev => prev + 1);
  };

  const openInNewTab = () => {
    window.open(demoUrl, '_blank');
  };

  if (loading) {
    return <div className="loading">Loading playground...</div>;
  }

  return (
    <div className="playground">
      {/* Settings Panel */}
      <aside className="settings-panel">
        <div className="panel-header">
          <h2>⚙️ Settings</h2>
          <p>Toggle settings and see changes live</p>
        </div>

        <div className="settings-list">
          <div className="setting-group">
            <h3>Master Control</h3>
            <label className="toggle-setting">
              <span className="setting-label">
                <span className="icon">⚡</span>
                Enable SpeedBoost
              </span>
              <input
                type="checkbox"
                checked={settings?.enabled || false}
                onChange={() => handleToggle('enabled')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>

          <div className="setting-group">
            <h3>Image Optimization</h3>
            <label className="toggle-setting">
              <span className="setting-label">
                <span className="icon">🖼️</span>
                Lazy Load Images
              </span>
              <input
                type="checkbox"
                checked={settings?.lazyLoadImages || false}
                onChange={() => handleToggle('lazyLoadImages')}
              />
              <span className="toggle-slider"></span>
            </label>
            <p className="setting-description">
              Defers loading of off-screen images until user scrolls to them
            </p>
          </div>

          <div className="setting-group">
            <h3>Video & Iframe Optimization</h3>
            <label className="toggle-setting">
              <span className="setting-label">
                <span className="icon">🎬</span>
                Lazy Load Videos
              </span>
              <input
                type="checkbox"
                checked={settings?.lazyLoadVideos || false}
                onChange={() => handleToggle('lazyLoadVideos')}
              />
              <span className="toggle-slider"></span>
            </label>
            <p className="setting-description">
              Lazy loads YouTube, Vimeo embeds and video elements
            </p>
          </div>

          <div className="setting-group">
            <h3>JavaScript Optimization</h3>
            <label className="toggle-setting">
              <span className="setting-label">
                <span className="icon">📜</span>
                Defer Scripts
              </span>
              <input
                type="checkbox"
                checked={settings?.deferJs || false}
                onChange={() => handleToggle('deferJs')}
              />
              <span className="toggle-slider"></span>
            </label>
            <p className="setting-description">
              Load scripts after page render
            </p>
            {settings?.deferJs && (
              <p className="setting-warning">
                ⚠️ Manage whitelist in Settings page
              </p>
            )}
          </div>
        </div>

        <div className="how-to-test">
          <h3>🧪 How to Test</h3>
          <ol>
            <li>Toggle settings above</li>
            <li>Click <strong>Reload Demo</strong></li>
            <li>Scroll down in the demo to see lazy loading</li>
            <li>Open DevTools → Network tab to see deferred requests</li>
          </ol>
        </div>

        <div className="panel-actions">
          <button onClick={reloadDemo} className="btn btn-primary btn-full">
            🔄 Reload Demo
          </button>
          <button onClick={openInNewTab} className="btn btn-secondary btn-full">
            ↗️ Open in New Tab
          </button>
        </div>

        {saving && (
          <div className="saving-indicator">
            💾 Saving...
          </div>
        )}
      </aside>

      {/* Demo Preview */}
      <main className="demo-container">
        <div className="demo-header">
          <h1>🧪 Playground</h1>
          <p>Test your SpeedBoost settings on this demo page</p>
          <div className="demo-url">
            <span>Demo URL:</span>
            <code>{demoUrl}</code>
          </div>
        </div>
        
        <div className="demo-frame-container">
          <iframe
            key={iframeKey}
            ref={iframeRef}
            src={demoUrl}
            title="SpeedBoost Demo"
            className="demo-iframe"
          />
        </div>

        <div className="demo-tips">
          <h4>💡 Tips</h4>
          <ul>
            <li>Toggle settings on the left panel</li>
            <li>Click "Reload Demo" to see changes</li>
            <li>Scroll down in the demo to test lazy loading</li>
            <li>Open DevTools (F12) to see performance metrics</li>
          </ul>
        </div>
      </main>
    </div>
  );
};

export default Playground;
