const SpotifyController = (() => {
  let player = null;
  let deviceId = null;
  let accessToken = null;
  let onReadyCallback = null;
  let onStateChangeCallback = null;

  // 🔑 Get access token from backend
  async function getToken() {
    const res = await fetch('/auth/token');
    if (!res.ok) throw new Error('not_logged_in');

    const data = await res.json();
    accessToken = data.access_token;
    return accessToken;
  }

  // 🔥 THIS MUST BE GLOBAL (SDK CALLS THIS AUTOMATICALLY)
  window.onSpotifyWebPlaybackSDKReady = async () => {
    console.log("🔥 Spotify SDK Ready");

    await getToken();

    player = new Spotify.Player({
      name: 'Akon Web Player',
      getOAuthToken: async (cb) => {
        const token = await getToken();
        cb(token);
      },
      volume: 0.7
    });

    // ✅ DEVICE READY
    player.addListener('ready', async ({ device_id }) => {
      console.log('✅ Ready with Device ID:', device_id);

      deviceId = device_id;

      // 🔥 AUTO SWITCH TO THIS DEVICE (CRITICAL)
      await transferPlaybackHere(device_id);

      if (onReadyCallback) {
        onReadyCallback(device_id);
      }
    });

    // ❌ DEVICE OFFLINE
    player.addListener('not_ready', ({ device_id }) => {
      console.log('⚠️ Player went offline:', device_id);
    });

    // ❌ ERRORS
    player.addListener('initialization_error', ({ message }) => console.error('init error:', message));
    player.addListener('authentication_error', ({ message }) => console.error('auth error:', message));
    player.addListener('account_error', ({ message }) => console.error('account error:', message));

    // 🔄 STATE CHANGE
    player.addListener('player_state_changed', (state) => {
      if (state && onStateChangeCallback) {
        onStateChangeCallback(state);
      }
    });

    await player.connect();
  };

  // 🔥 TRANSFER PLAYBACK TO OUR PLAYER
  async function transferPlaybackHere(device_id) {
    console.log("🎯 Switching playback to Akon player...");

    await apiRequest(`https://api.spotify.com/v1/me/player`, {
      method: 'PUT',
      body: JSON.stringify({
        device_ids: [device_id],
        play: false
      })
    });
  }

  // INIT (just stores callbacks)
  function init(onReady, onStateChange) {
    onReadyCallback = onReady;
    onStateChangeCallback = onStateChange;
  }

  // Generic API request
  async function apiRequest(url, options = {}) {
    if (!accessToken) await getToken();

    const res = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    return res;
  }

  // 🔍 SEARCH TRACK
  async function searchTrack(query) {
    const res = await apiRequest(
      `https://api.spotify.com/v1/search?q=${encodeURIComponent(query)}&type=track&limit=1`
    );

    const data = await res.json();
    return data.tracks?.items?.[0] || null;
  }

  // ▶ PLAY TRACK
  async function playTrack(uri) {
    if (!deviceId) {
      console.log("❌ No deviceId yet");
      return;
    }

    await apiRequest(
      `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
      {
        method: 'PUT',
        body: JSON.stringify({ uris: [uri] })
      }
    );
  }

  // ⏸ PAUSE
  async function pause() {
    if (!deviceId) return;

    await apiRequest(
      `https://api.spotify.com/v1/me/player/pause?device_id=${deviceId}`,
      { method: 'PUT' }
    );
  }

  // ▶ RESUME
  async function resume() {
    if (!deviceId) return;

    await apiRequest(
      `https://api.spotify.com/v1/me/player/play?device_id=${deviceId}`,
      { method: 'PUT' }
    );
  }

  // ⏭ NEXT
  async function nextTrack() {
    if (!deviceId) return;

    await apiRequest(
      `https://api.spotify.com/v1/me/player/next?device_id=${deviceId}`,
      { method: 'POST' }
    );
  }

  // ⏮ PREVIOUS
  async function previousTrack() {
    if (!deviceId) return;

    await apiRequest(
      `https://api.spotify.com/v1/me/player/previous?device_id=${deviceId}`,
      { method: 'POST' }
    );
  }

  // 🔊 VOLUME
  async function setVolume(percent) {
    if (!deviceId) return;

    const clamped = Math.max(0, Math.min(100, percent));

    await apiRequest(
      `https://api.spotify.com/v1/me/player/volume?volume_percent=${clamped}&device_id=${deviceId}`,
      { method: 'PUT' }
    );
  }

  // 🎵 SEARCH + PLAY
  async function playSongByName(name) {
    const track = await searchTrack(name);
    if (!track) return null;

    await playTrack(track.uri);
    return track;
  }

  function getDeviceId() {
    return deviceId;
  }

  return {
    init,
    searchTrack,
    playTrack,
    playSongByName,
    pause,
    resume,
    nextTrack,
    previousTrack,
    setVolume,
    getDeviceId
  };
})();