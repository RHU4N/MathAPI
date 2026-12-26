// Testes unitários diretos para ramos que as rotas HTTP não exercitam
// (defaults de parâmetros, mensagens de erro raras e caminhos defensivos).
const request = require('supertest');
const express = require('express');
const { createApp } = require('../app');

const helpers = require('../utils/calculationHelpers');
const { errorBody, errorHandler } = require('../utils/errorResponse');
const Area = require('../domain/entities/Area');
const Estatistica = require('../domain/entities/Estatistica');
const Matriz = require('../domain/entities/Matriz');
const CalculateAreaUseCase = require('../domain/usecases/CalculateAreaUseCase');
const CalculateMatrizUseCase = require('../domain/usecases/CalculateMatrizUseCase');
const CalculateFuncaoUseCase = require('../domain/usecases/CalculateFuncaoUseCase');
const linear = require('../domain/usecases/strategies/funcao/linear');
const quadratica = require('../domain/usecases/strategies/funcao/quadratica');
const cinetica = require('../domain/usecases/strategies/cinetica');
const dinamica = require('../domain/usecases/strategies/dinamica');
const energia = require('../domain/usecases/strategies/energia');
const financeiro = require('../domain/usecases/strategies/financeiro');
const solucoes = require('../domain/usecases/strategies/solucoes');
const termologia = require('../domain/usecases/strategies/termologia');
const termoquimica = require('../domain/usecases/strategies/termoquimica');
const estequiometria = require('../domain/usecases/strategies/estequiometria');
const { balanceEquation } = require('../domain/usecases/strategies/estequiometria/balancer');
const { parseFormula, parseEquationSide } = require('../domain/usecases/strategies/estequiometria/formulaParser');
const { getElement } = require('../domain/usecases/strategies/estequiometria/periodicTable');
const { Fraction, lcm } = require('../domain/usecases/strategies/estequiometria/rational');

function mockRes() {
  const res = {};
  res.statusCode = 200;
  res.status = jest.fn((code) => { res.statusCode = code; return res; });
  res.json = jest.fn(() => res);
  return res;
}

function routeHandler(router, method = 'post') {
  const layer = router.stack.find((l) => l.route && l.route.methods[method]);
  return layer.route.stack[layer.route.stack.length - 1].handle;
}

