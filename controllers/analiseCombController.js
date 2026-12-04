const { ValidationError, sendCalculationError } = require('../utils/calculationHelpers');
const express = require('express');
const router = express.Router();

// Permutação
router.post('/permutacao', (req, res) => {
    const { n, k } = req.body;
    try {
        if (typeof n !== "number" || isNaN(n) || !Number.isInteger(n) || n < 0) {
            throw new ValidationError("O valor de 'n' deve ser um número inteiro não negativo.");
        }
        if (k !== undefined) {
            if (typeof k !== "number" || isNaN(k) || !Number.isInteger(k) || k < 0) {
                throw new ValidationError("O valor de 'k' deve ser um número inteiro não negativo.");
            }
            if (k > n) {
                throw new ValidationError("O valor de 'k' não pode ser maior que 'n'.");
            }
            let resultado = 1;
            for (let i = n; i > n - k; i--) resultado *= i;
            
            let textResultado = "P" + n + " = " + n + "! = " + resultado;
            
            return res.json({ resultado: textResultado });
        } else {
            let resultado = 1;
            for (let i = 2; i <= n; i++) resultado *= i;

            let textResultado = "P" + n + " = " + n + "! = " + resultado;

            return res.json({ resultado: textResultado });
        }
    } catch (error) {
        return sendCalculationError(res, error);
    }
});

// Combinação
router.post('/combinacao', (req, res) => {
    const { n, k } = req.body;
    try {
        if (typeof n !== "number" || isNaN(n) || !Number.isInteger(n) || n < 0) {
            throw new ValidationError("O valor de 'n' deve ser um número inteiro não negativo.");
        }
        if (typeof k !== "number" || isNaN(k) || !Number.isInteger(k) || k < 0) {
            throw new ValidationError("O valor de 'k' deve ser um número inteiro não negativo.");
        }
        if (k > n) {
            throw new ValidationError("O valor de 'k' não pode ser maior que 'n'.");
        }
        let f = x => { let r = 1; for (let i = 2; i <= x; i++) r *= i; return r; };
        let resultado = f(n) / (f(k) * f(n - k));

        let textResultado = "C" + n + k + " = " + n + "!/[" + k + "!" + "(" + n + " - " + k + ")!]\nResultado: " + resultado;

        return res.json({ resultado: textResultado });
    } catch (error) {
        return sendCalculationError(res, error);
    }
});

// Arranjo
router.post('/arranjo', (req, res) => {
    const { n, k } = req.body;
    try {
        if (typeof n !== "number" || isNaN(n) || !Number.isInteger(n) || n < 0) {
            throw new ValidationError("O valor de 'n' deve ser um número inteiro não negativo.");
        }
        if (typeof k !== "number" || isNaN(k) || !Number.isInteger(k) || k < 0) {
            throw new ValidationError("O valor de 'k' deve ser um número inteiro não negativo.");
        }
        if (k > n) {
            throw new ValidationError("O valor de 'k' não pode ser maior que 'n'.");
        }
        let f = x => { let r = 1; for (let i = 2; i <= x; i++) r *= i; return r; };
        let resultado = f(n) / f(n - k);

        let textResultado = "A" + n + "," + k + " = " + n + "!/(" + n + " - " + k + ")!\nResultado: " + resultado
        
        return res.json({ resultado: textResultado });
    } catch (error) {
        return sendCalculationError(res, error);
    }
});

// Arranjo com repetição
router.post('/arranjoRep', (req, res) => {
    const { n, k } = req.body;
    try {
        if (typeof n !== "number" || isNaN(n) || !Number.isInteger(n) || n <= 0) {
            throw new ValidationError("O valor de 'n' deve ser um número inteiro positivo.");
        }
        if (typeof k !== "number" || isNaN(k) || !Number.isInteger(k) || k < 0) {
            throw new ValidationError("O valor de 'k' deve ser um número inteiro não negativo.");
        }
        let resultado = Math.pow(n, k);

        let textResultado = "AR" + n + "," + k + " = " + n + "^" + k + "\nResultado: " + resultado;

        return res.json({ resultado: textResultado });
    } catch (error) {
        return sendCalculationError(res, error);
    }
});

module.exports = router;