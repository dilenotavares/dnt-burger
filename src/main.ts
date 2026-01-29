import { burgers, drinks } from './data/products';
import { orderStore } from './services/store';
import { formatCurrency } from './utils/format';
import { Product } from './types';
import './styles/style.css';
import './styles/burgers.css';

function renderProducts() {
    const burgerGrid = document.getElementById('burger-grid');
    const drinksGrid = document.getElementById('drinks-grid');

    if (burgerGrid) {
        burgerGrid.innerHTML = '';
        burgers.forEach(burger => {
            burgerGrid.innerHTML += createCardHTML(burger, 'burger');
        });
    }

    if (drinksGrid) {
        drinksGrid.innerHTML = '';
        drinks.forEach(drink => {
            drinksGrid.innerHTML += createCardHTML(drink, 'drink');
        });
    }
}

function createCardHTML(product: Product, type: 'burger' | 'drink'): string {
    const isSelected = orderStore.get(type)?.id === product.id;
    const selectedClass = isSelected ? 'selected' : '';

    return `
        <div class="product-item selection-card ${selectedClass}" 
             data-type="${type}" 
             data-id="${product.id}" 
             id="${type}-${product.id}">
            <div class="checkbox-container">
                <i class="fa-solid fa-check"></i>
            </div>
            <div class="photo">
                <img src="${product.image}" alt="${product.name}" />
            </div>
            <div class="info">
                <div class="product-category">${product.category}</div>
                <div class="product-name">${product.name}</div>
                <div class="product-price">${formatCurrency(product.price)}</div>
            </div>
        </div>
    `;
}

function updateTotal() {
    const state = orderStore.getState();
    const summaryEl = document.getElementById('order-summary');
    const priceEl = document.getElementById('total-price');
    const cartCountEl = document.getElementById('cart-count');

    if (!summaryEl || !priceEl || !cartCountEl) return;

    priceEl.innerText = formatCurrency(state.total);

    if (state.burger) {
        summaryEl.classList.add('active');
        cartCountEl.innerText = state.drink ? '2' : '1';
    } else {
        summaryEl.classList.remove('active');
        cartCountEl.innerText = '0';
    }
}

function handleSelection(type: 'burger' | 'drink', id: number) {
    const productList = type === 'burger' ? burgers : drinks;
    const selectedProduct = productList.find(p => p.id === id) || null;
    const currentSelected = orderStore.get(type);

    // Toggle selection if same product clicked
    if (currentSelected && currentSelected.id === id) {
        orderStore.set(type, null);
        document.getElementById(`${type}-${id}`)?.classList.remove('selected');
    } else {
        // Remove previous selection
        const allCards = document.querySelectorAll(`#${type}-grid .selection-card`);
        allCards.forEach(card => card.classList.remove('selected'));

        // Add new selection
        document.getElementById(`${type}-${id}`)?.classList.add('selected');
        orderStore.set(type, selectedProduct);
    }
    updateTotal();
}

function finalizarPedido() {
    const state = orderStore.getState();
    if (!state.burger) {
        alert("Por favor, selecione pelo menos um hambúrguer para continuar.");
        document.getElementById('burger-grid')?.scrollIntoView({ behavior: 'smooth' });
        return;
    }

    orderStore.saveToLocalStorage();

    const token = localStorage.getItem('user_token');
    if (token) {
        window.location.href = 'checkout.html';
    } else {
        window.location.href = 'login.html';
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Restore state if needed? For now just render.
    renderProducts();

    // Event Delegation for Product Clicks
    const grids = ['burger-grid', 'drinks-grid'];
    grids.forEach(gridId => {
        const grid = document.getElementById(gridId);
        if (grid) {
            grid.addEventListener('click', (e) => {
                const card = (e.target as HTMLElement).closest('.selection-card');
                if (card && card instanceof HTMLElement) {
                    const type = card.dataset.type as 'burger' | 'drink';
                    const id = parseInt(card.dataset.id || '0');
                    if (type && id) {
                        handleSelection(type, id);
                    }
                }
            });
        }
    });

    // Finalizar Pedido Button
    const btnFinish = document.querySelector('.finish-btn-selector'); // I need to check the class or ID in HTML
    // The original script didn't attach listener, it used onclick="finalizarPedido()"
    // I should find the button and attach listener.
    // In index.html/burgers.html/bebidas.html usually inside the summary bar.

    // Looking at valid selector usage, let's target the button generally inside #order-summary
    const summaryBtn = document.querySelector('#order-summary button');
    if (summaryBtn) {
        summaryBtn.addEventListener('click', finalizarPedido);
    }

    // Mobile Menu
    const menuIcon = document.querySelector('.menu-icon');
    const nav = document.querySelector('nav');

    if (menuIcon && nav instanceof HTMLElement) {
        menuIcon.addEventListener('click', () => {
            if (nav.style.display === 'flex') {
                nav.style.display = 'none';
            } else {
                nav.style.display = 'flex';
                nav.style.flexDirection = 'column';
                nav.style.position = 'absolute';
                nav.style.top = '100px';
                nav.style.left = '0';
                nav.style.width = '100%';
                nav.style.backgroundColor = '#141414';
                nav.style.zIndex = '1000';
                nav.style.padding = '20px';
            }
        });
    }

    const whatsappBtn = document.getElementById('whatsapp-float');
    if (whatsappBtn) {
        whatsappBtn.addEventListener('click', (e) => {
            e.preventDefault();
            finalizarPedido();
        });
    }
});
