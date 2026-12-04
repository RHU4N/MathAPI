const request = require('supertest');
const { createApp } = require('../app');
const AnaliseComb = require('../domain/entities/AnaliseComb');

describe('análise combinatória: resultados corretos e entradas inválidas', () => {
  const app = createApp();

  test('valores conhecidos', () => {
    expect(AnaliseComb.fatorial(0)).toBe(1);
    expect(AnaliseComb.fatorial(5)).toBe(120);
    expect(AnaliseComb.fatorial(170)).toBeGreaterThan(1e306);
    expect(AnaliseComb.combinacao(5, 2)).toBe(10);
    expect(AnaliseComb.combinacao(6, 0)).toBe(1);
    expect(AnaliseComb.combinacao(6, 6)).toBe(1);
    expect(AnaliseComb.combinacao(52, 5)).toBe(2598960);
    expect(AnaliseComb.combinacao(1000, 2)).toBe(499500);
    expect(AnaliseComb.arranjo(5, 2)).toBe(20);
    expect(AnaliseComb.arranjo(5, 0)).toBe(1);
    expect(AnaliseComb.arranjoComRepeticao(3, 2)).toBe(9);
  });

  test.each([
    ['/analise/fatorial', { n: -3 }, /inteiro não negativo/],
    ['/analise/fatorial', { n: 2.5 }, /inteiro não negativo/],
    ['/analise/fatorial', { n: 171 }, /no máximo 170/],
    ['/analise/fatorial', { n: 200000 }, /no máximo 170/],
    ['/analise/combinacao', { n: 2, k: 5 }, /não pode ser maior/],
    ['/analise/arranjo', { n: 2, k: 5 }, /não pode ser maior/],
    ['/analise/combinacao', { n: 5 }, /'k'/],
    ['/analise/arranjo', { n: 'cinco', k: 2 }, /'n'/],
  ])('%s %j responde 400', async (url, body, message) => {
    const res = await request(app).post(url).send(body).expect(400);
    expect(res.body.error).toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
    expect(res.body.error.message).toMatch(message);
  });
});
