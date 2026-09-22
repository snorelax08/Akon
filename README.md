# 🎙️ Akon — Voice-Controlled Music Assistant

Akon listens for the wake word **"Akon"**, parses simple voice commands, and plays music
**directly in your browser** using the **Spotify Web Playback SDK**.

> ⚠️ Akon only ever controls the in-browser Web Playback SDK device ("Akon Web Player").
> It does **not** control your Spotify desktop app, phone, or any other device.

---

## 📁 Project Structure

```
akon/
├── frontend/
│   ├── index.html      # UI
│   ├── style.css       # Minimal styling
│   ├── app.js           # Wires voice + Spotify together, updates UI
│   ├── voice.js         # Web Speech API wake-word + command listener
│   └── spotify.js       # Web Playback SDK + Web API controller
├── backend/
│   ├── server.js        # Express server, serves frontend + mounts auth routes
│   └── auth.js           # Spotify OAuth (login, callback, token refresh)
├── .env.example
├── package.json
└── README.md
```

---

## ✅ Requirements

- Node.js 16+ and npm
- A **Spotify Premium** account (the Web Playback SDK requires Premium — free accounts cannot stream via the SDK)
- Google Chrome or Microsoft Edge (best Web Speech API support)

---

## 🚀 Step-by-Step Setup

### 1. Create a Spotify App (to get API credentials)

1. Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) and log in.
2. Click **Create app**.
3. Fill in any name/description.
4. For **Redirect URI**, enter exactly:
   ```
   http://localhost:8888/auth/callback
   ```
5. Save. Open the app you just created, click **Settings**, and copy your **Client ID** and **Client Secret**.

### 2. Install dependencies

From the `akon/` project root:

```bash
npm install
```

### 3. Configure environment variables

```bash
cp .env.example .env
```

Open `.env` and paste in your credentials:

```
SPOTIFY_CLIENT_ID=paste_your_client_id_here
SPOTIFY_CLIENT_SECRET=paste_your_client_secret_here
SPOTIFY_REDIRECT_URI=http://localhost:8888/auth/callback
PORT=8888
```

### 4. Run the app

```bash
npm start
```

This starts the Express backend **and** serves the frontend, all on one port.

### 5. Open it in your browser

Go to:

```
http://localhost:8888
```

### 6. Connect Spotify

1. Click **Connect Spotify**.
2. Log in and approve the permissions.
3. You'll be redirected back — the app UI will appear once "Player ready" shows.

### 7. Start talking to Akon

1. Click **Start Listening**.
2. Allow microphone access when your browser prompts you.
3. Try:
   - **"Akon play Believer"**
   - **"Akon pause"**
   - **"Akon next"**
   - **"Akon volume up"**

The very first thing Spotify plays after connecting may need one manual play/pause on the Spotify app on any device once, if Spotify hasn't handed off playback to a new device before — this is a one-time Spotify quirk, not a bug in Akon.

---

## 🧠 How Commands Work

Akon listens continuously. Every time it hears speech, it checks whether the transcript contains the wake word `"akon"`. Everything **after** the wake word is treated as the command:

| You say                     | Akon hears (command) | Action                          |
|------------------------------|-----------------------|----------------------------------|
| "Akon play Believer"         | `play believer`       | Searches Spotify, plays top result |
| "Akon pause" / "Akon stop"   | `pause` / `stop`      | Pauses playback                  |
| "Akon play" / "Akon resume"  | `play` / `resume`     | Resumes playback                 |
| "Akon next" / "Akon skip"    | `next` / `skip`       | Skips to next track              |
| "Akon previous" / "Akon back"| `previous` / `back`   | Goes to previous track           |
| "Akon volume up"             | `volume up`           | Raises volume by 15%             |
| "Akon volume down"           | `volume down`         | Lowers volume by 15%             |

---

## 🔐 About Authentication & Secrets

- Your Client ID/Secret live only in `.env`, which is never committed (add it to `.gitignore`).
- The backend (`backend/auth.js`) performs the OAuth code exchange and holds the access/refresh tokens **server-side**.
- The frontend never sees your Client Secret — it only fetches a short-lived access token from `/auth/token` when needed.
- This starter uses simple in-memory token storage (fine for local/single-user use). For a real multi-user deployment, swap this for a session- or database-backed store.

---

## 🛠️ Troubleshooting

- **"Speech recognition is not supported"** → Use Chrome or Edge; Safari/Firefox have limited Web Speech API support.
- **Nothing plays / "Song not found"** → Double check the song name, and confirm your Spotify account is **Premium**.
- **401 / login loop** → Make sure the Redirect URI in your `.env` matches *exactly* (including `http://` and port) what's registered in the Spotify Dashboard.
- **Player never shows "ready"** → Open the browser console for SDK errors; usually caused by an invalid/expired token or a non-Premium account.

---

## 🌱 Next Steps / Improvements

**Improve voice accuracy:**
- Add a small fuzzy-matching step (e.g. Levenshtein distance) before treating a phrase as "not the wake word" to tolerate mishearing "Akon" as similar-sounding words.
- Let users pick a different wake word in the UI.

**Add smarter (LLM-based) command parsing:**
- Instead of simple string matching in `app.js`, send the transcript to an LLM with a small function-calling schema (`{action: "play"|"pause"|"next"|..., query?: string}`) so phrasing like *"Akon can you skip this one"* still works.
- This is a natural place to plug in the Anthropic API — happy to wire that up next.

**Deploy it:**
- Host the Node/Express backend on something like Render, Railway, or Fly.io.
- Update `SPOTIFY_REDIRECT_URI` (both in `.env` and in your Spotify Dashboard app settings) to your deployed HTTPS URL — Spotify requires HTTPS redirect URIs in production.
- Swap the in-memory token store for a real session store if more than one person will use it.

---

Now ask me for the next step, and I will guide you step-by-step for API integration.
