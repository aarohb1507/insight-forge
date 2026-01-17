import { ValidationResult } from '../utils/schema';
import { logger } from '../utils/logger';

/**
 * Citation Validator - Validates citations and source references
 */

export interface CitationRequirement {
  requireCitations: boolean;
  minCitations?: number;
  validSources?: string[];
  citationFormat?: 'brackets' | 'footnotes' | 'inline';
}

export class CitationValidator {
  /**
   * Validate citations in content
   */
  validate(
    content: string,
    requirements: CitationRequirement,
    availableSources?: string[]
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!requirements.requireCitations) {
      return { valid: true, errors, warnings };
    }

    // Extract citations from content
    const citations = this.extractCitations(content, requirements.citationFormat);

    // Check minimum citations
    if (requirements.minCitations && citations.length < requirements.minCitations) {
      errors.push(
        `Content has ${citations.length} citations, minimum required: ${requirements.minCitations}`
      );
    }

    // Check if all citations are valid
    if (availableSources && availableSources.length > 0) {
      const invalidCitations = this.findInvalidCitations(
        citations,
        availableSources,
        requirements.citationFormat
      );

      for (const citation of invalidCitations) {
        warnings.push(`Citation '${citation}' does not match any available source`);
      }
    }

    // Check if sources are properly cited
    if (requirements.validSources && requirements.validSources.length > 0) {
      for (const source of requirements.validSources) {
        if (!this.isSourceCited(content, source, requirements.citationFormat)) {
          warnings.push(`Required source not cited: ${source}`);
        }
      }
    }

    const result: ValidationResult = {
      valid: errors.length === 0,
      errors,
      warnings,
    };

    logger.debug('Citation validation completed', {
      valid: result.valid,
      citationCount: citations.length,
      errorCount: errors.length,
      warningCount: warnings.length,
    });

    return result;
  }

  private extractCitations(
    content: string,
    format?: 'brackets' | 'footnotes' | 'inline'
  ): string[] {
    const citations: string[] = [];

    switch (format) {
      case 'brackets':
        // Extract [1], [2], [Source Name], etc.
        const bracketPattern = /\[([^\]]+)\]/g;
        let bracketMatch;
        while ((bracketMatch = bracketPattern.exec(content)) !== null) {
          citations.push(bracketMatch[1]);
        }
        break;

      case 'footnotes':
        // Extract ^1, ^2, etc.
        const footnotePattern = /\^(\d+)/g;
        let footnoteMatch;
        while ((footnoteMatch = footnotePattern.exec(content)) !== null) {
          citations.push(footnoteMatch[1]);
        }
        break;

      case 'inline':
      default:
        // Extract both brackets and footnotes
        const allPattern = /\[([^\]]+)\]|\^(\d+)/g;
        let match;
        while ((match = allPattern.exec(content)) !== null) {
          citations.push(match[1] || match[2]);
        }
        break;
    }

    return [...new Set(citations)]; // Remove duplicates
  }

  private findInvalidCitations(
    citations: string[],
    sources: string[],
    format?: 'brackets' | 'footnotes' | 'inline'
  ): string[] {
    const invalid: string[] = [];

    for (const citation of citations) {
      // Check if citation is a number (index-based)
      const citationNum = parseInt(citation);
      if (!isNaN(citationNum)) {
        if (citationNum < 1 || citationNum > sources.length) {
          invalid.push(citation);
        }
      } else {
        // Check if citation matches a source name
        const matchesSource = sources.some((source) =>
          source.toLowerCase().includes(citation.toLowerCase())
        );
        if (!matchesSource) {
          invalid.push(citation);
        }
      }
    }

    return invalid;
  }

  private isSourceCited(
    content: string,
    source: string,
    format?: 'brackets' | 'footnotes' | 'inline'
  ): boolean {
    const contentLower = content.toLowerCase();
    const sourceLower = source.toLowerCase();

    // Check for direct mention
    if (contentLower.includes(sourceLower)) {
      return true;
    }

    // Check for citations
    const citations = this.extractCitations(content, format);
    return citations.some((citation) => citation.toLowerCase().includes(sourceLower));
  }

  /**
   * Validate that all sources are properly referenced
   */
  validateSourceReferences(
    content: string,
    sources: Array<{ id: string; title?: string; url?: string }>
  ): ValidationResult {
    const errors: string[] = [];
    const warnings: string[] = [];

    for (const source of sources) {
      const sourceIdentifiers = [
        source.id,
        source.title?.toLowerCase(),
        source.url,
      ].filter(Boolean) as string[];

      const isReferenced = sourceIdentifiers.some((identifier) =>
        content.toLowerCase().includes(identifier.toLowerCase())
      );

      if (!isReferenced) {
        warnings.push(`Source not referenced in content: ${source.title || source.id}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
    };
  }
}

export const citationValidator = new CitationValidator();
