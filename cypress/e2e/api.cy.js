// Contratos principais consumidos pelo Ceos (web) e pelo CeosApp.
describe('MathAPI', () => {
  it('responde saúde na raiz', () => {
    cy.request('/').its('body').should('include', { success: true });
  });

  it('calcula área de um retângulo', () => {
    cy.request('POST', '/area/retangulo', { largura: 2, altura: 3 })
      .its('body.data')
      .should('deep.include', { forma: 'retangulo', area: 6 });
  });

  it('resolve função quadrática', () => {
    cy.request('POST', '/funcao/quadratica', { a: 1, b: -3, c: 2 })
      .its('body.data.resultado.raizes')
      .should('deep.equal', [1, 2]);
  });

  it('multiplica matrizes', () => {
    cy.request('POST', '/matriz/multiplicacao', { a: [[1, 2]], b: [[3], [4]] })
      .its('body.data.matriz')
      .should('deep.equal', [[11]]);
  });

  it('balanceia equação química', () => {
    cy.request('POST', '/estequiometria/balanceamento', { equacao: 'H2 + O2 -> H2O' })
      .its('body.data.equacaoBalanceada')
      .should('eq', '2 H2 + O2 -> 2 H2O');
  });

  it('calcula ponto de orvalho', () => {
    cy.request('POST', '/termologia/ponto-de-orvalho', { temperatura: 25, umidadeRelativa: 60 })
      .its('body.data.pontoOrvalho')
      .should('be.closeTo', 16.69, 0.05);
  });

  it('devolve erro de validação padronizado com CORS', () => {
    cy.request({ method: 'POST', url: '/area/circulo', body: { raio: -1 }, failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(400);
      expect(res.headers['access-control-allow-origin']).to.eq('*');
      expect(res.body).to.deep.include({ success: false });
      expect(res.body.error.code).to.eq('VALIDATION_ERROR');
    });
  });

  it('responde 404 padronizado para endpoint inexistente', () => {
    cy.request({ url: '/nao-existe', failOnStatusCode: false }).then((res) => {
      expect(res.status).to.eq(404);
      expect(res.body.error.code).to.eq('NOT_FOUND');
    });
  });
});
