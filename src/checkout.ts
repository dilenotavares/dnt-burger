import { createOrder, isAuthenticated } from './services/api';
import { formatCurrency } from './utils/format';
import { initPWA } from './services/pwa';
import { Product } from './types';
import './styles/style.css';

initPWA();

if (!isAuthenticated()) {
    alert('Você precisa estar logado para finalizar o pedido.');
    window.location.href = 'login.html?redirect=checkout.html';
}

let paymentMethod = 'pix';
const currentOrderStr = localStorage.getItem('currentOrder');
let currentOrder: { burger?: Product | null; drink?: Product | null; total: number } | null = null;

try {
    currentOrder = currentOrderStr ? JSON.parse(currentOrderStr) : null;
} catch {
    currentOrder = null;
}

if (!currentOrder || !currentOrder.burger) {
    window.location.href = 'burgers.html';
}

const itemsContainer = document.getElementById('order-items');
const totalEl = document.getElementById('order-total');

const products: Product[] = [];
if (currentOrder?.burger) products.push(currentOrder.burger);
if (currentOrder?.drink) products.push(currentOrder.drink);

if (itemsContainer && totalEl && currentOrder) {
    products.forEach(p => {
        const div = document.createElement('div');
        div.className = 'order-item';
        div.innerHTML = `
            <span>${p.name}</span>
            <span>${formatCurrency(p.price)}</span>
        `;
        itemsContainer.appendChild(div);
    });

    totalEl.innerText = formatCurrency(currentOrder.total);
}

function selectPayment(method: string) {
    paymentMethod = method;
    document.querySelectorAll('.payment-method-card').forEach(el => {
        el.classList.remove('active');
        el.setAttribute('aria-pressed', 'false');
    });
    document.querySelectorAll('.payment-details').forEach(el => el.classList.remove('active'));

    const activeCard = document.getElementById(`pm-${method}`);
    activeCard?.classList.add('active');
    activeCard?.setAttribute('aria-pressed', 'true');
    document.getElementById(`payment-${method}`)?.classList.add('active');
}

async function confirmOrder() {
    const streetInput = document.getElementById('address-street') as HTMLInputElement | null;
    const numberInput = document.getElementById('address-number') as HTMLInputElement | null;
    const neighborhoodInput = document.getElementById('address-neighborhood') as HTMLInputElement | null;
    const complementInput = document.getElementById('address-complement') as HTMLInputElement | null;
    const phoneInput = document.getElementById('phone') as HTMLInputElement | null;
    const errorEl = document.getElementById('checkout-error');

    if (!streetInput || !numberInput || !neighborhoodInput) return;

    const street = streetInput.value.trim();
    const number = numberInput.value.trim();
    const neighborhood = neighborhoodInput.value.trim();
    const complement = complementInput?.value.trim() || '';
    const phone = phoneInput?.value.trim() || '';

    if (errorEl) errorEl.innerText = '';

    if (!street || !number || !neighborhood) {
        if (errorEl) errorEl.innerText = 'Por favor, preencha rua, número e bairro.';
        return;
    }

    if (phone.replace(/\D/g, '').length < 8) {
        if (errorEl) errorEl.innerText = 'Informe um telefone de contato válido com DDD.';
        phoneInput?.focus();
        return;
    }

    if (paymentMethod === 'card') {
        const cardNumber = (document.getElementById('card-number') as HTMLInputElement | null)?.value.replace(/\s+/g, '') || '';
        const cardName = (document.getElementById('card-name') as HTMLInputElement | null)?.value.trim() || '';
        const cardExpiry = (document.getElementById('card-expiry') as HTMLInputElement | null)?.value.trim() || '';
        const cardCvv = (document.getElementById('card-cvv') as HTMLInputElement | null)?.value.trim() || '';

        if (cardNumber.length < 13 || !cardName || cardExpiry.length < 4 || cardCvv.length < 3) {
            if (errorEl) errorEl.innerText = 'Preencha todos os dados do cartão corretamente.';
            return;
        }
    }

    const button = document.getElementById('confirm-order-btn') as HTMLButtonElement | null;
    if (button) {
        button.innerText = 'Processando...';
        button.disabled = true;
    }

    try {
        const fullAddress = complement
            ? `${street}, ${number} (${complement}), ${neighborhood}`
            : `${street}, ${number}, ${neighborhood}`;

        const orderData = {
            products,
            total: currentOrder?.total || 0,
            payment_method: paymentMethod,
            address: fullAddress,
            complement,
            phone
        };

        const result = await createOrder(orderData);
        localStorage.removeItem('currentOrder');
        window.location.href = `confirmation.html?id=${result.id}`;
    } catch (error: any) {
        if (errorEl) errorEl.innerText = error.message || 'Erro ao processar pedido.';
        if (button) {
            button.innerText = 'Finalizar Pedido';
            button.disabled = false;
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const pmPix = document.getElementById('pm-pix');
    const pmCard = document.getElementById('pm-card');

    if (pmPix) pmPix.addEventListener('click', () => selectPayment('pix'));
    if (pmCard) pmCard.addEventListener('click', () => selectPayment('card'));

    const pixInput = document.getElementById('pix-code') as HTMLInputElement | null;
    const copyPixBtn = document.getElementById('copy-pix-btn');
    const copyPixHandler = async () => {
        if (!pixInput) return;
        try {
            await navigator.clipboard.writeText(pixInput.value);
            if (copyPixBtn) {
                const original = copyPixBtn.innerText;
                copyPixBtn.innerText = 'Código Pix copiado!';
                setTimeout(() => {
                    copyPixBtn.innerText = original;
                }, 2000);
            }
        } catch {
            pixInput.select();
        }
    };
    if (pixInput) pixInput.addEventListener('click', copyPixHandler);
    if (copyPixBtn) copyPixBtn.addEventListener('click', copyPixHandler);

    const confirmBtn = document.getElementById('confirm-order-btn');
    if (confirmBtn) {
        confirmBtn.addEventListener('click', confirmOrder);
    }
});