describe('app e rotas', () => {
  const app = createApp();

  test('GET / responde saúde da API', async () => {
    const res = await request(app).get('/').expect(200);
    expect(res.body.success).toBe(true);
  });

  test.each([
    ['../routes/areaRoutes', { forma: 'quadrado' }, undefined],
    ['../routes/areaRoutes', {}, { lado: 1 }],
    ['../routes/perimetroRoutes', { forma: 'quadrado' }, undefined],
    ['../routes/volumeRoutes', { forma: 'cubo' }, undefined],
  ])('%s recusa requisição sem forma ou corpo', async (mod, params, body) => {
    const res = mockRes();
    await routeHandler(require(mod))({ params, body }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('matrizRoutes recusa operação ausente', async () => {
    const res = mockRes();
    await routeHandler(require('../routes/matrizRoutes'))({ params: {}, body: { a: [[1]], b: [[1]] } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('anguloRoutes e funcaoRoutes exportam roteador padrão sem opções', async () => {
    const angulo = require('../routes/anguloRoutes');
    const funcao = require('../routes/funcaoRoutes');
    expect(angulo()).toBe(angulo());
    expect(funcao()).toBe(funcao());
    const res = mockRes();
    await routeHandler(funcao())({ params: { tipo: 'linear' }, body: undefined }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });

  test('funcaoRoutes funciona sem repositório com save', async () => {
    const router = require('../routes/funcaoRoutes')({ repository: {} });
    const res = mockRes();
    await routeHandler(router)({ params: { tipo: 'linear' }, body: { a: 2, b: 4, x: 1 } }, res);
    expect(res.status).toHaveBeenCalledWith(200);
  });

  test('soluções aceita corpo não-objeto tratando-o como vazio', async () => {
    const router = require('../controllers/soluções');
    const res = mockRes();
    await routeHandler(router)({ body: 'texto' }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('swagger', () => {
  afterEach(() => jest.resetModules());

  test('monta /docs quando as dependências existem', () => {
    jest.isolateModules(() => {
      // swaggerConfig é ESM (carregado pelo Node em produção); no Jest usamos uma especificação fixa.
      jest.doMock('../swagger/swaggerConfig', () => ({ swaggerSpec: { openapi: '3.0.0' } }));
      const { setupSwagger } = require('../swagger/swaggerDocs');
      const app = { use: jest.fn() };
      setupSwagger(app);
      expect(app.use).toHaveBeenCalledWith('/docs', expect.anything(), expect.anything());
    });
  });

  test('vira noop quando swagger-ui-express não está instalado', () => {
    jest.isolateModules(() => {
      jest.doMock('swagger-ui-express', () => { throw new Error('ausente'); });
      const { setupSwagger } = require('../swagger/swaggerDocs');
      const app = { use: jest.fn() };
      setupSwagger(app);
      expect(app.use).not.toHaveBeenCalled();
    });
  });

  test('vira noop quando a especificação não existe', () => {
    jest.isolateModules(() => {
      jest.doMock('../swagger/swaggerConfig', () => ({}));
      const { setupSwagger } = require('../swagger/swaggerDocs');
      const app = { use: jest.fn() };
      setupSwagger(app);
      expect(app.use).not.toHaveBeenCalled();
    });
  });
});

describe('utils', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  test('cleanNumber', () => {
    expect(helpers.cleanNumber('x')).toBe('x');
    expect(helpers.cleanNumber(Infinity)).toBe(Infinity);
    expect(helpers.cleanNumber(-0.0000001)).toBe(0);
    expect(helpers.cleanNumber(1.23456, 2)).toBe(1.23);
  });

  test('assertNonEmptyString e assertDimensions', () => {
    expect(() => helpers.assertNonEmptyString('  ', 'x')).toThrow(helpers.ValidationError);
    expect(() => helpers.assertNonEmptyString(1, 'x')).toThrow(helpers.ValidationError);
    expect(() => helpers.assertDimensions(null)).toThrow('Informe as dimensões');
    expect(() => helpers.assertDimensions('a')).toThrow('Informe as dimensões');
    expect(() => helpers.assertDimensions({ lado: '2' })).toThrow('lado');
    expect(() => helpers.assertDimensions({ lado: 2 })).not.toThrow();
  });

  test('mapErrorToResponse', () => {
    expect(helpers.mapErrorToResponse('falha')).toEqual({ status: 500, msg: 'Erro interno no servidor' });
    expect(helpers.mapErrorToResponse(null).status).toBe(500);
    expect(helpers.mapErrorToResponse({ status: 400 })).toEqual({ status: 400, msg: 'Requisição inválida' });
  });

  test('createActionHandler recusa corpo inválido', async () => {
    const handler = helpers.createActionHandler({ execute: jest.fn() })('x');
    for (const body of [undefined, 'a', [1]]) {
      const res = mockRes();
      await handler({ body }, res);
      expect(res.status).toHaveBeenCalledWith(400);
    }
  });

  test('errorBody escolhe código pelo status', () => {
    expect(errorBody(418, 'm').error.code).toBe('REQUEST_ERROR');
    expect(errorBody(503, 'm').error.code).toBe('INTERNAL_ERROR');
    expect(errorBody(400, 'm', 'X').error.code).toBe('X');
  });

  test('errorHandler', () => {
    let res = mockRes();
    errorHandler('texto', {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    res = mockRes();
    errorHandler(null, {}, res, () => {});
    expect(res.status).toHaveBeenCalledWith(500);
    res = mockRes();
    errorHandler({ status: 409 }, {}, res, () => {});
    expect(res.json.mock.calls[0][0].error.message).toBe('Requisição inválida');
    res = mockRes();
    errorHandler({ status: 409, message: 'conflito' }, {}, res, () => {});
    expect(res.json.mock.calls[0][0].error.message).toBe('conflito');
  });

  test('errorHandler via app com exceção sem stack', async () => {
    const app = express();
    app.get('/x', () => { throw { status: 'x' }; });
    app.use(errorHandler);
    await request(app).get('/x').expect(500);
  });
});

describe('entidades', () => {
  test('Area', () => {
    expect(Area.squareArea(3)).toBe(9);
    expect(Area.rectangleArea(2, 3)).toBe(6);
    expect(Area.parallelogramArea(2, 5)).toBe(10);
    expect(Area.trapezoidArea(2, 4, 2)).toBe(6);
  });

  test('Estatistica.moda com lista vazia', () => {
    expect(Estatistica.moda([])).toBeNull();
    expect(Estatistica.moda('x')).toBeNull();
  });

  test('Matriz.validarDimensoes', () => {
    expect(() => Matriz.validarDimensoes(null, [[1]], 'soma')).toThrow('arrays bidimensionais');
    expect(() => Matriz.validarDimensoes([], [[1]], 'soma')).toThrow('arrays bidimensionais');
    expect(() => Matriz.validarDimensoes([1], [[1]], 'soma')).toThrow('Cada linha');
    expect(() => Matriz.validarDimensoes([[1]], [1], 'soma')).toThrow('Cada linha');
    expect(() => Matriz.validarDimensoes([[1]], [[1], [2]], 'soma')).toThrow('mesma dimensão');
    expect(() => Matriz.validarDimensoes([[1, 2]], [[1]], 'subtracao')).toThrow('mesma dimensão');
  });
});

describe('casos de uso', () => {
  test('CalculateAreaUseCase cobre todas as formas e erros', () => {
    const uc = new CalculateAreaUseCase();
    expect(() => uc.execute('quadrado', { lado: -1 })).toThrow('lado');
    expect(uc.execute('quadrado', { lado: 2, altura: 2 })).toBe(4);
    expect(() => uc.execute('quadrado', { lado: 2, altura: 3 })).toThrow('quadrado');
    expect(uc.execute('retangulo', { largura: 2, altura: 3 })).toBe(6);
    expect(() => uc.execute('retangulo', { largura: 2 })).toThrow('retângulo');
    expect(uc.execute('paralelogramo', { lado: 2, altura: 3 })).toBe(6);
    expect(() => uc.execute('paralelogramo', { lado: 2 })).toThrow('paralelogramo');
    expect(uc.execute('trapezio', { altura: 2, basemaior: 3, basemenor: 1 })).toBe(4);
    expect(() => uc.execute('trapezio', { altura: 2 })).toThrow('trapezoide');
    expect(uc.execute('circulo', { raio: 1 })).toBeCloseTo(Math.PI);
    expect(() => uc.execute('circulo', {})).toThrow('círculo');
    expect(uc.execute('losango', { diagonalMaior: 4, diagonalMenor: 2 })).toBe(4);
    expect(() => uc.execute('losango', { diagonalMaior: 4 })).toThrow('losango');
    for (const [forma, nome] of [['hexagono', 'hexágono'], ['octogono', 'octógono'], ['pentagono', 'pentágono'], ['decagono', 'decágono'], ['dodecagono', 'dodecágono']]) {
      expect(uc.execute(forma, { lado: 1 })).toBeGreaterThan(0);
      expect(() => uc.execute(forma, {})).toThrow(nome);
    }
    expect(uc.execute('triangulo', { tipo: 'Equilatero', lado: 2 })).toBeCloseTo(Math.sqrt(3));
    expect(() => uc.execute('triangulo', { tipo: 'equilatero' })).toThrow('equilátero');
    expect(uc.execute('triangulo', { tipo: 'isosceles', lado: 2, altura: 3 })).toBe(3);
    expect(() => uc.execute('triangulo', { tipo: 'isosceles', lado: 2 })).toThrow('isósceles');
    expect(uc.execute('triangulo', { tipo: 'escaleno', base: 2, altura: 3 })).toBe(3);
    expect(() => uc.execute('triangulo', { tipo: 'escaleno', base: 2 })).toThrow('escaleno');
    expect(() => uc.execute('triangulo', {})).toThrow('Tipo de triângulo');
    expect(() => uc.execute('triangulo', { tipo: 'reto' })).toThrow('Tipo de triângulo');
    expect(() => uc.execute('estrela', {})).toThrow('Forma não encontrada');
  });

  test('CalculateMatrizUseCase com operação ausente ou desconhecida', () => {
    const uc = new CalculateMatrizUseCase();
    expect(() => uc.execute(undefined, [[1]], [[1]])).toThrow('não encontrada');
    expect(() => uc.execute('divisao', [[1]], [[1]])).toThrow('não encontrada');
  });

  test('CalculateFuncaoUseCase', async () => {
    const save = jest.fn();
    await expect(new CalculateFuncaoUseCase({ save }).execute('linear', { a: 1, b: 1, x: 1 })).resolves.toBe(2);
    expect(save).toHaveBeenCalledWith({ resultado: 2 });
    await expect(new CalculateFuncaoUseCase({}).execute('linear', { a: 1, b: 1, x: 1 })).resolves.toBe(2);
    await expect(new CalculateFuncaoUseCase().execute('toString', {})).rejects.toThrow('não encontrado');
  });

  test.each([
    ['Cinetica', 'cinética', 'mru'],
    ['Dinamica', 'dinâmica', 'peso'],
    ['Energia', 'energia', 'cinetica'],
    ['Financeiro', 'financeiro', 'variacao'],
    ['Solucoes', 'soluções', 'concentracao-comum'],
  ])('Calculate%sUseCase: parâmetros padrão e ação desconhecida', async (nome, rotulo, acao) => {
    const UseCase = require(`../domain/usecases/Calculate${nome}UseCase`);
    const strategy = jest.fn(() => 'ok');
    const uc = new UseCase({ save: async (o) => o }, { [acao]: strategy });
    await expect(uc.execute(acao)).resolves.toEqual({ resultado: 'ok' });
    expect(strategy).toHaveBeenCalledWith({});
    await expect(uc.execute('constructor')).rejects.toThrow(`Ação de ${rotulo} não encontrada`);
  });

  test.each([
    ['Estequiometria', 'estequiometria'],
    ['Termologia', 'termologia'],
    ['Termoquimica', 'termoquímica'],
  ])('Calculate%sUseCase: parâmetros padrão e ação desconhecida', (nome, rotulo) => {
    const UseCase = require(`../domain/usecases/Calculate${nome}UseCase`);
    const strategy = jest.fn(() => 'ok');
    const uc = new UseCase({ x: strategy });
    expect(uc.execute('x')).toBe('ok');
    expect(strategy).toHaveBeenCalledWith({});
    expect(() => uc.execute()).toThrow(`Ação de ${rotulo} não encontrada`);
    expect(() => uc.execute('constructor')).toThrow(`Ação de ${rotulo} não encontrada`);
  });
});

describe('estratégias simples aceitam chamada sem parâmetros', () => {
  test.each([
    ['cinetica', cinetica],
    ['dinamica', dinamica],
    ['energia', energia],
    ['financeiro', financeiro],
  ])('%s', (_, strategies) => {
    for (const fn of Object.values(strategies)) {
      try {
        expect(typeof fn()).toBe('string');
      } catch (error) {
        expect(error).toBeInstanceOf(helpers.ValidationError);
      }
    }
  });

  test('soluções valida parâmetros ausentes', () => {
    for (const fn of Object.values(solucoes)) {
      expect(() => fn()).toThrow(helpers.ValidationError);
    }
  });

  test('dinamica mruv-posicao', () => {
    expect(dinamica['mruv-posicao']({ s0: 0, v0: 1, a: 2, t: 2 })).toMatch(/= 6$/);
  });
});

describe('funções', () => {
  test('linear', () => {
    expect(linear()).toEqual({ raizes: [NaN] });
    expect(linear({ a: 0, b: 0 })).toEqual({ error: 'Infinitely many solutions (0 = 0)' });
    expect(linear({ a: 0, b: 1 })).toEqual({ error: 'No solution (a = 0 and b != 0)' });
    expect(linear({ a: 2, b: -4 })).toEqual({ raizes: [2] });
  });

  test('quadratica', () => {
    expect(quadratica()).toEqual({ delta: NaN, raizes: [{ real: NaN, imag: NaN }, { real: NaN, imag: NaN }] });
    expect(quadratica({ a: 0, b: 0, c: 0 })).toEqual({ error: 'Infinitely many solutions (0 = 0)' });
    expect(quadratica({ a: 0, b: 0, c: 1 })).toEqual({ error: 'No solution (a = 0, b = 0, c != 0)' });
    expect(quadratica({ a: 1, b: -2, c: 1 })).toEqual({ delta: 0, raizes: [1] });
  });
});

describe('termologia', () => {
  const orvalho = termologia['ponto-de-orvalho'];

  test('sem parâmetros', () => {
    expect(() => orvalho()).toThrow('temperatura');
  });

  test('interpretação moderada', () => {
    expect(orvalho({ temperatura: 25, umidadeRelativa: 75 }).interpretacao).toMatch(/moderada/);
  });

  test('limita o ponto de orvalho à temperatura quando há ruído de ponto flutuante', () => {
    const r = orvalho({ temperatura: -44.97, umidadeRelativa: 100 });
    expect(r.pontoOrvalhoPreciso).toBe(-44.97);
    expect(r.diferencaOrvalho).toBe(0);
  });
});

describe('termoquímica', () => {
  test('calor-sensivel', () => {
    expect(() => termoquimica['calor-sensivel']()).toThrow('massa');
    expect(termoquimica['calor-sensivel']({ massa: 1, calor_especifico: 1, delta_t: 2 }).processo).toBe('endotermico');
    expect(termoquimica['calor-sensivel']({ massa: 1, calorEspecifico: 1, deltaT: -2 }).processo).toBe('exotermico');
    expect(termoquimica['calor-sensivel']({ massa: 1, calorEspecifico: 1, deltaT: 0 }).processo).toBe('isotermico');
    expect(() => termoquimica['calor-sensivel']({ massa: 1, calorEspecifico: 1, temperaturaInicial: 1 })).toThrow('em conjunto');
    expect(() => termoquimica['calor-sensivel']({ massa: 1, calorEspecifico: 1, temperaturaFinal: 1 })).toThrow('em conjunto');
    expect(() => termoquimica['calor-sensivel']({ massa: 1, calorEspecifico: 1 })).toThrow('informe temperaturaInicial');
  });

  test('variacao-temperatura', () => {
    expect(() => termoquimica['variacao-temperatura']()).toThrow('calor');
    expect(termoquimica['variacao-temperatura']({ calor: 10, massa: 1, calor_especifico: 1, unidadeCalor: 'j' }).deltaT).toBe(10);
    expect(() => termoquimica['variacao-temperatura']({ calor: 10, massa: 1, calorEspecifico: 1, unidadeCalor: 'cal' })).toThrow('unidadeCalor');
  });

  test('entalpia-reacao', () => {
    expect(() => termoquimica['entalpia-reacao']()).toThrow('Parâmetros obrigatórios faltando');
    expect(termoquimica['entalpia-reacao']({ entalpiaProdutos: 5, entalpiaReagentes: 5 }).processo).toBe('atermico');
    expect(termoquimica['entalpia-reacao']({ entalpia_molar: 2, mols: 3 }).deltaH).toBe(6);
    expect(termoquimica['entalpia-reacao']({ entalpiaMolar: -2, moles: 3 }).processo).toBe('exotermico');
  });

  test('entalpia-formacao', () => {
    expect(() => termoquimica['entalpia-formacao']()).toThrow('reagentes');
    expect(() => termoquimica['entalpia-formacao']({ reagentes: [null] })).toThrow('Item 1 de reagentes');
  });

  test('classificar-processo', () => {
    expect(() => termoquimica['classificar-processo']()).toThrow('informe deltaH ou calor');
    expect(termoquimica['classificar-processo']({ deltaH: 3 }).processo).toBe('endotermico');
    expect(termoquimica['classificar-processo']({ deltaH: 0 }).processo).toBe('atermico');
    expect(termoquimica['classificar-processo']({ deltaH: -1 }).processo).toBe('exotermico');
    expect(termoquimica['classificar-processo']({ calor: -3 }).processo).toBe('exotermico');
    expect(termoquimica['classificar-processo']({ calor: 0 }).processo).toBe('isotermico');
    expect(termoquimica['classificar-processo']({ calor: 3 }).processo).toBe('endotermico');
  });
});

describe('estequiometria', () => {
  test('estratégias sem parâmetros', () => {
    for (const fn of Object.values(estequiometria)) {
      expect(() => fn()).toThrow(helpers.ValidationError);
    }
  });

  test('conversao', () => {
    const conv = estequiometria.conversao;
    expect(() => conv({ direcao: 'x' })).toThrow('direcao');
    expect(() => conv({ direcao: 'gramas-para-mols', massa: 1 })).toThrow('informe formula ou massaMolar');
    expect(conv({ direcao: 'gramas-para-mols', massaMolar: 2, massa: 4 }).valor).toBe(2);
    expect(conv({ direcao: 'mols-para-gramas', formula: 'H2O', mols: 1 }).variaveis.formulaQuimica).toBe('H2O');
  });

  test('proporcao-molar com espécies inexistentes', () => {
    const base = { equacao: 'H2 + O2 -> H2O', quantidadeMols: 1 };
    expect(() => estequiometria['proporcao-molar']({ ...base, especieOrigem: 'CO2', especieDestino: 'H2O' })).toThrow('origem');
    expect(() => estequiometria['proporcao-molar']({ ...base, especieOrigem: 'H2', especieDestino: 'CO2' })).toThrow('destino');
  });

  test('massa-teorica', () => {
    const base = { equacao: 'H2 + O2 -> H2O', reagente: 'H2', produto: 'H2O' };
    expect(() => estequiometria['massa-teorica']({ ...base, reagente: 'N2' })).toThrow('não encontrada');
    expect(() => estequiometria['massa-teorica'](base)).toThrow('massaReagente ou molsReagente');
    expect(estequiometria['massa-teorica']({ ...base, molsReagente: 2 }).massaTeoricaG).toBeCloseTo(36.03, 2);
    expect(() => estequiometria['massa-teorica']({ ...base, molsReagente: -1 })).toThrow('molsReagente');
  });

  test('reagente-limitante', () => {
    const rl = estequiometria['reagente-limitante'];
    const equacao = 'H2 + O2 -> H2O';
    expect(() => rl({ equacao })).toThrow('reagentes');
    expect(() => rl({ equacao, reagentes: [null] })).toThrow('objeto válido');
    expect(() => rl({ equacao, reagentes: [{ formula: 'H2', mols: 1 }, { formula: 'H2', mols: 1 }] })).toThrow('duplicado');
    expect(() => rl({ equacao, reagentes: [{ formula: 'H2' }] })).toThrow('massa (g) ou mols');
    expect(() => rl({ equacao, reagentes: [{ formula: 'H2', massa: -1 }] })).toThrow('massa de H2');
    const r = rl({ equacao, reagentes: [{ formula: 'H2', massa: 4 }, { formula: 'O2', mols: 1 }] });
    expect(r.resultado).toMatch(/H2O/);
  });

  test('balanceamento: erros de equação', () => {
    expect(() => balanceEquation(null)).toThrow('obrigatório');
    expect(() => balanceEquation('H2 + O2')).toThrow('exatamente uma seta');
    expect(() => balanceEquation('H2 + H2 -> H4')).toThrow('duplicada');
    expect(() => balanceEquation('H2 + O2 -> H2O + Ar')).toThrow('coeficiente zero');
    expect(() => balanceEquation('H2 -> H2O + O2')).toThrow('todos os coeficientes positivos');
  });

  test('parser de fórmulas: erros', () => {
    expect(() => parseFormula('(((C10000)10000)10000)')).toThrow('Contagem atômica');
    expect(() => parseFormula('H2)')).toThrow('fechamento inesperado');
    expect(() => parseFormula('(H2]')).toThrow('incompatíveis');
    expect(() => parseFormula('()')).toThrow('Grupo vazio');
    expect(parseFormula('Ca(OH)')).toEqual({ Ca: 1, O: 1, H: 1 });
    expect(() => parseFormula('h2o')).toThrow('Caractere inválido');
    expect(() => parseFormula(5)).toThrow('deve ser uma string');
    expect(() => parseFormula('   ')).toThrow('string vazia');
    expect(() => parseFormula('CuSO4..H2O')).toThrow('hidrato vazia');
    expect(() => parseFormula('CuSO4.5 H2O')).toThrow('espaços internos');
    expect(() => parseFormula('CuSO4.05H2O')).toThrow('Multiplicador de hidrato inválido');
    expect(() => parseFormula('CuSO4.99999H2O')).toThrow('fora do intervalo');
    expect(() => parseFormula('CuSO4.5')).toThrow('incompleta');
    expect(() => parseFormula('2H2O')).toThrow('não deve iniciar com dígito');
  });

  test('parser de lados de equação: erros', () => {
    expect(() => parseEquationSide('  ')).toThrow('ao menos uma substância');
    expect(() => parseEquationSide('H2 + ')).toThrow('termo vazio');
    expect(() => parseEquationSide('-H2')).toThrow('Coeficiente inválido');
    expect(() => parseEquationSide('1.5 H2')).toThrow('Coeficiente líder inválido');
    expect(() => parseEquationSide('99999 H2')).toThrow('fora do intervalo');
    expect(() => parseEquationSide('2 ')).toThrow('ausente');
  });

  test('tabela periódica', () => {
    expect(getElement(1)).toBeNull();
  });

  test('Fraction', () => {
    expect(lcm(0, 5)).toBe(0n);
    expect(() => new Fraction(1.5)).toThrow('inteiro seguro');
    expect(new Fraction(' 4 ', '-8').toString()).toBe('-1/2');
    expect(() => new Fraction({})).toThrow('Valor inválido');
    expect(new Fraction().toString()).toBe('0');
    expect(new Fraction(new Fraction(3, 6)).toString()).toBe('1/2');
    expect(() => new Fraction(1, 0)).toThrow('Denominador');
    expect(Fraction.from('3/9').toString()).toBe('1/3');
    expect(() => Fraction.from('1/2/3')).toThrow('Fração inválida');
    expect(Fraction.from(4).toString()).toBe('4');
    expect(() => new Fraction(1).div(0)).toThrow('Divisão por zero');
    expect(new Fraction(-3, 4).abs().toString()).toBe('3/4');
    expect(new Fraction(1, 2).equals('2/4')).toBe(true);
    expect(new Fraction(1, 2).equals(1)).toBe(false);
    expect(new Fraction(7, 2).toNumber()).toBe(3.5);
  });
});
