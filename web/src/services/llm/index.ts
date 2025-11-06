// LLM服务入口文件
export { LLMClient, getLLMClient } from './LLMClient'
export { LLMConfigManager } from '../../config/llm'
export type { 
  ChatMessage, 
  LLMResponse, 
  LLMCallOptions, 
  LLMError,
  ModelPerformance,
  ModelStatus,
  CostSummary,
  ModelRanking,
  HealthReport,
  UsageAlert
} from './types'
export type { LLMConfig, LLMModelConfig, TaskType } from '../../config/llm'

// 便捷函数
import { getLLMClient } from './LLMClient'
import { LLMConfigManager } from '../../config/llm'
import type { ChatMessage, LLMCallOptions } from './types'

/**
 * 快速调用LLM的便捷函数
 */
export async function callLLM(prompt: string, systemPrompt?: string, options?: LLMCallOptions) {
  const client = getLLMClient()
  return client.callLLMWithPrompt(prompt, systemPrompt, options)
}

/**
 * 流式调用LLM的便捷函数
 */
export async function streamLLM(
  prompt: string, 
  onChunk: (chunk: string) => void,
  systemPrompt?: string, 
  options?: LLMCallOptions
) {
  const client = getLLMClient()
  const messages: ChatMessage[] = []
  
  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt, timestamp: Date.now() })
  }
  
  messages.push({ role: 'user', content: prompt, timestamp: Date.now() })
  
  return client.streamLLM(messages, onChunk, options)
}

/**
 * 检查LLM服务是否已配置
 */
export function isLLMConfigured(): boolean {
  try {
    return LLMConfigManager.isConfigured()
  } catch (error) {
    console.warn('LLM配置检查失败:', error)
    return false
  }
}

/**
 * 获取LLM服务状态
 */
export function getLLMStats() {
  const client = getLLMClient()
  return client.getStats()
}
