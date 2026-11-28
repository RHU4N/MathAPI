const defaultStrategies = require('./strategies/termologia');

class CalculateTermologiaUseCase {
    constructor(strategies = defaultStrategies) {
        this.strategies = strategies;
    }

    execute(action, params = {}) {
        const key = String(action || '').toLowerCase();
        const strategy = Object.hasOwn(this.strategies, key) ? this.strategies[key] : undefined;
        if (!strategy) {
            throw new Error('Ação de termologia não encontrada');
        }
        return strategy(params);
    }
}

module.exports = CalculateTermologiaUseCase;
