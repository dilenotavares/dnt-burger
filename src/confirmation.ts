import { getOrder, isAuthenticated, logout } from './services/api';
import { formatCurrency } from './utils/format';
import { initPWA } from './services/pwa';
import './styles/style.css';

initPWA();

if (!isAuthenticated()) {
    window.location.href = 'login.html';
}

const params = new URLSearchParams(window.location.search);
const orderId = params.get('id');

const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
}

if (!orderId) {
    window.location.href = 'index.html';
} else {
    const orderIdEl = document.getElementById('order-id');
    if (orderIdEl) orderIdEl.innerText = orderId;
    loadOrder(orderId);
}

async function loadOrder(id: string) {
    try {
        const order = await getOrder(id);
        const products = JSON.parse(order.products);

        const list = document.getElementById('items-list');
        if (list) {
            list.innerHTML = '';
            products.forEach((p: any) => {
                const div = document.createElement('div');
                div.className = 'flex-between';
                div.innerHTML = `<span>${p.name}</span> <span>${formatCurrency(Number(p.price))}</span>`;
                list.appendChild(div);
            });
        }

        const totalEl = document.getElementById('order-total');
        if (totalEl) totalEl.innerText = formatCurrency(Number(order.total));

        const addressEl = document.getElementById('order-address');
        if (addressEl) addressEl.innerText = order.address;
    } catch (error: any) {
        const detailsEl = document.getElementById('order-details');
        if (detailsEl) {
            detailsEl.innerHTML = `<p class="form-error" role="alert">${error.message || 'Erro ao carregar pedido.'}</p>`;
        }
    }
}
