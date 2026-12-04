const { ValidationError } = require('../../utils/calculationHelpers');

// 170! é o maior fatorial representável em ponto flutuante (171! = Infinity).
const MAX_FATORIAL = 170;

function assertNaturalNumber(value, name) {
    if (!Number.isInteger(value) || value < 0) {
        throw new ValidationError(`O valor de '${name}' deve ser um número inteiro não negativo.`);
    }
}

function assertNK(n, k) {
    assertNaturalNumber(n, 'n');
    assertNaturalNumber(k, 'k');
    if (k > n) {
        throw new ValidationError("O valor de 'k' não pode ser maior que 'n'.");
    }
}

function assertFinite(resultado) {
    if (!Number.isFinite(resultado)) {
        throw new ValidationError('O resultado é grande demais para ser representado. Use valores menores.');
    }
    return resultado;
}

class AnaliseComb {
    static fatorial(n) {
        assertNaturalNumber(n, 'n');
        if (n > MAX_FATORIAL) {
            throw new ValidationError(`O valor de 'n' deve ser no máximo ${MAX_FATORIAL} para o fatorial.`);
        }
        let resultado = 1;
        for (let i = 2; i <= n; i += 1) resultado *= i;
        return resultado;
    }

    // C(n,k) = n! / (k!(n-k)!), calculado por produtos parciais para não estourar com n grande.
    static combinacao(n, k) {
        assertNK(n, k);
        const menor = Math.min(k, n - k);
        let resultado = 1;
        for (let i = 1; i <= menor; i += 1) {
            resultado = (resultado * (n - menor + i)) / i;
        }
        return assertFinite(Math.round(resultado));
    }

    // A(n,k) = n! / (n-k)! = n × (n-1) × ... × (n-k+1).
    static arranjo(n, k) {
        assertNK(n, k);
        let resultado = 1;
        for (let i = 0; i < k; i += 1) resultado *= n - i;
        return assertFinite(resultado);
    }

    static arranjoComRepeticao(n, k) {
        if (!Number.isInteger(n) || n < 0 || !Number.isInteger(k) || k < 0) {
            throw new ValidationError("Os valores de 'n' e 'k' devem ser números inteiros não negativos.");
        }
        // Com repetição: n^k
        return assertFinite(Math.pow(n, k));
    }
}

module.exports = AnaliseComb;
