import { WorkflowState, WorkflowType } from '../utils/schema';
import { createWebsiteReportWorkflow } from './websiteReport';
import { createDocumentMetricsWorkflow } from './documentMetrics';
import { createTextImproveWorkflow } from './textImprove';
import { logger } from '../utils/logger';

/**
 * Workflow Factory - Creates workflow instances based on type
 */

export class WorkflowFactory {
  /**
   * Create a workflow based on type and input
   */
  static create(type: WorkflowType, input: any): WorkflowState {
    logger.info(`Creating workflow of type: ${type}`);

    switch (type) {
      case 'website-report':
        return createWebsiteReportWorkflow(input);

      case 'document-metrics':
        return createDocumentMetricsWorkflow(input);

      case 'text-improve':
        return createTextImproveWorkflow(input);

      case 'rag-qa':
        // TODO: Implement RAG QA workflow
        throw new Error('RAG QA workflow not yet implemented');

      case 'research-report':
        // TODO: Implement research report workflow
        throw new Error('Research report workflow not yet implemented');

      default:
        throw new Error(`Unknown workflow type: ${type}`);
    }
  }

  /**
   * Get available workflow types
   */
  static getAvailableTypes(): WorkflowType[] {
    return ['website-report', 'document-metrics', 'text-improve', 'rag-qa', 'research-report'];
  }

  /**
   * Check if a workflow type is supported
   */
  static isSupported(type: string): type is WorkflowType {
    return this.getAvailableTypes().includes(type as WorkflowType);
  }
}
