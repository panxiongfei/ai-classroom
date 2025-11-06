import React, { useState, useEffect, useMemo } from 'react'
import { logger, LogLevel, LogCategory, type LogLevelType, type LogCategoryType, type LogEntry } from '../services/logger/Logger'
import { accessLogger } from '../services/logger/AccessLogger'
import { accessTracker } from '../services/analytics/AccessTracker'
import './LogViewer.css'

const LogViewer: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [filter, setFilter] = useState({
    level: LogLevel.DEBUG as LogLevelType,
    category: '' as LogCategoryType | '',
    app: '',
    search: ''
  })
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [showStats, setShowStats] = useState(false)
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null)
  const [viewMode, setViewMode] = useState<'system' | 'access' | 'stats'>('system')
  const [accessLogs, setAccessLogs] = useState<any[]>([])
  const [siteStats, setSiteStats] = useState<any>(null)

  // 实时日志更新
  useEffect(() => {
    const updateLogs = () => {
      setLogs(logger.getLogs())
      setAccessLogs(accessTracker.getAccessLogs())
      setSiteStats(accessTracker.getCurrentStats())
    }

    updateLogs()
    const unsubscribe = logger.addListener(updateLogs)

    return unsubscribe
  }, [])

  // 自动刷新
  useEffect(() => {
    if (!autoRefresh) return

    const interval = setInterval(() => {
      setLogs(logger.getLogs())
      setAccessLogs(accessTracker.getAccessLogs())
      setSiteStats(accessTracker.getCurrentStats())
    }, 1000)

    return () => clearInterval(interval)
  }, [autoRefresh])

  // 过滤日志
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      if (log.level < filter.level) return false
      if (filter.category && log.category !== filter.category) return false
      if (filter.app && log.app !== filter.app) return false
      if (filter.search && !log.message.toLowerCase().includes(filter.search.toLowerCase())) return false
      return true
    })
  }, [logs, filter])

  const getLevelColor = (level: LogLevelType): string => {
    switch (level) {
      case LogLevel.ERROR: return '#dc3545'
      case LogLevel.WARN: return '#ffc107'
      case LogLevel.INFO: return '#17a2b8'
      case LogLevel.DEBUG: return '#6c757d'
      default: return '#000'
    }
  }

  const getCategoryColor = (category: LogCategoryType): string => {
    const colors: Record<string, string> = {
      [LogCategory.APP]: '#28a745',
      [LogCategory.NETWORK]: '#007bff',
      [LogCategory.ERROR]: '#dc3545',
      [LogCategory.USER]: '#fd7e14',
      [LogCategory.LLM]: '#6f42c1',
      [LogCategory.PERFORMANCE]: '#ffc107',
      [LogCategory.STORAGE]: '#17a2b8',
      [LogCategory.UI]: '#e83e8c'
    }
    return colors[category] || '#000'
  }

  const getLevelName = (level: LogLevelType): string => {
    return Object.keys(LogLevel).find(key => LogLevel[key as keyof typeof LogLevel] === level) || 'UNKNOWN'
  }

  const exportLogs = () => {
    try {
      const logData = JSON.stringify(logs, null, 2)
      const blob = new Blob([logData], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      
      const a = document.createElement('a')
      a.href = url
      a.download = `logs_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      
      logger.info(LogCategory.APP, 'logviewer', `Exported ${logs.length} logs`)
    } catch (error) {
      logger.error(LogCategory.ERROR, 'logviewer', 'Failed to export logs', { error })
    }
  }

  const clearLogs = () => {
    if (window.confirm('确定要清空所有日志吗？')) {
      logger.clearLogs()
      setLogs([])
    }
  }

  return (
    <div className="log-viewer">
      <div className="log-header">
        <h2>🔍 {viewMode === 'system' ? '系统日志监控' : viewMode === 'access' ? '访问日志' : '统计数据'}</h2>
        <div className="log-controls">
          <select 
            value={viewMode} 
            onChange={(e) => setViewMode(e.target.value as 'system' | 'access' | 'stats')}
            style={{ marginRight: '12px' }}
          >
            <option value="system">系统日志</option>
            <option value="access">访问日志</option>
            <option value="stats">统计数据</option>
          </select>
          <label>
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            自动刷新
          </label>
          <label>
            <input
              type="checkbox"
              checked={showStats}
              onChange={(e) => setShowStats(e.target.checked)}
            />
            显示统计
          </label>
          <button onClick={exportLogs}>导出日志</button>
          <button onClick={clearLogs} className="danger">清空日志</button>
        </div>
      </div>

      {viewMode === 'system' && (
        <>
          <div className="log-filters">
            <div className="filter-group">
              <label>级别:</label>
              <select 
                value={filter.level} 
                onChange={(e) => setFilter(prev => ({ ...prev, level: Number(e.target.value) as LogLevelType }))}
              >
                <option value={LogLevel.DEBUG}>调试</option>
                <option value={LogLevel.INFO}>信息</option>
                <option value={LogLevel.WARN}>警告</option>
                <option value={LogLevel.ERROR}>错误</option>
              </select>
            </div>
            
            <div className="filter-group">
              <label>分类:</label>
              <select 
                value={filter.category} 
                onChange={(e) => setFilter(prev => ({ ...prev, category: e.target.value as LogCategoryType | '' }))}
              >
                <option value="">全部</option>
                <option value={LogCategory.APP}>应用</option>
                <option value={LogCategory.NETWORK}>网络</option>
                <option value={LogCategory.PERFORMANCE}>性能</option>
                <option value={LogCategory.USER}>用户</option>
                <option value={LogCategory.ERROR}>错误</option>
              </select>
            </div>
            
            <input
              type="text"
              placeholder="搜索日志内容..."
              value={filter.search}
              onChange={(e) => setFilter(prev => ({ ...prev, search: e.target.value }))}
            />
          </div>

          <div className="log-content">
            <div className="log-list">
              <div className="log-list-header">
                <span>时间</span>
                <span>级别</span>
                <span>分类</span>
                <span>应用</span>
                <span>消息</span>
              </div>
              <div className="log-items">
                {filteredLogs.map((log, index) => (
                  <div
                    key={index}
                    className={`log-item ${selectedLog === log ? 'selected' : ''}`}
                    onClick={() => setSelectedLog(log)}
                  >
                    <span className="log-time">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    <span 
                      className="log-level"
                      style={{ color: getLevelColor(log.level) }}
                    >
                      {getLevelName(log.level)}
                    </span>
                    <span 
                      className="log-category"
                      style={{ color: getCategoryColor(log.category) }}
                    >
                      {log.category}
                    </span>
                    <span className="log-app">{log.app}</span>
                    <span className="log-message">{log.message}</span>
                  </div>
                ))}
              </div>
            </div>

            {selectedLog && (
              <div className="log-detail">
                <div className="log-detail-header">
                  <h3>日志详情</h3>
                  <button onClick={() => setSelectedLog(null)}>×</button>
                </div>
                <div className="log-detail-content">
                  <div className="detail-row">
                    <label>时间:</label>
                    <span>{new Date(selectedLog.timestamp).toLocaleString('zh-CN')}</span>
                  </div>
                  <div className="detail-row">
                    <label>级别:</label>
                    <span style={{ color: getLevelColor(selectedLog.level) }}>
                      {getLevelName(selectedLog.level)}
                    </span>
                  </div>
                  <div className="detail-row">
                    <label>分类:</label>
                    <span style={{ color: getCategoryColor(selectedLog.category) }}>
                      {selectedLog.category}
                    </span>
                  </div>
                  <div className="detail-row">
                    <label>应用:</label>
                    <span>{selectedLog.app}</span>
                  </div>
                  <div className="detail-row">
                    <label>会话ID:</label>
                    <span>{selectedLog.sessionId}</span>
                  </div>
                  <div className="detail-row">
                    <label>消息:</label>
                    <span>{selectedLog.message}</span>
                  </div>
                  {selectedLog.data && (
                    <div className="detail-row">
                      <label>数据:</label>
                      <pre>{JSON.stringify(selectedLog.data, null, 2)}</pre>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {viewMode === 'access' && (
        <div className="access-logs">
          <h3>访问日志 (Access.log 格式)</h3>
          <div style={{ marginBottom: '16px' }}>
            <button onClick={() => {
              const log = accessLogger.getAccessLog()
              const blob = new Blob([log], { type: 'text/plain' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = `access_${new Date().getTime()}.log`
              a.click()
              URL.revokeObjectURL(url)
            }}>
              📥 下载 access.log
            </button>
          </div>
          <pre style={{
            background: '#f8f9fa',
            padding: '16px',
            borderRadius: '8px',
            overflow: 'auto',
            maxHeight: '500px',
            fontSize: '12px',
            fontFamily: 'Consolas, Monaco, monospace'
          }}>
            {accessLogger.getAccessLog() || '暂无访问日志记录'}
          </pre>
          
          <h3 style={{ marginTop: '24px' }}>访问记录详情</h3>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ background: '#f8f9fa' }}>
                  <th style={{ border: '1px solid #ddd', padding: '8px' }}>时间</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px' }}>事件</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px' }}>路径</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px' }}>会话ID</th>
                  <th style={{ border: '1px solid #ddd', padding: '8px' }}>用户代理</th>
                </tr>
              </thead>
              <tbody>
                {accessLogs.slice(-50).reverse().map((log, index) => (
                  <tr key={index}>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>
                      <span style={{
                        background: log.event === 'page_view' ? '#e3f2fd' : 
                                  log.event === 'app_launch' ? '#f3e5f5' : '#e8f5e8',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '12px'
                      }}>
                        {log.event}
                      </span>
                    </td>
                    <td style={{ border: '1px solid #ddd', padding: '8px' }}>{log.path}</td>
                    <td style={{ border: '1px solid #ddd', padding: '8px', fontSize: '12px' }}>
                      {log.sessionId.substring(0, 16)}...
                    </td>
                    <td style={{ border: '1px solid #ddd', padding: '8px', fontSize: '12px' }}>
                      {log.userAgent.substring(0, 50)}...
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'stats' && siteStats && (
        <div className="stats-view">
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '16px',
            marginBottom: '24px'
          }}>
            <div style={{ background: '#f8f9fa', padding: '16px', borderRadius: '8px' }}>
              <h4>📊 总体统计</h4>
              <p>总页面访问: <strong>{siteStats.totalPageViews}</strong></p>
              <p>应用启动: <strong>{siteStats.totalAppLaunches}</strong></p>
              <p>在线用户: <strong>{siteStats.realTimeUsers}</strong></p>
              <p>总会话: <strong>{siteStats.totalSessions}</strong></p>
            </div>
            
            <div style={{ background: '#f8f9fa', padding: '16px', borderRadius: '8px' }}>
              <h4>🔥 热门应用</h4>
              {siteStats.topApps.slice(0, 5).map((app: any, index: number) => (
                <p key={app.appId}>
                  {index + 1}. {app.name}: <strong>{app.launches}</strong>
                </p>
              ))}
            </div>
          </div>
          
          <div style={{ background: '#f8f9fa', padding: '16px', borderRadius: '8px' }}>
            <h4>📈 实时数据</h4>
            <p>最后更新: {new Date(siteStats.lastUpdated).toLocaleString()}</p>
            <div style={{ marginTop: '16px' }}>
              <button onClick={() => {
                const exportData = {
                  siteStats,
                  accessLogs: accessLogs.slice(-100),
                  exportTime: new Date().toISOString()
                }
                const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = `site_analytics_${new Date().getTime()}.json`
                a.click()
                URL.revokeObjectURL(url)
              }}>
                📥 导出分析数据
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="log-footer">
        <span>显示 {filteredLogs.length} / {logs.length} 条日志</span>
        <span>会话ID: {logs[0]?.sessionId || 'N/A'}</span>
      </div>
    </div>
  )
}

export default LogViewer