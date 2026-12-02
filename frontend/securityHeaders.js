function extractOrigin(urlValue) {
  if (typeof urlValue !== "string" || !urlValue.trim()) {
    return null;
  }

  try {
    return new URL(urlValue.trim()).origin;
  } catch {
    return null;
  }
}

/**
 * Monta a política Content-Security-Policy para o frontend SPA React/Vite.
 */
export function buildFrontendCsp({ isDev = false, backendUrl = "" } = {}) {
  const scriptSrc = isDev ? ["'self'", "'unsafe-inline'"] : ["'self'"];
  const styleSrc = isDev ? ["'self'", "'unsafe-inline'"] : ["'self'"];
  const connectSources = ["'self'"];
  const backendOrigin = extractOrigin(backendUrl);

  if (backendOrigin && !connectSources.includes(backendOrigin)) {
    connectSources.push(backendOrigin);
  }

  if (isDev) {
    connectSources.push("ws:", "wss:");
  }

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc.join(" ")}`,
    `style-src ${styleSrc.join(" ")}`,
    "img-src 'self' data:",
    "font-src 'self' data:",
    `connect-src ${connectSources.join(" ")}`,
    "frame-src 'none'",
    "child-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  return directives.join("; ");
}

/**
 * Gera os cabeçalhos HTTP de segurança para o servidor do frontend (dev, preview e produção).
 */
export function buildFrontendSecurityHeaders({ isDev = false, backendUrl = "" } = {}) {
  return {
    "Content-Security-Policy": buildFrontendCsp({ isDev, backendUrl }),
    "X-Frame-Options": "DENY",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  };
}
