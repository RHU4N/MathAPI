const { ValidationError, mapErrorToResponse } = require('../utils/calculationHelpers');
const express = require('express');
const router = express.Router();

const DinamicaRepository = require('../infrastructure/repositories/DinamicaRepository');
const CalculateDinamicaUseCase = require('../domain/usecases/CalculateDinamicaUseCase');
const successResponse = require('../utils/successResponse');

const repo = new DinamicaRepository();
const usecase = new CalculateDinamicaUseCase(repo);


const handle = (action) => async (req, res) => {
    try {
        const required = {
            'forca-resultante': ['m','a'],
            peso: ['m'],
            'forca-atrito': ['mu','N'],
            'forca-elastica': ['k','x']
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

router.post('/forca-resultante', handle('forca-resultante'));
router.post('/peso', handle('peso'));
router.post('/forca-atrito', handle('forca-atrito'));
router.post('/forca-elastica', handle('forca-elastica'));

module.exports = router;