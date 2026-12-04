const { NotFoundError } = require('../../utils/calculationHelpers');
const defaultStrategies = require('./strategies/termoquimica');

class CalculateTermoquimicaUseCase {
    constructor(strategies = defaultStrategies) {
        this.strategies = strategies;
    }

    execute(action, params = {}) {
        const key = String(action || '').toLowerCase();
        const strategy = Object.hasOwn(this.strategies, key) ? this.strategies[key] : undefined;
        if (!strategy) {
            throw new NotFoundError('Ação de termoquímica não encontrada');
        }
        return strategy(params);
    }
}

module.exports = CalculateTermoquimicaUseCase;
