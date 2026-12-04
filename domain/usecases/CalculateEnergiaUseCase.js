const { NotFoundError } = require('../../utils/calculationHelpers');
const defaultStrategies = require('./strategies/energia');

class CalculateEnergiaUseCase {
    constructor(repository, strategies = defaultStrategies) {
        this.repository = repository;
        this.strategies = strategies;
    }

    async execute(action, params = {}) {
        const key = String(action).toLowerCase();
        const strategy = Object.hasOwn(this.strategies, key) ? this.strategies[key] : undefined;
        if (!strategy) {
            throw new NotFoundError('Ação de energia não encontrada');
        }
        const resultado = strategy(params);
        return await this.repository.save({ resultado });
    }
}

module.exports = CalculateEnergiaUseCase;
