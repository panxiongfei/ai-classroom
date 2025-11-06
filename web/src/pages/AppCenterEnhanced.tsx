/* eslint-disable @typescript-eslint/no-unused-vars */
import React, { useEffect, useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

import { APP_REGISTRY, getAppsByCategory, searchApps, APP_CATEGORIES } from '../apps/registry'
import type { AppConfig } from '../types/app'
import AppCard from '../components/AppCard'

type SortByType = 'name' | 'downloads' | 'rating' | 'newest' | 'featured'

export default function AppCenterEnhanced() {
  const navigate = useNavigate()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [sortBy, setSortBy] = useState<SortByType>('featured')
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')
  
  // 模拟访问统计
  const [appStats, setAppStats] = useState<{[key: string]: {visits: number, lastVisit: number}}>(() => {
    const saved = localStorage.getItem('app-center-stats')
    if (saved) {
      try {
        return JSON.parse(saved)
      } catch (e) {
        return {}
      }
    }
    return {}
  })

  useEffect(() => {
    localStorage.setItem('app-center-stats', JSON.stringify(appStats))
  }, [appStats])

  const filteredAndSortedApps = useMemo(() => {
    let filtered: AppConfig[] = APP_REGISTRY

    // 分类筛选
    if (selectedCategory !== 'all') {
      filtered = getAppsByCategory(selectedCategory)
    }

    // 搜索筛选
    if (searchQuery.trim()) {
      filtered = searchApps(searchQuery.trim())
    }

    // 排序
    const sorted = [...filtered]
    switch (sortBy) {
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'downloads':
        // 使用估计时间作为排序依据（时间短的优先）
        sorted.sort((a, b) => a.estimatedTime - b.estimatedTime)
        break
      case 'rating':
        // 使用版本号作为排序依据
        sorted.sort((a, b) => b.version.localeCompare(a.version))
        break
      case 'newest':
        sorted.sort((a, b) => b.version.localeCompare(a.version))
        break
      default:
        // Default sort or featured sort
        break
    }

    return sorted
  }, [searchQuery, selectedCategory, sortBy])

  const handleAppClick = (app: AppConfig) => {
    // 记录访问统计
    setAppStats(prev => ({
      ...prev,
      [app.id]: {
        visits: (prev[app.id]?.visits || 0) + 1,
        lastVisit: Date.now()
      }
    }))
    
    navigate(`/app/${app.id}`)
  }

  const stats = {
    total: APP_REGISTRY.length,
    categories: APP_CATEGORIES.length,
    totalApps: APP_REGISTRY.length,
    averageTime: Math.round(APP_REGISTRY.reduce((sum, app) => sum + app.estimatedTime, 0) / APP_REGISTRY.length)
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
        <div className="stats-grid" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '16px',
          maxWidth: '600px',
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
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#2196F3' }}>{stats.totalApps}</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>总应用数</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#FF9800' }}>{stats.averageTime}分钟</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>平均用时</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5em', fontWeight: 'bold', color: '#9C27B0' }}>{Object.keys(appStats).length}</div>
            <div style={{ fontSize: '0.9em', color: '#444' }}>您的访问</div>
          </div>
        </div>
      </div>

      {/* 搜索和筛选 */}
      <div className="search-controls" style={{ 
        display: 'flex', 
        gap: '16px', 
        marginBottom: '24px',
        flexWrap: 'wrap',
        alignItems: 'center'
      }}>
        <SearchBar onSearch={setSearchQuery} />
        
        <SortOptions sortBy={sortBy} setSortBy={setSortBy} />

        <ViewSwitcher viewMode={viewMode} onViewChange={setViewMode} />
      </div>

      {/* 分类标签 */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {APP_CATEGORIES.map(category => {
            const count = category.id === 'all' ? APP_REGISTRY.length : getAppsByCategory(category.id).length
            return (
              <button
                key={category.id}
                onClick={() => setSelectedCategory(category.id)}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '20px',
                  backgroundColor: selectedCategory === category.id ? category.color : '#f0f0f0',
                  color: selectedCategory === category.id ? 'white' : '#444',
                  cursor: 'pointer',
                  transition: 'all 0.3s ease',
                  fontSize: '0.9em'
                }}
              >
                {category.name} ({count})
              </button>
            )
          })}
        </div>
      </div>

        {/* 应用展示区域 */}
      {filteredAndSortedApps.length > 0 ? (
        <AppList 
          apps={filteredAndSortedApps} 
          viewMode={viewMode} 
          onAppClick={handleAppClick} 
        />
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
    </div>
  )
}

// 搜索栏
const SearchBar = ({ onSearch }: { onSearch: (term: string) => void }) => {
  const [term, setTerm] = useState('')

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(term)
  }

  return (
    <form onSubmit={handleSearch} style={{ flex: 1, display: 'flex' }}>
      <input
        type="text"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder="搜索应用..."
        style={{
          width: '100%',
          padding: '12px 16px',
          border: '1px solid #ddd',
          borderRadius: '8px 0 0 8px',
          fontSize: '16px',
          outline: 'none'
        }}
      />
      <button
        type="submit"
        style={{
          padding: '0 20px',
          border: '1px solid #ddd',
          borderLeft: 'none',
          borderRadius: '0 8px 8px 0',
          backgroundColor: '#f8f9fa',
          cursor: 'pointer'
        }}
      >
        🔍
      </button>
    </form>
  )
}

// 分类筛选
// const CategoryFilter = ({ categories, selected, onSelect }: { categories: AppCategory[], selected: string, onSelect: (id: string) => void }) => {
//   return (
//     <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
//       <button
//         onClick={() => onSelect('all')}
//         style={{
//           padding: '8px 16px',
//           border: '1px solid #ddd',
//           borderRadius: '20px',
//           backgroundColor: selected === 'all' ? '#e0e0e0' : 'white',
//           cursor: 'pointer'
//         }}
//       >
//         🌟 全部
//       </button>
//       {categories.map(category => (
//         <button
//           key={category.id}
//           onClick={() => onSelect(category.id)}
//           style={{
//             padding: '8px 16px',
//             border: '1px solid #ddd',
//             borderRadius: '20px',
//             backgroundColor: selected === category.id ? '#e0e0e0' : 'white',
//             cursor: 'pointer'
//           }}
//         >
//           {category.icon} {category.name}
//         </button>
//       ))}
//     </div>
//   )
// }

// 排序选项
interface SortOptionsProps {
  sortBy: SortByType
  setSortBy: (value: SortByType) => void
}

function SortOptions({ sortBy, setSortBy }: SortOptionsProps) {
  return (
    <select 
      value={sortBy} 
      onChange={(event: React.ChangeEvent<HTMLSelectElement>) => setSortBy(event.target.value as SortByType)}
      style={{
        padding: '10px',
        borderRadius: '8px',
        border: '1px solid #ddd'
      }}
    >
      <option value="featured">综合推荐</option>
      <option value="name">名称排序</option>
      <option value="downloads">热门程度</option>
      <option value="rating">用户评分</option>
      <option value="newest">最新发布</option>
    </select>
  )
}

// 视图切换
const ViewSwitcher = ({ viewMode, onViewChange }: { viewMode: 'grid' | 'list', onViewChange: (mode: 'grid' | 'list') => void }) => {
  return (
    <div style={{ display: 'flex', gap: '8px' }}>
      <button
        onClick={() => onViewChange('grid')}
        style={{
          padding: '8px 12px',
          border: '1px solid #ddd',
          borderRadius: '6px',
          backgroundColor: viewMode === 'grid' ? '#e0e0e0' : 'white',
          cursor: 'pointer'
        }}
      >
        ⊞ 网格
      </button>
      <button
        onClick={() => onViewChange('list')}
        style={{
          padding: '8px 12px',
          border: '1px solid #ddd',
          borderRadius: '6px',
          backgroundColor: viewMode === 'list' ? '#e0e0e0' : 'white',
          cursor: 'pointer'
        }}
      >
        ☰ 列表
      </button>
    </div>
  )
}

// App卡片列表
const AppList = ({ apps, viewMode, onAppClick }: { 
  apps: AppConfig[], 
  viewMode: 'grid' | 'list', 
  onAppClick: (app: AppConfig) => void 
}) => {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: viewMode === 'grid' ? 'repeat(auto-fit, minmax(300px, 1fr))' : '1fr',
        gap: '20px',
        marginTop: '20px'
      }}
    >
      {apps.map(app => (
        <AppCard
          key={app.id}
          app={app}
          onClick={() => onAppClick(app)}
        />
      ))}
    </div>
  )
}
