import { useEffect, useMemo, useState } from 'react'

type Priority = 'low' | 'medium' | 'high'
type Category = 'math' | 'chinese' | 'english' | 'physics' | 'chemistry' | 'biology' | 'history' | 'geography' | 'politics' | 'other'

type Task = { 
  id: string
  text: string
  done: boolean
  priority: Priority
  category: Category
  createdAt: number
  completedAt?: number
  estimatedMinutes?: number
}

const STORAGE_KEY = 'plan-checklist-v2'

const categoryNames: Record<Category, string> = {
  math: '数学', chinese: '语文', english: '英语', physics: '物理',
  chemistry: '化学', biology: '生物', history: '历史', 
  geography: '地理', politics: '政治', other: '其他'
}

const priorityNames: Record<Priority, string> = {
  low: '低', medium: '中', high: '高'
}

const priorityColors: Record<Priority, string> = {
  low: '#4CAF50', medium: '#FF9800', high: '#F44336'
}

type SortByType = 'created' | 'priority' | 'category'

export default function PlanChecklist() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [input, setInput] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<Category>('math')
  const [selectedPriority, setSelectedPriority] = useState<Priority>('medium')
  const [estimatedMinutes, setEstimatedMinutes] = useState<number>(30)
  const [filterCategory, setFilterCategory] = useState<Category | 'all'>('all')
  const [sortBy, setSortBy] = useState<SortByType>('created')

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const data = JSON.parse(saved)
        setTasks(Array.isArray(data) ? data : data.tasks || [])
      } catch (e) {
        console.warn('Failed to parse tasks from localStorage', e)
      }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ tasks, lastSaved: Date.now() }))
  }, [tasks])

  const filteredTasks = useMemo(() => {
    const filtered = filterCategory === 'all' ? tasks.slice() : tasks.filter(t => t.category === filterCategory)
    
    switch (sortBy) {
      case 'priority': {
        const priorityOrder = { high: 3, medium: 2, low: 1 }
        filtered.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority])
        break
      }
      case 'category': {
        filtered.sort((a, b) => a.category.localeCompare(b.category))
        break
      }
      case 'created':
      default: {
        filtered.sort((a, b) => b.createdAt - a.createdAt)
        break
      }
    }
    
    return filtered
  }, [tasks, filterCategory, sortBy])

  const stats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter(t => t.done).length
    const progress = total ? Math.round((completed / total) * 100) : 0
    
    const byCategory = Object.keys(categoryNames).reduce((acc, cat) => {
      const categoryTasks = tasks.filter(t => t.category === cat)
      acc[cat as Category] = {
        total: categoryTasks.length,
        completed: categoryTasks.filter(t => t.done).length
      }
      return acc
    }, {} as Record<Category, { total: number; completed: number }>)
    
    const totalEstimatedTime = tasks.filter(t => !t.done && t.estimatedMinutes).reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0)
    const completedTime = tasks.filter(t => t.done && t.estimatedMinutes).reduce((sum, t) => sum + (t.estimatedMinutes || 0), 0)
    
    return { total, completed, progress, byCategory, totalEstimatedTime, completedTime }
  }, [tasks])

  const addTask = (text: string) => {
    const id = Math.random().toString(36).slice(2, 8)
    const newTask: Task = {
      id,
      text: text.trim(),
      done: false,
      priority: selectedPriority,
      category: selectedCategory,
      createdAt: Date.now(),
      estimatedMinutes: estimatedMinutes > 0 ? estimatedMinutes : undefined
    }
    setTasks(prev => [newTask, ...prev])
  }

  const toggle = (id: string) => {
    setTasks(prev => prev.map(t => 
      t.id === id 
        ? { ...t, done: !t.done, completedAt: !t.done ? Date.now() : undefined }
        : t
    ))
  }

  const remove = (id: string) => setTasks(prev => prev.filter(t => t.id !== id))
  
  const clearCompleted = () => {
    if (confirm('确定要清除所有已完成的任务吗？')) {
      setTasks(prev => prev.filter(t => !t.done))
    }
  }

  const exportTasks = () => {
    const csv = [
      ['任务', '分类', '优先级', '状态', '预计时间', '创建时间', '完成时间'],
      ...tasks.map(t => [
        t.text,
        categoryNames[t.category],
        priorityNames[t.priority],
        t.done ? '已完成' : '未完成',
        t.estimatedMinutes ? `${t.estimatedMinutes}分钟` : '',
        new Date(t.createdAt).toLocaleString(),
        t.completedAt ? new Date(t.completedAt).toLocaleString() : ''
      ])
    ].map(row => row.join(',')).join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `学习计划清单-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  return (
    <div>
      <h1>学习计划清单</h1>
      <p>将你的学习任务分解为小步骤，设置优先级和预计时间。</p>
      
      {/* 统计面板 */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
        gap: 12, 
        marginBottom: 16,
        padding: 16,
        backgroundColor: '#f8f9fa',
        borderRadius: 8
      }}>
        <div>
          <strong>总进度</strong>
          <div>{stats.progress}% ({stats.completed}/{stats.total})</div>
        </div>
        <div>
          <strong>剩余时间</strong>
          <div>{Math.floor(stats.totalEstimatedTime / 60)}h {stats.totalEstimatedTime % 60}m</div>
        </div>
        <div>
          <strong>已完成时间</strong>
          <div>{Math.floor(stats.completedTime / 60)}h {stats.completedTime % 60}m</div>
        </div>
      </div>

      {/* 添加任务表单 */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!input.trim()) return
          addTask(input.trim())
          setInput('')
        }}
        style={{ display: 'grid', gap: 8, marginBottom: 16, maxWidth: 600 }}
      >
        <input 
          value={input} 
          onChange={(e) => setInput(e.target.value)} 
          placeholder="添加学习任务，如：完成5道二次函数练习" 
          required
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value as Category)}>
            {Object.entries(categoryNames).map(([key, name]) => (
              <option key={key} value={key}>{name}</option>
            ))}
          </select>
          <select value={selectedPriority} onChange={(e) => setSelectedPriority(e.target.value as Priority)}>
            {Object.entries(priorityNames).map(([key, name]) => (
              <option key={key} value={key}>优先级: {name}</option>
            ))}
          </select>
          <input 
            type="number" 
            value={estimatedMinutes} 
            onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
            placeholder="预计分钟"
            min="0"
            step="5"
            style={{ width: 100 }}
          />
          <button type="submit">添加任务</button>
        </div>
      </form>

      {/* 筛选和排序 */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value as Category | 'all')}>
          <option value="all">全部分类</option>
          {Object.entries(categoryNames).map(([key, name]) => (
            <option key={key} value={key}>{name}</option>
          ))}
        </select>
        <select value={sortBy} onChange={(e) => setSortBy(e.target.value as SortByType)}>
          <option value="created">按创建时间</option>
          <option value="priority">按优先级</option>
          <option value="category">按分类</option>
        </select>
        <button onClick={clearCompleted}>清除已完成</button>
        <button onClick={exportTasks}>导出清单</button>
      </div>

      {/* 任务列表 */}
      <div>
        {filteredTasks.map((t) => (
          <div key={t.id} style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 8, 
            padding: 12,
            margin: '8px 0',
            border: '1px solid #ddd',
            borderRadius: 8,
            backgroundColor: t.done ? '#f0f8f0' : '#fff',
            borderLeft: `4px solid ${priorityColors[t.priority]}`
          }}>
            <input type="checkbox" checked={t.done} onChange={() => toggle(t.id)} />
            <div style={{ flex: 1 }}>
              <div style={{ 
                textDecoration: t.done ? 'line-through' : 'none',
                opacity: t.done ? 0.7 : 1
              }}>
                {t.text}
              </div>
              <div style={{ fontSize: '0.8em', color: '#444', marginTop: 4 }}>
                {categoryNames[t.category]} · {priorityNames[t.priority]}优先级
                {t.estimatedMinutes && ` · ${t.estimatedMinutes}分钟`}
                {t.completedAt && ` · 完成于 ${new Date(t.completedAt).toLocaleString()}`}
              </div>
            </div>
            <button onClick={() => remove(t.id)} style={{ color: '#f44336' }}>删除</button>
          </div>
        ))}
        {filteredTasks.length === 0 && (
          <p style={{ textAlign: 'center', color: '#444', marginTop: 32 }}>
            {filterCategory === 'all' ? '还没有任务，添加一个开始吧！' : `暂无${categoryNames[filterCategory as Category]}相关任务`}
          </p>
        )}
      </div>
    </div>
  )
}
