import { useState, useEffect } from 'react'
import { accessTracker, type SiteStats } from '../services/analytics/AccessTracker'

interface StatsDisplayProps {
  compact?: boolean
  refreshInterval?: number
}

export default function StatsDisplay({ compact = false, refreshInterval = 30000 }: StatsDisplayProps) {
  const [stats, setStats] = useState<SiteStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const updateStats = () => {
      const currentStats = accessTracker.getCurrentStats()
      setStats(currentStats)
      setLoading(false)
    }

    updateStats()
    const interval = setInterval(updateStats, refreshInterval)

    return () => clearInterval(interval)
  }, [refreshInterval])

  if (loading || !stats) {
    return (
      <div style={{ 
        padding: compact ? '12px' : '20px', 
        textAlign: 'center',
        color: '#666'
      }}>
        📊 加载统计数据...
      </div>
    )
  }

  const formatNumber = (num: number) => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M'
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K'
    return num.toString()
  }

  const formatDuration = (ms: number) => {
    const minutes = Math.floor(ms / 60000)
    const seconds = Math.floor((ms % 60000) / 1000)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  if (compact) {
    return (
      <div style={{
        display: 'flex',
        gap: '16px',
        alignItems: 'center',
        flexWrap: 'wrap',
        fontSize: '0.9em',
        color: '#666'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span>👀</span>
          <span>{formatNumber(stats.totalPageViews)} 浏览</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span>🎯</span>
          <span>{formatNumber(stats.totalAppLaunches)} 应用</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span>🟢</span>
          <span>{stats.realTimeUsers} 在线</span>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      color: 'white',
      padding: '24px',
      borderRadius: '16px',
      marginBottom: '20px'
    }}>
      <h3 style={{ 
        margin: '0 0 20px 0', 
        fontSize: '1.3em',
        display: 'flex',
        alignItems: 'center',
        gap: '8px'
      }}>
        📊 实时统计数据
        <span style={{ 
          fontSize: '0.7em', 
          opacity: 0.8,
          background: 'rgba(255,255,255,0.2)',
          padding: '2px 8px',
          borderRadius: '12px'
        }}>
          {stats.realTimeUsers > 0 && '🟢 LIVE'}
        </span>
      </h3>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: '16px',
        marginBottom: '20px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2em', fontWeight: 'bold' }}>
            {formatNumber(stats.totalPageViews)}
          </div>
          <div style={{ fontSize: '0.9em', opacity: 0.9 }}>总页面访问</div>
        </div>
        
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2em', fontWeight: 'bold' }}>
            {formatNumber(stats.totalAppLaunches)}
          </div>
          <div style={{ fontSize: '0.9em', opacity: 0.9 }}>应用启动次数</div>
        </div>
        
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2em', fontWeight: 'bold' }}>
            {stats.realTimeUsers}
          </div>
          <div style={{ fontSize: '0.9em', opacity: 0.9 }}>当前在线用户</div>
        </div>
        
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '2em', fontWeight: 'bold' }}>
            {formatNumber(stats.totalSessions)}
          </div>
          <div style={{ fontSize: '0.9em', opacity: 0.9 }}>总会话数</div>
        </div>
      </div>

      {stats.topApps.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ margin: '0 0 12px 0', fontSize: '1.1em' }}>🔥 热门应用</h4>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '8px'
          }}>
            {stats.topApps.slice(0, 6).map((app, index) => (
              <div key={app.appId} style={{
                background: 'rgba(255,255,255,0.1)',
                padding: '8px 12px',
                borderRadius: '8px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '0.9em'
              }}>
                <span>#{index + 1} {app.name}</span>
                <span style={{ fontWeight: 'bold' }}>{app.launches}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.8em',
        opacity: 0.8
      }}>
        <span>最后更新: {new Date(stats.lastUpdated).toLocaleTimeString()}</span>
        <span>系统正常运行 ✅</span>
      </div>
    </div>
  )
}

// 紧凑版本的导出
export function CompactStatsDisplay() {
  return <StatsDisplay compact={true} refreshInterval={15000} />
}
