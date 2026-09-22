document.addEventListener('DOMContentLoaded', () => {
  const loginBtn = document.getElementById('loginBtn');
  const appDiv = document.getElementById('app');
  const micBtn = document.getElementById('micBtn');

  const listeningStatusEl = document.getElementById('listeningStatus');
  const lastCommandEl = document.getElementById('lastCommand');
  const nowPlayingEl = document.getElementById('nowPlaying');
  const playbackStatusEl = document.getElementById('playbackStatus');

  let listening = false;
  let currentVolume = 70; // tracked locally so "volume up/down" can be relative

  loginBtn.addEventListener('click', () => {
    window.location.href = '/auth/login';
  });

  checkLoginStatus();

  async function checkLoginStatus() {
    try {
      const res = await fetch('/auth/status');
      const data = await res.json();

      if (data.logged_in) {
        loginBtn.classList.add('hidden');
        appDiv.classList.remove('hidden');
        setupPlayer();
        setupVoice();
      }
    } catch (err) {
      console.error('Failed to check login status:', err);
    }
  }

  function setupPlayer() {
    SpotifyController.init(
      () => {
        // Player device is ready
        listeningStatusEl.textContent = 'Player ready';
      },
      (state) => {
        const track = state.track_window && state.track_window.current_track;
        nowPlayingEl.textContent = track
          ? `${track.name} — ${track.artists.map((a) => a.name).join(', ')}`
          : 'Nothing';
        playbackStatusEl.textContent = state.paused ? 'Paused' : 'Playing';
      }
    );
  }

  function setupVoice() {
    const voiceReady = VoiceControl.init(handleCommand);

    micBtn.addEventListener('click', () => {
      if (!voiceReady) return;

      listening = !listening;

      if (listening) {
        VoiceControl.start();
        listeningStatusEl.textContent = 'Listening...';
        micBtn.textContent = 'Stop Listening';
      } else {
        VoiceControl.stop();
        listeningStatusEl.textContent = 'Idle';
        micBtn.textContent = 'Start Listening';
      }
    });
  }

  async function handleCommand(command, fullTranscript) {
    lastCommandEl.textContent = fullTranscript;

    if (command.startsWith('play ')) {
      const songName = command.slice('play '.length).trim();
      if (!songName) return;

      nowPlayingEl.textContent = `Searching: ${songName}...`;
      const track = await SpotifyController.playSongByName(songName);

      if (!track) {
        nowPlayingEl.textContent = 'Song not found';
      }
      // If found, the player_state_changed listener updates nowPlayingEl automatically.
      return;
    }

    if (command === 'pause' || command === 'stop') {
      await SpotifyController.pause();
      return;
    }

    if (command === 'play' || command === 'resume') {
      await SpotifyController.resume();
      return;
    }

    if (command === 'next' || command === 'skip') {
      await SpotifyController.nextTrack();
      return;
    }

    if (command === 'previous' || command === 'back') {
      await SpotifyController.previousTrack();
      return;
    }

    if (command.includes('volume up')) {
      currentVolume = Math.min(100, currentVolume + 15);
      await SpotifyController.setVolume(currentVolume);
      return;
    }

    if (command.includes('volume down')) {
      currentVolume = Math.max(0, currentVolume - 15);
      await SpotifyController.setVolume(currentVolume);
      return;
    }

    // Unrecognized command after wake word — ignore silently to stay fast/quiet
  }
});
