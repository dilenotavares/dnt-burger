import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [],
      define: {
        'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
        'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      },
      // --- ADICIONE O BLOCO ABAIXO ---
      build: {
        rollupOptions: {
          input: {
            main: path.resolve(__dirname, 'index.html'),
            bebidas: path.resolve(__dirname, 'bebidas.html'),
            burgers: path.resolve(__dirname, 'burgers.html'),
            checkout: path.resolve(__dirname, 'checkout.html'),
            confirmation: path.resolve(__dirname, 'confirmation.html'),
            login: path.resolve(__dirname, 'login.html'),
            register: path.resolve(__dirname, 'register.html'),
          },
        },
      },
      // ------------------------------
    };
});