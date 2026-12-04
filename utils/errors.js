/**
 * Erros de domínio com status HTTP. O status vem do tipo, nunca do texto da mensagem.
 */
class ValidationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ValidationError';
        this.status = 400;
    }
}

class NotFoundError extends Error {
    constructor(message) {
        super(message);
        this.name = 'NotFoundError';
        this.status = 404;
    }
}

module.exports = { ValidationError, NotFoundError };
