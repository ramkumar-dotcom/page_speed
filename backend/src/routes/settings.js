const express = require('express');
const router = express.Router();
const settingsController = require('../controllers/settingsController');
const { authenticateToken, authenticateApiKey } = require('../middleware/auth');

// Protected routes (dashboard)
router.get('/', authenticateToken, settingsController.getSettings);
router.put('/', authenticateToken, settingsController.updateSettings);

// Script status check (passive - based on pings)
router.get('/script-status', authenticateToken, settingsController.getScriptStatus);

// Verify script installation (active - fetches the website)
router.post('/verify-installation', authenticateToken, settingsController.verifyScriptInstallation);

// Public route for tool script (uses API key)
router.get('/public', authenticateApiKey, settingsController.getPublicSettings);

module.exports = router;
