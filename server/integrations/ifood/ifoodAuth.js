import { ifoodConfig } from './ifoodConfig.js';

let cachedToken = null;
let tokenExpiresAt = 0;

/**
 * Obtém e faz cache do token OAuth2 do iFood (client_credentials).
 * Quando IFOOD_ENABLED=false, retorna um token simulado para testes locais.
 */
export async function getIfoodAccessToken() {
    if (!ifoodConfig.enabled) {
        return 'demo-ifood-access-token';
    }

    const now = Date.now();
    if (cachedToken && now < tokenExpiresAt - 60_000) {
        return cachedToken;
    }

    if (!ifoodConfig.clientId || !ifoodConfig.clientSecret) {
        throw new Error('Credenciais IFOOD_CLIENT_ID e IFOOD_CLIENT_SECRET não configuradas.');
    }

    const body = new URLSearchParams({
        grantType: 'client_credentials',
        clientId: ifoodConfig.clientId,
        clientSecret: ifoodConfig.clientSecret
    });

    const response = await fetch(`${ifoodConfig.baseUrl}/authentication/v1.0/oauth/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Falha na autenticação iFood (${response.status}): ${text}`);
    }

    const data = await response.json();
    cachedToken = data.accessToken;
    tokenExpiresAt = now + (data.expiresIn || 3600) * 1000;
    return cachedToken;
}
