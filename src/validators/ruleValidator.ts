import { ValidationResult } from '../utils/schema';
import { logger } from '../utils/logger';

/**
 * Rule Validator - Validates data against business rules
 */

export interface RuleRequirement {
  type: 'number' | 'date' | 'range' | 'enum' | 'custom';
  field?: string;
  minValue?: number;
  maxValue?: number;
  allowedValues?: any[];
  customValidator?: (value: any) => boolean;
  customMessage?: string;
}

export class RuleValidator {
  /**
   * Validate content against rule requirements
   */
  validate(content: any, requirements: RuleRequirement[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const req of requirements) {
      const value = req.field && typeof content === 'object' ? content[req.field] : content;

      switch (req.type) {
        case 'number':
          const numberResult = this.validateNumber(value, req.field || 'value');
          errors.push(...numberResult.errors);
          warnings.push(...numberResult.warnings);
          break;

        case 'date':
          const dateResult = this.validateDate(value, req.field || 'value');
          errors.push(...dateResult.errors);
          warnings.push(...dateResult.warnings);
          break;

        case 'range':
          const rangeResult = this.validateRange(
            value,
            req.field || 'value',
            req.minValue,
            req.maxValue
          );
          errors.push(...rangeResult.errors);
          warnings.push(...rangeResult.warnings);
          break;

        case 'enum':
          if (req.allowedValues) {
            const enumResult = this.validateEnum(value, req.field || 'value', req.allowedValues);
            errors.push(...enumResult.errors);
            warnings.push(...enumResult.warnings);
          }
          break;

        case 'custom':
          if (req.customValidator) {
            const customResult = this.validateCustom(
              value,
              req.field || 'value',
              req.customValidator,
              req.customMessage
            );
            errors.push(...customResult.errors);
            warnings.push(...customResult.warnings);
          }
          break;
      }
    }

    const result: ValidationResult = {
      valid: errors.length === 0,
      errors,
      warnings,
    };

    logger.debug('Rule validation completed', {
      valid: result.valid,
      errorCount: errors.length,
      warningCount: warnings.length,
    });

    return result;
  }

  private validateNumber(value: any, field: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (value !== null && value !== undefined && isNaN(Number(value))) {
      errors.push(`Field '${field}' must be a number`);
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateDate(value: any, field: string): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (value !== null && value !== undefined) {
      const date = new Date(value);
      if (isNaN(date.getTime())) {
        errors.push(`Field '${field}' must be a valid date`);
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateRange(
    value: any,
    field: string,
    minValue?: number,
    maxValue?: number
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (value !== null && value !== undefined) {
      const numValue = Number(value);

      if (isNaN(numValue)) {
        errors.push(`Field '${field}' must be a number for range validation`);
      } else {
        if (minValue !== undefined && numValue < minValue) {
          errors.push(`Field '${field}' (${numValue}) is below minimum: ${minValue}`);
        }

        if (maxValue !== undefined && numValue > maxValue) {
          errors.push(`Field '${field}' (${numValue}) is above maximum: ${maxValue}`);
        }
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateEnum(value: any, field: string, allowedValues: any[]): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (value !== null && value !== undefined) {
      if (!allowedValues.includes(value)) {
        errors.push(
          `Field '${field}' has invalid value '${value}'. Allowed: ${allowedValues.join(', ')}`
        );
      }
    }

    return { valid: errors.length === 0, errors, warnings };
  }

  private validateCustom(
    value: any,
    field: string,
    validator: (value: any) => boolean,
    message?: string
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    try {
      const isValid = validator(value);
      if (!isValid) {
        errors.push(message || `Field '${field}' failed custom validation`);
      }
    } catch (error) {
      errors.push(
        `Custom validation error for '${field}': ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }

    return { valid: errors.length === 0, errors, warnings };
  }
}

export const ruleValidator = new RuleValidator();
