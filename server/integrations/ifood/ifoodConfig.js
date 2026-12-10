export const ifoodConfig = {
    enabled: process.env.IFOOD_ENABLED === 'true',
    baseUrl: process.env.IFOOD_BASE_URL || 'https://merchant-api.ifood.com.br',
    clientId: process.env.IFOOD_CLIENT_ID || '',
    clientSecret: process.env.IFOOD_CLIENT_SECRET || '',
    merchantId: process.env.IFOOD_MERCHANT_ID || '',
    webhookSecret: process.env.IFOOD_WEBHOOK_SECRET || 'demo_ifood_webhook_secret'
};
