// app/lib/llm-client/interface.ts

/**
 *  通用的请求参数
 */
export interface LLMRequest {
  prompt: string;
  model?: string; // Optional: specific model name for the provider (e.g., 'gemini-1.5-flash')
  // 这里可以添加更多通用参数，如 temperature, maxTokens 等
}

/**
 *  通用的响应格式
 */
export interface LLMResponse {
  content: string;
  // 这里可以添加更多通用元数据，如 tokenUsage, finishReason 等
}

/**
 *  所有 LLM Provider 都必须实现的接口
 */
export interface LLMProvider {
  generate(request: LLMRequest): Promise<LLMResponse>;
}
