const METHODS_WITH_PAYLOAD = new Set(['POST', 'PUT', 'PATCH']);

const MULTIPART_UPLOAD_ROUTES = [
    { method: 'POST', pattern: /^\/expenses$/ },
    { method: 'PUT', pattern: /^\/expenses\/[^/]+$/ },
    { method: 'POST', pattern: /^\/incomes$/ },
    { method: 'PUT', pattern: /^\/incomes\/[^/]+$/ },
];

// Endpoints POST que autenticam por cookie HttpOnly e não recebem payload no corpo
const BODYLESS_POST_ROUTES = [
    { method: 'POST', pattern: /^\/auth\/refresh$/ },
    { method: 'POST', pattern: /^\/auth\/logout$/ },
];

function normalizePath(reqPath = '/') {
    return reqPath.length > 1 ? reqPath.replace(/\/+$/, '') : reqPath;
}

function isMatchingRoute(routes, method, normalizedPath) {
    return routes.some((route) => route.method === method && route.pattern.test(normalizedPath));
}

function hasRequestBody(req) {
    if (req.get('transfer-encoding') !== undefined) {
        return true;
    }

    const contentLength = req.get('content-length');
    if (contentLength === undefined) {
        return false;
    }

    const trimmed = String(contentLength).trim();
    if (!/^\d+$/.test(trimmed)) {
        return true;
    }

    return Number(trimmed) > 0;
}

function parseContentType(headerValue) {
    if (typeof headerValue !== 'string' || headerValue.trim() === '') {
        return null;
    }

    const [rawMediaType, ...rawParams] = headerValue.split(';');
    const mediaType = rawMediaType.trim().toLowerCase();

    if (!mediaType) {
        return null;
    }

    const params = rawParams.map((param) => param.trim()).filter(Boolean);
    return { mediaType, params };
}

function hasValidMultipartBoundary(params) {
    return params.some((param) => {
        const match = /^boundary=(.+)$/i.exec(param);
        if (!match) {
            return false;
        }
        const boundaryValue = match[1].trim().replace(/^"(.*)"$/, '$1').trim();
        return boundaryValue.length > 0;
    });
}

function rejectUnsupportedMediaType(res, message) {
    return res.status(415).json({ message });
}

/**
 * Valida estritamente o cabeçalho Content-Type em requisições POST, PUT e PATCH.
 */
module.exports = function validateContentType(req, res, next) {
    const method = (req.method || '').toUpperCase();

    if (!METHODS_WITH_PAYLOAD.has(method)) {
        return next();
    }

    const normalizedPath = normalizePath(req.path);
    const rawContentType = req.get('content-type');
    const parsedContentType = parseContentType(rawContentType);

    if (isMatchingRoute(BODYLESS_POST_ROUTES, method, normalizedPath)) {
        if (!hasRequestBody(req) && rawContentType === undefined) {
            return next();
        }

        if (parsedContentType?.mediaType === 'application/json') {
            return next();
        }

        return rejectUnsupportedMediaType(
            res,
            'Tipo de mídia não suportado. Utilize application/json.'
        );
    }

    if (!parsedContentType) {
        return rejectUnsupportedMediaType(
            res,
            'Cabeçalho Content-Type ausente ou inválido.'
        );
    }

    if (isMatchingRoute(MULTIPART_UPLOAD_ROUTES, method, normalizedPath)) {
        const isJson = parsedContentType.mediaType === 'application/json';
        const isValidMultipart =
            parsedContentType.mediaType === 'multipart/form-data' &&
            hasValidMultipartBoundary(parsedContentType.params);

        if (isJson || isValidMultipart) {
            return next();
        }

        return rejectUnsupportedMediaType(
            res,
            'Tipo de mídia não suportado. Utilize multipart/form-data ou application/json.'
        );
    }

    if (parsedContentType.mediaType !== 'application/json') {
        return rejectUnsupportedMediaType(
            res,
            'Tipo de mídia não suportado. Utilize application/json.'
        );
    }

    return next();
};
