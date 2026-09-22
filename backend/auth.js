const express = require('express');
const axios = require('axios');
const querystring = require('querystring');
require('dotenv').config();

const router = express.Router();

const client_id = process.env.SPOTIFY_CLIENT_ID;
const client_secret = process.env.SPOTIFY_CLIENT_SECRET;
const redirect_uri = process.env.SPOTIFY_REDIRECT_URI;

// In-memory token store.
// This is intentionally simple (single-user, local dev app).
// For a multi-user production app you'd store this per-session/per-user in a database.
const tokenStore = {
  access_token: null,
  refresh_token: null,
  expires_at: null // epoch ms
};

function generateRandomString(length) {
  const possible = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let text = '';
  for (let i = 0; i < length; i++) {
    text += possible.charAt(Math.floor(Math.random() * possible.length));
  }
  return text;
}

// Step 1: Redirect user to Spotify's consent screen
router.get('/login', (req, res) => {
  const state = generateRandomString(16);

  // Scopes needed:
  // - streaming: required for Web Playback SDK
  // - user-read-email / user-read-private: required by SDK for the player device
  // - user-read-playback-state / user-modify-playback-state: control playback via Web API
  const scope = [
    'streaming',
    'user-read-email',
    'user-read-private',
    'user-read-playback-state',
    'user-modify-playback-state'
  ].join(' ');

  res.redirect(
    'https://accounts.spotify.com/authorize?' +
      querystring.stringify({
        response_type: 'code',
        client_id,
        scope,
        redirect_uri,
        state
      })
  );
});

// Step 2: Spotify redirects back here with an auth code
router.get('/callback', async (req, res) => {
  const code = req.query.code || null;
  const error = req.query.error || null;

  if (error || !code) {
    return res.redirect('/?error=access_denied');
  }

  try {
    const response = await axios.post(
      'https://accounts.spotify.com/api/token',
      querystring.stringify({
        grant_type: 'authorization_code',
        code,
        redirect_uri
      }),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization:
            'Basic ' + Buffer.from(`${client_id}:${client_secret}`).toString('base64')
        }
      }
    );

    const { access_token, refresh_token, expires_in } = response.data;

    tokenStore.access_token = access_token;
    tokenStore.refresh_token = refresh_token;
    tokenStore.expires_at = Date.now() + expires_in * 1000;

    res.redirect('/?logged_in=true');
  } catch (err) {
    console.error('Token exchange failed:', err.response ? err.response.data : err.message);
    res.redirect('/?error=invalid_token');
  }
});

// Refresh the access token using the stored refresh token
async function refreshAccessToken() {
  if (!tokenStore.refresh_token) {
    throw new Error('No refresh token available');
  }

  const response = await axios.post(
    'https://accounts.spotify.com/api/token',
    querystring.stringify({
      grant_type: 'refresh_token',
      refresh_token: tokenStore.refresh_token
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization:
          'Basic ' + Buffer.from(`${client_id}:${client_secret}`).toString('base64')
      }
    }
  );

  tokenStore.access_token = response.data.access_token;
  tokenStore.expires_at = Date.now() + response.data.expires_in * 1000;

  // Spotify sometimes rotates the refresh token too
  if (response.data.refresh_token) {
    tokenStore.refresh_token = response.data.refresh_token;
  }

  return tokenStore.access_token;
}

// Frontend polls/calls this to get a valid access token.
// Automatically refreshes if the token is expired or about to expire.
router.get('/token', async (req, res) => {
  if (!tokenStore.access_token) {
    return res.status(401).json({ error: 'not_logged_in' });
  }

  const isExpiringSoon = Date.now() > tokenStore.expires_at - 60 * 1000;

  if (isExpiringSoon) {
    try {
      await refreshAccessToken();
    } catch (err) {
      console.error('Token refresh failed:', err.response ? err.response.data : err.message);
      return res.status(401).json({ error: 'refresh_failed' });
    }
  }

  res.json({ access_token: tokenStore.access_token });
});

// Simple check so the frontend knows whether to show "Connect Spotify" or the app
router.get('/status', (req, res) => {
  res.json({ logged_in: !!tokenStore.access_token });
});

module.exports = router;
