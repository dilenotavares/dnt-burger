import db from '../db.js';

export const ORDER_STEPS = [
    { code: 'PLACED', label: 'Pedido recebido', description: 'Aguardando confirmação da cozinha.' },
    { code: 'CONFIRMED', label: 'Confirmado', description: 'A cozinha já recebeu o seu pedido.' },
    { code: 'PREPARING', label: 'Em preparo', description: 'Seu hambúrguer está na chapa!' },
    { code: 'READY', label: 'Pronto', description: 'Embalado e pronto para retirada/envio.' },
    { code: 'DISPATCHED', label: 'Saiu para entrega', description: 'O entregador está a caminho.' },
    { code: 'CONCLUDED', label: 'Entregue', description: 'Pedido concluído. Bom apetite!' }
];

export const VALID_STATUS_CODES = new Set([
    'PLACED',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'DISPATCHED',
    'CONCLUDED',
    'CANCELLED'
]);

const ACTIVE_QUEUE_STATUSES = ['PLACED', 'CONFIRMED', 'PREPARING'];
const BASE_WAIT_MINUTES = 15;
const MINUTES_PER_ORDER = 5;

export function getStatusLabel(statusCode) {
    if (statusCode === 'CANCELLED') return 'Pedido cancelado';
    return ORDER_STEPS.find((s) => s.code === statusCode)?.label || 'Em processamento';
}

export function getQueueSummary() {
    return new Promise((resolve, reject) => {
        db.get(
            `SELECT COUNT(*) as activeOrders FROM orders WHERE status_code IN ('PLACED', 'CONFIRMED', 'PREPARING')`,
            [],
            (err, row) => {
                if (err) return reject(err);
                const activeOrders = row?.activeOrders || 0;
                const estimatedWaitMinutes = BASE_WAIT_MINUTES + activeOrders * MINUTES_PER_ORDER;
                resolve({ activeOrders, estimatedWaitMinutes });
            }
        );
    });
}

export function getOrderWaitStatus(order) {
    return new Promise((resolve, reject) => {
        const statusCode = order.status_code || 'PLACED';
        const isFinished = statusCode === 'CONCLUDED' || statusCode === 'CANCELLED' || statusCode === 'DISPATCHED';

        if (isFinished) {
            return resolve({
                id: order.id,
                displayId: order.external_display_id || String(order.id).padStart(4, '0'),
                source: order.source || 'WEB',
                status_code: statusCode,
                status_label: getStatusLabel(statusCode),
                queuePosition: 0,
                estimatedWaitMinutes: statusCode === 'DISPATCHED' ? 10 : 0,
                address: order.address,
                total: order.total,
                products: order.products,
                updated_at: order.updated_at || order.date,
                steps: ORDER_STEPS
            });
        }

        db.get(
            `SELECT COUNT(*) as ahead FROM orders WHERE id < ? AND status_code IN ('PLACED', 'CONFIRMED', 'PREPARING')`,
            [order.id],
            (err, row) => {
                if (err) return reject(err);
                const ahead = row?.ahead || 0;
                const queuePosition = ACTIVE_QUEUE_STATUSES.includes(statusCode) ? ahead + 1 : 0;
                const estimatedWaitMinutes =
                    statusCode === 'READY'
                        ? 5
                        : BASE_WAIT_MINUTES + ahead * MINUTES_PER_ORDER;

                resolve({
                    id: order.id,
                    displayId: order.external_display_id || String(order.id).padStart(4, '0'),
                    source: order.source || 'WEB',
                    status_code: statusCode,
                    status_label: getStatusLabel(statusCode),
                    queuePosition,
                    estimatedWaitMinutes,
                    address: order.address,
                    total: order.total,
                    products: order.products,
                    updated_at: order.updated_at || order.date,
                    steps: ORDER_STEPS
                });
            }
        );
    });
}
