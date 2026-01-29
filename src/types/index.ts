export interface Product {
    id: number;
    name: string;
    category: string;
    price: number;
    image: string;
}

export interface CartItem extends Product {
    quantity?: number;
}

export interface OrderState {
    burger: Product | null;
    drink: Product | null;
    total: number;
}

export interface User {
    id: number;
    name: string;
    email: string;
}

export interface AuthResponse {
    auth: boolean;
    token: string;
    user: User;
    message?: string;
}
