import { loadSettings } from './config';

const settings = loadSettings();
const count = Number(Bun.env.WEB_CONCURRENCY ?? navigator.hardwareConcurrency);
if (!Number.isInteger(count) || count < 1) {
  throw new Error('WEB_CONCURRENCY must be a positive integer.');
}

const children = Array.from({ length: count }, () =>
  Bun.spawn({
    cmd: [process.execPath, 'src/worker-server.ts'],
    env: { ...Bun.env },
    stdout: 'inherit',
    stderr: 'inherit',
  }),
);

console.log(`cluster: ${count} Bun processes on ${settings.baseUrl} (pid ${process.pid})`);

const shutdown = () => {
  for (const child of children) child.kill();
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
await Promise.all(children.map((child) => child.exited));
