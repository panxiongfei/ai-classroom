import { useParams, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { accessTracker } from '../services/analytics/AccessTracker'
import { accessLogger } from '../services/logger/AccessLogger'

// 直接导入组件
import VoteApp from '../apps/voting/VoteApp'
import PlanChecklist from '../apps/planning/PlanChecklist'
import PlanAssistant from '../apps/planning/PlanAssistant'
import AIDebateApp from '../apps/ai-debate/AIDebateApp'
import DebateArenaApp from '../apps/ai-debate/DebateArenaApp'
import AIGroupChatApp from '../apps/ai-group-chat/AIGroupChatApp'
import AICodingApp from '../apps/ai-coding/AICodingApp'
import PromptTesterApp from '../apps/prompt-tester/PromptTesterApp'
import MathSprintApp from '../apps/math-sprint/MathSprintApp'
import ProjectileLabApp from '../apps/projectile-lab/ProjectileLabApp'
import EcoSimApp from '../apps/ecosim/EcoSimApp'
import ProbabilityLabApp from '../apps/probability-lab/ProbabilityLabApp'
import PathfindingApp from '../apps/pathfinding/PathfindingApp'
import QuestionCoachApp from '../apps/question-coach/QuestionCoachApp'
import LLMTestApp from '../apps/llm-test/LLMTestApp'
import VocabGameApp from '../apps/vocab-game/VocabGameApp'

// 模拟计算器应用
function CalculatorApp() {
  const [display, setDisplay] = useState('0')
  const [operation, setOperation] = useState<string | null>(null)
  const [previousValue, setPreviousValue] = useState<number | null>(null)
  const [waitingForNew, setWaitingForNew] = useState(false)

  const inputNumber = (num: string) => {
    if (waitingForNew) {
      setDisplay(num)
      setWaitingForNew(false)
    } else {
      setDisplay(display === '0' ? num : display + num)
    }
  }

  const inputOperation = (nextOperation: string) => {
    const inputValue = parseFloat(display)

    if (previousValue === null) {
      setPreviousValue(inputValue)
    } else if (operation) {
      const currentValue = previousValue || 0
      const newValue = calculate(currentValue, inputValue, operation)

      setDisplay(String(newValue))
      setPreviousValue(newValue)
    }

    setWaitingForNew(true)
    setOperation(nextOperation)
  }

  const calculate = (firstValue: number, secondValue: number, operation: string) => {
    switch (operation) {
      case '+': return firstValue + secondValue
      case '-': return firstValue - secondValue
      case '×': return firstValue * secondValue
      case '÷': return firstValue / secondValue
      case '=': return secondValue
      default: return secondValue
    }
  }

  const clear = () => {
    setDisplay('0')
    setOperation(null)
    setPreviousValue(null)
    setWaitingForNew(false)
  }

  return (
    <div style={{ maxWidth: '300px', margin: '0 auto' }}>
      <h2>🧮 科学计算器</h2>
      <div style={{
        backgroundColor: '#f8f9fa',
        padding: '20px',
        borderRadius: '12px',
        boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          backgroundColor: '#333',
          color: 'white',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: '16px',
          textAlign: 'right',
          fontSize: '2em',
          fontFamily: 'monospace',
          minHeight: '60px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end'
        }}>
          {display}
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
          <button onClick={clear} style={buttonStyle('#dc3545')}>C</button>
          <button onClick={() => inputOperation('÷')} style={buttonStyle('#6c757d')}>÷</button>
          <button onClick={() => inputOperation('×')} style={buttonStyle('#6c757d')}>×</button>
          <button onClick={() => inputOperation('-')} style={buttonStyle('#6c757d')}>-</button>
          
          <button onClick={() => inputNumber('7')} style={buttonStyle('#495057')}>7</button>
          <button onClick={() => inputNumber('8')} style={buttonStyle('#495057')}>8</button>
          <button onClick={() => inputNumber('9')} style={buttonStyle('#495057')}>9</button>
          <button onClick={() => inputOperation('+')} style={{ ...buttonStyle('#6c757d'), gridRow: 'span 2' }}>+</button>
          
          <button onClick={() => inputNumber('4')} style={buttonStyle('#495057')}>4</button>
          <button onClick={() => inputNumber('5')} style={buttonStyle('#495057')}>5</button>
          <button onClick={() => inputNumber('6')} style={buttonStyle('#495057')}>6</button>
          
          <button onClick={() => inputNumber('1')} style={buttonStyle('#495057')}>1</button>
          <button onClick={() => inputNumber('2')} style={buttonStyle('#495057')}>2</button>
          <button onClick={() => inputNumber('3')} style={buttonStyle('#495057')}>3</button>
          <button onClick={() => inputOperation('=')} style={{ ...buttonStyle('#007bff'), gridRow: 'span 2' }}>=</button>
          
          <button onClick={() => inputNumber('0')} style={{ ...buttonStyle('#495057'), gridColumn: 'span 2' }}>0</button>
          <button onClick={() => inputNumber('.')} style={buttonStyle('#495057')}>.</button>
        </div>
        
        <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#e9ecef', borderRadius: '6px', fontSize: '0.9em' }}>
          <strong>功能说明：</strong>
          <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
            <li>支持四则运算</li>
            <li>点击 C 清除所有</li>
            <li>支持连续计算</li>
          </ul>
        </div>
      </div>
    </div>
  )
}

const buttonStyle = (color: string) => ({
  padding: '16px',
  border: 'none',
  borderRadius: '8px',
  backgroundColor: color,
  color: 'white',
  fontSize: '1.2em',
  fontWeight: 'bold',
  cursor: 'pointer',
  transition: 'all 0.2s ease'
})

interface AppInfo {
  name: string
  description: string
  icon: string
  component: React.ComponentType
}

const appRegistry: Record<string, AppInfo> = {
  'vote-system': {
    name: '班级投票系统',
    description: '支持多种投票模式的实时投票系统',
    icon: '🗳️',
    component: VoteApp
  },
  'plan-checklist': {
    name: '学习计划清单',
    description: '功能强大的任务管理工具',
    icon: '✅',
    component: PlanChecklist
  },
  'plan-assistant': {
    name: '学习计划助手',
    description: '智能生成30天个性化学习计划',
    icon: '📚',
    component: PlanAssistant
  },
  'calculator': {
    name: '科学计算器',
    description: '支持基础运算的多功能计算器',
    icon: '🧮',
    component: CalculatorApp
  },
  'ai-debate': {
    name: 'AI智能辩论',
    description: '设置两个AI模型进行智能辩论',
    icon: '🎭',
    component: AIDebateApp
  },
  'ai-group-chat': {
    name: 'AI群聊模拟器',
    description: '体验8个不同AI角色的微信群聊互动，包含科技极客、美食家、健身达人等丰富角色，支持多种真实场景模拟',
    icon: '🫂',
    component: AIGroupChatApp
  },
  'ai-coding': {
    name: 'AI编程助手',
    description: '让AI帮你编写、解释、优化和调试代码',
    icon: '💻',
    component: AICodingApp
  },
  'prompt-tester': {
    name: '提示词测试实验室',
    description: '测试和优化AI提示词，在多个模型间进行对比',
    icon: '🧪',
    component: PromptTesterApp
  },
  'math-sprint': {
    name: '数学冲刺',
    description: '数学速算挑战游戏',
    icon: '⚡',
    component: MathSprintApp
  },
  'projectile-lab': {
    name: '抛射运动实验室',
    description: '可视化抛射运动轨迹',
    icon: '🚀',
    component: ProjectileLabApp
  },
  'ecosim': {
    name: '生态演化模拟',
    description: '可视化生物进化、食物链关系',
    icon: '🌿',
    component: EcoSimApp
  },
  'probability-lab': {
    name: '概率直觉机',
    description: '重复试验感受频率→概率的收敛，支持偏置设置与可视化',
    icon: '🎲',
    component: ProbabilityLabApp
  },
  'pathfinding': {
    name: '路径寻找算法',
    description: '可视化BFS等路径搜索算法的执行过程',
    icon: '🗺️',
    component: PathfindingApp
  },
  'question-coach': {
    name: '提问教练',
    description: '帮助学生改善提问技巧，学会问出好问题',
    icon: '🤔',
    component: QuestionCoachApp
  },
  'debate-arena': {
    name: '辩论竞技场',
    description: '经典辩论赛制，培养逻辑思辨能力',
    icon: '⚔️',
    component: DebateArenaApp
  },
  'llm-test': {
    name: 'LLM配置测试',
    description: '配置和测试大语言模型API连接',
    icon: '🔧',
    component: LLMTestApp
  },
  'vocab-game': {
    name: '背单词挑战',
    description: '60秒内答对尽可能多的单词，挑战你的词汇量！支持英↔中切换。',
    icon: '🧠',
    component: VocabGameApp
  }
}

export default function AppRouterEnhanced() {
  const { appId } = useParams<{ appId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [AppComponent, setAppComponent] = useState<React.ComponentType | null>(null)
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)

  useEffect(() => {
    const loadApp = async () => {
      setLoading(true)
      setError(null)

      // 模拟加载延迟
      await new Promise(resolve => setTimeout(resolve, 500))

      if (!appId) {
        setError('应用ID未提供')
        setLoading(false)
        return
      }

      const app = appRegistry[appId]
      if (!app) {
        setError(`未找到应用: ${appId}`)
        setLoading(false)
        return
      }

      setAppInfo(app)
      setAppComponent(() => app.component)
      setLoading(false)

      // 记录应用访问到新的统计系统
      accessTracker.recordAppLaunch(appId, app.name, {
        description: app.description,
        loadTime: Date.now() - Date.now() // 加载时间
      })

      // 记录到访问日志
      accessLogger.logInfo('APP_LAUNCH', `Application launched: ${app.name}`, {
        appId,
        appName: app.name,
        description: app.description
      })

      // 记录应用访问（保持向后兼容）
      const stats = JSON.parse(localStorage.getItem('app-usage-stats') || '{}')
      stats[appId] = {
        visits: (stats[appId]?.visits || 0) + 1,
        lastVisit: Date.now(),
        name: app.name
      }
      localStorage.setItem('app-usage-stats', JSON.stringify(stats))
    }

    loadApp()
  }, [appId])

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '60vh',
        flexDirection: 'column'
      }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '4px solid #f3f3f3',
          borderTop: '4px solid #4CAF50',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          marginBottom: '20px'
        }}></div>
        <div style={{ fontSize: '1.1em', color: '#444' }}>正在加载应用...</div>
        <style>
          {`
            @keyframes spin {
              0% { transform: rotate(0deg); }
              100% { transform: rotate(360deg); }
            }
          `}
        </style>
      </div>
    )
  }

  if (error) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '60vh',
        flexDirection: 'column'
      }}>
        <div style={{ 
          fontSize: '4em', 
          marginBottom: '20px',
          color: '#dc3545'
        }}>❌</div>
        <h2 style={{ color: '#dc3545', marginBottom: '10px' }}>应用加载失败</h2>
        <p style={{ color: '#444', marginBottom: '20px', textAlign: 'center' }}>{error}</p>
        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={() => navigate('/app-center')}
            style={{
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#4CAF50',
              color: 'white',
              cursor: 'pointer',
              fontSize: '1em'
            }}
          >
            返回应用中心
          </button>
          <button
            onClick={() => window.location.reload()}
            style={{
              padding: '12px 24px',
              border: '1px solid #4CAF50',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: '#4CAF50',
              cursor: 'pointer',
              fontSize: '1em'
            }}
          >
            重新加载
          </button>
        </div>
      </div>
    )
  }

  if (!AppComponent || !appInfo) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '60vh',
        flexDirection: 'column'
      }}>
        <div style={{ fontSize: '2em', marginBottom: '16px' }}>⚠️</div>
        <div>应用组件加载失败</div>
      </div>
    )
  }
  
  return (
    <div style={{ minHeight: '100vh' }}>
      {/* 应用头部 */}
      <div style={{
        backgroundColor: '#f8f9fa',
        padding: '16px 20px',
        borderBottom: '1px solid #e0e0e0',
        boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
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
              gap: '8px',
              transition: 'all 0.2s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f8f9fa'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'white'
            }}
          >
            ← 返回应用中心
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '1.8em' }}>{appInfo.icon}</span>
            <div>
              <h1 style={{ margin: 0, fontSize: '1.4em', color: '#333' }}>{appInfo.name}</h1>
              <p style={{ margin: 0, fontSize: '0.9em', color: '#444' }}>{appInfo.description}</p>
            </div>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: '0.8em', color: '#888' }}>
            <div>当前时间：{new Date().toLocaleTimeString()}</div>
          </div>
        </div>
      </div>

      {/* 应用内容 */}
      <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
        <AppComponent />
      </div>

      {/* 应用底部信息 */}
      <div style={{
        marginTop: '40px',
        padding: '20px',
        backgroundColor: '#f8f9fa',
        borderTop: '1px solid #e0e0e0'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto', textAlign: 'center', color: '#444' }}>
          <p>
            应用运行正常 · 
            <span style={{ color: '#4CAF50' }}>本地存储已启用</span> · 
            数据将自动保存
          </p>
          <p style={{ fontSize: '0.8em' }}>
            遇到问题？请返回应用中心或刷新页面
          </p>
        </div>
      </div>
    </div>
  )
}
