import type { AccessRecord } from '../analytics/AccessTracker'

export interface LogEntry {
  timestamp: string
  level: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG'
  category: string
  message: string
  data?: any
  sessionId?: string
  userAgent?: string
  ip?: string
}

class AccessLogger {
  private logBuffer: LogEntry[] = []
  private bufferSize = 50
  private flushInterval = 10000 // 10秒

  constructor() {
    this.startPeriodicFlush()
    this.setupErrorHandling()
  }

  private startPeriodicFlush() {
    setInterval(() => {
      this.flushLogs()
    }, this.flushInterval)
  }

  private setupErrorHandling() {
    // 捕获全局错误
    window.addEventListener('error', (event) => {
      this.logError('JAVASCRIPT_ERROR', event.error?.message || event.message, {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        stack: event.error?.stack
      })
    })

    // 捕获Promise拒绝
    window.addEventListener('unhandledrejection', (event) => {
      this.logError('UNHANDLED_PROMISE_REJECTION', event.reason, {
        promise: event.promise
      })
    })
  }

  logAccess(record: AccessRecord) {
    const logEntry: LogEntry = {
      timestamp: new Date(record.timestamp).toISOString(),
      level: 'INFO',
      category: 'ACCESS',
      message: `${record.event.toUpperCase()} ${record.path}`,
      data: {
        event: record.event,
        path: record.path,
        sessionId: record.sessionId,
        userAgent: record.userAgent,
        referrer: record.referrer,
        metadata: record.metadata
      },
      sessionId: record.sessionId,
      userAgent: record.userAgent.substring(0, 200) // 限制长度
    }

    this.addLog(logEntry)
  }

  logInfo(category: string, message: string, data?: any) {
    this.addLog({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      category,
      message,
      data
    })
  }

  logWarn(category: string, message: string, data?: any) {
    this.addLog({
      timestamp: new Date().toISOString(),
      level: 'WARN',
      category,
      message,
      data
    })
  }

  logError(category: string, message: string, data?: any) {
    this.addLog({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      category,
      message,
      data
    })
  }

  logDebug(category: string, message: string, data?: any) {
    this.addLog({
      timestamp: new Date().toISOString(),
      level: 'DEBUG',
      category,
      message,
      data
    })
  }

  private addLog(entry: LogEntry) {
    this.logBuffer.push(entry)
    
    // 立即输出到控制台
    this.outputToConsole(entry)
    
    // 如果缓冲区满了，立即刷新
    if (this.logBuffer.length >= this.bufferSize) {
      this.flushLogs()
    }
  }

  private outputToConsole(entry: LogEntry) {
    const prefix = `[${entry.timestamp}] [${entry.level}] [${entry.category}]`
    const message = `${prefix} ${entry.message}`
    
    switch (entry.level) {
      case 'ERROR':
        console.error(message, entry.data)
        break
      case 'WARN':
        console.warn(message, entry.data)
        break
      case 'DEBUG':
        console.debug(message, entry.data)
        break
      default:
        console.log(message, entry.data)
    }
  }

  private flushLogs() {
    if (this.logBuffer.length === 0) return

    const logsToFlush = [...this.logBuffer]
    this.logBuffer = []

    // 保存到localStorage作为备份
    this.saveLogsToStorage(logsToFlush)

    // 生成access.log格式的日志
    this.generateAccessLog(logsToFlush)

    // 发送到后台（模拟）
    this.sendToBackend(logsToFlush)
  }

  private saveLogsToStorage(logs: LogEntry[]) {
    try {
      const existingLogs = JSON.parse(localStorage.getItem('system_logs') || '[]')
      const combinedLogs = [...existingLogs, ...logs]
      
      // 保留最近500条日志
      if (combinedLogs.length > 500) {
        combinedLogs.splice(0, combinedLogs.length - 500)
      }
      
      localStorage.setItem('system_logs', JSON.stringify(combinedLogs))
    } catch (error) {
      console.error('Failed to save logs to storage:', error)
    }
  }

  private generateAccessLog(logs: LogEntry[]) {
    const accessLogEntries = logs
      .filter(log => log.category === 'ACCESS')
      .map(log => this.formatAccessLogEntry(log))
      .join('\n')

    if (accessLogEntries) {
      // 在实际环境中，这里应该写入到真实的access.log文件
      console.log('=== ACCESS.LOG ===')
      console.log(accessLogEntries)
      console.log('=== END ACCESS.LOG ===')
      
      // 保存到localStorage作为access.log的模拟
      const existingAccessLog = localStorage.getItem('access_log') || ''
      const newAccessLog = existingAccessLog + '\n' + accessLogEntries
      
      // 保留最近10000行
      const lines = newAccessLog.split('\n')
      if (lines.length > 10000) {
        lines.splice(0, lines.length - 10000)
      }
      
      localStorage.setItem('access_log', lines.join('\n'))
    }
  }

  private formatAccessLogEntry(log: LogEntry): string {
    // 标准Apache/Nginx访问日志格式
    // IP - - [timestamp] "METHOD path HTTP/1.1" status size "referer" "user-agent" session_id
    const ip = log.ip || '127.0.0.1'
    const timestamp = log.timestamp
    const path = log.data?.path || '-'
    const method = this.getMethodFromEvent(log.data?.event)
    const status = this.getStatusFromEvent(log.data?.event)
    const size = '-'
    const referer = log.data?.referrer || '-'
    const userAgent = log.userAgent || '-'
    const sessionId = log.sessionId || '-'
    const event = log.data?.event || '-'

    return `${ip} - - [${timestamp}] "${method} ${path} HTTP/1.1" ${status} ${size} "${referer}" "${userAgent}" ${sessionId} ${event}`
  }

  private getMethodFromEvent(event: string): string {
    switch (event) {
      case 'page_view': return 'GET'
      case 'app_launch': return 'POST'
      case 'feature_use': return 'PUT'
      case 'session_start': return 'GET'
      case 'session_end': return 'DELETE'
      default: return 'GET'
    }
  }

  private getStatusFromEvent(event: string): number {
    switch (event) {
      case 'page_view': return 200
      case 'app_launch': return 201
      case 'feature_use': return 200
      case 'session_start': return 200
      case 'session_end': return 200
      default: return 200
    }
  }

  private async sendToBackend(logs: LogEntry[]) {
    try {
      // 在实际环境中发送到后台API
      // await fetch('/api/logs', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(logs)
      // })
      
      console.log(`[Logger] Flushed ${logs.length} log entries to backend`)
    } catch (error) {
      console.error('Failed to send logs to backend:', error)
    }
  }

  getStoredLogs(): LogEntry[] {
    try {
      return JSON.parse(localStorage.getItem('system_logs') || '[]')
    } catch {
      return []
    }
  }

  getAccessLog(): string {
    return localStorage.getItem('access_log') || ''
  }

  clearLogs() {
    localStorage.removeItem('system_logs')
    localStorage.removeItem('access_log')
    this.logBuffer = []
  }

  exportLogs(): { systemLogs: string; accessLog: string } {
    const systemLogs = JSON.stringify(this.getStoredLogs(), null, 2)
    const accessLog = this.getAccessLog()
    
    return { systemLogs, accessLog }
  }
}

// 创建全局实例
export const accessLogger = new AccessLogger()

export default AccessLogger
