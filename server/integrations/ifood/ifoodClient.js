import { ifoodConfig } from './ifoodConfig.js';
import { getIfoodAccessToken } from './ifoodAuth.js';

async function ifoodRequest(method, path, body) {
    if (!ifoodConfig.enabled) {
        return { simulated: true, method, path, body: body || null };
    }

    const token = await getIfoodAccessToken();
    const response = await fetch(`${ifoodConfig.baseUrl}${path}`, {
        method,
        headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json'
        },
        body: body ? JSON.stringify(body) : undefined
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Erro iFood API (${response.status}): ${text}`);
    }

    if (response.status === 204 || response.status === 202) {
        return { ok: true, status: response.status };
    }
    return response.json();
}

export const ifoodClient = {
    pollEvents() {
        return ifoodRequest('GET', '/order/v1.0/events:polling');
    },
    acknowledgeEvents(eventIds) {
        const payload = eventIds.map((id) => ({ id }));
        return ifoodRequest('POST', '/order/v1.0/events/acknowledgment', payload);
    },
    getOrderDetails(externalOrderId) {
        return ifoodRequest('GET', `/order/v1.0/orders/${externalOrderId}`);
    },
    confirmOrder(externalOrderId) {
        return ifoodRequest('POST', `/order/v1.0/orders/${externalOrderId}/confirm`);
    },
    startPreparation(externalOrderId) {
        return ifoodRequest('POST', `/order/v1.0/orders/${externalOrderId}/startPreparation`);
    },
    readyToPickup(externalOrderId) {
        return ifoodRequest('POST', `/order/v1.0/orders/${externalOrderId}/readyToPickup`);
    },
    dispatchOrder(externalOrderId) {
        return ifoodRequest('POST', `/order/v1.0/orders/${externalOrderId}/dispatch`);
    },
    requestCancellation(externalOrderId, reason = 'Cancelado pelo estabelecimento') {
        return ifoodRequest('POST', `/order/v1.0/orders/${externalOrderId}/requestCancellation`, {
            reason,
            cancellationCode: '501'
        });
    },
    async syncStatusToIfood(externalOrderId, statusCode) {
        if (!externalOrderId) return null;
        switch (statusCode) {
            case 'CONFIRMED':
                return this.confirmOrder(externalOrderId);
            case 'PREPARING':
                return this.startPreparation(externalOrderId);
            case 'READY':
                return this.readyToPickup(externalOrderId);
            case 'DISPATCHED':
                return this.dispatchOrder(externalOrderId);
            case 'CANCELLED':
                return this.requestCancellation(externalOrderId);
            default:
                return null;
        }
    }
};
