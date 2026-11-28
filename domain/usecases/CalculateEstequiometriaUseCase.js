const defaultStrategies = require('./strategies/estequiometria');

class CalculateEstequiometriaUseCase {
    constructor(strategies = defaultStrategies) {
        this.strategies = strategies;
    }

    execute(action, params = {}) {
        const key = String(action || '').toLowerCase();
        const strategy = Object.hasOwn(this.strategies, key) ? this.strategies[key] : undefined;
        if (!strategy) {
            throw new Error('Ação de estequiometria não encontrada');
        }
        return strategy(params);
    }
}

module.exports = CalculateEstequiometriaUseCase;
