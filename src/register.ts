import { register } from './services/api';
import { initPWA } from './services/pwa';
import './styles/style.css';

initPWA();

const registerForm = document.getElementById('register-form');
const errorMessage = document.getElementById('error-message');

function getRedirectTarget(): string {
    try {
        const orderRaw = localStorage.getItem('currentOrder');
        if (orderRaw) {
            const parsed = JSON.parse(orderRaw);
            if (parsed?.burger) return 'checkout.html';
        }
    } catch {
        // ignore invalid localStorage
    }
    return 'index.html';
}

if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const nameInput = document.getElementById('name') as HTMLInputElement;
        const emailInput = document.getElementById('email') as HTMLInputElement;
        const passwordInput = document.getElementById('password') as HTMLInputElement;

        if (nameInput && emailInput && passwordInput) {
            try {
                if (errorMessage) errorMessage.innerText = '';
                await register(nameInput.value, emailInput.value, passwordInput.value);
                window.location.href = getRedirectTarget();
            } catch (error: any) {
                if (errorMessage) errorMessage.innerText = error.message || 'Erro ao cadastrar.';
            }
        }
    });
}
