const express = require('express');
const path = require('path');
require('dotenv').config();

const authRoutes = require('./auth');

const app = express();
const PORT = process.env.PORT || 8888;

// Mount Spotify auth routes (login / callback / token / status)
app.use('/auth', authRoutes);

// Serve the frontend as static files
app.use(express.static(path.join(__dirname, '../frontend')));

app.listen(PORT, () => {
  console.log(`Akon server running at http://localhost:${PORT}`);
});
