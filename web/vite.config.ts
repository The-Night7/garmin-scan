import react from '@vitejs/plugin-react';
import { defineConfig, type ProxyOptions } from 'vite';

// Garmin refuse les appels directs depuis un navigateur (CORS) : le serveur local les relaie.
const proxy: Record<string, ProxyOptions> = {
  '/garmin': {
    target: process.env.GARMIN_UPSTREAM ?? 'https://personal.connectapi.garmin.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/garmin/, ''),
    configure: (server) =>
      server.on('proxyReq', (req) => {
        for (const header of ['origin', 'referer', 'cookie']) req.removeHeader(header);
      }),
  },
};

// Écoute sur cette machine uniquement.
const server = { host: 'localhost', port: 8787, proxy };

export default defineConfig({ plugins: [react()], server, preview: server });
