import { Product } from '../types';

export const burgers: Product[] = [
    { id: 1, name: 'Texas Burger', category: 'Tradicional', price: 25.50, image: './assets/burger1.png' },
    { id: 2, name: 'Double Bacon', category: 'Premium', price: 32.90, image: './assets/burger2.png' },
    { id: 3, name: 'Salad Fresh', category: 'Leve', price: 22.00, image: './assets/burger3.png' },
    { id: 4, name: 'Monster Cheesy', category: 'Premium', price: 35.00, image: './assets/burger4.png' },
    { id: 5, name: 'Veggie Power', category: 'Vegetariano', price: 28.50, image: './assets/burger1.png' },
    { id: 6, name: 'Chicken Crispy', category: 'Aves', price: 24.90, image: './assets/burger2.png' }
];

export const drinks: Product[] = [
    { id: 101, name: 'Coca-Cola', category: 'Refrigerante', price: 6.00, image: './assets/coca-cola1.png' },
    { id: 102, name: 'Suco de Laranja', category: 'Natural', price: 12.00, image: './assets/suco-laranja2.png' },
    { id: 103, name: 'Água Mineral', category: 'Água', price: 4.00, image: './assets/agua-mineral3.png' },
    { id: 104, name: 'Fanta Laranja', category: 'Refrigerante', price: 6.00, image: './assets/fanta-laranja4.png' },
    { id: 105, name: 'Pepsi-Cola', category: 'Refrigerante', price: 6.00, image: './assets/pepsi-cola5.png' },
    { id: 106, name: 'Guaraná', category: 'Refrigerante', price: 6.00, image: './assets/guarana6.png' }
];
