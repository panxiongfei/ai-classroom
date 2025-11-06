import type { LLMModelConfig } from '../../config/llm'
import type { ModelPerformance, ModelStatus, ModelRanking, HealthReport } from './types'

export class LLMModelManager {
  private performance = new Map<string, ModelPerformance>()
  private status = new Map<string, ModelStatus>()
  private readonly models: LLMModelConfig[]
  private readonly cooldownTime: number
  
  constructor(models: LLMModelConfig[], cooldownTime: number = 300000) { // 5 minutes default
    this.models = models
    this.cooldownTime = cooldownTime
    this.loadFromStorage()
  }
  
  trackPerformance(model: string, success: boolean, latency: number, tokens: number = 0, cost: number = 0): void {
    if (!this.performance.has(model)) {
      this.performance.set(model, {
        calls: 0,
        successes: 0,
        totalLatency: 0,
        avgLatency: 0,
        totalTokens: 0,
        totalCost: 0,
        successRate: 0
      })
    }
    
    const perf = this.performance.get(model)!
    perf.calls++
    perf.totalLatency += latency
    perf.avgLatency = perf.totalLatency / perf.calls
    
    if (success) {
      perf.successes++
      perf.totalTokens += tokens
      perf.totalCost += cost
      perf.lastSuccess = Date.now()
    } else {
      perf.lastFailure = Date.now()
    }
    
    perf.successRate = perf.successes / perf.calls
    
    this.updateModelStatus(model, success)
    this.saveToStorage()
  }
  
  private updateModelStatus(model: string, success: boolean): void {
    if (!this.status.has(model)) {
      this.status.set(model, {
        isAvailable: true,
        consecutiveFailures: 0
      })
    }
    
    const status = this.status.get(model)!
    
    if (success) {
      status.consecutiveFailures = 0
      status.isAvailable = true
      status.lastSuccess = Date.now()
      delete status.cooldownUntil
    } else {
      status.consecutiveFailures++
      status.lastFailure = Date.now()
      
      // 连续失败3次后进入冷却期
      if (status.consecutiveFailures >= 3) {
        status.isAvailable = false
        status.cooldownUntil = Date.now() + this.cooldownTime
      }
    }
  }
  
  isModelAvailable(model: string): boolean {
    const status = this.status.get(model)
    if (!status) return true // 未测试过的模型默认可用
    
    // 检查是否在冷却期
    if (!status.isAvailable && status.cooldownUntil) {
      if (Date.now() > status.cooldownUntil) {
        // 冷却期结束，重置状态
        status.isAvailable = true
        status.consecutiveFailures = 0
        delete status.cooldownUntil
        return true
      }
      return false
    }
    
    return status.isAvailable
  }
  
  getOptimalModelOrder(enableSmartRotation: boolean = true): string[] {
    if (!enableSmartRotation) {
      return this.models.map(m => m.id)
    }
    
    const availableModels = this.models.filter(m => this.isModelAvailable(m.id))
    
    if (availableModels.length === 0) {
      // 所有模型都不可用时，重置所有状态
      this.resetAllModels()
      return this.models.map(m => m.id)
    }
    
    // 获取性能排名
    const rankings = this.getRankings()
    const rankingMap = new Map(rankings.map(r => [r.model, r.score]))
    
    // 计算综合分数并排序
    const scoredModels = availableModels.map(model => {
      const performanceScore = rankingMap.get(model.id) || 0.5 // 默认中等性能
      const availability = this.getAvailabilityScore(model.id)
      
      const finalScore = performanceScore * 0.6 + availability * 0.4
      
      return { model: model.id, score: finalScore }
    })
    
    scoredModels.sort((a, b) => b.score - a.score)
    return scoredModels.map(item => item.model)
  }
  
  private getAvailabilityScore(model: string): number {
    const status = this.status.get(model)
    if (!status || !status.lastSuccess) return 0.5
    
    // 基于最近成功时间计算可用性分数
    const hoursSinceSuccess = (Date.now() - status.lastSuccess) / (1000 * 60 * 60)
    return Math.max(0.1, 1.0 - hoursSinceSuccess / 24) // 24小时内的成功记录有效
  }
  
  getRankings(): ModelRanking[] {
    const rankings: ModelRanking[] = []
    
    for (const [model, perf] of this.performance) {
      if (perf.calls >= 3) { // 至少3次调用才参与排名
        const modelConfig = this.models.find(m => m.id === model)
        const latencyScore = Math.max(0, 1 - Math.min(perf.avgLatency / 30000, 1)) // 30秒为基准
        const score = perf.successRate * 0.7 + latencyScore * 0.3
        
        rankings.push({
          model,
          score: Number(score.toFixed(3)),
          successRate: Number(perf.successRate.toFixed(3)),
          avgLatency: Number(perf.avgLatency.toFixed(2)),
          calls: perf.calls,
          tier: modelConfig?.tier || 'Unknown'
        })
      }
    }
    
    return rankings.sort((a, b) => b.score - a.score)
  }
  
