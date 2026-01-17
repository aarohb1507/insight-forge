import { z } from 'zod';
import { ValidationResult } from '../utils/schema';
import { logger } from '../utils/logger';

/**
 * Structure Validator - Validates document/output structure
 */

export interface StructureRequirement {
  type: 'schema' | 'sections' | 'keys' | 'format';
  schema?: z.ZodSchema;
  requiredSections?: string[];
  requiredKeys?: string[];
  format?: 'json' | 'markdown' | 'text';
}

export class StructureValidator {
  /**
   * Validate content against structure requirements
   */
  validate(content: any, requirements: StructureRequirement[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const req of requirements) {
      switch (req.type) {
        case 'schema':
          if (req.schema) {
            const schemaResult = this.validateSchema(content, req.schema);
            errors.push(...schemaResult.errors);
            warnings.push(...schemaResult.warnings);
          }
          break;

        case 'sections':
          if (req.requiredSections) {
            const sectionsResult = this.validateSections(content, req.requiredSections);
            errors.push(...sectionsResult.errors);
            warnings.push(...sectionsResult.warnings);
          }
          break;

        case 'keys':
          if (req.requiredKeys) {
            const keysResult = this.validateKeys(content, req.requiredKeys);
            errors.push(...keysResult.errors);
            warnings.push(...keysResult.warnings);
          }
          break;

        case 'format':
          if (req.format) {
            const formatResult = this.validateFormat(content, req.format);
            errors.push(...formatResult.errors);
            warnings.push(...formatResult.warnings);
          }
          break;
      }
    }

    const result: ValidationResult = {
      valid: errors.length === 0,
      errors,
      warnings,
    };

    logger.debug('Structure validation completed', {
      valid: result.valid,
      errorCount: errors.length,
      warningCount: warnings.length,
    });

    return result;
  }

  private validateSchema(content: any, schema: z.ZodSchema): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      schema.parse(content);
    } catch (error) {
      if (error instanceof z.ZodError) {
        errors.push(
          ...error.errors.map((e) => `${e.path.join('.')}: ${e.message}`)
        );
      } else {
        errors.push('Schema validation failed');
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateSections(content: string, requiredSections: string[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const contentLower = content.toLowerCase();

    for (const section of requiredSections) {
      // Look for markdown headers or section titles
      const sectionPattern = new RegExp(`#+\\s*${section}|${section}:`, 'i');
      if (!sectionPattern.test(content)) {
        errors.push(`Missing required section: ${section}`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateKeys(content: any, requiredKeys: string[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (typeof content !== 'object' || content === null) {
      errors.push('Content must be an object to validate keys');
      return { valid: false, errors, warnings };
    }

    for (const key of requiredKeys) {
      if (!(key in content)) {
        errors.push(`Missing required key: ${key}`);
      } else if (content[key] === null || content[key] === undefined || content[key] === '') {
        warnings.push(`Key '${key}' is present but empty`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateFormat(content: any, format: 'json' | 'markdown' | 'text'): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    switch (format) {
      case 'json':
        if (typeof content === 'string') {
          try {
            JSON.parse(content);
          } catch {
            errors.push('Content is not valid JSON');
          }
        } else if (typeof content !== 'object') {
          errors.push('Content must be an object or valid JSON string');
        }
        break;

      case 'markdown':
        if (typeof content !== 'string') {
          errors.push('Markdown content must be a string');
        } else if (!content.includes('#') && !content.includes('**')) {
          warnings.push('Content does not appear to contain markdown formatting');
        }
        break;

      case 'text':
        if (typeof content !== 'string') {
          errors.push('Text content must be a string');
        }
        break;
    }

    return { valid: errors.length === 0, errors, warnings };
  }
}

export const structureValidator = new StructureValidator();
