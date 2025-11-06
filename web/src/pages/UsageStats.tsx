import { useState, useEffect } from 'react'

interface UsageStats {
  [appId: string]: {
    total: number
    personal: number
    lastUsed: number
  }
}

export default function UsageStatsPage() {
  const [stats, setStats] = useState<UsageStats>({})
  const [sortedStats, setSortedStats] = useState<[string, { total: number, personal: number, lastUsed: number }][]>([])

  useEffect(() => {
    const savedStats = localStorage.getItem('app-usage-stats-v1')
    if (savedStats) {
      try {
        setStats(JSON.parse(savedStats))
      } catch (e) {
        console.warn('Failed to parse usage stats', e)
      }
    }
  }, [])

  useEffect(() => {
    const sorted = Object.entries(stats).sort(([, a], [, b]) => b.personal - a.personal)
    setSortedStats(sorted)
  }, [stats])

  const clearStats = () => {
    if (window.confirm('确定要清除所有使用统计数据吗？此操作不可恢复。')) {
      setStats({})
      localStorage.removeItem('app-usage-stats-v1')
    }
  }

  const exportStats = () => {
    const csv = [
      ['应用ID', '总访问量', '个人访问量', '最后使用时间'],
      ...sortedStats.map(([appId, data]) => [
        appId,
        data.total.toString(),
        data.personal.toString(),
        new Date(data.lastUsed).toLocaleString()
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `app-usage-stats-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h1>📊 应用使用统计</h1>
      <p style={{ color: '#444' }}>
        查看各个应用的访问情况，了解最受欢迎的应用
      </p>

      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
        <button onClick={exportStats}>导出数据 (CSV)</button>
        <button onClick={clearStats} style={{ backgroundColor: '#F44336', color: 'white' }}>清除所有数据</button>
      </div>

      {sortedStats.length === 0 ? (
        <p>暂无使用数据。</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #ddd' }}>
              <th style={{ padding: '12px', textAlign: 'left' }}>应用</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>总访问量</th>
              <th style={{ padding: '12px', textAlign: 'right' }}>个人访问量</th>
              <th style={{ padding: '12px', textAlign: 'left' }}>最后使用</th>
            </tr>
          </thead>
          <tbody>
            {sortedStats.map(([appId, data]) => (
              <tr key={appId} style={{ borderBottom: '1px solid #eee' }}>
                <td style={{ padding: '12px' }}>{appId}</td>
                <td style={{ padding: '12px', textAlign: 'right' }}>{data.total}</td>
                <td style={{ padding: '12px', textAlign: 'right' }}>{data.personal}</td>
                <td style={{ padding: '12px' }}>{new Date(data.lastUsed).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
