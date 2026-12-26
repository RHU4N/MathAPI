// Controllers legados (não montados em app.js) mantidos por compatibilidade:
// validados chamando os handlers diretamente.
function mockRes() {
  const res = { statusCode: 200 };
  res.status = jest.fn((code) => { res.statusCode = code; return res; });
  res.json = jest.fn((body) => { res.body = body; return res; });
  return res;
}

function call(router, path, body) {
  const layer = router.stack.find((l) => l.route && l.route.path === path);
  const res = mockRes();
  layer.route.stack[0].handle({ body }, res);
  return res;
}

const INVALID = ['a', NaN, 1.5, -1];

describe.each([
  ['analiseCombController', '/permutacao', 'resultado'],
  ['movimentoController', '/movimento', 'textResultado'],
])('%s permutação', (mod, path, key) => {
  const router = require(`../controllers/${mod}`);

  test.each(INVALID)('n inválido (%p)', (n) => {
    expect(call(router, path, { n }).statusCode).toBe(400);
  });

  test.each(INVALID)('k inválido (%p)', (k) => {
    expect(call(router, path, { n: 3, k }).statusCode).toBe(400);
  });

  test('k maior que n', () => {
    expect(call(router, path, { n: 2, k: 3 }).statusCode).toBe(400);
  });

  test('com e sem k', () => {
    expect(call(router, path, { n: 4, k: 2 }).body[key]).toMatch(/12$/);
    expect(call(router, path, { n: 4 }).body[key]).toMatch(/24$/);
  });
});

describe.each([
  ['analiseCombController', 'resultado'],
  ['movimentoController', 'textResultado'],
])('%s combinação, arranjo e arranjo com repetição', (mod, key) => {
  const router = require(`../controllers/${mod}`);

  test.each(['/combinacao', '/arranjo'])('%s valida n e k', (path) => {
    for (const n of INVALID) expect(call(router, path, { n, k: 1 }).statusCode).toBe(400);
    for (const k of [...INVALID, undefined]) expect(call(router, path, { n: 3, k }).statusCode).toBe(400);
    expect(call(router, path, { n: 2, k: 3 }).statusCode).toBe(400);
  });

  test('resultados', () => {
    expect(call(router, '/combinacao', { n: 5, k: 2 }).body[key]).toMatch(/Resultado: 10$/);
    expect(call(router, '/arranjo', { n: 5, k: 2 }).body[key]).toMatch(/Resultado: 20$/);
    expect(call(router, '/arranjoRep', { n: 2, k: 3 }).body[key]).toMatch(/Resultado: 8$/);
  });

  test('arranjoRep valida n e k', () => {
    for (const n of ['a', NaN, 1.5, 0]) expect(call(router, '/arranjoRep', { n, k: 1 }).statusCode).toBe(400);
    for (const k of INVALID) expect(call(router, '/arranjoRep', { n: 2, k }).statusCode).toBe(400);
  });
});

describe('funcaoController legado', () => {
  const router = require('../controllers/funcaoController');

  test('funcao1', () => {
    for (const p of ['a', 'b', 'x']) {
      for (const v of ['1', NaN]) {
        expect(call(router, '/funcao1', { a: 1, b: 1, x: 1, [p]: v }).statusCode).toBe(400);
      }
    }
    expect(call(router, '/funcao1', { a: 2, b: 1, x: 3 }).body.resultado).toBe(7);
  });

  test('funcao2', () => {
    for (const p of ['a', 'b', 'c', 'x']) {
      for (const v of ['1', NaN]) {
        expect(call(router, '/funcao2', { a: 1, b: 1, c: 1, x: 1, [p]: v }).statusCode).toBe(400);
      }
    }
    expect(call(router, '/funcao2', { a: 1, b: 1, c: 1, x: 2 }).body.resultado).toBe(7);
    expect(call(router, '/funcao2', { a: 1, b: 0, c: 1 }).statusCode).toBe(400);
    expect(call(router, '/funcao2', { a: 1, b: -3, c: 2 }).body.resultado).toMatch(/x positivo: 2\nx negativo: 1$/);
  });
});
