import { useParams, useNavigate } from 'react-router-dom'
import { getAppById } from '../apps/registry'
import { useEffect, useState } from 'react'

export default function AppRouter() {
  const { appId } = useParams<{ appId: string }>()
  const navigate = useNavigate()
  const [AppComponent, setAppComponent] = useState<React.ComponentType | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!appId) {
      setError('应用ID未提供')
      setLoading(false)
      return
    }

    const appConfig = getAppById(appId)
    if (!appConfig) {
      setError(`未找到应用: ${appId}`)
      setLoading(false)
      return
    }

    // 加载应用组件
    setAppComponent(() => appConfig.component)
    setLoading(false)
  }, [appId])

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '50vh',
        flexDirection: 'column'
      }}>
        <div style={{ fontSize: '2em', marginBottom: '16px' }}>⏳</div>
        <div>正在加载应用...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '50vh',
        flexDirection: 'column'
      }}>
        <div style={{ fontSize: '2em', marginBottom: '16px' }}>❌</div>
        <div style={{ marginBottom: '16px' }}>{error}</div>
        <button
          onClick={() => navigate('/app-center')}
          style={{
            padding: '12px 24px',
            border: 'none',
            borderRadius: '8px',
            backgroundColor: '#4CAF50',
            color: 'white',
            cursor: 'pointer'
          }}
        >
          返回应用中心
        </button>
      </div>
    )
  }

  if (!AppComponent) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '50vh',
        flexDirection: 'column'
      }}>
        <div style={{ fontSize: '2em', marginBottom: '16px' }}>⚠️</div>
        <div>应用组件加载失败</div>
      </div>
    )
  }

  const appConfig = getAppById(appId!)!
  
  return (
    <div style={{ minHeight: '100vh' }}>
      {/* 应用头部 */}
      <div style={{
        backgroundColor: '#f8f9fa',
        padding: '16px 20px',
        borderBottom: '1px solid #e0e0e0'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button
            onClick={() => navigate('/app-center')}
            style={{
              padding: '8px 16px',
              border: '1px solid #ddd',
              borderRadius: '6px',
              backgroundColor: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
          >
            ← 返回
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '1.5em' }}>{appConfig.icon}</span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.3em' }}>{appConfig.name}</h1>
              <p style={{ margin: 0, fontSize: '0.9em', color: '#444' }}>{appConfig.description}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 应用内容 */}
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        <AppComponent />
      </div>
    </div>
  )
}
