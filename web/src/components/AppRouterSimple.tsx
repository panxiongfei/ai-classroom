import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'

// 直接导入组件
import VoteApp from '../apps/voting/VoteApp'
import PlanChecklist from '../apps/planning/PlanChecklist'
import PlanAssistant from '../apps/planning/PlanAssistant'

export default function AppRouterSimple() {
  const { appId } = useParams<{ appId: string }>()
  const navigate = useNavigate()
  const [AppComponent, setAppComponent] = useState<React.ComponentType | null>(null)
  const [appName, setAppName] = useState<string>('')

  useEffect(() => {
    if (!appId) {
      navigate('/app-center')
      return
    }

    // 简单的应用映射
    switch (appId) {
      case 'vote-system':
        setAppComponent(() => VoteApp)
        setAppName('🗳️ 班级投票系统')
        break
      case 'plan-checklist':
        setAppComponent(() => PlanChecklist)
        setAppName('✅ 学习计划清单')
        break
      case 'plan-assistant':
        setAppComponent(() => PlanAssistant)
        setAppName('📚 学习计划助手')
        break
      default:
        navigate('/app-center')
        return
    }
  }, [appId, navigate])

  if (!AppComponent) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '50vh'
      }}>
        <div>加载中...</div>
      </div>
    )
  }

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
              cursor: 'pointer'
            }}
          >
            ← 返回应用中心
          </button>
          <h1 style={{ margin: 0, fontSize: '1.3em' }}>{appName}</h1>
        </div>
      </div>

      {/* 应用内容 */}
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        <AppComponent />
      </div>
    </div>
  )
}
