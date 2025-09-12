// app/lib/llm-client/gemini.ts

import type { LLMProvider, LLMRequest, LLMResponse } from './interface';

export class GeminiProvider implements LLMProvider {
  private apiKey: string;

  constructor() {
    // 从环境变量安全获取API Key
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("VITE_GEMINI_API_KEY is not set in environment variables.");
    }
    this.apiKey = apiKey;
  }

  async generate(request: LLMRequest): Promise<LLMResponse> {
    const modelName = request.model || 'gemini-1.5-flash'; // Use requested model or default
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${this.apiKey}`;

    console.log(`GeminiProvider: Sending request to model: ${modelName}`);
    console.log(`GeminiProvider: Request URL: ${url}`);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000); // 60 seconds timeout

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: request.prompt }] }],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.log(`GeminiProvider: Received response status: ${response.status}`);

      if (!response.ok) {
        const errorBody = await response.text();
        console.error(`GeminiProvider: API error body: ${errorBody}`);
        throw new Error(`Gemini API request failed with status ${response.status}: ${errorBody}`);
      }

      const data = await response.json();
      console.log("GeminiProvider: Received API data:", data);
      const content = data.candidates[0]?.content?.parts[0]?.text || '';

      return { content };
    } catch (error: any) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        console.error("GeminiProvider: Request timed out.");
        throw new Error("Gemini API request timed out after 30 seconds.");
      } else {
        console.error("GeminiProvider: Error during fetch:", error);
        throw error;
      }
    }
  }
}
