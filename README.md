# MathAPI — API de cálculos do CEOS

API REST sem estado que executa os cálculos do **CEOS — Calculadora Universal** (projeto integrador da Fatec
Cotia). A Web e o aplicativo Android enviam os dados de entrada e recebem o resultado com os valores
intermediários usados nas explicações.

**Produção:** https://mathapi-ceos.azurewebsites.net/. A raiz responde "API disponível" e a documentação
interativa fica em [`/docs`](https://mathapi-ceos.azurewebsites.net/docs/).

## Papel no ecossistema CEOS

| Repositório | Função |
|---|---|
| [Ceos](https://github.com/RHU4N/Ceos) | Web (React). Chama esta API diretamente |
| [CeosApp](https://github.com/RHU4N/CeosApp) | Android (Expo). Chama esta API diretamente |
| [LoginAPICeos](https://github.com/RHU4N/LoginAPICeos) | Contas, histórico, favoritos, funções personalizadas e IoT |
| **MathAPI (este)** | Cálculos de Matemática, Física e Química |
| [ceos-mensageria](https://github.com/RHU4N/ceos-mensageria) | Ingestão IoT |

A MathAPI não guarda dados nem exige login. O histórico do usuário é gravado pelos clientes na LoginAPICeos.

## Categorias e endpoints

Todas as rotas de cálculo usam `POST` com corpo JSON.

| Categoria (calculadora) | Endpoints |
|---|---|
| Função | `/funcao/linear` (`a`, `b`, `x` opcional), `/funcao/quadratica` (`a`, `b`, `c`) |
| Matrizes | `/matriz/{soma\|adicao\|subtracao\|multiplicacao}` (`a`, `b`) |
| Análise Combinatória | `/analise/{fatorial\|combinacao\|arranjo\|arranjorep}` (`n`, `k`) |
| Estatística | `/estatistica/{media\|mediana\|moda}` (`valores`) |
| Matemática Financeira | `/financeiro/variacao`, `/financeiro/variacao-percentual`, `/financeiro/juros/simples`, `/financeiro/juros/compostos` |
| Cinemática | `/cinetica/velocidade`, `/cinetica/aceleracao`, `/cinetica/mru`, `/cinetica/mruv/posicao`, `/cinetica/mruv/velocidade`, `/cinetica/torricelli`, `/cinetica/mcu/velocidade-angular`, `/cinetica/mcu/velocidade-linear`, `/cinetica/lancamento-obliquo/{velocidade,alcance,altura-maxima,tempo-voo}` |
| Dinâmica | `/dinamica/forca-resultante`, `/dinamica/peso`, `/dinamica/forca-atrito`, `/dinamica/forca-elastica` |
| Energia | `/energia/trabalho`, `/energia/cinetica`, `/energia/potencial-gravitacional`, `/energia/potencial-elastica`, `/energia/potencia` |
| Ponto de Orvalho | `/termologia/ponto-de-orvalho` (`temperatura`, `umidadeRelativa`; aceita `origem: "iot"`) |
| Soluções | `/solucoes/{concentracao-comum,molaridade,molalidade,fracao-molar,densidade}` |
| Estequiometria | `/estequiometria/{balanceamento,massa-molar,conversao,proporcao-molar,massa-teorica,reagente-limitante}` |
| Termoquímica | `/termoquimica/{calor-sensivel,variacao-temperatura,entalpia-reacao,entalpia-formacao,classificar-processo}` |
| Auxiliares | `/angulo/{grauspararadianos,radianosparagraus}`, `/area/:forma`, `/perimetro/{quadrado,retangulo}`, `/volume/{cubo,paralelepipedo}` |

Os campos de cada rota estão na documentação [`/docs`](https://mathapi-ceos.azurewebsites.net/docs/) e na
coleção [postman/math.postman_collection.json](postman/math.postman_collection.json).

Exemplo:

```bash
curl -X POST https://mathapi-ceos.azurewebsites.net/funcao/linear \
  -H "Content-Type: application/json" -d '{"a": 2, "b": 3, "x": 5}'
```

## Validação e formato das respostas

- Os campos numéricos passam por `assertFiniteNumber`, `assertPositiveNumber` e `assertNonNegativeNumber`, em
  `utils/calculationHelpers.js`. Texto em campo numérico, campo ausente, divisão por zero (por exemplo, Δt = 0,
  volume 0), umidade fora de 0–100 %, fórmula química inválida, matrizes incompatíveis ou irregulares (linhas de tamanhos diferentes) e elementos não numéricos retornam **400**, nunca
  `Infinity` ou `NaN`.
- Sucesso: `{ "success": true, "data": ... }`.
- Erro: `{ "success": false, "error": { "code", "message", "statusCode" } }`. É o mesmo envelope da
  LoginAPICeos, e os clientes exibem diretamente a `message`.
- Corpo JSON malformado responde `400 INVALID_JSON`, sem detalhes do parser. Rota inexistente responde `404` em
  JSON.
- O status vem do **tipo** do erro (`utils/errors.js`), nunca do texto da mensagem: `ValidationError` → `400`
  (`VALIDATION_ERROR`), `NotFoundError` → `404` (tipo de cálculo, forma ou ação inexistente, por exemplo
  `/funcao/cubica`), qualquer outro erro → `500` sem detalhes internos.
- Um resultado que estoura o ponto flutuante (por exemplo, `a = 1e308`) responde `400` com "O resultado é grande
  demais...", em vez de `200` com `null`. A verificação fica em `successResponse`.
- Todos os cálculos usam `POST`: recebem os valores no corpo, não criam nem alteram recursos e respondem `200`.

## Tecnologias

- Node.js 24 (ver `.nvmrc`) e Express 5
- Swagger UI (`swagger-ui-express`)
- ESLint 9, Jest, Supertest, Newman e k6
- Docker; deploy no Azure App Service via GitHub Actions

## Estrutura de pastas

```text
app.js               composição da aplicação (rotas, middlewares e Swagger)
index.js             inicialização do servidor (porta 8080 por padrão)
routes/              rotas por área
controllers/         controllers Express
domain/              entidades e casos de uso (Clean Architecture)
infrastructure/      repositórios
utils/               validação, envelopes de resposta e tratamento de erros
swagger/             especificação OpenAPI
__tests__/, tests/   testes Jest e scripts de desempenho (k6)
postman/             coleção usada pelo Newman no CI
```

## Execução local

```bash
git clone https://github.com/RHU4N/MathAPI.git
cd MathAPI
npm ci
npm start              # http://localhost:8080 (altere com a variável PORT)
```

A API não precisa de banco de dados nem de segredos; o [`.env.example`](.env.example) contém apenas `PORT`.

## Testes

```bash
npm run lint           # ESLint 9 (regras recomendadas; eslint.config.cjs)
npm test               # Jest + Supertest
```

Em 04/12/2026: lint sem erros e 258 testes Jest aprovados (inclui varredura de entradas extremas em todos os
domínios, `__tests__/extremeInputs.test.js`).

Workflows ativos no GitHub Actions:

| Workflow | O que faz |
|---|---|
| `CI - mathAPI` | Lint, testes, Newman e testes de infraestrutura |
| `Docker smoke` | Build e smoke da imagem Docker |
| `Performance - mathApi (k6 benchmark)` | Benchmark de desempenho |
| `Security - npm audit (mathApi)`, `Security - Snyk (mathApi)` | Auditoria de dependências |
| `CodeQL - Analysis (mathApi)` | Análise estática de segurança |
| `Build and deploy Node.js app to Azure Web App - mathapi-ceos` | Deploy na Azure |

## Deploy

O push na branch `master` publica no **Azure App Service** `mathapi-ceos`.

`render.yaml` e a URL `mathapi.onrender.com` são do deploy anterior no Render (histórico) e não são mais usados
pelos clientes.

## Limitações conhecidas

- `routes/fisicaNuclearRoutes.js` e `controllers/fisicaNuclear.js` são marcadores vazios e não estão montados:
  não há calculadora de Física Nuclear.
- Não há rota `/health` dedicada; a raiz `/` cumpre esse papel.

## Equipe

Projeto Integrador VI — Fatec Cotia:

- Leonardo Torres
- Maurício Maia
- Rhuan Silva
- Vitor Bastos

Outras contribuições estão no
[histórico de contribuidores](https://github.com/RHU4N/MathAPI/graphs/contributors).

## Licença

Este repositório não declara licença. Todos os direitos estão reservados aos autores.
