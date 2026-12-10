#!/usr/bin/env bun
import { spawn } from 'bun';

const proc = spawn({
  cmd: [process.execPath, 'test', '--coverage'],
  cwd: process.cwd(),
  stdout: 'pipe',
  stderr: 'pipe',
});

const stdout = await new Response(proc.stdout).text();
const stderr = await new Response(proc.stderr).text();
const code = await proc.exited;
process.stdout.write(stdout);
process.stderr.write(stderr);

if (code !== 0) {
  console.error(`\nTests failed with exit code ${code}.`);
  process.exit(code);
}

const combined = `${stdout}\n${stderr}`;
const summaryLine = combined.split('\n').find((line) => line.includes('All files'));
const summary = /All files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)/.exec(summaryLine ?? '');
if (!summary) {
  console.error('\nCould not find the coverage summary.');
  process.exit(1);
}
const functions = Number(summary[1]);
const lines = Number(summary[2]);
console.log(`\nCoverage gate: ${functions}% functions, ${lines}% lines.`);
if (functions < 90 || lines < 90) {
  console.error('Coverage must stay at or above 90% for functions and lines.');
  process.exit(1);
}
