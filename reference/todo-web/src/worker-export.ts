import { parentPort } from 'node:worker_threads';

type TaskExport = { id: number; title: string; done: boolean };

parentPort?.on('message', (tasks: TaskExport[]) => {
  const json = JSON.stringify(tasks);
  const compressed = Bun.gzipSync(new TextEncoder().encode(json));
  parentPort?.postMessage({
    count: tasks.length,
    json_bytes: new TextEncoder().encode(json).byteLength,
    gzip_bytes: compressed.byteLength,
  });
});
