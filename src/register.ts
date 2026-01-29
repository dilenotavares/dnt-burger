import { register } from './services/api';
import './styles/style.css';

const registerForm = document.getElementById('register-form');
const errorMessage = document.getElementById('error-message');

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
                window.location.href = 'index.html';
            } catch (error: any) {
                if (errorMessage) errorMessage.innerText = 'Erro ao cadastrar: ' + error.message;
            }
        }
    });
}
