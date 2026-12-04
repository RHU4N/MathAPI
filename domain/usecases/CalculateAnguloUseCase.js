const { NotFoundError } = require('../../utils/calculationHelpers');
const defaultStrategies = require('./strategies/angulo');

class CalculateAnguloUseCase {
    constructor(strategies = defaultStrategies) {
        this.strategies = strategies;
    }

    execute(tipo, valor) {
        const key = String(tipo).toLowerCase();
        const strategy = Object.hasOwn(this.strategies, key) ? this.strategies[key] : undefined;
        if (!strategy) {
            throw new NotFoundError('Tipo de conversão de ângulo não encontrado');
        }
        return strategy(valor);
    }
}

module.exports = CalculateAnguloUseCase;
