import { ValidationResult } from '../utils/schema';
import { logger } from '../utils/logger';

/**
 * Content Validator - Validates content quality and completeness
 */

export interface ContentRequirement {
  type: 'wordCount' | 'charCount' | 'notEmpty' | 'contains' | 'pattern';
  minWordCount?: number;
  maxWordCount?: number;
  minCharCount?: number;
  maxCharCount?: number;
  requiredFields?: string[];
  mustContain?: string[];
  pattern?: RegExp;
}

export class ContentValidator {
  /**
   * Validate content against content requirements
   */
  validate(content: any, requirements: ContentRequirement[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const req of requirements) {
      switch (req.type) {
        case 'wordCount':
          const wordResult = this.validateWordCount(content, req.minWordCount, req.maxWordCount);
          errors.push(...wordResult.errors);
          warnings.push(...wordResult.warnings);
          break;

        case 'charCount':
          const charResult = this.validateCharCount(content, req.minCharCount, req.maxCharCount);
          errors.push(...charResult.errors);
          warnings.push(...charResult.warnings);
          break;

        case 'notEmpty':
          const emptyResult = this.validateNotEmpty(content, req.requiredFields);
          errors.push(...emptyResult.errors);
          warnings.push(...emptyResult.warnings);
          break;

        case 'contains':
          if (req.mustContain) {
            const containsResult = this.validateContains(content, req.mustContain);
            errors.push(...containsResult.errors);
            warnings.push(...containsResult.warnings);
          }
          break;

        case 'pattern':
          if (req.pattern) {
            const patternResult = this.validatePattern(content, req.pattern);
            errors.push(...patternResult.errors);
            warnings.push(...patternResult.warnings);
          }
          break;
      }
    }

    const result: ValidationResult = {
      valid: errors.length === 0,
      errors,
      warnings,
    };

    logger.debug('Content validation completed', {
      valid: result.valid,
      errorCount: errors.length,
      warningCount: warnings.length,
    });

    return result;
  }

  private validateWordCount(
    content: any,
    minWords?: number,
    maxWords?: number
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const text = typeof content === 'string' ? content : JSON.stringify(content);
    const wordCount = text.split(/\s+/).filter((w) => w.length > 0).length;

    if (minWords && wordCount < minWords) {
      errors.push(`Content has ${wordCount} words, minimum required: ${minWords}`);
    }

    if (maxWords && wordCount > maxWords) {
      warnings.push(`Content has ${wordCount} words, maximum recommended: ${maxWords}`);
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateCharCount(
    content: any,
    minChars?: number,
    maxChars?: number
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const text = typeof content === 'string' ? content : JSON.stringify(content);
    const charCount = text.length;

    if (minChars && charCount < minChars) {
      errors.push(`Content has ${charCount} characters, minimum required: ${minChars}`);
    }

    if (maxChars && charCount > maxChars) {
      warnings.push(`Content has ${charCount} characters, maximum recommended: ${maxChars}`);
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateNotEmpty(content: any, requiredFields?: string[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!content) {
      errors.push('Content is empty or null');
      return { valid: false, errors, warnings };
    }

    if (typeof content === 'object' && requiredFields) {
      for (const field of requiredFields) {
        const value = content[field];
        if (value === null || value === undefined || value === '') {
          errors.push(`Required field '${field}' is empty`);
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateContains(content: any, mustContain: string[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const text = typeof content === 'string' ? content : JSON.stringify(content);
    const textLower = text.toLowerCase();

    for (const item of mustContain) {
      if (!textLower.includes(item.toLowerCase())) {
        errors.push(`Content must contain: '${item}'`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validatePattern(content: any, pattern: RegExp): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    const text = typeof content === 'string' ? content : JSON.stringify(content);

    if (!pattern.test(text)) {
      errors.push(`Content does not match required pattern: ${pattern.toString()}`);
    }

    return { valid: errors.length === 0, errors, warnings };
  }
}

export const contentValidator = new ContentValidator();
