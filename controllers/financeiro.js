const { ValidationError, mapErrorToResponse } = require('../utils/calculationHelpers');
const express = require('express');
const router = express.Router();

const FinanceiroRepository = require('../infrastructure/repositories/FinanceiroRepository');
const CalculateFinanceiroUseCase = require('../domain/usecases/CalculateFinanceiroUseCase');
const successResponse = require('../utils/successResponse');

const repo = new FinanceiroRepository();
const usecase = new CalculateFinanceiroUseCase(repo);


const handle = (action) => async (req, res) => {
    try {
        const required = {
            variacao: ['p','v'],
            'variacao-percentual': ['vi','vf'],
            'juros-simples': ['c','i','n'],
            'juros-compostos': ['c','i','t']
        }[action];
        /* istanbul ignore else -- toda rota registrada abaixo tem entrada no mapa de obrigatórios */
        if (required) {
            const missing = required.filter(k => req.body[k] === undefined || typeof req.body[k] !== 'number');
            if (missing.length) throw new ValidationError('Parâmetros obrigatórios faltando: ' + missing.join(', '));
        }
        const result = await usecase.execute(action, req.body);
        return successResponse(res, result);
    } catch (error) {
        const { status, msg } = mapErrorToResponse(error);
        return res.status(status).json({ error: msg });
    }
};

router.post('/variacao', handle('variacao'));
router.post('/variacao-percentual', handle('variacao-percentual'));
router.post('/juros/simples', handle('juros-simples'));
router.post('/juros/compostos', handle('juros-compostos'));

module.exports = router;