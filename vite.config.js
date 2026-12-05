import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { DEFAULT_PRIMARY_MODEL, evaluateTutorRequest } from './api/tutor.js';

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function socraticApiPlugin(apiKey, geminiModel) {
  return {
    name: 'socratic-tutor-api-middleware',
    configureServer(server) {
      server.middlewares.use('/api/tutor', async (req, res, next) => {
        if (req.url && req.url !== '/' && !req.url.startsWith('?')) {
          return next();
        }
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        try {
          const raw = await readRawBody(req);
          const payload = raw ? JSON.parse(raw) : {};
          const result = await evaluateTutorRequest(payload, apiKey, geminiModel);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result));
        } catch {
          res.statusCode = 400;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Invalid JSON request body' }));
        }
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const geminiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
  const geminiModel = env.GEMINI_MODEL || process.env.GEMINI_MODEL || DEFAULT_PRIMARY_MODEL;

  return {
    plugins: [react(), tailwindcss(), socraticApiPlugin(geminiKey, geminiModel)],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'react-vendor': ['react', 'react-dom'],
            'icons-vendor': ['lucide-react']
          }
        }
      }
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: './src/test/setup.js'
    }
  };
});
