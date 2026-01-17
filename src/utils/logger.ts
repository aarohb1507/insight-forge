import { createWriteStream, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

/**
 * Simple logger utility with multiple log levels
 */

enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

class Logger {
  private level: LogLevel;
  private logToFile: boolean;
  private logFilePath: string;

  constructor() {
    const envLevel = process.env.LOG_LEVEL?.toUpperCase() || 'INFO';
    this.level = LogLevel[envLevel as keyof typeof LogLevel] || LogLevel.INFO;
    this.logToFile = process.env.LOG_TO_FILE === 'true';
    this.logFilePath = process.env.LOG_FILE_PATH || './logs/app.log';

    if (this.logToFile) {
      const logDir = join(process.cwd(), 'logs');
      if (!existsSync(logDir)) {
        mkdirSync(logDir, { recursive: true });
      }
    }
  }

  private formatMessage(level: string, message: string, meta?: any): string {
    const timestamp = new Date().toISOString();
    const metaStr = meta ? ` | ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] [${level}] ${message}${metaStr}`;
  }

  private log(level: LogLevel, levelName: string, message: string, meta?: any) {
    if (level < this.level) return;

    const formattedMessage = this.formatMessage(levelName, message, meta);
    console.log(formattedMessage);

    if (this.logToFile) {
      const stream = createWriteStream(this.logFilePath, { flags: 'a' });
      stream.write(formattedMessage + '\n');
      stream.end();
    }
  }

  debug(message: string, meta?: any) {
    this.log(LogLevel.DEBUG, 'DEBUG', message, meta);
  }

  info(message: string, meta?: any) {
    this.log(LogLevel.INFO, 'INFO', message, meta);
  }

  warn(message: string, meta?: any) {
    this.log(LogLevel.WARN, 'WARN', message, meta);
  }

  error(message: string, meta?: any) {
    this.log(LogLevel.ERROR, 'ERROR', message, meta);
  }

  workflow(workflowId: string, message: string, meta?: any) {
    this.info(`[Workflow:${workflowId}] ${message}`, meta);
  }

  tool(toolName: string, message: string, meta?: any) {
    this.debug(`[Tool:${toolName}] ${message}`, meta);
  }
}

export const logger = new Logger();
