// LLM配置管理
export interface LLMModelConfig {
  id: string
  name: string
  provider: string
  parameters: string
  contextLength: string
  tier: 'Tier1' | 'Tier2' | 'Tier3' | 'Tier4'
  capabilities: string[]
  costPer1kTokens: number
  endpoint?: string
}

export interface LLMConfig {
  baseUrl: string
  apiKey: string
  defaultModel: string
  maxTokens: number
  temperature: number
  timeout: number
  maxRetries: number
  retryDelay: number
  models: LLMModelConfig[]
  costLimits: {
    dailyCost: number
    dailyTokens: number
  }
  cache: {
    enabled: boolean
    ttlHours: number
    maxSize: number
  }
  rotation: {
    enableSmartRotation: boolean
    performanceWeight: number
    availabilityWeight: number
    minAttemptsForRanking: number
    modelCooldownTime: number
  }
}

// OpenRouter模型配置
export const OPENROUTER_MODELS: LLMModelConfig[] = [
  // Tier 1: 付费高性能模型（首选）
  {
    id: 'deepseek/deepseek-chat-v3.1',
    name: 'DeepSeek Chat V3.1',
    provider: 'DeepSeek',
    parameters: '70B+',
    contextLength: '64K',
    tier: 'Tier1',
    capabilities: ['reasoning', 'coding', 'multilingual', 'instruction', 'analysis'],
    costPer1kTokens: 0.01
  },
  // Tier 1 备用: 最强大的免费模型 (200B+参数)
  {
    id: 'qwen/qwen-2.5-72b-instruct:free',
    name: 'Qwen 2.5 72B (Free)',
    provider: 'Alibaba',
    parameters: '72B',
    contextLength: '131K',
    tier: 'Tier1',
    capabilities: ['reasoning', 'coding', 'multilingual', 'instruction'],
    costPer1kTokens: 0.0
  },
  {
    id: 'meta-llama/llama-3.1-405b-instruct:free',
    name: 'Llama 3.1 405B (Free)',
    provider: 'Meta',
    parameters: '405B',
    contextLength: '128K',
    tier: 'Tier1',
    capabilities: ['reasoning', 'coding', 'multilingual', 'instruction'],
    costPer1kTokens: 0.0
  },
  
  // Tier 2: 高性能免费模型 (70-100B参数)
  {
    id: 'meta-llama/llama-3.3-70b-instruct:free',
    name: 'Llama 3.3 70B (Free)',
    provider: 'Meta',
    parameters: '70B',
    contextLength: '131K',
    tier: 'Tier2',
    capabilities: ['reasoning', 'instruction', 'multilingual'],
    costPer1kTokens: 0.0
  },
  {
    id: 'deepseek/deepseek-r1-distill-llama-70b:free',
    name: 'DeepSeek R1 70B (Free)',
    provider: 'DeepSeek',
    parameters: '70B',
    contextLength: '32K',
    tier: 'Tier2',
    capabilities: ['reasoning', 'math', 'coding', 'distilled'],
    costPer1kTokens: 0.0
  },
  
  // Tier 3: 新兴高性能免费模型
  {
    id: 'deepseek/deepseek-chat:free',
    name: 'DeepSeek Chat (Free)',
    provider: 'DeepSeek',
    parameters: '67B+',
    contextLength: '32K',
    tier: 'Tier3',
    capabilities: ['chat', 'reasoning', 'coding'],
    costPer1kTokens: 0.0
  },
  {
    id: 'microsoft/wizardlm-2-8x22b:free',
    name: 'WizardLM 2 8x22B (Free)',
    provider: 'Microsoft',
    parameters: '8x22B (MoE)',
    contextLength: '64K',
    tier: 'Tier3',
    capabilities: ['reasoning', 'instruction', 'moe'],
    costPer1kTokens: 0.0
  },
  
  // Tier 4: 备选免费模型
  {
    id: 'mistral/mixtral-8x7b-instruct:free',
    name: 'Mixtral 8x7B (Free)',
    provider: 'Mistral',
    parameters: '8x7B (MoE)',
    contextLength: '32K',
    tier: 'Tier4',
    capabilities: ['reasoning', 'multilingual', 'moe'],
    costPer1kTokens: 0.0
  }
]

// 任务类型特定配置
export const TASK_CONFIGS = {
  analysis: { temperature: 0.01, maxTokens: 4000 },
  creative: { temperature: 0.7, maxTokens: 3000 },
  coding: { temperature: 0.1, maxTokens: 4000 },
  chat: { temperature: 0.3, maxTokens: 2000 },
  reasoning: { temperature: 0.05, maxTokens: 4000 },
  summarization: { temperature: 0.02, maxTokens: 2000 },
  default: { temperature: 0.1, maxTokens: 3000 }
}

// 默认LLM配置
export const DEFAULT_LLM_CONFIG: LLMConfig = {
  baseUrl: 'https://openrouter.ai/api/v1',
  apiKey: '', // 需要用户配置
  defaultModel: 'deepseek/deepseek-chat-v3.1',
  maxTokens: 3000,
  temperature: 0.1,
  timeout: 60000,
  maxRetries: 3,
  retryDelay: 1000,
  models: OPENROUTER_MODELS,
  costLimits: {
    dailyCost: 10.0,
    dailyTokens: 100000
  },
  cache: {
    enabled: true,
    ttlHours: 2,
    maxSize: 1000
  },
  rotation: {
    enableSmartRotation: true,
    performanceWeight: 0.6,
    availabilityWeight: 0.4,
    minAttemptsForRanking: 3,
    modelCooldownTime: 300000 // 5 minutes
  }
}

// 配置管理类
export class LLMConfigManager {
  private static readonly STORAGE_KEY = 'llm-config-v1'
  
  static getConfig(): LLMConfig {
    try {
      const saved = localStorage.getItem(this.STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        return { ...DEFAULT_LLM_CONFIG, ...parsed }
      }
    } catch (error) {
      console.warn('Failed to load LLM config from localStorage:', error)
    }
    return { ...DEFAULT_LLM_CONFIG }
  }
  
  static saveConfig(config: Partial<LLMConfig>): void {
    try {
      const currentConfig = this.getConfig()
      const updatedConfig = { ...currentConfig, ...config }
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(updatedConfig))
    } catch (error) {
      console.error('Failed to save LLM config:', error)
    }
  }
  
  static updateApiKey(apiKey: string): void {
    this.saveConfig({ apiKey })
  }
  
  static getApiKey(): string {
    return this.getConfig().apiKey || import.meta.env.VITE_OPENROUTER_API_KEY || ''
  }
  
  static isConfigured(): boolean {
    const apiKey = this.getApiKey()
    return apiKey.length > 0
  }
  
  static getModelById(modelId: string): LLMModelConfig | undefined {
    const config = this.getConfig()
    return config.models.find(m => m.id === modelId)
  }
  
  static getAvailableModels(): LLMModelConfig[] {
    return this.getConfig().models
  }
  
  static getModelsByTier(tier: LLMModelConfig['tier']): LLMModelConfig[] {
    return this.getConfig().models.filter(m => m.tier === tier)
  }
}

// 环境变量类型定义
declare global {
  interface ImportMetaEnv {
    readonly VITE_OPENROUTER_API_KEY?: string
    readonly VITE_LLM_BASE_URL?: string
    readonly VITE_LLM_DEFAULT_MODEL?: string
  }
}

export type TaskType = keyof typeof TASK_CONFIGS
