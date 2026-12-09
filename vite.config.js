
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
      base: '/Oxytropis-World-Database/',
  server: {
    proxy: {
      '/api': {
        target: 'https://trefle.io',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})



