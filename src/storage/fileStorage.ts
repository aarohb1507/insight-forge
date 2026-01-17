import { existsSync, mkdirSync, writeFileSync, readFileSync, unlinkSync } from 'fs';
import { join } from 'path';
import { logger } from '../utils/logger';
import { StorageError } from '../utils/errors';

/**
 * Local file storage for temporary uploads and outputs
 */

const STORAGE_BASE_PATH = process.env.FILE_STORAGE_PATH || './tmp/uploads';

export const initFileStorage = (): void => {
  if (!existsSync(STORAGE_BASE_PATH)) {
    mkdirSync(STORAGE_BASE_PATH, { recursive: true });
    logger.info(`File storage initialized at: ${STORAGE_BASE_PATH}`);
  }
};

export const saveFile = (fileName: string, content: Buffer | string): string => {
  try {
    initFileStorage();
    const filePath = join(STORAGE_BASE_PATH, fileName);
    writeFileSync(filePath, content);
    logger.debug(`File saved: ${filePath}`);
    return filePath;
  } catch (error) {
    throw new StorageError(
      `Failed to save file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'save-file'
    );
  }
};

export const readFile = (fileName: string): Buffer => {
  try {
    const filePath = join(STORAGE_BASE_PATH, fileName);
    if (!existsSync(filePath)) {
      throw new Error(`File not found: ${fileName}`);
    }
    return readFileSync(filePath);
  } catch (error) {
    throw new StorageError(
      `Failed to read file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'read-file'
    );
  }
};

export const deleteFile = (fileName: string): void => {
  try {
    const filePath = join(STORAGE_BASE_PATH, fileName);
    if (existsSync(filePath)) {
      unlinkSync(filePath);
      logger.debug(`File deleted: ${filePath}`);
    }
  } catch (error) {
    throw new StorageError(
      `Failed to delete file: ${error instanceof Error ? error.message : 'Unknown error'}`,
      'delete-file'
    );
  }
};

export const getFilePath = (fileName: string): string => {
  return join(STORAGE_BASE_PATH, fileName);
};
