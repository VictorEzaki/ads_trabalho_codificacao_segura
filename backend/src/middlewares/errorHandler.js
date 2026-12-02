const HttpError = require('./../errors/HttpError.js');

const errorHandlerMiddleware = (error, req, res, next) => {
    if (error?.name === 'MulterError') {
        const message = error.code === 'LIMIT_FILE_SIZE'
            ? 'O arquivo deve ter no máximo 10 MB.'
            : 'Não foi possível receber o arquivo enviado.';
        return res.status(400).json({ message });
    }

    if (
        error?.type === 'entity.parse.failed' ||
        (error instanceof SyntaxError && error?.status === 400 && 'body' in error)
    ) {
        return res.status(400).json({ message: 'Corpo da requisição JSON inválido.' });
    }

    if (error?.type === 'entity.too.large') {
        return res.status(413).json({ message: 'O corpo da requisição excede o limite máximo permitido.' });
    }

    if (error?.type === 'charset.unsupported' || error?.type === 'encoding.unsupported') {
        return res.status(415).json({ message: 'Codificação ou tipo de mídia não suportado.' });
    }

    if (error?.message === 'Multipart: Boundary not found') {
        return res.status(400).json({ message: 'Requisição multipart/form-data inválida.' });
    }

    if (
        error?.message === 'Envie somente arquivos PDF.' ||
        error?.message === 'Envie somente arquivos PDF ou PNG.'
    ) {
        return res.status(400).json({ message: error.message });
    }

    if (error?.name === 'SequelizeForeignKeyConstraintError') {
        return res.status(409).json({
            message: 'Operação não permitida: existem registros vinculados a este item.'
        });
    }

    if (error instanceof HttpError) {
        return res.status(error.status).json({ message: error.message });
    }

    console.error(`[ErrorHandler] ${req?.method || 'UNKNOWN'} ${req?.originalUrl || ''}:`, error);
    return res.status(500).json({ message: 'Erro interno do servidor.' });
};

module.exports = errorHandlerMiddleware;
