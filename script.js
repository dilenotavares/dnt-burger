// Dados dos Produtos (Simulação de Banco de Dados)
const burgers = [
    { id: 1, name: 'Texas Burger', category: 'Tradicional', price: 25.50, image: './assets/img/burger1.png' },
    { id: 2, name: 'Double Bacon', category: 'Premium', price: 32.90, image: './assets/img/burger2.png' },
    { id: 3, name: 'Salad Fresh', category: 'Leve', price: 22.00, image: './assets/img/burger3.png' },
    { id: 4, name: 'Monster Cheesy', category: 'Premium', price: 35.00, image: './assets/img/burger4.png' },
    { id: 5, name: 'Veggie Power', category: 'Vegetariano', price: 28.50, image: './assets/img/burger1.png' },
    { id: 6, name: 'Chicken Crispy', category: 'Aves', price: 24.90, image: './assets/img/burger2.png' }
];

const drinks = [
    { id: 101, name: 'Coca-Cola', category: 'Refrigerante', price: 6.00, image: './assets/img/coca-cola1.png' },
    { id: 102, name: 'Suco de Laranja', category: 'Natural', price: 12.00, image: './assets/img/suco-laranja2.png' },
    { id: 103, name: 'Água Mineral', category: 'Água', price: 4.00, image: './assets/img/agua-minaeral3.png' },
    { id: 104, name: 'Fanta Laranja', category: 'Refrigerante', price: 6.00, image: './assets/img/fanta-laranja4.png' },
    { id: 105, name: 'Pepsi-Cola', category: 'Refrigerante', price: 6.00, image: './assets/img/pepsi-cola5.png' },
    { id: 106, name: 'Guaraná', category: 'Refrigerante', price: 6.00, image: './assets/img/guarana6.png' }
];

// Estado do Pedido
let currentOrder = {
    burger: null,
    drink: null,
    total: 0
};

// Formatação de Moeda
const formatCurrency = (value) => {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

// Renderização dos Produtos
function renderProducts() {
    const burgerGrid = document.getElementById('burger-grid');
    const drinksGrid = document.getElementById('drinks-grid');

    if (burgerGrid) {
        burgers.forEach(burger => {
            burgerGrid.innerHTML += createCardHTML(burger, 'burger');
        });
    }

    if (drinksGrid) {
        drinks.forEach(drink => {
            drinksGrid.innerHTML += createCardHTML(drink, 'drink');
        });
    }
}

// Cria o HTML do Card
function createCardHTML(product, type) {
    return `
        <div class="product-item selection-card" onclick="selectProduct('${type}', ${product.id})" id="${type}-${product.id}">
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

// Lógica de Seleção
function selectProduct(type, id) {
    // Determinar qual array usar
    const productList = type === 'burger' ? burgers : drinks;
    const selectedProduct = productList.find(p => p.id === id);

    // Se clicar no mesmo já selecionado, deseleciona (opcional, aqui vou manter a troca simples)
    if (currentOrder[type] && currentOrder[type].id === id) {
        // Lógica para desmarcar, se necessário pode deixar apenas como comentário
        currentOrder[type] = null; 
        document.getElementById(`${type}-${id}`).classList.remove('selected');
    } else {
        // Remover seleção anterior visualmente da mesma categoria
        const allCards = document.querySelectorAll(`#${type}-grid .selection-card`);
        allCards.forEach(card => card.classList.remove('selected'));

        // Adicionar seleção visual no novo
        document.getElementById(`${type}-${id}`).classList.add('selected');

        // Atualizar estado
        currentOrder[type] = selectedProduct;
    }

    updateTotal();
}

// Atualiza o rodapé de resumo
function updateTotal() {
    let total = 0;
    if (currentOrder.burger) total += currentOrder.burger.price;
    if (currentOrder.drink) total += currentOrder.drink.price;

    currentOrder.total = total;

    const summaryEl = document.getElementById('order-summary');
    const priceEl = document.getElementById('total-price');
    const cartCountEl = document.getElementById('cart-count');

    priceEl.innerText = formatCurrency(total);

    // Mostra a barra inferior se tiver pelo menos um burger selecionado
    if (currentOrder.burger) {
        summaryEl.classList.add('active');
        cartCountEl.innerText = currentOrder.drink ? '2' : '1';
    } else {
        summaryEl.classList.remove('active');
        cartCountEl.innerText = '0';
    }
}

// Finalizar Pedido no WhatsApp
function finalizarPedido() {
    if (!currentOrder.burger) {
        alert("Por favor, selecione pelo menos um hambúrguer para continuar.");
        // Rola a página suavemente até a sessão de burgers
        document.getElementById('burger-grid').scrollIntoView({ behavior: 'smooth' });
        return;
    }

    const phoneNumber = "5591985605052"; // Substituir pelo número real da hamburgueria
    let message = `Olá! Gostaria de fazer um pedido:\n\n`;
    
    message += `🍔 *Burger:* ${currentOrder.burger.name} (${formatCurrency(currentOrder.burger.price)})\n`;
    
    if (currentOrder.drink) {
        message += `🥤 *Bebida:* ${currentOrder.drink.name} (${formatCurrency(currentOrder.drink.price)})\n`;
    } else {
        message += `🥤 *Bebida:* Sem bebida\n`;
    }

    message += `\n💰 *Total:* ${formatCurrency(currentOrder.total)}\n`;
    message += `\nAguardo confirmação!`;

    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(url, '_blank');
}

// Inicializa
document.addEventListener('DOMContentLoaded', () => {
    renderProducts();
    
    // Menu Mobile Toggle (Lógica existente do projeto)
    const menuIcon = document.querySelector('.menu-icon');
    const nav = document.querySelector('nav');
    
    if(menuIcon) {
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
});