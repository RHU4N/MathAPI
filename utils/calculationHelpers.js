const successResponse = require('./successResponse');
const { ValidationError, NotFoundError } = require('./errors');

/**
 * Remove ruídos de ponto flutuante IEEE-754 mantendo até `decimals` casas decimais.
 */
function cleanNumber(value, decimals = 6) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return value;
    }
    const rounded = Number(value.toFixed(decimals));
    return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Valida que um campo é um número finito.
 */
function assertFiniteNumber(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new ValidationError(`O parâmetro ${name} deve ser um número finito.`);
    }
    return value;
}

/**
 * Valida que um campo é um número finito estritamente positivo (> 0).
 */
function assertPositiveNumber(value, name) {
    assertFiniteNumber(value, name);
    if (value <= 0) {
        throw new ValidationError(`O parâmetro ${name} deve ser maior que zero.`);
    }
    return value;
}

/**
 * Valida que um campo é um número finito não negativo (>= 0).
 */
function assertNonNegativeNumber(value, name) {
    assertFiniteNumber(value, name);
    if (value < 0) {
        throw new ValidationError(`O parâmetro ${name} deve ser maior ou igual a zero.`);
    }
    return value;
}

/**
 * Valida que um campo é uma string não vazia após trim.
 */
function assertNonEmptyString(value, name) {
    if (typeof value !== 'string' || !value.trim()) {
        throw new ValidationError(`O parâmetro ${name} é obrigatório e deve ser uma string não vazia.`);
    }
    return value.trim();
}

const DIMENSOES = ['lado', 'altura', 'largura', 'profundidade', 'basemaior', 'basemenor', 'raio', 'diagonalMaior', 'diagonalMenor', 'base'];

/**
 * Geometria: toda dimensão informada precisa ser um número finito maior que zero.
 */
function assertDimensions(dimensao) {
    if (!dimensao || typeof dimensao !== 'object') {
        throw new ValidationError('Informe as dimensões no corpo da requisição.');
    }
    for (const key of DIMENSOES) {
        if (dimensao[key] !== undefined && (typeof dimensao[key] !== 'number' || !Number.isFinite(dimensao[key]) || dimensao[key] <= 0)) {
            throw new ValidationError(`A dimensão "${key}" deve ser um número finito maior que zero.`);
        }
    }
}

/**
 * Resultado que estoura o ponto flutuante (Infinity) não é devolvido como null.
 */
function assertFiniteResult(resultado) {
    if (typeof resultado === 'number' && !Number.isFinite(resultado)) {
        throw new ValidationError('O resultado é grande demais para ser representado. Use valores menores.');
    }
    return resultado;
}

/**
 * Converte um erro em status HTTP pelo tipo, nunca pelo texto da mensagem:
 * ValidationError -> 400, NotFoundError -> 404, qualquer outro erro -> 500 sem expor detalhes.
 */
function mapErrorToResponse(error) {
    const status = error && Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
    if (status === 500) {
        console.error(error && error.stack ? error.stack : error);
        return { status, msg: 'Erro interno no servidor' };
    }
    return { status, msg: String(error.message || 'Requisição inválida') };
}

/**
 * Responde um erro de cálculo no formato padrão (o middleware standardizeErrors monta o envelope).
 */
function sendCalculationError(res, error) {
    const { status, msg } = mapErrorToResponse(error);
    return res.status(status).json({ error: msg });
}

/**
 * Cria um handler Express para executar uma ação de caso de uso validando o corpo JSON.
 */
function createActionHandler(usecase) {
    return (action) => async (req, res) => {
        try {
            if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
                throw new ValidationError('Parâmetros do corpo da requisição devem formar um objeto JSON.');
            }
            const result = await usecase.execute(action, req.body);
            return successResponse(res, result);
        } catch (error) {
            return sendCalculationError(res, error);
        }
    };
}

module.exports = {
    ValidationError,
    NotFoundError,
    cleanNumber,
    assertFiniteNumber,
    assertPositiveNumber,
    assertNonNegativeNumber,
    assertNonEmptyString,
    assertDimensions,
    assertFiniteResult,
    mapErrorToResponse,
    sendCalculationError,
    createActionHandler
};
