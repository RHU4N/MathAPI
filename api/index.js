// Entrada da Vercel Function: o mesmo app Express usado por `node index.js` (local, Docker e Azure).
const { createApp } = require('../app');

module.exports = createApp();
