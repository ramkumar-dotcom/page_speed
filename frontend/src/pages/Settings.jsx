import { useState, useEffect } from 'react';
import { settingsAPI } from '../services/api';
import './Settings.css';

const Settings = () => {
  const [settings, setSettings] = useState({
    enabled: true,
    lazyLoadImages: true,
    lazyLoadVideos: true,
    deferJs: false,
    scriptWhitelist: [],
    preconnectOrigins: [],
    cacheDuration: 3600
  });
  const [newOrigin, setNewOrigin] = useState('');
  const [newWhitelistItem, setNewWhitelistItem] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await settingsAPI.getSettings();
      setSettings(response.data.settings);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to load settings' });
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (field) => {
    setSettings(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleAddOrigin = () => {
    if (!newOrigin) return;
    
    try {
      const url = new URL(newOrigin);
      const origin = url.origin;
      
      if (!settings.preconnectOrigins.includes(origin)) {
        setSettings(prev => ({
          ...prev,
          preconnectOrigins: [...prev.preconnectOrigins, origin]
        }));
      }
      setNewOrigin('');
    } catch {
      setMessage({ type: 'error', text: 'Please enter a valid URL' });
    }
  };

  const handleRemoveOrigin = (origin) => {
    setSettings(prev => ({
      ...prev,
      preconnectOrigins: prev.preconnectOrigins.filter(o => o !== origin)
    }));
  };

  const handleAddWhitelistItem = () => {
    if (!newWhitelistItem.trim()) return;
    
    const item = newWhitelistItem.trim();
    if (!settings.scriptWhitelist.includes(item)) {
      setSettings(prev => ({
        ...prev,
        scriptWhitelist: [...prev.scriptWhitelist, item]
      }));
    }
    setNewWhitelistItem('');
  };

  const handleRemoveWhitelistItem = (item) => {
    setSettings(prev => ({
      ...prev,
      scriptWhitelist: prev.scriptWhitelist.filter(i => i !== item)
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      await settingsAPI.updateSettings(settings);
      setMessage({ type: 'success', text: 'Settings saved successfully!' });
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to save settings' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading settings...</div>;
  }

  return (
    <div className="settings-page">
      <header className="settings-header">
        <h1>Optimization Settings</h1>
        <p>Configure how SpeedBoost optimizes your website</p>
      </header>

      {message.text && (
        <div className={`message ${message.type}`}>{message.text}</div>
      )}

      <div className="settings-container">
        <section className="settings-section">
          <div className="section-header">
            <h2>Master Control</h2>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h3>Enable SpeedBoost</h3>
              <p>Turn all optimizations on or off</p>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={() => handleToggle('enabled')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Image Optimization</h2>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h3>Lazy Load Images</h3>
              <p>Defer loading of off-screen images until user scrolls to them</p>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.lazyLoadImages}
                onChange={() => handleToggle('lazyLoadImages')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Video Optimization</h2>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h3>Lazy Load Videos</h3>
              <p>Defer loading of videos and iframes until needed</p>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.lazyLoadVideos}
                onChange={() => handleToggle('lazyLoadVideos')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>JavaScript Optimization</h2>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h3>Defer JavaScript Loading</h3>
              <p>Load scripts after page render for faster initial display</p>
            </div>
            <label className="toggle">
              <input
                type="checkbox"
                checked={settings.deferJs}
                onChange={() => handleToggle('deferJs')}
              />
              <span className="toggle-slider"></span>
            </label>
          </div>
          
          {settings.deferJs && (
            <div className="defer-warning">
              <p>⚠️ <strong>Important:</strong> SpeedBoost script must be the FIRST script in your &lt;head&gt; tag for defer to work properly.</p>
            </div>
          )}
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Script Whitelist</h2>
            <p>Scripts matching these patterns will NOT be deferred (useful for critical scripts)</p>
          </div>
          <div className="whitelist-input">
            <input
              type="text"
              value={newWhitelistItem}
              onChange={(e) => setNewWhitelistItem(e.target.value)}
              placeholder="e.g., jquery, analytics, *critical*"
              onKeyPress={(e) => e.key === 'Enter' && handleAddWhitelistItem()}
            />
            <button onClick={handleAddWhitelistItem} className="btn btn-secondary">Add</button>
          </div>
          <div className="whitelist-list">
            {settings.scriptWhitelist.map((item) => (
              <div key={item} className="whitelist-item">
                <code>{item}</code>
                <button onClick={() => handleRemoveWhitelistItem(item)} className="remove-btn">×</button>
              </div>
            ))}
            {settings.scriptWhitelist.length === 0 && (
              <p className="no-items">No scripts whitelisted. All scripts will be deferred when enabled.</p>
            )}
          </div>
          <div className="whitelist-tips">
            <h4>Pattern Examples:</h4>
            <ul>
              <li><code>jquery</code> - matches any URL containing "jquery"</li>
              <li><code>*analytics*</code> - wildcard match for analytics scripts</li>
              <li><code>cdn.example.com</code> - match scripts from a specific CDN</li>
            </ul>
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Preconnect Origins</h2>
            <p>Add origins to preconnect for faster resource loading</p>
          </div>
          <div className="origin-input">
            <input
              type="url"
              value={newOrigin}
              onChange={(e) => setNewOrigin(e.target.value)}
              placeholder="https://example.com"
            />
            <button onClick={handleAddOrigin} className="btn btn-secondary">Add</button>
          </div>
          <div className="origins-list">
            {settings.preconnectOrigins.map((origin) => (
              <div key={origin} className="origin-item">
                <span>{origin}</span>
                <button onClick={() => handleRemoveOrigin(origin)} className="remove-btn">×</button>
              </div>
            ))}
            {settings.preconnectOrigins.length === 0 && (
              <p className="no-origins">No preconnect origins configured</p>
            )}
          </div>
        </section>

        <section className="settings-section">
          <div className="section-header">
            <h2>Cache Settings</h2>
          </div>
          <div className="setting-item">
            <div className="setting-info">
              <h3>Cache Duration (seconds)</h3>
              <p>How long to cache configuration</p>
            </div>
            <input
              type="number"
              value={settings.cacheDuration}
              onChange={(e) => setSettings({ ...settings, cacheDuration: parseInt(e.target.value) || 3600 })}
              min="60"
              max="86400"
              className="number-input"
            />
          </div>
        </section>

        <div className="settings-actions">
          <button onClick={handleSave} className="btn btn-primary btn-large" disabled={saving}>
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Settings;
