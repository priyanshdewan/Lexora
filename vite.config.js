import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  // Read here, in Node. Names without the VITE_ prefix never reach the browser, so the key stays on this side.
  const env = loadEnv(mode, process.cwd(), 'LEXORA_');
  const proxy = {
    '/api': {
      target: env.LEXORA_API_URL || 'http://127.0.0.1:8000',
      changeOrigin: true,
      headers: env.LEXORA_UI_API_KEY ? { 'X-API-Key': env.LEXORA_UI_API_KEY } : {}
    }
  };
  return {
    plugins: [react(), tailwindcss()],
    // Only this computer can open the site, because whoever opens it can also use the server behind it.
    server: { port: 3000, proxy },
    preview: { port: 3000, proxy }
  };
});
