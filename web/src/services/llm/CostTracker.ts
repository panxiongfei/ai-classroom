// 允许运行时灵活接入不同定价结构
// 使用 any 避免对外部配置强耦合
import type { CostSummary, UsageAlert } from './types'

export class LLMCostTracker {
  private static instance: LLMCostTracker
  private totalCost: number = 0
  private totalTokens: number = 0
  // private modelUsage: Map<string, { cost: number; tokens: number }> = new Map()
  private costLimit: number = 10.0 // 默认10美元成本上限
  private tokenLimit: number = 1000000 // 默认100万token上限
  private alerts: UsageAlert[] = []

  private constructor() {
    this.loadFromStorage()
  }

  public static getInstance(): LLMCostTracker {
    if (!LLMCostTracker.instance) {
      LLMCostTracker.instance = new LLMCostTracker()
    }
    return LLMCostTracker.instance
  }

  public trackUsage(model: string, tokens: number, modelConfig: any): number {
    const cost = this.calculateCost(model, tokens, modelConfig)
    this.totalCost += cost
    this.totalTokens += tokens
    this.checkCostLimits()
    return cost
  }

  // 估算成本
  private calculateCost(_model: string, tokens: number, modelConfig: any): number {
    // 兼容多种定价结构：
    // 1) { inputCost, outputCost } 单位: $/百万tokens
    // 2) { costPerMillion }         单位: $/百万tokens
    // 3) { price: { input, output }} 单位: $/百万tokens
    const inputCost = Number(
      modelConfig?.inputCost ?? modelConfig?.price?.input ?? modelConfig?.costPerMillion ?? 0
    )
    const outputCost = Number(
      modelConfig?.outputCost ?? modelConfig?.price?.output ?? modelConfig?.costPerMillion ?? 0
    )

    if (!inputCost && !outputCost) {
      // 兜底：按$0.5/百万token估算
      return (tokens * 0.5) / 1_000_000
    }

    // 简化：输入/输出各占一半
    const inputTokens = Math.floor(tokens / 2)
    const outputTokens = tokens - inputTokens
    const cost = (inputTokens * inputCost) / 1_000_000 + (outputTokens * outputCost) / 1_000_000
    return Number(cost.toFixed(6))
  }

  // 估算token数
  private estimateTokens(text: string): number {
    // 简化估算：1个汉字约1.5-2个token，1个英文单词约1.3个token
    // 这里使用一个更粗略的估算：平均每4个字符为一个token
    return Math.ceil(text.length / 4)
  }

  // 检查成本限制
  private checkCostLimits(): void {
    const now = new Date().toISOString()
    if (this.totalCost > this.costLimit) {
      const alert: UsageAlert = {
        timestamp: now,
        type: 'cost',
        severity: 'warning',
        message: `总成本已超过上限 $${this.costLimit.toFixed(2)}`,
        currentValue: Number(this.totalCost.toFixed(4)),
        limit: this.costLimit
      }
      this.alerts.push(alert)
    }
    if (this.totalTokens > this.tokenLimit) {
      const alert: UsageAlert = {
        timestamp: now,
        type: 'token',
        severity: 'warning',
        message: `总Token数已超过上限 ${this.tokenLimit}`,
        currentValue: this.totalTokens,
        limit: this.tokenLimit
      }
      this.alerts.push(alert)
    }
  }

  public getSummary(): CostSummary {
    const dailyCost = Number(this.totalCost.toFixed(4))
    const dailyTokens = this.totalTokens
    const dailyCostLimit = this.costLimit
    const dailyTokenLimit = this.tokenLimit
    return {
      dailyCost,
      dailyCostLimit,
      costUsageRatio: Number((dailyCost / Math.max(dailyCostLimit, 1)).toFixed(3)),
      dailyTokens,
      dailyTokenLimit,
      tokenUsageRatio: Number((dailyTokens / Math.max(dailyTokenLimit, 1)).toFixed(3)),
      costPerToken: Number((dailyCost / Math.max(dailyTokens, 1)).toFixed(6)),
      recentAlerts: this.alerts.slice(-10).map(alert => alert.message),
      date: new Date().toISOString().split('T')[0]
    }
  }

  public getAlerts(): UsageAlert[] {
    return [...this.alerts]
  }

  public canProceed(): boolean {
    return this.totalCost < this.costLimit && this.totalTokens < this.tokenLimit
  }

  public getProjectedCost(tokens: number, modelConfig: any, model: string = 'unknown'): number {
    return this.calculateCost(model, tokens, modelConfig)
  }

  // 对外暴露估算接口
  public estimateTextTokens(text: string): number {
    return this.estimateTokens(text)
  }

  private saveToStorage(): void {
    try {
      const data = {
        totalCost: this.totalCost,
        totalTokens: this.totalTokens,
        alerts: this.alerts,
        costLimit: this.costLimit,
        tokenLimit: this.tokenLimit
      }
      localStorage.setItem('llm-cost-tracker', JSON.stringify(data))
    } catch (error) {
      console.warn('Failed to save cost tracker data:', error)
    }
  }

  private loadFromStorage(): void {
    try {
      const saved = localStorage.getItem('llm-cost-tracker')
      if (saved) {
        const data = JSON.parse(saved)
        this.totalCost = data.totalCost || 0
        this.totalTokens = data.totalTokens || 0
        this.alerts = data.alerts || []
        this.costLimit = data.costLimit || 10.0
        this.tokenLimit = data.tokenLimit || 1000000
      }
    } catch (error) {
      console.warn('Failed to load cost tracker data:', error)
    }
  }

  public reset(): void {
    this.totalCost = 0
    this.totalTokens = 0
    this.alerts = []
    this.saveToStorage()
  }
}

export default LLMCostTracker.getInstance()
