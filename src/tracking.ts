import { advanceOrderStatus, getOrderWaitStatus, isAuthenticated, logout } from './services/api';
import { initPWA } from './services/pwa';
import { OrderStatusCode, OrderWaitStatus } from './types';
import { formatCurrency } from './utils/format';
import './styles/style.css';

initPWA();

if (!isAuthenticated()) {
    window.location.href = 'login.html';
}

const params = new URLSearchParams(window.location.search);
const orderId = params.get('id');

if (!orderId) {
    window.location.href = 'index.html';
}

const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
}

const FLOW_SEQUENCE: OrderStatusCode[] = [
    'PLACED',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'DISPATCHED',
    'CONCLUDED'
];

let currentStatusCode: OrderStatusCode = 'PLACED';
let pollingTimer: number | null = null;

function renderWaitStatus(data: OrderWaitStatus) {
    currentStatusCode = data.status_code;

    const displayIdEl = document.getElementById('order-display-id');
    const sourceLabelEl = document.getElementById('order-source-label');
    const subtitleEl = document.getElementById('status-subtitle');
    const metricStatusEl = document.getElementById('metric-status');
    const metricPositionEl = document.getElementById('metric-position');
    const metricWaitEl = document.getElementById('metric-wait');
    const stepperEl = document.getElementById('status-stepper');
    const itemsListEl = document.getElementById('tracking-items-list');
    const totalEl = document.getElementById('tracking-total');
    const addressEl = document.getElementById('tracking-address');
    const demoAdvanceBtn = document.getElementById('demo-advance-btn') as HTMLButtonElement | null;
    const receiptLink = document.getElementById('receipt-link') as HTMLAnchorElement | null;

    if (displayIdEl) displayIdEl.innerText = data.displayId;
    if (sourceLabelEl) sourceLabelEl.innerText = data.source === 'IFOOD' ? 'Integração iFood' : 'Pedido Online';
    if (subtitleEl) subtitleEl.innerText = `Última atualização: ${new Date().toLocaleTimeString('pt-BR')}`;
    if (metricStatusEl) metricStatusEl.innerText = data.status_label;
    if (metricPositionEl) metricPositionEl.innerText = data.queuePosition > 0 ? `#${data.queuePosition}` : 'Concluído';
    if (metricWaitEl) {
        metricWaitEl.innerText = data.estimatedWaitMinutes > 0 ? `${data.estimatedWaitMinutes} min` : 'Finalizado';
    }

    if (stepperEl) {
        const currentIndex = FLOW_SEQUENCE.indexOf(data.status_code);
        stepperEl.innerHTML = data.steps
            .map((step, index) => {
                const isCompleted = currentIndex > index || data.status_code === 'CONCLUDED';
                const isCurrent = currentIndex === index && data.status_code !== 'CONCLUDED';
                const stateClass = isCompleted ? 'completed' : isCurrent ? 'current' : '';
                const iconClass = isCompleted ? 'fa-check' : isCurrent ? 'fa-fire-burner' : 'fa-clock';

                return `
                    <div class="status-step ${stateClass}" aria-current="${isCurrent ? 'step' : 'false'}">
                        <div class="step-dot" aria-hidden="true">
                            <i class="fa-solid ${iconClass}"></i>
                        </div>
                        <div class="step-info">
                            <strong>${step.label}</strong>
                            <span>${step.description}</span>
                        </div>
                    </div>
                `;
            })
            .join('');
    }

    if (itemsListEl) {
        try {
            const products = JSON.parse(data.products);
            itemsListEl.innerHTML = products
                .map((p: any) => `<div class="flex-between"><span>${p.name}</span><span>${formatCurrency(Number(p.price))}</span></div>`)
                .join('');
        } catch {
            itemsListEl.innerHTML = '';
        }
    }

    if (totalEl) totalEl.innerText = formatCurrency(Number(data.total));
    if (addressEl) addressEl.innerText = data.address;

    const isFinished = data.status_code === 'CONCLUDED' || data.status_code === 'CANCELLED';
    if (demoAdvanceBtn) {
        demoAdvanceBtn.hidden = isFinished;
    }
    if (receiptLink && orderId) {
        receiptLink.href = `confirmation.html?id=${orderId}`;
        receiptLink.hidden = !isFinished;
    }

    if (isFinished && pollingTimer !== null) {
        window.clearInterval(pollingTimer);
        pollingTimer = null;
    }
}

async function refreshStatus() {
    if (!orderId) return;
    const errorEl = document.getElementById('tracking-error');
    try {
        if (errorEl) errorEl.innerText = '';
        const status = await getOrderWaitStatus(orderId);
        renderWaitStatus(status);
    } catch (error: any) {
        if (errorEl) errorEl.innerText = error.message || 'Erro ao atualizar status do pedido.';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    refreshStatus();

    pollingTimer = window.setInterval(() => {
        if (!document.hidden) {
            refreshStatus();
        }
    }, 10000);

    document.getElementById('refresh-status-btn')?.addEventListener('click', refreshStatus);

    document.getElementById('demo-advance-btn')?.addEventListener('click', async () => {
        if (!orderId) return;
        const currentIndex = FLOW_SEQUENCE.indexOf(currentStatusCode);
        const nextStatus = FLOW_SEQUENCE[Math.min(currentIndex + 1, FLOW_SEQUENCE.length - 1)];
        const errorEl = document.getElementById('tracking-error');
        try {
            if (errorEl) errorEl.innerText = '';
            const updated = await advanceOrderStatus(orderId, nextStatus);
            renderWaitStatus(updated);
        } catch (error: any) {
            if (errorEl) errorEl.innerText = error.message || 'Não foi possível avançar a etapa.';
        }
    });
});
