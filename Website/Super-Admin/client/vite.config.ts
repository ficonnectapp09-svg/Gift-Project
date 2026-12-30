import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import type { ClientRequest, IncomingMessage, ServerResponse } from 'node:http';

function attachProxyErrorHandler(
  proxy: { on: (event: string, listener: (err: Error, req: IncomingMessage, res: ServerResponse) => void) => void }
) {
  proxy.on('error', (_err: Error, _req: IncomingMessage, res: ServerResponse) => {
    if (!res.headersSent) {
      res.writeHead(503, { 'Content-Type': 'application/json' });
    }
    res.end(
      JSON.stringify({
        success: false,
        code: 'API_SERVER_UNAVAILABLE',
        message:
          'Backend API server is not reachable on http://localhost:5000. Configure server/.env and run "npm run dev:server".',
      })
    );
  });
}

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: attachProxyErrorHandler as (proxy: unknown) => void,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        configure: attachProxyErrorHandler as (proxy: unknown) => void,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'charts-vendor': ['recharts'],
          'ui-vendor': ['lucide-react', 'axios'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
