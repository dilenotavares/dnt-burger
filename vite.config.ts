import path from 'path';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');

  return {
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: 'http://localhost:3001',
          changeOrigin: true,
        },
      },
    },
    plugins: [],
    define: {
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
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
          tracking: path.resolve(__dirname, 'tracking.html'),
          confirmation: path.resolve(__dirname, 'confirmation.html'),
          login: path.resolve(__dirname, 'login.html'),
          register: path.resolve(__dirname, 'register.html'),
        },
      },
    },
    // ------------------------------
  };
});