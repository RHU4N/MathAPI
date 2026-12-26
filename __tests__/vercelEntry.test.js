// A Vercel usa api/index.js como entrada: precisa exportar o mesmo app Express.
const request = require('supertest');

test('a entrada da Vercel responde como o app', async () => {
  const handler = require('../api/index');
  await request(handler).get('/').expect(200);
});
