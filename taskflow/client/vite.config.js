import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const root = fileURLToPath(new URL('.', import.meta.url));
const envDir = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, envDir, '');
  return {
    root,
    envDir,
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      proxy: { '/api': 'http://127.0.0.1:' + (env.PORT || 3000) },
    },
  };
});
