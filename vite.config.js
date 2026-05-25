import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
    proxy: {
      '/api/proxy': {
        target: 'http://localhost:3001',
        bypass: (req, res) => {
          // 动态代理 — 从请求头中读取实际目标 URL
          const target = req.headers['x-proxy-target'];
          const method = req.method;
          const headers = {};
          if (req.headers['x-proxy-auth']) headers['Authorization'] = req.headers['x-proxy-auth'];
          if (req.headers['x-proxy-key']) headers['x-api-key'] = req.headers['x-proxy-key'];
          if (req.headers['x-proxy-version']) headers['anthropic-version'] = req.headers['x-proxy-version'];
          headers['Content-Type'] = 'application/json';

          if (target) {
            // 流式转发请求到目标 API
            const proxyUrl = new URL(target);
            const options = {
              hostname: proxyUrl.hostname,
              port: proxyUrl.port || 443,
              path: proxyUrl.pathname + proxyUrl.search,
              method: method,
              headers: headers,
            };
            const http = proxyUrl.protocol === 'https:' ? require('https') : require('http');
            return new Promise((resolve, reject) => {
              const proxyReq = http.request(options, (proxyRes) => {
                res.writeHead(proxyRes.statusCode, proxyRes.headers);
                proxyRes.pipe(res);
              });
              proxyReq.on('error', (err) => {
                res.writeHead(502, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: { message: err.message } }));
              });
              req.pipe(proxyReq);
            });
          }
        },
      },
    },
  },
  build: {
    outDir: 'dist',
  },
});
