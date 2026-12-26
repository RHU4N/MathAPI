const { ValidationError, mapErrorToResponse } = require('../utils/calculationHelpers');
const express = require('express');
const router = express.Router();

const EnergiaRepository = require('../infrastructure/repositories/EnergiaRepository');
const CalculateEnergiaUseCase = require('../domain/usecases/CalculateEnergiaUseCase');
const successResponse = require('../utils/successResponse');

const repo = new EnergiaRepository();
const usecase = new CalculateEnergiaUseCase(repo);


const handle = (action) => async (req, res) => {
    try {
        const required = {
            trabalho: ['F','d','angulo'],
            cinetica: ['m','v'],
            'potencial-gravitacional': ['m','h'],
            'potencial-elastica': ['k','x'],
            potencia: ['T','s0','sf']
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

router.post('/trabalho', handle('trabalho'));
router.post('/cinetica', handle('cinetica'));
router.post('/potencial-gravitacional', handle('potencial-gravitacional'));
router.post('/potencial-elastica', handle('potencial-elastica'));
router.post('/potencia', handle('potencia'));

module.exports = router;