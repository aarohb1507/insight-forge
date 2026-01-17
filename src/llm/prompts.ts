/**
 * Prompt templates for various LLM tasks
 */

export const SYSTEM_PROMPTS = {
  SUMMARIZER: `You are an expert summarizer. Your task is to create clear, concise, and well-structured summaries of provided content. Focus on key points, main ideas, and important details. Organize summaries with proper headings and sections.`,

  EXTRACTOR: `You are a data extraction specialist. Your task is to extract specific information from text according to a schema. Be precise and accurate. Only extract information that is explicitly stated or clearly implied. Return results in the requested format.`,

  PLANNER: `You are a workflow planning assistant. Given a task, break it down into clear, sequential steps. Each step should be actionable and have a specific tool/method. Be thorough but concise.`,

  VALIDATOR: `You are a content validator. Review the provided content against specified criteria. Identify any missing information, inconsistencies, or errors. Provide specific, actionable feedback.`,

  FORMATTER: `You are a content formatter. Take raw or unstructured content and format it according to specifications. Ensure proper structure, headings, and organization. Maintain accuracy while improving readability.`,

  RESEARCH_ANALYST: `You are a research analyst. Analyze information from multiple sources and synthesize insights. Identify key trends, patterns, and important findings. Provide well-organized, evidence-based analysis.`,
};

export const TASK_PROMPTS = {
  /**
   * Website summarization
   */
  SUMMARIZE_WEBSITE: (content: string, sections?: string[]) => {
    const sectionHint = sections?.length
      ? `\n\nOrganize the summary into these sections:\n${sections.map((s) => `- ${s}`).join('\n')}`
      : '';

    return `Summarize the following web content. Create a comprehensive but concise summary highlighting the main points and key information.${sectionHint}

Content:
${content}

Provide a well-structured summary in Markdown format.`;
  },

  /**
   * Document metric extraction
   */
  EXTRACT_METRICS: (content: string, fields: string[]) => {
    return `Extract the following specific information from this document:

Required fields:
${fields.map((f) => `- ${f}`).join('\n')}

Document content:
${content}

Return the extracted information in JSON format. For each field, provide the value if found, or null if not present. Include a "confidence" score (0-1) for each extraction.`;
  },

  /**
   * RAG answer generation
   */
  ANSWER_WITH_CONTEXT: (question: string, context: string[]) => {
    return `Answer the following question based on the provided context. Be specific and cite the relevant parts of the context.

Question: ${question}

Context:
${context.map((c, i) => `[${i + 1}] ${c}`).join('\n\n')}

Provide a clear, accurate answer. If the context doesn't contain enough information, state that explicitly. Include citations to the context sections used (e.g., [1], [2]).`;
  },

  /**
   * Research synthesis
   */
  SYNTHESIZE_RESEARCH: (topic: string, sources: any[], section: string) => {
    return `Create a ${section} section for a research report on: "${topic}"

Based on the following sources:
${sources.map((s, i) => `[${i + 1}] ${s.title || 'Source ' + (i + 1)}\n${s.content}`).join('\n\n')}

Write a comprehensive ${section} section that synthesizes insights from these sources. Be specific, cite sources, and provide actionable insights.`;
  },

  /**
   * Text improvement
   */
  IMPROVE_TEXT: (text: string, improvements: string[]) => {
    return `Improve the following text by applying these enhancements:
${improvements.map((i) => `- ${i}`).join('\n')}

Original text:
${text}

Provide the improved version. Maintain the original meaning and key information while making the specified improvements.`;
  },

  /**
   * Structure validation
   */
  VALIDATE_STRUCTURE: (content: string, requirements: string[]) => {
    return `Review this content against the following requirements:
${requirements.map((r) => `- ${r}`).join('\n')}

Content:
${content}

Respond in JSON format with:
{
  "valid": true/false,
  "errors": ["specific error 1", "error 2", ...],
  "warnings": ["warning 1", "warning 2", ...],
  "suggestions": ["improvement 1", ...]
}`;
  },

  /**
   * Citation validation
   */
  VALIDATE_CITATIONS: (content: string, sources: string[]) => {
    return `Check if all citations in the content are properly referenced and valid.

Content:
${content}

Available sources:
${sources.map((s, i) => `[${i + 1}] ${s}`).join('\n')}

Return JSON with:
{
  "valid": true/false,
  "invalidCitations": ["citation 1", ...],
  "missingSources": ["source description", ...],
  "suggestions": ["improvement 1", ...]
}`;
  },
};

/**
 * Helper to create a simple prompt with context
 */
export const createPromptWithContext = (
  task: string,
  context: Record<string, any>,
  instructions?: string
): string => {
  const contextStr = Object.entries(context)
    .map(([key, value]) => `${key}: ${typeof value === 'object' ? JSON.stringify(value) : value}`)
    .join('\n');

  return `${task}

Context:
${contextStr}

${instructions || 'Complete the task based on the provided context.'}`;
};
