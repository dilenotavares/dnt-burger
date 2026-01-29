import { getOrder, logout } from './services/api';
import './styles/style.css';

const params = new URLSearchParams(window.location.search);
const orderId = params.get('id');

const logoutBtn = document.querySelector('header button');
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
            products.forEach((p: any) => {
                const div = document.createElement('div');
                div.className = 'flex-between';
                div.innerHTML = `<span>${p.name}</span> <span>R$ ${p.price.toFixed(2)}</span>`;
                list.appendChild(div);
            });
        }

        const totalEl = document.getElementById('order-total');
        if (totalEl) totalEl.innerText = order.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

        const addressEl = document.getElementById('order-address');
        if (addressEl) addressEl.innerText = order.address;

    } catch (error) {
        alert('Erro ao carregar pedido.');
    }
}
