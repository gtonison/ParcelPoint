import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// In development the app calls "/api/v1" on the Vite dev server, which proxies to the
// deployed backend. This avoids browser CORS errors because the backend (main.py) does
// not register CORSMiddleware.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_PROXY_TARGET || 'https://parcelpoint.onrender.com';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        '/api': { target, changeOrigin: true, secure: true },
      },
    },
  };
});
