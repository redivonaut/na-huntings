/* Structured logger with dev/prod modes. */
type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: string;
  context?: Record<string, unknown>;
}

const isDev = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env.DEV : false;

function formatEntry(
  level: LogLevel,
  message: string,
  context?: Record<string, unknown>
): LogEntry {
  return {
    level,
    message,
    timestamp: new Date().toISOString(),
    context,
  };
}

function log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
  const entry = formatEntry(level, message, context);

  if (isDev) {
    // Pretty console output in dev
    const prefix = {
      debug: '🔍',
      info: 'ℹ️',
      warn: '⚠️',
      error: '❌',
    }[level];
    console.log(`${prefix} [${entry.timestamp}] ${message}`, context ?? '');
  } else {
    // JSON output in prod
    console.log(JSON.stringify(entry));
  }
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) => log('debug', message, context),
  info: (message: string, context?: Record<string, unknown>) => log('info', message, context),
  warn: (message: string, context?: Record<string, unknown>) => log('warn', message, context),
  error: (message: string, context?: Record<string, unknown>) => log('error', message, context),
};
