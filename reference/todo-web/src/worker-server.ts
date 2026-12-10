import { createApp } from './app';
import { loadSettings } from './config';

const settings = loadSettings();
const app = createApp(settings);
const server = Bun.serve({
  port: settings.port,
  reusePort: true,
  fetch: async (request) => {
    const response = await app.app.fetch(request);
    response.headers.set('x-worker-pid', String(process.pid));
    return response;
  },
});

console.log(`worker pid=${process.pid} listening on ${server.url} (reusePort)`);

const shutdown = () => {
  server.stop();
  app.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
