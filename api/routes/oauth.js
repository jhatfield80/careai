const express = require('express');
const crypto = require('crypto');
const { Pool } = require('pg');

const router = express.Router();

// OAuth configuration for different services
const OAUTH_CONFIGS = {
  athenahealth: {
    authUrl: 'https://api.athenahealth.com/oauth2/v1/authorize',
    tokenUrl: 'https://api.athenahealth.com/oauth2/v1/token',
    scopes: 'patient/*.read appointment/*.read practitioner/*.read'
  },
  epic: {
    authUrl: 'https://fhir.epic.com/interconnect-fhir-oauth/oauth2/authorize',
    tokenUrl: 'https://fhir.epic.com/interconnect-fhir-oauth/oauth2/token',
    scopes: 'patient/*.read appointment/*.read practitioner/*.read'
  },
  carestitch: {
    authUrl: 'https://platform.carestitch.com/oauth/authorize',
    tokenUrl: 'https://platform.carestitch.com/oauth/token',
    scopes: 'patients.read patients.write appointments.read appointments.write clinicians.read'
  }
};

// Get authorization URL for OAuth flow
router.get('/:service/authorize', async (req, res) => {
  try {
    const { service } = req.params;
    const config = OAUTH_CONFIGS[service];
    
    if (!config) {
      return res.status(400).json({ error: 'Unsupported OAuth service' });
    }

    // Get client credentials from integration config
    const pool = req.app.get('pool');
    const result = await pool.query('SELECT config FROM integration_configs WHERE service = $1', [service]);
    
    if (!result.rows[0]) {
      return res.status(400).json({ error: 'Service not configured. Please set up client credentials first.' });
    }

    const serviceConfig = result.rows[0].config;
    const clientId = serviceConfig.client_id;
    
    if (!clientId) {
      return res.status(400).json({ error: 'Client ID not configured for this service' });
    }

    // Generate state parameter for security
    const state = crypto.randomBytes(32).toString('hex');
    const redirectUri = `${req.protocol}://${req.get('host')}/api/oauth/${service}/callback`;
    
    // Store state in database temporarily
    await pool.query(
      'INSERT INTO oauth_states (state, service, user_id, created_at) VALUES ($1, $2, $3, NOW())',
      [state, service, req.user.id]
    );
    
    // Build authorization URL
    const authUrl = new URL(config.authUrl);
    authUrl.searchParams.set('client_id', clientId);
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', config.scopes);
    authUrl.searchParams.set('state', state);
    
    res.json({ authUrl: authUrl.toString() });
  } catch (error) {
    console.error('OAuth authorize error:', error);
    res.status(500).json({ error: 'Failed to generate authorization URL' });
  }
});

// OAuth callback handler
router.get('/:service/callback', async (req, res) => {
  try {
    const { service } = req.params;
    const { code, state, error } = req.query;
    
    const config = OAUTH_CONFIGS[service];
    if (!config) {
      return res.status(400).send('Unsupported OAuth service');
    }

    if (error) {
      return res.status(400).send(`OAuth error: ${error}`);
    }

    if (!code || !state) {
      return res.status(400).send('Missing authorization code or state');
    }

    const pool = req.app.get('pool');
    
    // Verify state parameter
    const stateResult = await pool.query(
      'SELECT user_id FROM oauth_states WHERE state = $1 AND service = $2 AND created_at > NOW() - INTERVAL \'10 minutes\'',
      [state, service]
    );
    
    if (!stateResult.rows[0]) {
      return res.status(400).send('Invalid or expired state parameter');
    }

    const userId = stateResult.rows[0].user_id;
    
    // Clean up used state
    await pool.query('DELETE FROM oauth_states WHERE state = $1', [state]);
    
    // Get service configuration
    const configResult = await pool.query('SELECT config FROM integration_configs WHERE service = $1', [service]);
    const serviceConfig = configResult.rows[0].config;
    
    // Exchange authorization code for access token
    const redirectUri = `${req.protocol}://${req.get('host')}/api/oauth/${service}/callback`;
    
    const tokenResponse = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: serviceConfig.client_id,
        client_secret: serviceConfig.client_secret,
        code: code,
        redirect_uri: redirectUri
      })
    });

    const tokenData = await tokenResponse.json();
    
    if (!tokenResponse.ok) {
      console.error('Token exchange failed:', tokenData);
      return res.status(400).send('Failed to exchange authorization code for token');
    }

    // Store encrypted access token
    const updatedConfig = {
      ...serviceConfig,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      token_type: tokenData.token_type,
      expires_at: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString() : null,
      oauth_connected: true,
      oauth_connected_at: new Date().toISOString()
    };

    await pool.query(
      'UPDATE integration_configs SET config = $1, is_active = TRUE, updated_at = NOW() WHERE service = $2',
      [updatedConfig, service]
    );

    // Close popup window
    res.send(`
      <script>
        window.close();
      </script>
      <p>Authorization successful! You can close this window.</p>
    `);

  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).send('OAuth callback failed');
  }
});

// Refresh access token
router.post('/:service/refresh', async (req, res) => {
  try {
    const { service } = req.params;
    const config = OAUTH_CONFIGS[service];
    
    if (!config) {
      return res.status(400).json({ error: 'Unsupported OAuth service' });
    }

    const pool = req.app.get('pool');
    const result = await pool.query('SELECT config FROM integration_configs WHERE service = $1', [service]);
    
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const serviceConfig = result.rows[0].config;
    
    if (!serviceConfig.refresh_token) {
      return res.status(400).json({ error: 'No refresh token available' });
    }

    // Refresh the access token
    const tokenResponse = await fetch(config.tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json'
      },
      body: new URLSearchParams({
        grant_type: 'refresh_token',
        client_id: serviceConfig.client_id,
        client_secret: serviceConfig.client_secret,
        refresh_token: serviceConfig.refresh_token
      })
    });

    const tokenData = await tokenResponse.json();
    
    if (!tokenResponse.ok) {
      return res.status(400).json({ error: 'Failed to refresh token' });
    }

    // Update stored token
    const updatedConfig = {
      ...serviceConfig,
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token || serviceConfig.refresh_token,
      expires_at: tokenData.expires_in ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString() : null
    };

    await pool.query(
      'UPDATE integration_configs SET config = $1, updated_at = NOW() WHERE service = $2',
      [updatedConfig, service]
    );

    res.json({ success: true, expires_at: updatedConfig.expires_at });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

// Disconnect OAuth integration
router.delete('/:service/disconnect', async (req, res) => {
  try {
    const { service } = req.params;
    const pool = req.app.get('pool');
    
    const result = await pool.query('SELECT config FROM integration_configs WHERE service = $1', [service]);
    
    if (!result.rows[0]) {
      return res.status(404).json({ error: 'Service not found' });
    }

    const serviceConfig = result.rows[0].config;
    
    // Remove OAuth tokens but keep client credentials
    const updatedConfig = {
      client_id: serviceConfig.client_id,
      client_secret: serviceConfig.client_secret,
      oauth_connected: false
    };

    await pool.query(
      'UPDATE integration_configs SET config = $1, is_active = FALSE, updated_at = NOW() WHERE service = $2',
      [updatedConfig, service]
    );

    res.json({ success: true });
  } catch (error) {
    console.error('OAuth disconnect error:', error);
    res.status(500).json({ error: 'Failed to disconnect OAuth integration' });
  }
});

module.exports = router;