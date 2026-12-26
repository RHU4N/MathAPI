// ESLint 9 (flat config): regras recomendadas para o código CommonJS da API.
const js = require("@eslint/js");
const globals = require("globals");

module.exports = [
  { ignores: ["node_modules/**", "coverage/**"] },
  js.configs.recommended,
  {
    files: ["**/*.js", "**/*.cjs"],
    languageOptions: { ecmaVersion: 2022, sourceType: "commonjs", globals: { ...globals.node } },
  },
  {
    // swaggerConfig.js é ESM carregado via require (detecção de sintaxe do Node); o script k6 também é ESM.
    files: ["swagger/swaggerConfig.js", "tests/perf/**/*.js"],
    languageOptions: { sourceType: "module", globals: { __ENV: "readonly" } },
  },
  {
    files: ["__tests__/**/*.js", "**/*.test.js"],
    languageOptions: { globals: { ...globals.jest } },
  },
  {
    files: ["cypress/**/*.js"],
    languageOptions: { globals: { ...globals.mocha, cy: "readonly", Cypress: "readonly", expect: "readonly" } },
  },
];
