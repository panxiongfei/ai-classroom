import { useState, useEffect } from 'react'

// 应用状态类型定义
interface AppState {
  // 在这里定义您的应用状态类型
  data: DataItem[]
  loading: boolean
  error: string | null
}

// 数据项类型定义
interface DataItem {
  id: number
  name: string
  // 在这里添加更多数据字段
}

// 本地存储键名
const STORAGE_KEY = 'your-app-name-v1'

export default function AppTemplate() {
  // 状态管理
  const [state, setState] = useState<AppState>({
    data: [],
    loading: false,
    error: null
  })

  // 从本地存储加载数据
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const parsedData = JSON.parse(saved)
        setState(prev => ({ ...prev, data: parsedData }))
      } catch (error) {
        console.error('加载数据失败:', error)
      }
    }
  }, [])

  // 保存数据到本地存储
  useEffect(() => {
    if (state.data.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data))
    }
  }, [state.data])

  // 应用逻辑函数
  const handleAction = () => {
    // 在这里实现您的应用逻辑
    setState(prev => ({ ...prev, loading: true }))
    
    // 模拟异步操作
    setTimeout(() => {
      setState(prev => ({ 
        ...prev, 
        loading: false,
        data: [...prev.data, { id: Date.now(), name: '新项目' }]
      }))
    }, 1000)
  }

  const exportData = () => {
    // 数据导出功能
    const csv = [
      ['ID', '名称', '创建时间'],
      ...state.data.map(item => [
        item.id,
        item.name,
        new Date(item.id).toLocaleString()
      ])
    ].map(row => row.join(',')).join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `应用数据-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const clearData = () => {
    if (confirm('确定要清除所有数据吗？')) {
      setState(prev => ({ ...prev, data: [] }))
      localStorage.removeItem(STORAGE_KEY)
    }
  }

  return (
    <div>
      {/* 应用标题 */}
      <h1>应用模板</h1>
      <p>这是一个应用开发模板，包含常用的功能和最佳实践。</p>
      
      {/* 错误提示 */}
      {state.error && (
        <div style={{
          padding: '12px',
          backgroundColor: '#ffebee',
          color: '#c62828',
          borderRadius: '8px',
          marginBottom: '16px'
        }}>
          {state.error}
        </div>
      )}

      {/* 控制面板 */}
      <div style={{
        display: 'flex',
        gap: '12px',
        marginBottom: '20px',
        flexWrap: 'wrap'
      }}>
        <button
          onClick={handleAction}
          disabled={state.loading}
          style={{
            padding: '12px 20px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: state.loading ? 'not-allowed' : 'pointer',
            opacity: state.loading ? 0.6 : 1
          }}
        >
          {state.loading ? '处理中...' : '执行操作'}
        </button>
        
        <button
          onClick={exportData}
          disabled={state.data.length === 0}
          style={{
            padding: '12px 20px',
            backgroundColor: '#2196F3',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: state.data.length === 0 ? 'not-allowed' : 'pointer',
            opacity: state.data.length === 0 ? 0.6 : 1
          }}
        >
          导出数据
        </button>
        
        <button
          onClick={clearData}
          disabled={state.data.length === 0}
          style={{
            padding: '12px 20px',
            backgroundColor: '#f44336',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: state.data.length === 0 ? 'not-allowed' : 'pointer',
            opacity: state.data.length === 0 ? 0.6 : 1
          }}
        >
          清除数据
        </button>
      </div>

      {/* 数据统计 */}
      <div style={{
        padding: '16px',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        marginBottom: '20px'
      }}>
        <h3>数据统计</h3>
        <p>总项目数：{state.data.length}</p>
        <p>最后更新：{state.data.length > 0 ? new Date(Math.max(...state.data.map(item => item.id))).toLocaleString() : '无'}</p>
      </div>

      {/* 数据列表 */}
      <div>
        <h3>数据列表</h3>
        {state.data.length === 0 ? (
          <div style={{
            textAlign: 'center',
            padding: '40px',
            color: '#444'
          }}>
            <div style={{ fontSize: '2em', marginBottom: '16px' }}>📝</div>
            <p>暂无数据，点击"执行操作"开始使用</p>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gap: '12px'
          }}>
            {state.data.map(item => (
              <div
                key={item.id}
                style={{
                  padding: '16px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  backgroundColor: '#fff'
                }}
              >
                <strong>{item.name}</strong>
                <div style={{ fontSize: '0.9em', color: '#444', marginTop: '8px' }}>
                  ID: {item.id} · 创建时间: {new Date(item.id).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 开发者信息 */}
      <div style={{
        marginTop: '40px',
        padding: '16px',
        backgroundColor: '#e8f5e8',
        borderRadius: '8px',
        fontSize: '0.9em',
        color: '#444'
      }}>
        <h4>开发者提示</h4>
        <ul>
          <li>修改 STORAGE_KEY 为您的应用唯一标识</li>
          <li>在 AppState 中定义您的数据结构</li>
          <li>实现 handleAction 中的核心业务逻辑</li>
          <li>根据需要调整UI样式和布局</li>
          <li>添加必要的错误处理和验证</li>
        </ul>
      </div>
    </div>
  )
}
