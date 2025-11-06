/**
 * 统一日志服务 - 为所有应用提供结构化日志记录
 * 支持不同级别、分类、性能监控和错误追踪
 */

export const LogLevel = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  FATAL: 4
} as const

export const LogCategory = {
  APP: 'APP',
  USER: 'USER',
  PERFORMANCE: 'PERFORMANCE',
  ERROR: 'ERROR',
  LLM: 'LLM',
  NETWORK: 'NETWORK',
  STORAGE: 'STORAGE',
  UI: 'UI'
} as const

export type LogLevelType = typeof LogLevel[keyof typeof LogLevel]
export type LogCategoryType = typeof LogCategory[keyof typeof LogCategory]

export interface LogEntry {
  id: string
  timestamp: number
  level: LogLevelType
  category: LogCategoryType
  app: string
  message: string
  data?: any
  userId?: string
  sessionId?: string
  duration?: number
  stack?: string
}

export interface PerformanceMetric {
  operation: string
  startTime: number
  endTime?: number
  duration?: number
  success: boolean
  metadata?: any
}

class Logger {
  private logs: LogEntry[] = []
  private maxLogs = 1000
  private performanceMetrics: Map<string, PerformanceMetric> = new Map()
  private listeners: ((entry: LogEntry) => void)[] = []
  private currentSessionId: string

  constructor() {
    this.currentSessionId = this.generateSessionId()
    this.setupGlobalErrorHandlers()
    this.setupConsoleOutput()
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private setupGlobalErrorHandlers(): void {
    // 全局错误捕获
    window.addEventListener('error', (event) => {
      this.error(LogCategory.ERROR, 'global', 'Uncaught Error', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack
      })
    })

    // Promise rejection 捕获
    window.addEventListener('unhandledrejection', (event) => {
      this.error(LogCategory.ERROR, 'global', 'Unhandled Promise Rejection', {
        reason: event.reason,
        stack: event.reason?.stack
      })
    })
  }

  private setupConsoleOutput(): void {
    // 监听所有日志条目，输出到控制台
    this.addListener((entry: LogEntry) => {
      const timestamp = new Date(entry.timestamp).toISOString()
      const levelName = LogLevel[entry.level]
      const prefix = `[${timestamp}] [${levelName}] [${entry.category}] [${entry.app}]`
      
      // 构建完整的日志消息
      let message = `${prefix} ${entry.message}`
      
      // 根据日志级别选择控制台方法和样式
      switch (entry.level) {
        case LogLevel.DEBUG:
          console.debug(`%c${message}`, 'color: #888', entry.data || '')
          break
        case LogLevel.INFO:
          console.info(`%c${message}`, 'color: #2196F3', entry.data || '')
          break
        case LogLevel.WARN:
          console.warn(`%c${message}`, 'color: #FF9800', entry.data || '')
          if (entry.data) console.warn('Data:', entry.data)
          break
        case LogLevel.ERROR:
        case LogLevel.FATAL:
          console.error(`%c${message}`, 'color: #F44336; font-weight: bold', entry.data || '')
          if (entry.data) console.error('Data:', entry.data)
          if (entry.stack) console.error('Stack:', entry.stack)
          break
        default:
          console.log(message, entry.data || '')
      }
    })
  }

  private createLogEntry(
    level: LogLevelType,
    category: LogCategoryType,
    app: string,
    message: string,
    data?: any,
    duration?: number
  ): LogEntry {
    const entry: LogEntry = {
      id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      level,
      category,
      app,
      message,
      data,
      sessionId: this.currentSessionId,
      duration
    }

    // 错误级别自动添加堆栈
    if (level >= LogLevel.ERROR && !entry.stack) {
      entry.stack = new Error().stack
    }

    return entry
  }

  private addLog(entry: LogEntry): void {
    this.logs.unshift(entry)
    
    // 保持日志数量限制
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(0, this.maxLogs)
    }

    // 通知监听器
    this.listeners.forEach(listener => {
      try {
        listener(entry)
      } catch (e) {
        console.error('Logger listener error:', e)
      }
    })

