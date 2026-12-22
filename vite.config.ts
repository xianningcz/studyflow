import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true,
    host: '127.0.0.1',
    watch: {
      ignored: [
        '**/tools/**',
        '**/logs/**',
        '**/.edge-profile/**',
        '**/.*.tmpdir/**',
        '**/*.tmpdir/**',
        '**/*.tmp',
      ],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:3000',
        changeOrigin: true,
      },
    },
  },
  build: { outDir: 'dist' },
});
