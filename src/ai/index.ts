import { createChildLogger } from "../utils/logger.js";

const log = createChildLogger("ai");

export interface AICompletionRequest {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AIProvider {
  name: string;
  isAvailable(): boolean;
  complete(request: AICompletionRequest): Promise<string>;
}

/** Groq API provider (primary - free tier) */
class GroqProvider implements AIProvider {
  name = "groq";

  /** Read API key lazily so dotenv has time to load */
  private get apiKey(): string | undefined {
    return process.env.GROQ_API_KEY;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async complete(request: AICompletionRequest): Promise<string> {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            { role: "system", content: request.system },
            { role: "user", content: request.user },
          ],
          temperature: request.temperature ?? 0.3,
          max_tokens: request.maxTokens ?? 500,
        }),
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Groq API ${response.status}: ${text}`);
    }

    const data = (await response.json()) as {
      choices: { message: { content: string } }[];
    };
    return data.choices[0]?.message?.content || "";
  }
}

/** OpenRouter API provider (fallback - pay per token) */
class OpenRouterProvider implements AIProvider {
  name = "openrouter";

  private get apiKey(): string | undefined {
    return process.env.OPENROUTER_API_KEY;
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async complete(request: AICompletionRequest): Promise<string> {
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "meta-llama/llama-3.1-8b-instruct:free",
          messages: [
            { role: "system", content: request.system },
            { role: "user", content: request.user },
          ],
          temperature: request.temperature ?? 0.3,
          max_tokens: request.maxTokens ?? 500,
        }),
      }
    );

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenRouter API ${response.status}: ${text}`);
    }

    const data = (await response.json()) as {
      choices: { message: { content: string } }[];
    };
    return data.choices[0]?.message?.content || "";
  }
}

/**
 * Fallback: rule-based summarization when no LLM is available.
 */
class RuleBasedProvider implements AIProvider {
  name = "rule-based";

  isAvailable(): boolean {
    return true;
  }

  async complete(request: AICompletionRequest): Promise<string> {
    return `[Generated without AI - configure GROQ_API_KEY or OPENROUTER_API_KEY for AI-powered analysis]\n\n${request.user.slice(0, 1000)}`;
  }
}

// Lazy provider chain - instantiated once on first call
let cachedProviders: AIProvider[] | null = null;

function getProviders(): AIProvider[] {
  if (!cachedProviders) {
    cachedProviders = [
      new GroqProvider(),
      new OpenRouterProvider(),
      new RuleBasedProvider(),
    ];
  }
  return cachedProviders;
}

/** Get the first available AI provider */
export function getAIProvider(): AIProvider {
  for (const provider of getProviders()) {
    if (provider.isAvailable()) {
      log.info(`Using AI provider: ${provider.name}`);
      return provider;
    }
  }
  return getProviders()[getProviders().length - 1];
}