  getHealthReport(): HealthReport {
    const report: HealthReport = {
      timestamp: new Date().toISOString(),
      summary: {
        totalModels: this.models.length,
        availableModels: 0,
        unavailableModels: 0,
        models72bPlus: 0
      },
      modelHealth: {},
      recommendations: []
    }
    
    const currentTime = Date.now()
    
    for (const model of this.models) {
      const isAvailable = this.isModelAvailable(model.id)
      const status = this.status.get(model.id)
      const perf = this.performance.get(model.id)
      const is72bPlus = this.is72bPlusModel(model)
      
      if (isAvailable) {
        report.summary.availableModels++
      } else {
        report.summary.unavailableModels++
      }
      
      if (is72bPlus) {
        report.summary.models72bPlus++
      }
      
      let healthStatus: 'healthy' | 'degraded' | 'unhealthy' | 'untested' = 'untested'
      let lastSuccessHoursAgo: number | undefined
      
      if (status?.lastSuccess) {
        lastSuccessHoursAgo = (currentTime - status.lastSuccess) / (1000 * 60 * 60)
      }
      
      if (!isAvailable) {
        healthStatus = 'unhealthy'
      } else if (!perf || perf.calls < 3) {
        healthStatus = 'untested'
      } else if (perf.successRate > 0.8 && perf.avgLatency < 30000) {
        healthStatus = 'healthy'
      } else if (perf.successRate > 0.5) {
        healthStatus = 'degraded'
      } else {
        healthStatus = 'unhealthy'
      }
      
      report.modelHealth[model.id] = {
        isAvailable,
        is72bPlus,
        consecutiveFailures: status?.consecutiveFailures || 0,
        lastSuccessHoursAgo: lastSuccessHoursAgo ? Number(lastSuccessHoursAgo.toFixed(1)) : undefined,
        successRate: perf?.successRate || 0,
        avgLatency: perf?.avgLatency || 0,
        totalCalls: perf?.calls || 0,
        healthStatus
      }
    }
    
    // 生成建议
    if (report.summary.unavailableModels > report.summary.totalModels * 0.5) {
      report.recommendations.push('超过50%的模型不可用，建议检查网络连接和API配置')
    }
    
    if (report.summary.models72bPlus < report.summary.totalModels * 0.6) {
      report.recommendations.push('建议增加更多72B+参数的模型以提升分析质量')
    }
    
    const healthyModels = Object.values(report.modelHealth).filter(h => h.healthStatus === 'healthy').length
    if (healthyModels < 3) {
      report.recommendations.push('建议至少保持3个健康状态的模型以确保服务稳定性')
    }
    
    return report
  }
  
  private is72bPlusModel(model: LLMModelConfig): boolean {
    const highParamIndicators = [
      '405b', '235b', '72b', '70b',
      'llama-3.1-405b', 'qwen3-235b', 'qwen2.5-72b',
      'deepseek-r1-distill-llama-70b',
      'llama-4-maverick', 'llama-4-scout'
    ]
    
    return highParamIndicators.some(indicator => 
      model.id.toLowerCase().includes(indicator) || 
      model.parameters.toLowerCase().includes(indicator)
    )
  }
  
  resetModel(model: string): void {
    this.status.delete(model)
    this.performance.delete(model)
    this.saveToStorage()
  }
  
  resetAllModels(): void {
    this.status.clear()
    this.performance.clear()
    this.saveToStorage()
  }
  
  getModelPerformance(model: string): ModelPerformance | undefined {
    return this.performance.get(model)
  }
  
  getAllPerformance(): Map<string, ModelPerformance> {
    return new Map(this.performance)
  }
  
  private saveToStorage(): void {
    try {
      const data = {
        performance: Array.from(this.performance.entries()),
        status: Array.from(this.status.entries()),
        timestamp: Date.now()
      }
      localStorage.setItem('llm-model-manager', JSON.stringify(data))
    } catch (error) {
      console.warn('Failed to save model manager data:', error)
    }
  }
  
  private loadFromStorage(): void {
    try {
      const saved = localStorage.getItem('llm-model-manager')
      if (saved) {
        const data = JSON.parse(saved)
        
        // 检查数据是否过期（7天）
        const age = Date.now() - (data.timestamp || 0)
        if (age < 7 * 24 * 60 * 60 * 1000) {
          if (data.performance) {
            this.performance = new Map(data.performance)
          }
          if (data.status) {
            this.status = new Map(data.status)
          }
        }
      }
    } catch (error) {
      console.warn('Failed to load model manager data:', error)
    }
  }
}

export default LLMModelManager
