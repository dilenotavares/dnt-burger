import { burgers, drinks } from './data/products';
import { orderStore } from './services/store';
import { formatCurrency } from './utils/format';
import { initPWA } from './services/pwa';
import { Product } from './types';
import './styles/style.css';
import './styles/burgers.css';

function renderProducts() {
    const burgerGrid = document.getElementById('burger-grid');
    const drinksGrid = document.getElementById('drinks-grid');

    if (burgerGrid) {
        burgerGrid.innerHTML = burgers.map(burger => createCardHTML(burger, 'burger')).join('');
    }

    if (drinksGrid) {
        drinksGrid.innerHTML = drinks.map(drink => createCardHTML(drink, 'drink')).join('');
    }
}

function createCardHTML(product: Product, type: 'burger' | 'drink'): string {
    const isSelected = orderStore.get(type)?.id === product.id;
    const selectedClass = isSelected ? 'selected' : '';

    return `
        <div class="product-item selection-card ${selectedClass}" 
             role="button"
             tabindex="0"
             aria-pressed="${isSelected}"
             data-type="${type}" 
             data-id="${product.id}" 
             id="${type}-${product.id}">
            <div class="checkbox-container" aria-hidden="true">
                <i class="fa-solid fa-check"></i>
            </div>
            <div class="photo">
                <img src="${product.image}" alt="${product.name}" loading="lazy" />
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

    if (priceEl) {
        priceEl.innerText = formatCurrency(state.total);
    }

    const itemCount = (state.burger ? 1 : 0) + (state.drink ? 1 : 0);
    if (cartCountEl) {
        cartCountEl.innerText = String(itemCount);
    }

    if (summaryEl) {
        if (state.burger) {
            summaryEl.classList.add('active');
            document.body.classList.add('has-order-summary');
        } else {
            summaryEl.classList.remove('active');
            document.body.classList.remove('has-order-summary');
        }
    }
}

function handleSelection(type: 'burger' | 'drink', id: number) {
    const productList = type === 'burger' ? burgers : drinks;
    const selectedProduct = productList.find(p => p.id === id) || null;
    const currentSelected = orderStore.get(type);

    if (currentSelected && currentSelected.id === id) {
        orderStore.set(type, null);
        const card = document.getElementById(`${type}-${id}`);
        card?.classList.remove('selected');
        card?.setAttribute('aria-pressed', 'false');
    } else {
        const allCards = document.querySelectorAll(`#${type}-grid .selection-card`);
        allCards.forEach(card => {
            card.classList.remove('selected');
            card.setAttribute('aria-pressed', 'false');
        });

        const selectedCard = document.getElementById(`${type}-${id}`);
        selectedCard?.classList.add('selected');
        selectedCard?.setAttribute('aria-pressed', 'true');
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
        window.location.href = 'login.html?redirect=checkout.html';
    }
}

function activateCardFromEvent(target: EventTarget | null) {
    if (!(target instanceof HTMLElement)) return;
    const card = target.closest('.selection-card');
    if (card && card instanceof HTMLElement) {
        const type = card.dataset.type as 'burger' | 'drink';
        const id = parseInt(card.dataset.id || '0', 10);
        if (type && id) {
            handleSelection(type, id);
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    initPWA();
    renderProducts();
    updateTotal();

    const grids = ['burger-grid', 'drinks-grid'];
    grids.forEach(gridId => {
        const grid = document.getElementById(gridId);
        if (grid) {
            grid.addEventListener('click', (e) => activateCardFromEvent(e.target));
            grid.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    activateCardFromEvent(e.target);
                }
            });
        }
    });

    const summaryBtn = document.querySelector('#order-summary button');
    if (summaryBtn) {
        summaryBtn.addEventListener('click', finalizarPedido);
    }

    const navCartBtn = document.querySelector('.nav-cart-btn');
    if (navCartBtn && document.getElementById('order-summary')) {
        navCartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            finalizarPedido();
        });
    }

    // Mobile Menu acessível com classe CSS
    const menuBtn = document.querySelector('.menu-icon') as HTMLElement | null;
    const nav = document.querySelector('header nav') as HTMLElement | null;

    if (menuBtn && nav) {
        const closeMenu = () => {
            nav.classList.remove('nav-open');
            menuBtn.setAttribute('aria-expanded', 'false');
        };

        menuBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = nav.classList.toggle('nav-open');
            menuBtn.setAttribute('aria-expanded', String(isOpen));
        });

        document.addEventListener('click', (e) => {
            if (nav.classList.contains('nav-open') && e.target instanceof Node && !nav.contains(e.target) && !menuBtn.contains(e.target)) {
                closeMenu();
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nav.classList.contains('nav-open')) {
                closeMenu();
                menuBtn.focus();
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