    // 控制台输出
    this.outputToConsole(entry)
  }

  private outputToConsole(entry: LogEntry): void {
    const timestamp = new Date(entry.timestamp).toISOString()
    const prefix = `[${timestamp}] [${LogLevel[entry.level]}] [${entry.category}] [${entry.app}]`
    
    const logData = {
      message: entry.message,
      data: entry.data,
      sessionId: entry.sessionId,
      duration: entry.duration
    }

    switch (entry.level) {
      case LogLevel.DEBUG:
        console.debug(prefix, logData)
        break
      case LogLevel.INFO:
        console.info(prefix, logData)
        break
      case LogLevel.WARN:
        console.warn(prefix, logData)
        break
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        console.error(prefix, logData)
        if (entry.stack) {
          console.error('Stack:', entry.stack)
        }
        break
    }
  }

  // 公共日志方法
  debug(category: LogCategoryType, app: string, message: string, data?: any): void {
    this.addLog(this.createLogEntry(LogLevel.DEBUG, category, app, message, data))
  }

  // 专门用于 LLM 调用的详细日志
  llmCall(app: string, operation: string, data: any): void {
    this.info(LogCategory.LLM, app, `🤖 ${operation}`, {
      model: data.model,
      tokens: data.tokens,
      cost: data.cost,
      duration: data.duration,
      ...data
    })
  }

  info(category: LogCategoryType, app: string, message: string, data?: any): void {
    this.addLog(this.createLogEntry(LogLevel.INFO, category, app, message, data))
  }

  warn(category: LogCategoryType, app: string, message: string, data?: any): void {
    this.addLog(this.createLogEntry(LogLevel.WARN, category, app, message, data))
  }

  error(category: LogCategoryType, app: string, message: string, data?: any): void {
    this.addLog(this.createLogEntry(LogLevel.ERROR, category, app, message, data))
  }

  fatal(category: LogCategoryType, app: string, message: string, data?: any): void {
    this.addLog(this.createLogEntry(LogLevel.FATAL, category, app, message, data))
  }

  // 性能监控
  startPerformance(operation: string, metadata?: any): string {
    const id = `${operation}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    this.performanceMetrics.set(id, {
      operation,
      startTime: performance.now(),
      success: false,
      metadata
    })
    return id
  }

  endPerformance(id: string, success: boolean = true, metadata?: any): void {
    const metric = this.performanceMetrics.get(id)
    if (!metric) {
      this.warn(LogCategory.PERFORMANCE, 'logger', `Performance metric not found: ${id}`)
      return
    }

    metric.endTime = performance.now()
    metric.duration = metric.endTime - metric.startTime
    metric.success = success
    if (metadata) {
      metric.metadata = { ...metric.metadata, ...metadata }
    }

    this.info(LogCategory.PERFORMANCE, 'logger', `Performance: ${metric.operation}`, {
      duration: metric.duration,
      success: metric.success,
      metadata: metric.metadata
    })

    this.performanceMetrics.delete(id)
  }

  // 用户行为追踪
  trackUserAction(app: string, action: string, data?: any): void {
    this.info(LogCategory.USER, app, `User Action: ${action}`, data)
  }

  // 应用生命周期
  appStart(app: string, version?: string): void {
    this.info(LogCategory.APP, app, 'Application Started', { version })
  }

  appStop(app: string): void {
    this.info(LogCategory.APP, app, 'Application Stopped')
  }

  // 数据访问
  getLogs(filter?: {
    level?: LogLevel
    category?: LogCategory
    app?: string
    since?: number
    limit?: number
  }): LogEntry[] {
    let filtered = [...this.logs]

    if (filter) {
      if (filter.level !== undefined) {
        filtered = filtered.filter(log => log.level >= filter.level!)
      }
      if (filter.category) {
        filtered = filtered.filter(log => log.category === filter.category)
      }
      if (filter.app) {
        filtered = filtered.filter(log => log.app === filter.app)
      }
      if (filter.since) {
        filtered = filtered.filter(log => log.timestamp >= filter.since!)
      }
      if (filter.limit) {
        filtered = filtered.slice(0, filter.limit)
      }
    }

    return filtered
  }

  getPerformanceMetrics(): PerformanceMetric[] {
    return Array.from(this.performanceMetrics.values())
  }

  // 监听器管理
  addListener(listener: (entry: LogEntry) => void): () => void {
    this.listeners.push(listener)
    return () => {
      const index = this.listeners.indexOf(listener)
      if (index > -1) {
        this.listeners.splice(index, 1)
      }
    }
  }

  // 导出和清理
  exportLogs(): string {
    return JSON.stringify({
      sessionId: this.currentSessionId,
      timestamp: Date.now(),
      logs: this.logs,
      performanceMetrics: Array.from(this.performanceMetrics.values())
    }, null, 2)
  }

  clearLogs(): void {
    this.logs = []
    this.performanceMetrics.clear()
    this.info(LogCategory.APP, 'logger', 'Logs cleared')
  }

  // 获取统计信息
  getStats(): {
    totalLogs: number
    logsByLevel: Record<string, number>
    logsByCategory: Record<string, number>
    logsByApp: Record<string, number>
    errorRate: number
    avgPerformance: number
  } {
    const logsByLevel: Record<string, number> = {}
    const logsByCategory: Record<string, number> = {}
    const logsByApp: Record<string, number> = {}
    let errorCount = 0
    let totalPerformance = 0
    let performanceCount = 0

    this.logs.forEach(log => {
      logsByLevel[LogLevel[log.level]] = (logsByLevel[LogLevel[log.level]] || 0) + 1
      logsByCategory[log.category] = (logsByCategory[log.category] || 0) + 1
      logsByApp[log.app] = (logsByApp[log.app] || 0) + 1
      
      if (log.level >= LogLevel.ERROR) {
        errorCount++
      }
      
      if (log.duration) {
        totalPerformance += log.duration
        performanceCount++
      }
    })

    return {
      totalLogs: this.logs.length,
      logsByLevel,
      logsByCategory,
      logsByApp,
      errorRate: this.logs.length > 0 ? errorCount / this.logs.length : 0,
      avgPerformance: performanceCount > 0 ? totalPerformance / performanceCount : 0
    }
  }
}

// 单例实例
export const logger = new Logger()

// 便捷方法
export const log = {
  debug: (category: LogCategoryType, app: string, message: string, data?: any) => 
    logger.debug(category, app, message, data),
  info: (category: LogCategoryType, app: string, message: string, data?: any) => 
    logger.info(category, app, message, data),
  warn: (category: LogCategoryType, app: string, message: string, data?: any) => 
    logger.warn(category, app, message, data),
  error: (category: LogCategoryType, app: string, message: string, data?: any) => 
    logger.error(category, app, message, data),
  fatal: (category: LogCategoryType, app: string, message: string, data?: any) => 
    logger.fatal(category, app, message, data),
  perf: (operation: string, metadata?: any) => logger.startPerformance(operation, metadata),
  endPerf: (id: string, success?: boolean, metadata?: any) => logger.endPerformance(id, success, metadata),
  track: (app: string, action: string, data?: any) => logger.trackUserAction(app, action, data),
  appStart: (app: string, version?: string) => logger.appStart(app, version),
  appStop: (app: string) => logger.appStop(app)
}

export default logger
