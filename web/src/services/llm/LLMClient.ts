import type { ChatMessage, LLMResponse, LLMCallOptions, LLMError, OpenRouterResponse, OpenRouterStreamChunk } from './types'
import { LLMCacheManager } from './CacheManager'
import { LLMCostTracker } from './CostTracker'
import { LLMConfigManager, TASK_CONFIGS } from '../../config/llm'
import type { TaskType } from '../../config/llm'
import { LLMModelManager } from './ModelManager'
import { log, LogCategory } from '../logger/Logger'

export class LLMClient {
  private cacheManager: LLMCacheManager
  private costTracker: LLMCostTracker
  private modelManager: LLMModelManager
  private consecutiveFailures = 0
  private readonly maxConsecutiveFailures = 5
  private lastSuccessTime = Date.now()
  
  constructor() {
    const config = LLMConfigManager.getConfig()
    
    this.cacheManager = LLMCacheManager.getInstance()
    this.costTracker = LLMCostTracker.getInstance()
    
    this.modelManager = new LLMModelManager(
      config.models,
      config.rotation.modelCooldownTime
    )
  }
  
  async callLLM(
    messages: ChatMessage[],
    options: LLMCallOptions = {}
  ): Promise<LLMResponse> {
    const callId = Math.random().toString(36).slice(2, 8)
    console.log(`🚀 [${callId}] 开始LLM调用 - 演示模式（无限制）`, {
      taskType: options.taskType,
      messageCount: messages.length,
      model: options.model,
      consecutiveFailures: this.consecutiveFailures,
      timestamp: new Date().toISOString()
    })
    
    const perfId = log.perf('llm_call', { 
      taskType: options.taskType,
      messageCount: messages.length,
      model: options.model,
      callId
    })

    // 演示环境：完全禁用连续失败保护
    // if (this.shouldSkipCall()) {
    //   log.warn(LogCategory.LLM, 'llm-client', 'Skipping call due to consecutive failures', { 
    //     consecutiveFailures: this.consecutiveFailures 
    //   })
    //   log.endPerf(perfId, false, { reason: 'consecutive_failures' })
    //   throw this.createError('quota', 'Too many consecutive failures, cooling down', true)
    // }
    
    const config = LLMConfigManager.getConfig()
    const apiKey = LLMConfigManager.getApiKey()
    
    if (!apiKey) {
      log.error(LogCategory.LLM, 'llm-client', 'API key not configured')
      log.endPerf(perfId, false, { reason: 'no_api_key' })
      throw this.createError('auth', 'OpenRouter API key not configured', false)
    }
    
    // 演示环境：完全禁用成本限制
    // const costSummary = this.costTracker.getSummary()
    // if (costSummary.costUsageRatio > 0.95) { // 只有超过95%才阻止
    //   log.warn(LogCategory.LLM, 'llm-client', 'Cost limit nearly exceeded', { 
    //     costRatio: costSummary.costUsageRatio,
    //     dailyCost: costSummary.dailyCost 
    //   })
    //   // 对于演示应用，不要完全阻止，只记录警告
    //   if (costSummary.costUsageRatio > 1.2) { // 超过120%才真正阻止
    //     log.endPerf(perfId, false, { reason: 'cost_limit' })
    //     throw this.createError('quota', 'Daily cost limit significantly exceeded', false)
    //   }
    // }
    
    // 应用任务特定配置
    const taskConfig = this.getTaskConfig(options.taskType)
    const effectiveOptions = {
      temperature: taskConfig.temperature,
      maxTokens: taskConfig.maxTokens,
      ...options
    }
    
    // 演示环境：禁用缓存以确保每次都真实调用
    // if (options.useCache !== false && config.cache.enabled) {
    //   const cacheKey = this.cacheManager.generateKey(messages, effectiveOptions)
    //   
    //   const cached = this.cacheManager.get(cacheKey)
    //   if (cached) {
    //     log.info(LogCategory.LLM, 'llm-client', 'Cache hit', { 
    //       cacheKey: cacheKey.substring(0, 20) + '...',
    //       model: options.model || config.defaultModel
    //     })
    //     this.consecutiveFailures = 0
    //     log.endPerf(perfId, true, { cached: true })
    //     return cached as LLMResponse
    //   }
    // }
    
    // 获取最优模型顺序
    const modelOrder = options.model 
      ? [options.model]
      : this.modelManager.getOptimalModelOrder(config.rotation.enableSmartRotation)
    
    const maxRetries = config.maxRetries
    let lastError: LLMError | null = null
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const modelToUse = modelOrder[Math.min(attempt, modelOrder.length - 1)]
      
      try {
        const startTime = Date.now()
        const response = await this.makeAPICall(messages, modelToUse, effectiveOptions, apiKey)
        const executionTime = Date.now() - startTime
        
        // 估算token使用
        const inputText = messages.map(m => m.content).join(' ')
        const totalText = inputText + response.content
        const estimatedTokens = this.costTracker.estimateTextTokens(totalText)
        
        // 获取模型配置以计算成本
        const modelConfig = LLMConfigManager.getModelById(modelToUse)
        const costPer1k = modelConfig?.costPer1kTokens || 0
        
        // 跟踪性能和成本
        const cost = this.costTracker.trackUsage(modelToUse, estimatedTokens, costPer1k)
        this.modelManager.trackPerformance(modelToUse, true, executionTime, estimatedTokens, cost)
        
        // 演示环境：禁用缓存保存
        // if (options.useCache !== false && config.cache.enabled) {
        //   const cacheKey = this.cacheManager.generateKey(messages, effectiveOptions)
        //   this.cacheManager.set(cacheKey, response)
        // }
        
        this.consecutiveFailures = 0
        this.lastSuccessTime = Date.now()
        
        console.log(`✅ [${callId}] LLM调用成功`, {
          model: modelToUse,
          attempt: attempt + 1,
          duration: executionTime,
          tokens: estimatedTokens,
          cost,
          responseLength: response.content.length,
          response: response.content.substring(0, 100) + '...'
        })
        
        log.info(LogCategory.LLM, 'llm-client', '🤖 Call Successful', {
          model: modelToUse,
          attempt: attempt + 1,
          duration: executionTime,
          tokens: estimatedTokens,
          cost,
          responseLength: response.content.length,
          status: 'success',
          callId
        })
        log.endPerf(perfId, true, { 
          model: modelToUse,
          attempt: attempt + 1,
          executionTime,
          estimatedTokens,
          cost
        })
        
        return {
          ...response,
          model: modelToUse,
          executionTime,
          usage: {
            promptTokens: Math.floor(estimatedTokens * 0.7),
            completionTokens: Math.floor(estimatedTokens * 0.3),
            totalTokens: estimatedTokens
          }
        }
        
      } catch (error) {
        lastError = error as LLMError
        
        log.warn(LogCategory.LLM, 'llm-client', 'LLM call failed, retrying', { 
          model: modelToUse,
          attempt: attempt + 1,
          maxRetries,
          error: lastError.message,
          retryable: lastError.retryable
        })
        
        // 跟踪失败
        this.modelManager.trackPerformance(modelToUse, false, 0, 0, 0)
        
        // 如果是不可重试的错误，直接抛出
        if (!lastError.retryable) {
          // 演示环境：不增加失败计数
          // if (lastError.type === 'auth' || lastError.type === 'quota') {
          //   this.consecutiveFailures++
          // }
          log.error(LogCategory.LLM, 'llm-client', 'Non-retryable error, stopping retries', { 
            model: modelToUse,
            error: lastError.message,
            errorType: lastError.type
          })
          log.endPerf(perfId, false, { 
            model: modelToUse,
            error: lastError.message,
            retryable: false
          })
          throw lastError
        }
        
        // 演示环境：缩短重试延迟
        if (attempt < maxRetries - 1) {
          await this.delay(Math.min(500, config.retryDelay * Math.pow(2, attempt))) // 最多500ms延迟
        }
      }
    }
    
