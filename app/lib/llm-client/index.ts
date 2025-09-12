// app/lib/llm-client/index.ts

import { GeminiProvider } from './gemini';
// import { OpenAIProvider } from './openai'; // HACK: Not yet implemented
// import { GroqProvider } from './groq';     // HACK: Not yet implemented
import type { LLMProvider } from './interface';

export type { LLMProvider }; // Explicitly re-export LLMProvider

// HACK: Using a temporary placeholder for unimplemented providers
class NotImplementedProvider implements LLMProvider {
    generate(request: any): Promise<any> {
        throw new Error("This LLM provider is not yet implemented.");
    }
}

// 缓存客户端实例
const clients: { [key: string]: LLMProvider } = {
  gemini: new GeminiProvider(),
  openai: new NotImplementedProvider(), // HACK: Replace with `new OpenAIProvider()` when implemented
  groq: new NotImplementedProvider(),   // HACK: Replace with `new GroqProvider()` when implemented
};

export type ModelName = 'gemini' | 'openai' | 'groq';

/**
 * 获取指定模型的客户端实例
 * @param modelName 模型名称
 * @returns 实现了 LLMProvider 接口的客户端实例
 */
export function getLLMClient(modelName: ModelName): LLMProvider {
  const client = clients[modelName];
  if (!client) {
    throw new Error(`Model "${modelName}" is not supported or implemented.`);
  }
  return client;
}
