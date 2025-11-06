import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { APP_REGISTRY, APP_CATEGORIES, searchApps, getAppsByCategory } from '../apps/registry'
import type { AppConfig } from '../types/app'
import AppCard from '../components/AppCard'

export default function AppCenter() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')

  const filteredApps = useMemo(() => {
    let apps = APP_REGISTRY
    
    // 按分类筛选
    if (selectedCategory !== 'all') {
      apps = getAppsByCategory(selectedCategory)
    }
    
    // 按搜索关键词筛选
    if (searchQuery.trim()) {
      apps = searchApps(searchQuery)
    }
    
    return apps
  }, [searchQuery, selectedCategory])

  const handleAppClick = (app: AppConfig) => {
    navigate(`/app/${app.id}`)
  }

  const stats = {
    total: APP_REGISTRY.length,
    categories: APP_CATEGORIES.length,
    avgTime: Math.round(APP_REGISTRY.reduce((sum, app) => sum + (app.estimatedTime || 5), 0) / APP_REGISTRY.length),
    visits: 0 // 访问次数，目前为静态值
  }

  return (
    <div style={{ padding: '20px', maxWidth: '1200px', margin: '0 auto' }}>
      {/* 页面标题 */}
      <div style={{ textAlign: 'center', marginBottom: '40px' }}>
        <h1 style={{ fontSize: '2.5em', color: '#333', margin: '0 0 16px 0' }}>
          🚀 AI课堂应用中心
        </h1>
        <p style={{ fontSize: '1.1em', color: '#444', margin: '0 0 24px 0' }}>
          探索丰富的教育应用，让学习更有趣、更高效
        </p>
        
        {/* 统计信息 */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '16px',
          maxWidth: '500px',
          margin: '0 auto',
          padding: '20px',
          backgroundColor: '#f8f9fa',
          borderRadius: '12px'
        }}>
          <div>
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#4CAF50' }}>{stats.total}</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>总应用数</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#2196F3' }}>{stats.categories}</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>应用分类</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#FF9800' }}>{stats.avgTime}分钟</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>平均用时</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#9C27B0' }}>{stats.visits}</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>您的访问</div>
          </div>
        </div>
      </div>

      {/* 搜索和筛选 */}
      <div style={{ 
        display: 'flex', 
        gap: '16px', 
        marginBottom: '32px',
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="🔍 搜索应用..."
          style={{
            flex: 1,
            minWidth: '200px',
            padding: '12px 16px',
            border: '2px solid #e0e0e0',
            borderRadius: '8px',
            fontSize: '1em',
            outline: 'none',
            transition: 'border-color 0.3s ease'
          }}
          onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
          onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
        />
        
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          style={{
            padding: '12px 16px',
            border: '2px solid #e0e0e0',
            borderRadius: '8px',
            fontSize: '1em',
            backgroundColor: '#fff',
            outline: 'none'
          }}
        >
          <option value="all">全部分类</option>
          {APP_CATEGORIES.map(category => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {/* 分类标签 */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            onClick={() => setSelectedCategory('all')}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '20px',
              backgroundColor: selectedCategory === 'all' ? '#4CAF50' : '#f0f0f0',
              color: selectedCategory === 'all' ? 'white' : '#666',
              cursor: 'pointer',
              transition: 'all 0.3s ease'
            }}
          >
            全部 ({APP_REGISTRY.length})
          </button>
          {APP_CATEGORIES.map(category => {
            const count = getAppsByCategory(category.id).length
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '20px',
                  backgroundColor: selectedCategory === category.id ? category.color : '#f0f0f0',
                  color: selectedCategory === category.id ? 'white' : '#666',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease'
                }}
              >
                {category.name} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {/* 应用网格 */}
      {filteredApps.length > 0 ? (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '24px',
          alignItems: 'start'
        }}>
          {filteredApps.map(app => (
            <AppCard
              key={app.id}
              app={app}
              onClick={() => handleAppClick(app)}
            />
          ))}
        </div>
      ) : (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          color: '#444'
        }}>
          <div style={{ fontSize: '3em', marginBottom: '16px' }}>🔍</div>
          <h3>没有找到匹配的应用</h3>
          <p>尝试调整搜索关键词或选择其他分类</p>
          <button
            onClick={() => {
              setSearchQuery('')
              setSelectedCategory('all')
            }}
            style={{
              marginTop: '16px',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#4CAF50',
              color: 'white',
              cursor: 'pointer'
            }}
          >
            查看全部应用
          </button>
        </div>
      )}

      {/* 开发者信息 */}
      <div style={{
        marginTop: '60px',
        padding: '20px',
        backgroundColor: '#f8f9fa',
        borderRadius: '12px',
        textAlign: 'center'
      }}>
        <h3 style={{ color: '#333', marginBottom: '12px' }}>💡 想要添加新应用？</h3>
        <p style={{ color: '#444', marginBottom: '16px' }}>
          这个应用中心采用模块化架构，您可以轻松添加新的教育应用
        </p>
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={() => navigate('/app-template')}
            style={{
              padding: '8px 16px',
              border: '1px solid #4CAF50',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: '#4CAF50',
              cursor: 'pointer'
            }}
          >
            查看开发模板
          </button>
          <button
            onClick={() => navigate('/development-guide')}
            style={{
              padding: '8px 16px',
              border: '1px solid #2196F3',
              borderRadius: '8px',
              backgroundColor: 'transparent',
              color: '#2196F3',
              cursor: 'pointer'
            }}
          >
            开发指南
          </button>
        </div>
      </div>
    </div>
  )
}
