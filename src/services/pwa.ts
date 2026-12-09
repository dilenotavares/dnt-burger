interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;

function isStandalone(): boolean {
    return (
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
}

function isIosDevice(): boolean {
    const ua = window.navigator.userAgent.toLowerCase();
    return /iphone|ipad|ipod/.test(ua);
}

function ensureInstallModal(): HTMLElement {
    let backdrop = document.getElementById('pwa-install-modal');
    if (backdrop) return backdrop;

    backdrop = document.createElement('div');
    backdrop.id = 'pwa-install-modal';
    backdrop.className = 'pwa-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'pwa-modal-title');
    backdrop.setAttribute('hidden', '');

    backdrop.innerHTML = `
        <div class="pwa-modal">
            <div class="pwa-modal-header">
                <h2 id="pwa-modal-title">Instalar Aplicativo</h2>
                <button type="button" class="pwa-modal-close" id="pwa-modal-close" aria-label="Fechar instruções de instalação">
                    <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                </button>
            </div>
            <p id="pwa-modal-desc"></p>
            <ol class="pwa-modal-steps" id="pwa-modal-steps"></ol>
            <button type="button" class="btn-primary w-100" id="pwa-modal-ok">Entendi</button>
        </div>
    `;

    document.body.appendChild(backdrop);

    const closeModal = () => {
        backdrop?.setAttribute('hidden', '');
    };

    backdrop.querySelector('#pwa-modal-close')?.addEventListener('click', closeModal);
    backdrop.querySelector('#pwa-modal-ok')?.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !backdrop?.hasAttribute('hidden')) {
            closeModal();
        }
    });

    return backdrop;
}

function showInstructionsModal(isIos: boolean) {
    const backdrop = ensureInstallModal();
    const desc = backdrop.querySelector('#pwa-modal-desc');
    const steps = backdrop.querySelector('#pwa-modal-steps');

    if (desc && steps) {
        if (isIos) {
            desc.textContent = 'Para instalar no seu iPhone ou iPad (iOS Safari):';
            steps.innerHTML = `
                <li>Toque no ícone <strong>Compartilhar</strong> <i class="fa-solid fa-arrow-up-from-bracket" aria-hidden="true"></i> na barra inferior do Safari.</li>
                <li>Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                <li>Confirme tocando em <strong>Adicionar</strong> no canto superior direito.</li>
            `;
        } else {
            desc.textContent = 'Para instalar o aplicativo no seu dispositivo:';
            steps.innerHTML = `
                <li>Abra o menu do navegador (<strong>⋮</strong> no Android/Chrome ou ícone de instalação na barra de endereços).</li>
                <li>Selecione <strong>Instalar aplicativo</strong> ou <strong>Adicionar à tela inicial</strong>.</li>
            `;
        }
    }

    backdrop.removeAttribute('hidden');
    (backdrop.querySelector('#pwa-modal-close') as HTMLElement | null)?.focus();
}

export function initPWA() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js').catch(() => {
                // Silencioso em ambientes sem suporte a SW
            });
        });
    }

    const installBtn = document.getElementById('install-app-btn') as HTMLButtonElement | null;
    if (!installBtn) return;

    if (isStandalone()) {
        installBtn.setAttribute('hidden', '');
        return;
    }

    window.addEventListener('beforeinstallprompt', (e: Event) => {
        e.preventDefault();
        deferredPrompt = e as BeforeInstallPromptEvent;
        installBtn.removeAttribute('hidden');
    });

    window.addEventListener('appinstalled', () => {
        deferredPrompt = null;
        installBtn.setAttribute('hidden', '');
    });

    installBtn.addEventListener('click', async () => {
        if (deferredPrompt) {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice.outcome === 'accepted') {
                installBtn.setAttribute('hidden', '');
            }
            deferredPrompt = null;
            return;
        }
        showInstructionsModal(isIosDevice());
    });
}
