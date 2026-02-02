import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { authAPI, settingsAPI } from '../services/api';
import './Integration.css';

const Integration = () => {
  const { user, updateUser } = useAuth();
  const [copied, setCopied] = useState(false);
  const [copiedAdvanced, setCopiedAdvanced] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [settings, setSettings] = useState(null);

  const serverUrl = 'http://localhost:5001';
  const scriptUrl = `${serverUrl}/api/tool/speedboost.js?key=${user?.apiKey}`;
  const scriptTag = `<script src="${scriptUrl}"></script>`;
  const demoUrl = `${serverUrl}/api/tool/demo?key=${user?.apiKey}`;
  
  // Advanced loader snippet for script deferring
  const advancedSnippet = `<!-- SpeedBoost Loader - Add this FIRST in your <head> -->
<script>
(function(){
  var k='${user?.apiKey}',u='${serverUrl}';
  window.__SPEEDBOOST_QUEUE__=[];
  // Fetch settings synchronously via XHR
  var x=new XMLHttpRequest();
  x.open('GET',u+'/api/settings/public?key='+k,false);
  try{x.send();var d=JSON.parse(x.responseText);
    if(d.config&&d.config.deferJs){
      window.__SPEEDBOOST_DEFER_ACTIVE__=true;
      window.__SPEEDBOOST_WHITELIST__=d.config.scriptWhitelist||[];
      var w=window.__SPEEDBOOST_WHITELIST__;
      function m(s){if(!s)return true;s=s.toLowerCase();
        for(var i=0;i<w.length;i++){var p=w[i].toLowerCase();
          if(p.indexOf('*')!==-1){if(new RegExp(p.replace(/\\*/g,'.*'),'i').test(s))return true;}
          else if(s.indexOf(p)!==-1)return true;}return false;}
      new MutationObserver(function(ms){ms.forEach(function(mt){
        mt.addedNodes.forEach(function(n){
          if(n.nodeName!=='SCRIPT'||n._sb||n.dataset.speedboostIgnore)return;
          n._sb=1;var src=n.src||'';
          if(src.indexOf('speedboost')!==-1||m(src))return;
          if(src){n.type='x';n.removeAttribute('src');
            window.__SPEEDBOOST_QUEUE__.push({src:src,type:'text/javascript'});}
        });});
      }).observe(document.documentElement,{childList:true,subtree:true});
    }
  }catch(e){}
  var s=document.createElement('script');s.src=u+'/api/tool/speedboost.js?key='+k;
  s.dataset.speedboostIgnore='1';document.head.appendChild(s);
})();
</script>`;

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await settingsAPI.getSettings();
      setSettings(response.data.settings);
    } catch (error) {
      console.error('Failed to fetch settings:', error);
    }
  };

  const handleCopy = async (text, setCopyState) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopyState(true);
      setTimeout(() => setCopyState(false), 2000);
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopyState(true);
      setTimeout(() => setCopyState(false), 2000);
    }
  };

  const handleRegenerateApiKey = async () => {
    if (!confirm('Are you sure you want to regenerate your API key? This will invalidate your current integration code.')) {
      return;
    }

    setRegenerating(true);
    try {
      const response = await authAPI.regenerateApiKey();
      updateUser({ ...user, apiKey: response.data.apiKey });
      alert('API key regenerated successfully!');
    } catch (error) {
      alert('Failed to regenerate API key');
    } finally {
      setRegenerating(false);
    }
  };

  return (
    <div className="integration-page">
      <header className="integration-header">
        <h1>Integration</h1>
        <p>Add SpeedBoost to your website with just one line of code</p>
      </header>

      {/* Try Playground Section */}
      <section className="integration-section demo-section">
        <h2>🧪 Try It Now - Playground</h2>
        <p>Test your SpeedBoost settings on our built-in demo page:</p>
        
        <div className="demo-actions">
          <a href="/playground" className="btn btn-primary demo-btn">
            🚀 Open Playground
          </a>
          <a 
            href={demoUrl} 
            target="_blank" 
            rel="noopener noreferrer" 
            className="btn btn-secondary"
          >
            ↗️ Open Demo in New Tab
          </a>
        </div>
        
        <div className="demo-features">
          <h4>What you can do:</h4>
          <ul>
            <li>✅ See SpeedBoost in action on a script-heavy demo page</li>
            <li>✅ Toggle settings on the left panel and reload to see changes</li>
            <li>✅ View real-time performance metrics</li>
            <li>✅ Test lazy loading by scrolling the demo</li>
          </ul>
        </div>
      </section>

      <section className="integration-section">
        <h2>📦 Basic Installation</h2>
        <p>Copy and paste this code into your website's <code>&lt;head&gt;</code> section:</p>
        
        <div className="code-block">
          <code>{scriptTag}</code>
          <button onClick={() => handleCopy(scriptTag, setCopied)} className="copy-btn">
            {copied ? '✓ Copied!' : 'Copy'}
          </button>
        </div>
        
        <p className="install-note">
          ✅ This enables: Lazy loading images, lazy loading videos/iframes, preconnect hints
        </p>
      </section>

      {settings?.deferJs && (
        <section className="integration-section advanced-section">
          <h2>⚡ Advanced Installation (Script Deferring)</h2>
          <p>
            You have <strong>Defer JavaScript</strong> enabled. For it to work properly, 
            use this advanced loader instead of the basic script tag:
          </p>
          
          <div className="code-block advanced">
            <pre className="code-pre">{advancedSnippet}</pre>
            <button onClick={() => handleCopy(advancedSnippet, setCopiedAdvanced)} className="copy-btn">
              {copiedAdvanced ? '✓ Copied!' : 'Copy'}
            </button>
          </div>
          
          <div className="advanced-note">
            <h4>⚠️ Important:</h4>
            <ul>
              <li>This loader <strong>must be the FIRST script</strong> in your &lt;head&gt; tag</li>
              <li>It intercepts other scripts and defers them until after page load</li>
              <li>Scripts matching your whitelist will load normally</li>
              <li>Current whitelist: {settings.scriptWhitelist?.length > 0 
                  ? settings.scriptWhitelist.map(w => <code key={w}>{w}</code>).reduce((a, b) => [a, ', ', b])
                  : <em>No patterns set</em>}
              </li>
            </ul>
          </div>
        </section>
      )}

      <section className="integration-section">
        <h2>Your API Key</h2>
        <p>This key identifies your website and fetches your custom settings:</p>
        
        <div className="api-key-block">
          <code>{user?.apiKey}</code>
          <button 
            onClick={handleRegenerateApiKey} 
            className="btn btn-secondary"
            disabled={regenerating}
          >
            {regenerating ? 'Regenerating...' : 'Regenerate Key'}
          </button>
        </div>
        <p className="warning">⚠️ Regenerating your API key will require updating the script on your website.</p>
      </section>

      <section className="integration-section">
        <h2>Installation Guide</h2>
        <div className="guide-steps">
          <div className="guide-step">
            <h3>1. Copy the Script Tag</h3>
            <p>Click the "Copy" button above to copy your personalized script tag.</p>
          </div>
          
          <div className="guide-step">
            <h3>2. Add to Your Website</h3>
            <p>Paste the script tag into your HTML, just before the closing <code>&lt;/head&gt;</code> tag:</p>
            <div className="code-example">
              <pre>{`<!DOCTYPE html>
<html>
<head>
  <title>Your Website</title>
  <!-- Other head elements -->
  
  ${scriptTag}
</head>
<body>
  <!-- Your content -->
</body>
</html>`}</pre>
            </div>
          </div>
          
          <div className="guide-step">
            <h3>3. Verify Installation</h3>
            <p>Open your browser's Developer Tools (F12) and check the Console for:</p>
            <code className="console-message">[SpeedBoost] Initialized successfully</code>
          </div>
          
          <div className="guide-step">
            <h3>4. Configure Settings</h3>
            <p>Adjust optimization settings from your dashboard. Changes take effect immediately!</p>
          </div>
        </div>
      </section>

      <section className="integration-section">
        <h2>Platform-Specific Instructions</h2>
        <div className="platforms-grid">
          <div className="platform-card">
            <h3>WordPress</h3>
            <p>Add the script using your theme's header.php or use a plugin like "Insert Headers and Footers".</p>
          </div>
          <div className="platform-card">
            <h3>Shopify</h3>
            <p>Go to Online Store → Themes → Edit code → theme.liquid and paste before &lt;/head&gt;.</p>
          </div>
          <div className="platform-card">
            <h3>React/Next.js</h3>
            <p>Add the script to your index.html or use next/head component for Next.js apps.</p>
          </div>
          <div className="platform-card">
            <h3>Custom HTML</h3>
            <p>Simply paste the script tag directly into your HTML head section.</p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Integration;
