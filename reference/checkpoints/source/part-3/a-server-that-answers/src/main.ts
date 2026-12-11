import { createApp } from './app';
import { loadSettings } from './config';

const settings = loadSettings();
const app = createApp(settings);
const server = Bun.serve({
  port: settings.port,
  fetch: app.app.fetch,
});

console.log(`Todo app listening on ${settings.baseUrl} (Bun ${Bun.version}, pid ${process.pid})`);

const shutdown = () => {
  server.stop();
  app.close();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
