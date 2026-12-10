import type { Settings } from './config';

const order = { debug: 10, info: 20, warn: 30, error: 40, silent: 100 } as const;
export type LogLevel = keyof typeof order;

export type Logger = {
  debug: (message: string, fields?: Record<string, unknown>) => void;
  info: (message: string, fields?: Record<string, unknown>) => void;
  warn: (message: string, fields?: Record<string, unknown>) => void;
  error: (message: string, fields?: Record<string, unknown>) => void;
};

export function createLogger(settings: Settings): Logger {
  const threshold = order[settings.logLevel];
  const write = (level: Exclude<LogLevel, 'silent'>, message: string, fields = {}) => {
    if (order[level] < threshold) return;
    if (settings.logFormat === 'json') {
      console.log(JSON.stringify({ level, message, time: new Date().toISOString(), ...fields }));
      return;
    }
    const suffix = Object.keys(fields).length ? ` ${JSON.stringify(fields)}` : '';
    console.log(`[${level}] ${message}${suffix}`);
  };
  return {
    debug: (message, fields) => write('debug', message, fields),
    info: (message, fields) => write('info', message, fields),
    warn: (message, fields) => write('warn', message, fields),
    error: (message, fields) => write('error', message, fields),
  };
}
