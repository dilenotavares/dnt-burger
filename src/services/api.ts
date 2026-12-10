import { AuthResponse, OrderStatusCode, OrderWaitStatus, QueueSummary, User } from '../types';

const API_URL =
    (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL || '/api';

async function parseJsonSafe(response: Response): Promise<any> {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
        return response.json();
    }
    const text = await response.text();
    return { message: text || `Erro HTTP ${response.status}` };
}

export async function login(email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_URL}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
    });
    const data = await parseJsonSafe(response);
    if (response.ok && data.auth) {
        localStorage.setItem('user_token', data.token);
        localStorage.setItem('user_data', JSON.stringify(data.user));
        return data as AuthResponse;
    }
    throw new Error(data.message || 'Falha ao fazer login.');
}

export async function register(name: string, email: string, password: string): Promise<AuthResponse> {
    const response = await fetch(`${API_URL}/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
    });
    const data = await parseJsonSafe(response);
    if (response.ok && data.auth) {
        localStorage.setItem('user_token', data.token);
        localStorage.setItem('user_data', JSON.stringify(data.user));
        return data as AuthResponse;
    }
    throw new Error(data.message || 'Falha ao realizar cadastro.');
}

export async function resetPassword(email: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const response = await fetch(`${API_URL}/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, newPassword })
    });
    const data = await parseJsonSafe(response);
    if (response.ok && data.success) {
        return data;
    }
    throw new Error(data.message || 'Não foi possível redefinir a senha.');
}

export async function createOrder(orderData: any): Promise<any> {
    const token = localStorage.getItem('user_token');
    if (!token) throw new Error('Usuário não autenticado.');

    const response = await fetch(`${API_URL}/orders`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'x-access-token': token
        },
        body: JSON.stringify(orderData)
    });
    const data = await parseJsonSafe(response);
    if (response.ok) {
        return data;
    }
    if (response.status === 401) {
        localStorage.removeItem('user_token');
        localStorage.removeItem('user_data');
    }
    throw new Error(data.message || 'Erro ao criar o pedido.');
}

export async function getOrder(orderId: number | string): Promise<any> {
    const token = localStorage.getItem('user_token');
    if (!token) throw new Error('Usuário não autenticado.');

    const response = await fetch(`${API_URL}/orders/${orderId}`, {
        headers: {
            'x-access-token': token
        }
    });
    const data = await parseJsonSafe(response);
    if (response.ok) {
        return data;
    }
    throw new Error(data.message || 'Pedido não encontrado.');
}

export async function getQueueSummary(): Promise<QueueSummary> {
    const response = await fetch(`${API_URL}/queue/summary`);
    const data = await parseJsonSafe(response);
    if (response.ok) {
        return data as QueueSummary;
    }
    throw new Error(data.message || 'Erro ao consultar fila.');
}

export async function getOrderWaitStatus(orderId: number | string): Promise<OrderWaitStatus> {
    const token = localStorage.getItem('user_token');
    if (!token) throw new Error('Usuário não autenticado.');

    const response = await fetch(`${API_URL}/orders/${orderId}/wait-status`, {
        headers: {
            'x-access-token': token
        }
    });
    const data = await parseJsonSafe(response);
    if (response.ok) {
        return data as OrderWaitStatus;
    }
    throw new Error(data.message || 'Erro ao carregar status da fila.');
}

export async function advanceOrderStatus(
    orderId: number | string,
    statusCode: OrderStatusCode
): Promise<OrderWaitStatus> {
    const token = localStorage.getItem('user_token');
    if (!token) throw new Error('Usuário não autenticado.');

    const response = await fetch(`${API_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'x-access-token': token
        },
        body: JSON.stringify({ status_code: statusCode })
    });
    const data = await parseJsonSafe(response);
    if (response.ok) {
        return data as OrderWaitStatus;
    }
    throw new Error(data.message || 'Erro ao atualizar etapa do pedido.');
}

export function getCurrentUser(): User | null {
    const raw = localStorage.getItem('user_data');
    if (!raw) return null;
    try {
        return JSON.parse(raw) as User;
    } catch {
        return null;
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
