const { defineConfig } = require('cypress');
const { createApp } = require('./app');

// Testes de API com Cypress: sobe a MathAPI local em uma porta livre (sem serviços hospedados).
module.exports = defineConfig({
  video: false,
  screenshotOnRunFailure: false,
  e2e: {
    supportFile: false,
    specPattern: 'cypress/e2e/**/*.cy.js',
    async setupNodeEvents(on, config) {
      if (process.env.CYPRESS_BASE_URL) return config;
      const server = await new Promise((resolve) => {
        const s = createApp().listen(0, '127.0.0.1', () => resolve(s));
      });
      on('after:run', () => new Promise((resolve) => server.close(resolve)));
      config.baseUrl = `http://127.0.0.1:${server.address().port}`;
      return config;
    },
  },
});
