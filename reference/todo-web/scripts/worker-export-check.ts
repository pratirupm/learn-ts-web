#!/usr/bin/env bun
import { Worker } from 'node:worker_threads';

const tasks = Array.from({ length: 10_000 }, (_, index) => ({
  id: index + 1,
  title: `Task ${index + 1} with a little text to compress`,
  done: index % 2 === 0,
}));

const worker = new Worker(new URL('../src/worker-export.ts', import.meta.url));
const result = await new Promise<{ count: number; json_bytes: number; gzip_bytes: number }>(
  (resolve, reject) => {
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.postMessage(tasks);
  },
);
await worker.terminate();
if (result.count !== tasks.length || result.gzip_bytes >= result.json_bytes) {
  throw new Error('worker export check failed');
}
console.log(
  `worker export ok: ${result.count} tasks, ${result.json_bytes} JSON bytes, ${result.gzip_bytes} gzip bytes`,
);
