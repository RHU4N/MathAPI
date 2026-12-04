const { NotFoundError, ValidationError, assertDimensions, assertFiniteResult } = require('../../utils/calculationHelpers');
const Perimetro = require('../entities/Perimetro');

class CalculatePerimetroUseCase {
    execute(forma, dimensao) {
        assertDimensions(dimensao);
        let result;
        switch (forma.toLowerCase()) {
            case 'quadrado':
                if (dimensao.lado) {
                    result = Perimetro.squarePerimeter(dimensao.lado);
                } else {
                    throw new ValidationError('Faltando a dimensão "lado" para o quadrado');
                }
                break;
            case 'retangulo':
                if (dimensao.largura && dimensao.altura) {
                    result = Perimetro.rectanglePerimeter(dimensao.largura, dimensao.altura);
                } else {
                    throw new ValidationError('Faltando dimensões para o retângulo');
                }
                break;
            // Adicione outros casos conforme necessário
            default:
                throw new NotFoundError('Forma não encontrada');
        }
        return assertFiniteResult(result);
    }
}

module.exports = CalculatePerimetroUseCase;
