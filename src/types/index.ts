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

export type OrderStatusCode =
    | 'PLACED'
    | 'CONFIRMED'
    | 'PREPARING'
    | 'READY'
    | 'DISPATCHED'
    | 'CONCLUDED'
    | 'CANCELLED';

export interface OrderStep {
    code: OrderStatusCode;
    label: string;
    description: string;
}

export interface QueueSummary {
    activeOrders: number;
    estimatedWaitMinutes: number;
}

export interface OrderWaitStatus {
    id: number;
    displayId: string;
    source: 'WEB' | 'IFOOD';
    status_code: OrderStatusCode;
    status_label: string;
    queuePosition: number;
    estimatedWaitMinutes: number;
    address: string;
    total: number;
    products: string;
    updated_at: string;
    steps: OrderStep[];
}
