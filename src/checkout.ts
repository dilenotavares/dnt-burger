import { createOrder, isAuthenticated } from './services/api';
import { Product } from './types';
import './styles/style.css';

// Check auth
if (!isAuthenticated()) {
    alert('Você precisa estar logado para finalizar o pedido.');
    window.location.href = 'login.html';
}

// Global state
let paymentMethod = 'pix';
const currentOrderStr = localStorage.getItem('currentOrder');

if (!currentOrderStr) {
    window.location.href = 'index.html';
}

const currentOrder = currentOrderStr ? JSON.parse(currentOrderStr) : null;

// Render Summary
const itemsContainer = document.getElementById('order-items');
const totalEl = document.getElementById('order-total');

// Convert stored order format to display
const products: Product[] = [];
if (currentOrder && currentOrder.burger) products.push(currentOrder.burger);
if (currentOrder && currentOrder.drink) products.push(currentOrder.drink);

if (itemsContainer && totalEl && currentOrder) {
    products.forEach(p => {
        const div = document.createElement('div');
        div.className = 'order-item';
        div.innerHTML = `
            <span>${p.name}</span>
            <span>${p.price.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
        `;
        itemsContainer.appendChild(div);
    });

    totalEl.innerText = currentOrder.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

// Payment Toggle
function selectPayment(method: string) {
    paymentMethod = method;
    document.querySelectorAll('.payment-method-card').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.payment-details').forEach(el => el.classList.remove('active'));

    document.getElementById(`pm-${method}`)?.classList.add('active');
    document.getElementById(`payment-${method}`)?.classList.add('active');
}

// Confirm Order
async function confirmOrder() {
    const streetInput = document.getElementById('address-street') as HTMLInputElement;
    const numberInput = document.getElementById('address-number') as HTMLInputElement;
    const neighborhoodInput = document.getElementById('address-neighborhood') as HTMLInputElement;
    const errorEl = document.getElementById('checkout-error');

    if (!streetInput || !numberInput || !neighborhoodInput) return;

    const street = streetInput.value;
    const number = numberInput.value;
    const neighborhood = neighborhoodInput.value;

    if (!street || !number || !neighborhood) {
        if (errorEl) errorEl.innerText = 'Por favor, preencha o endereço completo.';
        return;
    }

    // Processing simulation
    const button = document.querySelector('button');
    if (button) {
        button.innerText = 'Processando...';
        button.disabled = true;
    }

    try {
        const fullAddress = `${street}, ${number}, ${neighborhood}`;

        const orderData = {
            products: products,
            total: currentOrder.total,
            payment_method: paymentMethod,
            address: fullAddress
        };

        const result = await createOrder(orderData);

        // Clear cart
        localStorage.removeItem('currentOrder');

        // Redirect
        window.location.href = `confirmation.html?id=${result.id}`;

    } catch (error: any) {
        if (errorEl) errorEl.innerText = 'Erro ao processar pedido: ' + error.message;
        if (button) {
            button.innerText = 'Finalizar Pedido';
            button.disabled = false;
        }
    }
}

// Bind Events
document.addEventListener('DOMContentLoaded', () => {
    // Payment selectors
    const pmPix = document.getElementById('pm-pix');
    const pmCard = document.getElementById('pm-card');

    if (pmPix) pmPix.addEventListener('click', () => selectPayment('pix'));
    if (pmCard) pmCard.addEventListener('click', () => selectPayment('card'));

    // Confirm Button
    // Looking for the button that says "Finalizar Pedido", logic in HTML was onclick="confirmOrder()"
    // I need to find it safely.
    // It has class "btn-primary w-100" and onclick="confirmOrder()" in the HTML.
    // I'll grab it by selector or add an ID in HTML update steps.
    // For now, I'll use querySelector based on known structure.
    const confirmBtn = document.querySelector('.checkout-section button.btn-primary');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', confirmOrder);
    }
});
