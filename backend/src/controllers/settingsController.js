const Settings = require('../models/Settings');
const ScriptPing = require('../models/ScriptPing');

const getSettings = (req, res) => {
  try {
    let settings = Settings.findByUserId(req.user.id);
    
    // Create default settings if none exist
    if (!settings) {
      settings = Settings.create(req.user.id);
    }

    res.json({ settings });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

const updateSettings = (req, res) => {
  try {
    const {
      lazyLoadImages,
      lazyLoadVideos,
      deferJs,
      scriptWhitelist,
      preconnectOrigins,
      cacheDuration,
      enabled
    } = req.body;

    // Ensure settings exist
    let settings = Settings.findByUserId(req.user.id);
    if (!settings) {
      settings = Settings.create(req.user.id);
    }

    // Update settings
    const updatedSettings = Settings.update(req.user.id, {
      lazyLoadImages: lazyLoadImages ?? settings.lazyLoadImages,
      lazyLoadVideos: lazyLoadVideos ?? settings.lazyLoadVideos,
      deferJs: deferJs ?? settings.deferJs,
      scriptWhitelist: scriptWhitelist ?? settings.scriptWhitelist,
      preconnectOrigins: preconnectOrigins ?? settings.preconnectOrigins,
      cacheDuration: cacheDuration ?? settings.cacheDuration,
      enabled: enabled ?? settings.enabled
    });

    res.json({
      message: 'Settings updated successfully',
      settings: updatedSettings
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Public endpoint for the tool script to fetch settings
const getPublicSettings = (req, res) => {
  try {
    const settings = Settings.getByApiKey(req.user.api_key);
    
    if (!settings) {
      return res.status(404).json({ error: 'Settings not found' });
    }

    if (!settings.enabled) {
      return res.json({ enabled: false });
    }

    res.json({
      enabled: settings.enabled,
      config: {
        lazyLoadImages: settings.lazyLoadImages,
        lazyLoadVideos: settings.lazyLoadVideos,
        deferJs: settings.deferJs,
        scriptWhitelist: settings.scriptWhitelist || [],
        preconnectOrigins: settings.preconnectOrigins || [],
        cacheDuration: settings.cacheDuration
      }
    });
  } catch (error) {
    console.error('Get public settings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get script installation status (passive check based on pings)
const getScriptStatus = (req, res) => {
  try {
    const stats = ScriptPing.getStatsByUserId(req.user.id);
    const recentPings = ScriptPing.getRecentByUserId(req.user.id, 5); // Last 5 minutes

    const isActive = recentPings.length > 0;
    const lastPingTime = stats.lastPing?.pingedAt ? new Date(stats.lastPing.pingedAt) : null;
    const now = new Date();
    
    let status = 'not_detected';
    let statusMessage = 'No activity detected yet. Click "Verify Now" to check your installation.';
    
    if (lastPingTime) {
      const minutesAgo = Math.floor((now - lastPingTime) / (1000 * 60));
      const hoursAgo = Math.floor(minutesAgo / 60);
      const daysAgo = Math.floor(hoursAgo / 24);

      if (minutesAgo < 5) {
        status = 'active';
        statusMessage = 'Script is active and running on your website.';
      } else if (minutesAgo < 60) {
        status = 'recent';
        statusMessage = `Script was active ${minutesAgo} minute${minutesAgo !== 1 ? 's' : ''} ago.`;
      } else if (hoursAgo < 24) {
        status = 'inactive';
        statusMessage = `Script was last seen ${hoursAgo} hour${hoursAgo !== 1 ? 's' : ''} ago.`;
      } else {
        status = 'stale';
        statusMessage = `Script was last seen ${daysAgo} day${daysAgo !== 1 ? 's' : ''} ago.`;
      }
    }

    res.json({
      status,
      statusMessage,
      isActive,
      stats: {
        totalPings: stats.totalPings,
        pingsLast24h: stats.pingsLast24h,
        uniqueDomains: stats.uniqueDomains,
        lastPing: stats.lastPing
      }
    });
  } catch (error) {
    console.error('Get script status error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Verify script installation by fetching the website
const verifyScriptInstallation = async (req, res) => {
  try {
    let { url } = req.body;
    
    // Use provided URL or fall back to user's configured website
    if (!url) {
      url = req.user.website_url;
    }

    if (!url) {
      return res.status(400).json({ 
        error: 'No URL provided',
        message: 'Please provide a URL to check or configure your website URL in your profile.'
      });
    }

    // Ensure URL has protocol
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      url = 'https://' + url;
    }

    const apiKey = req.user.api_key;
    
    // Fetch the website HTML
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    let response;
    try {
      response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'SpeedBoost-Verification/1.0'
        }
      });
      clearTimeout(timeout);
    } catch (fetchError) {
      clearTimeout(timeout);
      
      if (fetchError.name === 'AbortError') {
        return res.json({
          verified: false,
          status: 'timeout',
          message: 'Request timed out. The website took too long to respond.',
          url
        });
      }
      
      return res.json({
        verified: false,
        status: 'unreachable',
        message: `Could not reach the website: ${fetchError.message}`,
        url
      });
    }

    if (!response.ok) {
      return res.json({
        verified: false,
        status: 'error',
        message: `Website returned status ${response.status}`,
        url
      });
    }

    const html = await response.text();
    
    // Check for script tag with the user's API key
    const scriptPattern1 = new RegExp(`speedboost\\.js\\?key=${apiKey}`, 'i');
    const scriptPattern2 = new RegExp(`api/tool/speedboost\\.js.*${apiKey}`, 'i');
    const scriptPattern3 = new RegExp(`key=["']?${apiKey}["']?`, 'i');
    
    const hasScript = scriptPattern1.test(html) || scriptPattern2.test(html) || scriptPattern3.test(html);
    
    // Also check if there's any speedboost script (even with wrong key)
    const hasAnySpeedboost = /speedboost\.js/i.test(html);

    if (hasScript) {
      return res.json({
        verified: true,
        status: 'installed',
        message: '✅ SpeedBoost script is correctly installed on your website!',
        url
      });
    } else if (hasAnySpeedboost) {
      return res.json({
        verified: false,
        status: 'wrong_key',
        message: '⚠️ SpeedBoost script found but with a different API key. Please update with your current key.',
        url
      });
    } else {
      return res.json({
        verified: false,
        status: 'not_found',
        message: '❌ SpeedBoost script not found on this page. Make sure to add the script tag.',
        url
      });
    }
  } catch (error) {
    console.error('Verify installation error:', error);
    res.status(500).json({ error: 'Verification failed', message: error.message });
  }
};

module.exports = {
  getSettings,
  updateSettings,
  getPublicSettings,
  getScriptStatus,
  verifyScriptInstallation
};