    // 演示环境：不增加失败计数，避免阻止后续调用
    // if (lastError && (lastError.type === 'auth' || lastError.type === 'quota')) {
    //   this.consecutiveFailures++
    // } else {
    //   // 网络或临时错误，不增加连续失败计数，或最多增加0.5
    //   this.consecutiveFailures += 0.5
    // }
    
    log.error(LogCategory.LLM, 'llm-client', 'All retries failed', { 
      maxRetries,
      lastError: lastError?.message,
      errorType: lastError?.type,
      consecutiveFailures: this.consecutiveFailures
    })
    log.endPerf(perfId, false, { 
      maxRetries,
      lastError: lastError?.message,
      consecutiveFailures: this.consecutiveFailures
    })
    throw lastError || this.createError('unknown', 'All retries failed', true)
  }
  
  async callLLMWithPrompt(
    prompt: string,
    systemPrompt?: string,
    options: LLMCallOptions = {}
  ): Promise<LLMResponse> {
    const messages: ChatMessage[] = []
    
    if (systemPrompt) {
      messages.push({
        role: 'system',
        content: systemPrompt,
        timestamp: Date.now()
      })
    }
    
    messages.push({
      role: 'user',
      content: prompt,
      timestamp: Date.now()
    })
    
    return this.callLLM(messages, options)
  }
  
  async streamLLM(
    messages: ChatMessage[],
    onChunk: (chunk: string) => void,
    options: LLMCallOptions = {}
  ): Promise<LLMResponse> {
    const config = LLMConfigManager.getConfig()
    const apiKey = LLMConfigManager.getApiKey()
    
    if (!apiKey) {
      throw this.createError('auth', 'OpenRouter API key not configured', false)
    }
    
    const taskConfig = this.getTaskConfig(options.taskType)
    const effectiveOptions = {
      temperature: taskConfig.temperature,
      maxTokens: taskConfig.maxTokens,
      stream: true,
      ...options
    }
    
    const modelToUse = options.model || config.defaultModel
    const startTime = Date.now()
    
    log.info(LogCategory.LLM, 'llm-client', `🎯 Using model: ${modelToUse}`, {
      taskType: options.taskType,
      temperature: options.temperature,
      maxTokens: options.maxTokens
    })
    
    try {
      const response = await fetch(`${config.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'AI-Class-Demo'
        },
        body: JSON.stringify({
          model: modelToUse,
          messages: messages.map(m => ({ role: m.role, content: m.content })),
          max_tokens: effectiveOptions.maxTokens,
          temperature: effectiveOptions.temperature,
          stream: true
        })
      })
      
      if (!response.ok) {
        throw this.createError('api', `API request failed: ${response.status}`, response.status === 429)
      }
      
      if (!response.body) {
        throw this.createError('api', 'No response body', false)
      }
      
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let content = ''
      
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          
          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')
          
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6)
              if (data === '[DONE]') {
                break
              }
              
              try {
                const parsed: OpenRouterStreamChunk = JSON.parse(data)
                const delta = parsed.choices?.[0]?.delta
                if (delta?.content) {
                  content += delta.content
                  onChunk(delta.content)
                }
              } catch {
                // 忽略解析错误的chunk
                continue
              }
            }
          }
        }
      } finally {
        reader.releaseLock()
      }
      
      const executionTime = Date.now() - startTime
      
      // 跟踪性能
      const inputText = messages.map(m => m.content).join(' ')
      const totalText = inputText + content
      const estimatedTokens = this.costTracker.estimateTextTokens(totalText)
      
      const modelConfig = LLMConfigManager.getModelById(modelToUse)
      const costPer1k = modelConfig?.costPer1kTokens || 0
      const cost = this.costTracker.trackUsage(modelToUse, estimatedTokens, costPer1k)
      
      this.modelManager.trackPerformance(modelToUse, true, executionTime, estimatedTokens, cost)
      this.consecutiveFailures = 0
      this.lastSuccessTime = Date.now()
      
      return {
        content,
        model: modelToUse,
        executionTime,
        usage: {
          promptTokens: Math.floor(estimatedTokens * 0.7),
          completionTokens: Math.floor(estimatedTokens * 0.3),
          totalTokens: estimatedTokens
        }
      }
      
    } catch (error) {
      this.modelManager.trackPerformance(modelToUse, false, 0, 0, 0)
      // 演示环境：不增加失败计数
      // this.consecutiveFailures++
      
      if (error instanceof Error) {
        throw error
      } else {
        throw this.createError('network', `Stream request failed: ${error}`, true)
      }
    }
  }
  
  private async makeAPICall(
    messages: ChatMessage[],
    model: string,
    options: LLMCallOptions,
    apiKey: string
  ): Promise<{ content: string; finishReason?: string }> {
    const config = LLMConfigManager.getConfig()
    
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'HTTP-Referer': window.location.origin,
        'X-Title': 'AI-Class-Demo'
      },
      body: JSON.stringify({
        model,
        messages: messages.map(m => ({ role: m.role, content: m.content })),
        max_tokens: options.maxTokens,
        temperature: options.temperature,
        stream: false
      }),
      signal: options.timeout ? AbortSignal.timeout(options.timeout) : undefined
    })
    
    if (!response.ok) {
      if (response.status === 401) {
        throw this.createError('auth', 'Invalid API key', false)
      } else if (response.status === 429) {
        throw this.createError('quota', 'Rate limit exceeded', true)
      } else if (response.status >= 500) {
        throw this.createError('api', `Server error: ${response.status}`, true)
      } else {
        throw this.createError('api', `API error: ${response.status}`, false)
      }
    }
    
    const data: OpenRouterResponse = await response.json()
    
    if (!data.choices || data.choices.length === 0) {
      throw this.createError('api', 'No choices in response', false)
    }
    
    const choice = data.choices[0]
    if (!choice.message || !choice.message.content) {
      throw this.createError('api', 'No content in response', false)
    }
    
    return {
      content: choice.message.content,
      finishReason: choice.finish_reason
    }
  }
  
  private getTaskConfig(taskType?: string) {
    return TASK_CONFIGS[taskType as TaskType] || TASK_CONFIGS.default
  }
  
  private shouldSkipCall(): boolean {
    // 只有在连续失败非常多次且是严重错误时才跳过调用
    if (this.consecutiveFailures >= this.maxConsecutiveFailures * 2) { // 提高到10次
      const timeSinceLastSuccess = Date.now() - this.lastSuccessTime
      return timeSinceLastSuccess < 30000 // 缩短到30秒冷却
    }
    return false
  }
  
  private createError(type: LLMError['type'], message: string, retryable: boolean): LLMError {
    const error = new Error(message) as LLMError
    error.type = type
    error.retryable = retryable
    return error
  }
  
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
  
  // 获取统计信息
  getStats() {
    return {
      cache: { enabled: true, hits: 0, misses: 0 },
      cost: this.costTracker.getSummary(),
      models: {
        rankings: this.modelManager.getRankings(),
        health: this.modelManager.getHealthReport(),
        performance: Object.fromEntries(this.modelManager.getAllPerformance())
      },
      failures: {
        consecutive: this.consecutiveFailures,
        lastSuccess: new Date(this.lastSuccessTime).toISOString()
      }
    }
  }
  
  // 重置失败状态
  resetFailureState(): void {
    this.consecutiveFailures = 0
    this.lastSuccessTime = Date.now()
    log.info(LogCategory.LLM, 'llm-client', 'Failure state reset', {
      consecutiveFailures: this.consecutiveFailures,
      lastSuccessTime: new Date(this.lastSuccessTime).toISOString()
    })
  }

  // 调试用：获取当前状态
  getDebugInfo() {
    return {
      consecutiveFailures: this.consecutiveFailures,
      lastSuccessTime: new Date(this.lastSuccessTime).toISOString(),
      costSummary: this.costTracker.getSummary(),
      shouldSkipCall: this.shouldSkipCall()
    }
  }
  
  // 清理缓存
  clearCache(): void {
    this.cacheManager.clear()
  }
  
  // 重置成本跟踪
  resetCostTracking(): void {
    this.costTracker.reset()
  }
}

// 创建全局单例
let globalLLMClient: LLMClient | null = null

export function getLLMClient(): LLMClient {
  if (!globalLLMClient) {
    globalLLMClient = new LLMClient()
  }
  return globalLLMClient
}

export default LLMClient
