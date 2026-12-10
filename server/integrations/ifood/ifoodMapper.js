const IFOOD_EVENT_TO_STATUS = {
    PLC: 'PLACED',
    PLACED: 'PLACED',
    CFM: 'CONFIRMED',
    CONFIRMED: 'CONFIRMED',
    PRS: 'PREPARING',
    PREPARATION_STARTED: 'PREPARING',
    RTP: 'READY',
    READY_TO_PICKUP: 'READY',
    DSP: 'DISPATCHED',
    DISPATCHED: 'DISPATCHED',
    CON: 'CONCLUDED',
    CONCLUDED: 'CONCLUDED',
    CAN: 'CANCELLED',
    CANCELLED: 'CANCELLED'
};

export function mapIfoodEventToStatus(eventCode) {
    if (!eventCode) return 'PLACED';
    return IFOOD_EVENT_TO_STATUS[String(eventCode).toUpperCase()] || null;
}

export function mapIfoodOrderToInternal(payload) {
    const items = Array.isArray(payload?.items)
        ? payload.items.map((item, idx) => ({
            id: item.externalCode || idx + 1,
            name: item.name || 'Item iFood',
            price: Number(item.totalPrice ?? item.unitPrice ?? 0),
            quantity: Number(item.quantity || 1)
        }))
        : [];

    const deliveryAddress = payload?.delivery?.deliveryAddress;
    const address = deliveryAddress
        ? [
            deliveryAddress.streetName,
            deliveryAddress.streetNumber,
            deliveryAddress.neighborhood
        ].filter(Boolean).join(', ')
        : 'Retirada / Endereço iFood';

    const complement = deliveryAddress?.complement || '';
    const phone = payload?.customer?.phone?.number || '';
    const total = Number(payload?.total?.orderAmount ?? items.reduce((acc, i) => acc + i.price, 0));

    return {
        external_id: payload?.id || payload?.orderId || null,
        external_display_id: payload?.displayId || null,
        products: items,
        total,
        payment_method: payload?.payments?.methods?.[0]?.method || 'ifood',
        address,
        complement,
        phone,
        status_code: 'PLACED',
        source: 'IFOOD'
    };
}
