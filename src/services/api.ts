import { AuthResponse } from '../types';

const API_URL = 'http://localhost:3001/api';

export async function login(email: string, password: string): Promise<AuthResponse> {
    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        const data = await response.json();
        if (data.auth) {
            localStorage.setItem('user_token', data.token);
            localStorage.setItem('user_data', JSON.stringify(data.user));
            return data as AuthResponse;
        } else {
            throw new Error(data.message || 'Login failed');
        }
    } catch (error) {
        throw error;
    }
}

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });
        const data = await response.json();
        if (data.auth) {
            localStorage.setItem('user_token', data.token);
            localStorage.setItem('user_data', JSON.stringify(data.user));
            return data as AuthResponse;
        } else {
            throw new Error(data.message || 'Registration failed');
        }
    } catch (error) {
        throw error;
    }
}

export async function createOrder(orderData: any): Promise<any> {
    const token = localStorage.getItem('user_token');
    if (!token) throw new Error('User not authenticated');

    try {
        const response = await fetch(`${API_URL}/orders`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-access-token': token
            },
            body: JSON.stringify(orderData)
        });
        const data = await response.json();
        if (response.ok) {
            return data;
        } else {
            throw new Error(data.message || 'Order creation failed');
        }
    } catch (error) {
        throw error;
    }
}

export async function getOrder(orderId: number | string): Promise<any> {
    try {
        const response = await fetch(`${API_URL}/orders/${orderId}`);
        if (response.ok) {
            return await response.json();
        } else {
            throw new Error('Order not found');
        }
    } catch (error) {
        throw error;
    }
}

export function logout(): void {
    localStorage.removeItem('user_token');
    localStorage.removeItem('user_data');
    window.location.href = 'index.html';
}

export function isAuthenticated(): boolean {
    return !!localStorage.getItem('user_token');
}
