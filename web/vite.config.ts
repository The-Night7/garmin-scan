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
        // Ne transmettre que le nécessaire : rien de ce que le navigateur ajoute.
        const keep = ['host', 'authorization', 'accept', 'content-length', 'connection'];
        for (const header of req.getHeaderNames()) {
          if (!keep.includes(header)) req.removeHeader(header);
        }
      }),
  },
};

// Écoute sur cette machine uniquement. Port fixe : le navigateur range la clé par adresse,
// un autre port la ferait « oublier ».
const server = { host: 'localhost', port: 8787, strictPort: true, proxy };

export default defineConfig({ plugins: [react()], server, preview: server });
