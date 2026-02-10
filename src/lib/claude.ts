import Anthropic from '@anthropic-ai/sdk';
import { AINodeRequest, AINodeResponse } from '../engine/types';

let client: Anthropic | null = null;

export function initializeClient(apiKey: string): void {
  client = new Anthropic({
    apiKey,
    dangerouslyAllowBrowser: true, // Required for browser/Tauri environment
  });
}

export function getClient(): Anthropic {
  if (!client) {
    throw new Error('Claude API client not initialized. Please set your API key.');
  }
  return client;
}

export async function executeAINode(request: AINodeRequest): Promise<AINodeResponse> {
  const anthropic = getClient();

  const systemPrompt = request.systemPrompt;
  const userContent = [
    "## Input Data",
    JSON.stringify(request.inputData, null, 2),
    "",
    request.contextFromKB.length > 0
      ? `## Project Context\n${request.contextFromKB.join("\n\n")}`
      : "",
  ].filter(Boolean).join("\n");

  const response = await anthropic.messages.create({
    model: request.model || "claude-sonnet-4-20250514",
    max_tokens: request.maxTokens || 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: userContent }],
  });

  const rawText = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n");

  let structured: Record<string, any> | undefined;
  if (request.outputSchema) {
    try {
      // Try to extract JSON from markdown code block
      const jsonMatch = rawText.match(/```(?:json)?\n?([\s\S]*?)```/);
      const jsonStr = jsonMatch ? jsonMatch[1].trim() : rawText.trim();
      structured = JSON.parse(jsonStr);
    } catch {
      // Fall back to raw text if JSON parsing fails
    }
  }

  return {
    rawResponse: rawText,
    structured,
    tokenUsage: {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
    },
  };
}

// Simplified helper for quick prompts
export async function prompt(
  userMessage: string,
  systemMessage?: string,
  model: string = "claude-sonnet-4-20250514"
): Promise<string> {
  const anthropic = getClient();

  const response = await anthropic.messages.create({
    model,
    max_tokens: 4096,
    system: systemMessage || "You are a helpful assistant.",
    messages: [{ role: "user", content: userMessage }],
  });

  return response.content
    .filter((block): block is Anthropic.TextBlock => block.type === "text")
    .map((block) => block.text)
    .join("\n");
}

// Stream response helper
export async function* streamPrompt(
  userMessage: string,
  systemMessage?: string,
  model: string = "claude-sonnet-4-20250514"
): AsyncGenerator<string, void, unknown> {
  const anthropic = getClient();

  const stream = await anthropic.messages.stream({
    model,
    max_tokens: 4096,
    system: systemMessage || "You are a helpful assistant.",
    messages: [{ role: "user", content: userMessage }],
  });

  for await (const event of stream) {
    if (
      event.type === 'content_block_delta' &&
      event.delta.type === 'text_delta'
    ) {
      yield event.delta.text;
    }
  }
}
