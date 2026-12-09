import { login, resetPassword } from './services/api';
import { initPWA } from './services/pwa';
import './styles/style.css';

initPWA();

const loginForm = document.getElementById('login-form');
const errorMessage = document.getElementById('error-message');

function getRedirectTarget(): string {
    const params = new URLSearchParams(window.location.search);
    const redirectParam = params.get('redirect');
    if (redirectParam === 'checkout.html') {
        return 'checkout.html';
    }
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

if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const emailInput = document.getElementById('email') as HTMLInputElement;
        const passwordInput = document.getElementById('password') as HTMLInputElement;

        if (emailInput && passwordInput) {
            try {
                if (errorMessage) errorMessage.innerText = '';
                await login(emailInput.value, passwordInput.value);
                window.location.href = getRedirectTarget();
            } catch (error: any) {
                if (errorMessage) errorMessage.innerText = error.message || 'Erro ao fazer login.';
            }
        }
    });
}

// Fluxo de redefinição de senha (demonstração)
const forgotLink = document.getElementById('forgot-password-link');
const forgotPanel = document.getElementById('forgot-password-panel');
const forgotForm = document.getElementById('forgot-password-form');
const forgotFeedback = document.getElementById('forgot-feedback');

if (forgotLink && forgotPanel) {
    forgotLink.addEventListener('click', (e) => {
        e.preventDefault();
        const isHidden = forgotPanel.hasAttribute('hidden');
        if (isHidden) {
            forgotPanel.removeAttribute('hidden');
            (document.getElementById('reset-email') as HTMLInputElement | null)?.focus();
        } else {
            forgotPanel.setAttribute('hidden', '');
        }
    });
}

if (forgotForm) {
    forgotForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const resetEmail = document.getElementById('reset-email') as HTMLInputElement | null;
        const resetNewPass = document.getElementById('reset-new-password') as HTMLInputElement | null;
        if (!resetEmail || !resetNewPass) return;

        try {
            if (forgotFeedback) {
                forgotFeedback.className = 'form-error';
                forgotFeedback.innerText = '';
            }
            const res = await resetPassword(resetEmail.value, resetNewPass.value);
            if (forgotFeedback) {
                forgotFeedback.className = 'form-success';
                forgotFeedback.innerText = res.message;
            }
        } catch (error: any) {
            if (forgotFeedback) {
                forgotFeedback.className = 'form-error';
                forgotFeedback.innerText = error.message || 'Erro ao redefinir senha.';
            }
        }
    });
}
