import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, Plugin } from 'vite';

function sheetCsvProxyPlugin(): Plugin {
  const SHEET_URL =
    'https://docs.google.com/spreadsheets/d/e/2PACX-1vSGo-5Icf_04efclMe9DXReh3AXZo_eTzo8ksVpCIM6K4F3Eor1Yga8wfrDKpa4p7y4oE6f2RUMfggr/pub?output=csv';

  const handleCsvRequest = async (req: any, res: any, next: any) => {
    if (req.url === '/api/sheet-csv' || req.url?.startsWith('/api/sheet-csv?')) {
      try {
        const response = await fetch(SHEET_URL, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; BLMovie/1.0)',
          },
        });
        if (!response.ok) {
          res.statusCode = response.status;
          res.end('Failed to fetch from Google Sheet');
          return;
        }
        const text = await response.text();
        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, max-age=120');
        res.end(text);
      } catch (err: any) {
        res.statusCode = 500;
        res.end(err?.message || 'Proxy error');
      }
      return;
    }
    next();
  };

  return {
    name: 'sheet-csv-proxy',
    configureServer(server) {
      server.middlewares.use(handleCsvRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleCsvRequest);
    },
  };
}

function blApiProxyPlugin(): Plugin {
  const WORKER_BASE = 'https://bl-api.trachanh29092005.workers.dev';
  const cache = new Map<string, { data: string; timestamp: number }>();
  const TTL = 60 * 1000;

  const handleBlRequest = async (req: any, res: any, next: any) => {
    const url = req.url || '';
    let targetApiPath: string | null = null;

    if (url.startsWith('/api/bl-worker/')) {
      targetApiPath = url.replace(/^\/api\/bl-worker\//, '/api/');
    } else if (url === '/api/stories' || url.startsWith('/api/stories?')) {
      targetApiPath = url;
    } else if (url.startsWith('/api/story/')) {
      targetApiPath = url;
    } else if (url.startsWith('/api/chapter/')) {
      targetApiPath = url;
    }

    if (!targetApiPath) {
      return next();
    }

    // Handle OPTIONS preflight
    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', '*');
      res.end();
      return;
    }

    try {
      const now = Date.now();
      const cached = cache.get(targetApiPath);
      if (cached && now - cached.timestamp < TTL) {
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.end(cached.data);
        return;
      }

      const targetUrl = `${WORKER_BASE}${targetApiPath}`;
      const response = await fetch(targetUrl, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'application/json',
        },
      });

      if (!response.ok) {
        res.statusCode = response.status;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.end(JSON.stringify({ error: `Worker error ${response.status}` }));
        return;
      }

      const text = await response.text();
      cache.set(targetApiPath, { data: text, timestamp: now });

      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'public, max-age=60');
      res.end(text);
    } catch (err: any) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.end(JSON.stringify({ error: err?.message || 'BL proxy error' }));
    }
  };

  return {
    name: 'bl-api-proxy',
    configureServer(server) {
      server.middlewares.use(handleBlRequest);
    },
    configurePreviewServer(server) {
      server.middlewares.use(handleBlRequest);
    },
  };
}

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production';

  return {
    plugins: [react(), tailwindcss(), sheetCsvProxyPlugin(), blApiProxyPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      sourcemap: false,
      minify: 'esbuild',
    },
    esbuild: isProd
      ? {
          drop: ['console', 'debugger'],
        }
      : undefined,
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
