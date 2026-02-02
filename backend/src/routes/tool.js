const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const User = require('../models/User');
const ScriptPing = require('../models/ScriptPing');
const Settings = require('../models/Settings');

// Serve the demo page with API key
router.get('/demo', (req, res) => {
  const apiKey = req.query.key;
  
  if (!apiKey) {
    return res.status(400).send('API key is required. Use ?key=YOUR_API_KEY');
  }

  const user = User.findByApiKey(apiKey);
  if (!user) {
    return res.status(403).send('Invalid API key');
  }

  // Get user settings
  const settings = Settings.findByUserId(user.id);
  
  // Read the demo template
  const demoPath = path.join(__dirname, '../../../tool/demo.html');
  
  if (!fs.existsSync(demoPath)) {
    return res.status(404).send('Demo page not found');
  }

  let html = fs.readFileSync(demoPath, 'utf8');
  
  // Inject API key configuration
  const configScript = `
    <script>
      window.SPEEDBOOST_CONFIG = {
        apiKey: '${apiKey}',
        serverUrl: '${process.env.SERVER_URL || 'http://localhost:5001'}',
        userEmail: '${user.email}',
        settings: ${JSON.stringify(settings || {})}
      };
    </script>
  `;
  
  // Insert config right after opening head tag
  html = html.replace('<head>', '<head>' + configScript);
  
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

// Serve the speed boost tool script
router.get('/speedboost.js', (req, res) => {
  const apiKey = req.query.key;
  
  if (!apiKey) {
    return res.status(400).send('// Error: API key is required');
  }

  // Read the tool script template
  const toolPath = path.join(__dirname, '../../../tool/speedboost.js');
  
  if (!fs.existsSync(toolPath)) {
    return res.status(404).send('// Error: Tool script not found');
  }

  let script = fs.readFileSync(toolPath, 'utf8');
  
  // Inject the API key and server URL into the script
  script = script.replace('{{API_KEY}}', apiKey);
  script = script.replace('{{SERVER_URL}}', process.env.SERVER_URL || 'http://localhost:5001');

  res.setHeader('Content-Type', 'application/javascript');
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.send(script);
});

// Ping endpoint - called by the script when it initializes
router.post('/ping', (req, res) => {
  try {
    const apiKey = req.body.apiKey || req.query.key;
    
    if (!apiKey) {
      return res.status(400).json({ error: 'API key is required' });
    }

    const user = User.findByApiKey(apiKey);
    if (!user) {
      return res.status(403).json({ error: 'Invalid API key' });
    }

    // Extract information from request
    const domain = req.body.domain || null;
    const pageUrl = req.body.pageUrl || null;
    const userAgent = req.headers['user-agent'] || null;
    const ipAddress = req.ip || req.connection?.remoteAddress || null;

    // Record the ping
    const ping = ScriptPing.create({
      userId: user.id,
      apiKey: apiKey,
      domain: domain,
      userAgent: userAgent,
      ipAddress: ipAddress,
      pageUrl: pageUrl
    });

    res.json({ 
      success: true, 
      message: 'Ping recorded',
      timestamp: ping.pingedAt
    });
  } catch (error) {
    console.error('Ping error:', error);
    res.status(500).json({ error: 'Failed to record ping' });
  }
});

// Get ping endpoint for CORS preflight
router.options('/ping', (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.sendStatus(200);
});

module.exports = router;
