import { OrderState, Product } from '../types';

export class OrderStore {
    private state: OrderState = {
        burger: null,
        drink: null,
        total: 0
    };

    get(type: 'burger' | 'drink'): Product | null {
        return type === 'burger' ? this.state.burger : this.state.drink;
    }

    set(type: 'burger' | 'drink', product: Product | null) {
        if (type === 'burger') {
            this.state.burger = product;
        } else {
            this.state.drink = product;
        }
        this.calculateTotal();
    }

    private calculateTotal() {
        this.state.total = (this.state.burger?.price || 0) + (this.state.drink?.price || 0);
    }

    getTotal(): number {
        return this.state.total;
    }

    getState(): OrderState {
        return { ...this.state };
    }

    saveToLocalStorage() {
        localStorage.setItem('currentOrder', JSON.stringify(this.state));
    }
}

export const orderStore = new OrderStore();
