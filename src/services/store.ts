import { OrderState, Product } from '../types';

const STORAGE_KEY = 'currentOrder';

export class OrderStore {
    private state: OrderState = {
        burger: null,
        drink: null,
        total: 0
    };

    constructor() {
        this.loadFromLocalStorage();
    }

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
        this.saveToLocalStorage();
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

    loadFromLocalStorage() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as Partial<OrderState>;
            this.state.burger = parsed.burger || null;
            this.state.drink = parsed.drink || null;
            this.calculateTotal();
        } catch {
            this.state = { burger: null, drink: null, total: 0 };
        }
    }

    saveToLocalStorage() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    }

    clear() {
        this.state = { burger: null, drink: null, total: 0 };
        localStorage.removeItem(STORAGE_KEY);
    }
}

export const orderStore = new OrderStore();
