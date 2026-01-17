import { z } from 'zod';
import axios from 'axios';
import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import { BaseTool } from './toolRegistry';
import { logger } from '../utils/logger';

/**
 * Web Fetcher Tool - Fetches and cleans web content
 */

const WebFetcherInputSchema = z.object({
  url: z.string().url(),
  cleanHtml: z.boolean().default(true),
  convertToMarkdown: z.boolean().default(true),
  timeout: z.number().default(30000),
});

const WebFetcherOutputSchema = z.object({
  url: z.string(),
  title: z.string().optional(),
  content: z.string(),
  format: z.enum(['html', 'text', 'markdown']),
  metadata: z
    .object({
      fetchedAt: z.date(),
      contentLength: z.number(),
    })
    .optional(),
});

type WebFetcherInput = z.infer<typeof WebFetcherInputSchema>;
type WebFetcherOutput = z.infer<typeof WebFetcherOutputSchema>;

export class WebFetcherTool extends BaseTool<WebFetcherInput, WebFetcherOutput> {
  name = 'web-fetcher';
  description = 'Fetches content from a URL and converts it to clean text or markdown';
  inputSchema = WebFetcherInputSchema;
  outputSchema = WebFetcherOutputSchema;

  private turndownService: TurndownService;

  constructor() {
    super();
    this.turndownService = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
    });
  }

  async run(input: WebFetcherInput): Promise<WebFetcherOutput> {
    const validatedInput = this.validateInput(input);
    logger.tool(this.name, `Fetching URL: ${validatedInput.url}`);

    try {
      // Fetch the webpage
      const response = await axios.get(validatedInput.url, {
        timeout: validatedInput.timeout,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
        },
      });

      const html = response.data;
      const $ = cheerio.load(html);

      // Extract title
      const title = $('title').text().trim() || $('h1').first().text().trim();

      // Remove unwanted elements
      $('script, style, nav, header, footer, aside, iframe, noscript').remove();

      let content: string;
      let format: 'html' | 'text' | 'markdown';

      if (validatedInput.cleanHtml && validatedInput.convertToMarkdown) {
        // Convert to markdown
        const mainContent =
          $('main').html() || $('article').html() || $('body').html() || html;
        content = this.turndownService.turndown(mainContent);
        format = 'markdown';
      } else if (validatedInput.cleanHtml) {
        // Extract text only
        content = $('body').text().replace(/\s+/g, ' ').trim();
        format = 'text';
      } else {
        // Return cleaned HTML
        content = $.html();
        format = 'html';
      }

      const output: WebFetcherOutput = {
        url: validatedInput.url,
        title,
        content,
        format,
        metadata: {
          fetchedAt: new Date(),
          contentLength: content.length,
        },
      };

      logger.tool(this.name, `Successfully fetched and processed URL`, {
        contentLength: content.length,
        format,
      });

      return this.validateOutput(output);
    } catch (error) {
      throw new Error(
        `Failed to fetch URL: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
