const { NotFoundError, ValidationError, assertDimensions, assertFiniteResult } = require('../../utils/calculationHelpers');
const Volume = require('../entities/Volume');

class CalculateVolumeUseCase {
    execute(forma, dimensao) {
        assertDimensions(dimensao);
        let result;
        switch (forma.toLowerCase()) {
            case 'cubo':
                if (dimensao.lado) {
                    result = Volume.cubeVolume(dimensao.lado);
                } else {
                    throw new ValidationError('Faltando a dimensão "lado" para o cubo');
                }
                break;
            case 'paralelepipedo':
                if (dimensao.largura && dimensao.altura && dimensao.profundidade) {
                    result = Volume.rectangularPrismVolume(dimensao.largura, dimensao.altura, dimensao.profundidade);
                } else {
                    throw new ValidationError('Faltando dimensões para o paralelepípedo');
                }
                break;
            // Adicione outros casos conforme necessário
            default:
                throw new NotFoundError('Forma não encontrada');
        }
        return assertFiniteResult(result);
    }
}

module.exports = CalculateVolumeUseCase;
