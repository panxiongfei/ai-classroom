// LLM服务相关类型定义

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
  timestamp?: number
}

export interface LLMResponse {
  content: string
  model: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
  finishReason?: string
  cached?: boolean
  executionTime?: number
}

export interface ModelPerformance {
  calls: number
  successes: number
  totalLatency: number
  avgLatency: number
  totalTokens: number
  totalCost: number
  successRate: number
  lastSuccess?: number
  lastFailure?: number
}

export interface ModelStatus {
  isAvailable: boolean
  consecutiveFailures: number
  lastSuccess?: number
  lastFailure?: number
  cooldownUntil?: number
}

export interface CacheItem {
  response: string
  timestamp: number
  model: string
  usage?: {
    promptTokens: number
    completionTokens: number
    totalTokens: number
  }
}

export interface CostSummary {
  dailyCost: number
  dailyCostLimit: number
  costUsageRatio: number
  dailyTokens: number
  dailyTokenLimit: number
  tokenUsageRatio: number
  costPerToken: number
  recentAlerts: string[]
  date: string
}

export interface ModelRanking {
  model: string
  score: number
  successRate: number
  avgLatency: number
  calls: number
  tier: string
}

export interface LLMCallOptions {
  model?: string
  temperature?: number
  maxTokens?: number
  taskType?: string
  stream?: boolean
  useCache?: boolean
  timeout?: number
}

export interface LLMError extends Error {
  type: 'network' | 'timeout' | 'api' | 'quota' | 'auth' | 'unknown'
  model?: string
  statusCode?: number
  retryable: boolean
}

export interface UsageAlert {
  timestamp: string
  type: 'cost' | 'token' | 'quota'
  severity: 'warning' | 'error'
  message: string
  model?: string
  currentValue: number
  limit: number
}

export interface HealthReport {
  timestamp: string
  summary: {
    totalModels: number
    availableModels: number
    unavailableModels: number
    models72bPlus: number
  }
  modelHealth: Record<string, {
    isAvailable: boolean
    is72bPlus: boolean
    consecutiveFailures: number
    lastSuccessHoursAgo?: number
    successRate: number
    avgLatency: number
    totalCalls: number
    healthStatus: 'healthy' | 'degraded' | 'unhealthy' | 'untested'
  }>
  recommendations: string[]
}

// API响应类型（OpenRouter格式）
export interface OpenRouterResponse {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface OpenRouterStreamChunk {
  id: string
  object: string
  created: number
  model: string
  choices: Array<{
    index: number
    delta: {
      role?: string
      content?: string
    }
    finish_reason?: string
  }>
}
