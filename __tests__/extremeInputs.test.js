// Entradas extremas em todos os domínios: nenhuma resposta 5xx e nenhum sucesso com
// resultado null/NaN/Infinity (o JSON transforma Infinity em null sem avisar o usuário).
const request = require('supertest');
const { createApp } = require('../app');
const { hasNonFiniteNumber } = require('../utils/successResponse');

const CASES = [
  ['/funcao/linear', { a: 2, b: 3, x: 4 }],
  ['/funcao/quadratica', { a: 1, b: -3, c: 2, x: 4 }],
  ['/funcao/quadratica', { a: 1, b: -3, c: 2 }],
  ['/analise/fatorial', { n: 5 }],
  ['/analise/combinacao', { n: 6, k: 2 }],
  ['/analise/arranjo', { n: 6, k: 2 }],
  ['/estatistica/media', { valores: [1, 2, 3] }],
  ['/cinetica/velocidade', { s0: 0, sf: 10, t0: 0, tf: 2 }],
  ['/dinamica/forca-resultante', { m: 2, a: 3 }],
  ['/dinamica/forca-atrito', { mu: 0.3, N: 10 }],
  ['/energia/cinetica', { m: 2, v: 3 }],
  ['/energia/trabalho', { F: 10, d: 2, angulo: 0 }],
  ['/energia/potencia', { T: 10, s0: 0, sf: 2 }],
  ['/solucoes/concentracao-comum', { soluto: 10, volume: 2 }],
  ['/solucoes/molalidade', { soluto: 1, solvente: 2 }],
  ['/solucoes/densidade', { massa: 10, volume: 2 }],
  ['/termologia/ponto-de-orvalho', { temperatura: 24, umidadeRelativa: 40 }],
  ['/area/retangulo', { largura: 2, altura: 3 }],
  ['/perimetro/retangulo', { largura: 2, altura: 3 }],
  ['/volume/paralelepipedo', { largura: 2, altura: 4, profundidade: 5 }],
];
const VALUES = [0, -1, -1e308, 1e308, 'abc', null, 2.5];

describe('entradas extremas', () => {
  const app = createApp();

  test.each(CASES)('%s com corpo válido responde 200', async (url, body) => {
    await request(app).post(url).send(body).expect(200);
  });

  test.each(CASES)('%s: valores extremos nunca geram 5xx nem resultado null', async (url, body) => {
    const problems = [];
    for (const key of Object.keys(body)) {
      if (typeof body[key] !== 'number') continue;
      for (const value of VALUES) {
        const res = await request(app).post(url).send({ ...body, [key]: value });
        if (res.status >= 500) problems.push(`${key}=${value}: ${res.status}`);
        if (res.status === 200 && JSON.stringify(res.body.data).includes('null') && hasNonFiniteNumber(res.body.data) === false) {
          // null legítimo (ex.: moda inexistente) não ocorre nestes casos; null aqui é Infinity/NaN serializado.
          problems.push(`${key}=${value}: resultado null`);
        }
        if (res.status === 200 && (value === 'abc' || value === null)) problems.push(`${key}=${value}: aceitou valor não numérico`);
      }
    }
    expect(problems).toEqual([]);
  });

  test('resultado que estoura vira 400 com mensagem clara', async () => {
    const res = await request(app).post('/funcao/linear').send({ a: 1e308, b: 3, x: 10 }).expect(400);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
    expect(res.body.error.message).toMatch(/grande demais/);
  });

  test('hasNonFiniteNumber percorre objetos e listas', () => {
    expect(hasNonFiniteNumber({ a: [1, { b: Infinity }] })).toBe(true);
    expect(hasNonFiniteNumber({ a: [1, { b: 2 }], c: null, d: 'x' })).toBe(false);
    expect(hasNonFiniteNumber(NaN)).toBe(true);
  });
});
