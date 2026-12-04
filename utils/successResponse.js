const { ValidationError } = require('./errors');

// Verdadeiro se algum número do resultado for NaN ou ±Infinity (o JSON os transformaria em null).
function hasNonFiniteNumber(value, depth = 0) {
  if (typeof value === 'number') return !Number.isFinite(value);
  if (!value || typeof value !== 'object' || depth > 20) return false;
  return Object.values(value).some((item) => hasNonFiniteNumber(item, depth + 1));
}

function successResponse(res, data, message = 'Operação realizada com sucesso', status = 200) {
  if (hasNonFiniteNumber(data)) {
    // Cálculo que estourou o ponto flutuante: erro do valor informado, não resultado "null".
    throw new ValidationError('O resultado é grande demais ou indefinido para os valores informados. Use valores menores.');
  }
  return res.status(status).json({
    success: true,
    message,
    data
  });
}

module.exports = successResponse;
module.exports.hasNonFiniteNumber = hasNonFiniteNumber;
