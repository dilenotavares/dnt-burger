import { login } from './services/api';
import './styles/style.css';

const loginForm = document.getElementById('login-form');
const errorMessage = document.getElementById('error-message');

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('email') as HTMLInputElement;
        const passwordInput = document.getElementById('password') as HTMLInputElement;

        if (emailInput && passwordInput) {
            try {
                if (errorMessage) errorMessage.innerText = '';
                await login(emailInput.value, passwordInput.value);
                window.location.href = 'index.html';
            } catch (error: any) {
                if (errorMessage) errorMessage.innerText = 'Erro ao fazer login: ' + error.message;
            }
        }
    });
}
