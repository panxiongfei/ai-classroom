export interface AccessRecord {
  timestamp: number
  path: string
  userAgent: string
  referrer: string
  sessionId: string
  ip?: string
  duration?: number
  event: 'page_view' | 'app_launch' | 'feature_use' | 'session_start' | 'session_end'
  metadata?: Record<string, any>
}

export interface SiteStats {
  totalPageViews: number
  totalSessions: number
  totalAppLaunches: number
  uniqueVisitors: number
  avgSessionDuration: number
  topPages: Array<{ path: string; views: number }>
  topApps: Array<{ appId: string; name: string; launches: number }>
  dailyStats: Array<{ date: string; views: number; sessions: number }>
  realTimeUsers: number
  lastUpdated: number
}

class AccessTracker {
  private sessionId: string
  private sessionStartTime: number
  private currentPath: string = ''
  private heartbeatInterval: number | null = null

  constructor() {
    this.sessionId = this.generateSessionId()
    this.sessionStartTime = Date.now()
    this.startHeartbeat()
    this.recordSessionStart()
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  private startHeartbeat() {
    // 每30秒发送一次心跳，表示用户仍在线
    this.heartbeatInterval = window.setInterval(() => {
      this.updateRealTimeUsers()
    }, 30000)
  }

  private recordSessionStart() {
    this.recordAccess({
      timestamp: this.sessionStartTime,
      path: window.location.pathname,
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      sessionId: this.sessionId,
      event: 'session_start'
    })
  }

  recordPageView(path: string, metadata?: Record<string, any>) {
    this.currentPath = path
    this.recordAccess({
      timestamp: Date.now(),
      path,
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      sessionId: this.sessionId,
      event: 'page_view',
      metadata
    })
    this.updateStats()
  }

  recordAppLaunch(appId: string, appName: string, metadata?: Record<string, any>) {
    this.recordAccess({
      timestamp: Date.now(),
      path: this.currentPath,
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      sessionId: this.sessionId,
      event: 'app_launch',
      metadata: { appId, appName, ...metadata }
    })
    this.updateAppStats(appId, appName)
  }

  recordFeatureUse(feature: string, metadata?: Record<string, any>) {
    this.recordAccess({
      timestamp: Date.now(),
      path: this.currentPath,
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      sessionId: this.sessionId,
      event: 'feature_use',
      metadata: { feature, ...metadata }
    })
  }

  private recordAccess(record: AccessRecord) {
    // 存储到localStorage
    const accessLogs = JSON.parse(localStorage.getItem('access_logs') || '[]')
    accessLogs.push(record)
    
    // 保留最近1000条记录
    if (accessLogs.length > 1000) {
      accessLogs.splice(0, accessLogs.length - 1000)
    }
    
    localStorage.setItem('access_logs', JSON.stringify(accessLogs))

    // 发送到后台日志（如果有API）
    this.sendToBackend(record)
  }

  private async sendToBackend(record: AccessRecord) {
    try {
      // 模拟发送到后台
      console.log('[Access Log]', {
        timestamp: new Date(record.timestamp).toISOString(),
        session: record.sessionId,
        event: record.event,
        path: record.path,
        userAgent: record.userAgent.substring(0, 100),
        metadata: record.metadata
      })
      
      // 实际实现中可以发送到后台API
      // await fetch('/api/analytics/access', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(record)
      // })
    } catch (error) {
      console.warn('Failed to send access log to backend:', error)
    }
  }

  private updateStats() {
    const stats = this.getCurrentStats()
    stats.totalPageViews++
    this.saveStats(stats)
  }

  private updateAppStats(appId: string, appName: string) {
    const stats = this.getCurrentStats()
    stats.totalAppLaunches++
    
    const existingApp = stats.topApps.find(app => app.appId === appId)
    if (existingApp) {
      existingApp.launches++
    } else {
      stats.topApps.push({ appId, name: appName, launches: 1 })
    }
    
    // 排序并保留前10个
    stats.topApps.sort((a, b) => b.launches - a.launches)
    stats.topApps = stats.topApps.slice(0, 10)
    
    this.saveStats(stats)
  }

  private updateRealTimeUsers() {
    const now = Date.now()
    const activeThreshold = 60000 // 1分钟内有活动就算在线
    
    const realtimeUsers = JSON.parse(localStorage.getItem('realtime_users') || '{}')
    realtimeUsers[this.sessionId] = now
    
    // 清理过期用户
    Object.keys(realtimeUsers).forEach(sessionId => {
      if (now - realtimeUsers[sessionId] > activeThreshold) {
        delete realtimeUsers[sessionId]
      }
    })
    
    localStorage.setItem('realtime_users', JSON.stringify(realtimeUsers))
    
    const stats = this.getCurrentStats()
    stats.realTimeUsers = Object.keys(realtimeUsers).length
    this.saveStats(stats)
  }

  getCurrentStats(): SiteStats {
    const defaultStats: SiteStats = {
      totalPageViews: 0,
      totalSessions: 0,
      totalAppLaunches: 0,
      uniqueVisitors: 0,
      avgSessionDuration: 0,
      topPages: [],
      topApps: [],
      dailyStats: [],
      realTimeUsers: 0,
      lastUpdated: Date.now()
    }

    const stored = localStorage.getItem('site_stats')
    if (!stored) return defaultStats

    try {
      return { ...defaultStats, ...JSON.parse(stored) }
    } catch {
      return defaultStats
    }
  }

  private saveStats(stats: SiteStats) {
    stats.lastUpdated = Date.now()
    localStorage.setItem('site_stats', JSON.stringify(stats))
  }

  getAccessLogs(): AccessRecord[] {
    try {
      return JSON.parse(localStorage.getItem('access_logs') || '[]')
    } catch {
      return []
    }
  }

  exportAccessLogs(): string {
    const logs = this.getAccessLogs()
    const csvHeader = 'timestamp,session,event,path,userAgent,referrer,metadata\n'
    const csvData = logs.map(log => {
      const timestamp = new Date(log.timestamp).toISOString()
      const metadata = JSON.stringify(log.metadata || {}).replace(/"/g, '""')
      return `"${timestamp}","${log.sessionId}","${log.event}","${log.path}","${log.userAgent.replace(/"/g, '""')}","${log.referrer}","${metadata}"`
    }).join('\n')
    
    return csvHeader + csvData
  }

  recordSessionEnd() {
    const duration = Date.now() - this.sessionStartTime
    this.recordAccess({
      timestamp: Date.now(),
      path: this.currentPath,
      userAgent: navigator.userAgent,
      referrer: document.referrer,
      sessionId: this.sessionId,
      event: 'session_end',
      duration,
      metadata: { sessionDuration: duration }
    })

    // 清理心跳
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval)
    }
  }

  destroy() {
    this.recordSessionEnd()
  }
}

// 创建全局实例
export const accessTracker = new AccessTracker()

// 页面卸载时记录会话结束
window.addEventListener('beforeunload', () => {
  accessTracker.destroy()
})

export default AccessTracker
