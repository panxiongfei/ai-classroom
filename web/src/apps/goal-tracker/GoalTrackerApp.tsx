import { useState, useEffect } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'
import { log, LogCategory } from '../../services/logger/Logger'
import './GoalTrackerApp.css'

interface Goal {
  id: string
  title: string
  description: string
  category: '学习' | '技能' | '健康' | '社交' | '其他'
  priority: '高' | '中' | '低'
  targetDate: string
  progress: number
  milestones: Milestone[]
  createdAt: number
  completedAt?: number
}

interface Milestone {
  id: string
  title: string
  completed: boolean
  completedAt?: number
}

const STORAGE_KEY = 'goal-tracker-v1'

export default function GoalTrackerApp() {
  const [goals, setGoals] = useState<Goal[]>([])
  const [showAddForm, setShowAddForm] = useState(false)
  const [filterCategory, setFilterCategory] = useState<string>('全部')
  const [showAIAssistant, setShowAIAssistant] = useState(false)
  const [aiSuggestion, setAiSuggestion] = useState('')
  const [isGeneratingSuggestion, setIsGeneratingSuggestion] = useState(false)
  
  const llmConfigured = isLLMConfigured()

  // 表单状态
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: '学习' as Goal['category'],
    priority: '中' as Goal['priority'],
    targetDate: ''
  })

  useEffect(() => {
    log.appStart('goal-tracker', '1.0.0')
    log.info(LogCategory.APP, 'goal-tracker', 'Goal Tracker app initialized')
    
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const data = JSON.parse(saved)
        setGoals(data.goals || [])
        log.info(LogCategory.STORAGE, 'goal-tracker', 'Loaded goals from storage', { 
          count: data.goals?.length || 0 
        })
      } catch (e) {
        log.error(LogCategory.STORAGE, 'goal-tracker', 'Failed to parse goals', { error: e })
      }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ goals }))
  }, [goals])

  const addGoal = () => {
    if (!formData.title.trim()) {
      alert('请输入目标标题！')
      return
    }

    const newGoal: Goal = {
      id: Math.random().toString(36).slice(2, 8),
      title: formData.title.trim(),
      description: formData.description.trim(),
      category: formData.category,
      priority: formData.priority,
      targetDate: formData.targetDate,
      progress: 0,
      milestones: [],
      createdAt: Date.now()
    }

    setGoals(prev => [newGoal, ...prev])
    setFormData({
      title: '',
      description: '',
      category: '学习',
      priority: '中',
      targetDate: ''
    })
    setShowAddForm(false)
    
    log.info(LogCategory.USER, 'goal-tracker', 'New goal created', { 
      goalId: newGoal.id,
      category: newGoal.category,
      priority: newGoal.priority
    })
  }

  const updateGoalProgress = (goalId: string, progress: number) => {
    setGoals(prev => prev.map(goal => 
      goal.id === goalId 
        ? { ...goal, progress: Math.max(0, Math.min(100, progress)) }
        : goal
    ))
    
    log.info(LogCategory.USER, 'goal-tracker', 'Goal progress updated', { 
      goalId, 
      progress 
    })
  }

  const toggleMilestone = (goalId: string, milestoneId: string) => {
    setGoals(prev => prev.map(goal => 
      goal.id === goalId 
        ? {
            ...goal,
            milestones: goal.milestones.map(milestone =>
              milestone.id === milestoneId
                ? {
                    ...milestone,
                    completed: !milestone.completed,
                    completedAt: !milestone.completed ? Date.now() : undefined
                  }
                : milestone
            )
          }
        : goal
    ))
  }

  const addMilestone = (goalId: string, title: string) => {
    if (!title.trim()) return

    const newMilestone: Milestone = {
      id: Math.random().toString(36).slice(2, 8),
      title: title.trim(),
      completed: false
    }

    setGoals(prev => prev.map(goal => 
      goal.id === goalId 
        ? { ...goal, milestones: [...goal.milestones, newMilestone] }
        : goal
    ))
  }

  const deleteGoal = (goalId: string) => {
    if (confirm('确定要删除这个目标吗？')) {
      setGoals(prev => prev.filter(goal => goal.id !== goalId))
      log.info(LogCategory.USER, 'goal-tracker', 'Goal deleted', { goalId })
    }
  }

  const generateAISuggestion = async () => {
    if (!llmConfigured) {
      setAiSuggestion('💡 AI建议功能需要配置LLM服务。以下是一些学习目标建议：\n\n• 每天阅读30分钟\n• 完成一个编程项目\n• 学会一项新技能\n• 改善时间管理\n• 建立健康作息')
      return
    }

    setIsGeneratingSuggestion(true)
    
    try {
      const client = getLLMClient()
      const prompt = `作为学习顾问，请为中学生推荐5个具体、可衡量的学习目标。要求：
1. 目标要具体明确，有明确的完成标准
2. 适合中学生的年龄和能力
3. 涵盖不同领域（学习、技能、健康等）
4. 每个目标包含1-2个关键里程碑
5. 格式简洁，用•符号列出

请直接输出建议，不要包含其他解释。`

      const response = await client.callLLMWithPrompt(
        prompt,
        '你是一个专业的学习顾问，擅长为中学生制定学习目标。',
        {
          model: 'deepseek/deepseek-chat-v3.1',
          temperature: 0.7,
          maxTokens: 500,
          taskType: 'reasoning'
        }
      )

      setAiSuggestion(response.content)
      
      log.info(LogCategory.LLM, 'goal-tracker', 'AI suggestion generated successfully')
    } catch (error) {
      console.error('AI建议生成失败:', error)
      setAiSuggestion('💡 AI建议生成失败，以下是一些学习目标建议：\n\n• 每天阅读30分钟\n• 完成一个编程项目\n• 学会一项新技能\n• 改善时间管理\n• 建立健康作息')
      
      log.error(LogCategory.LLM, 'goal-tracker', 'AI suggestion generation failed', { error })
    } finally {
      setIsGeneratingSuggestion(false)
    }
  }

  const filteredGoals = filterCategory === '全部' 
    ? goals 
    : goals.filter(goal => goal.category === filterCategory)

  const categories = ['全部', '学习', '技能', '健康', '社交', '其他']

  return (
    <div className="goal-tracker">
      <div className="header">
        <h1>🎯 学习目标追踪器</h1>
        <p>设定目标，追踪进度，成就更好的自己！</p>
      </div>

      <div className="controls">
        <div className="filter-section">
          <label>筛选分类：</label>
          <select 
            value={filterCategory} 
            onChange={(e) => setFilterCategory(e.target.value)}
            className="category-filter"
          >
            {categories.map(category => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
        </div>
        
        <div className="action-buttons">
          <button 
            className="btn-primary"
            onClick={() => setShowAddForm(true)}
          >
            ➕ 新增目标
          </button>
          <button 
            className="btn-secondary"
            onClick={() => {
              setShowAIAssistant(true)
              if (!aiSuggestion) {
                generateAISuggestion()
              }
            }}
          >
            🤖 AI建议
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="add-goal-form">
          <h3>新增学习目标</h3>
          <div className="form-group">
            <label>目标标题 *</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="例如：提高数学成绩"
            />
          </div>
          
          <div className="form-group">
            <label>目标描述</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              placeholder="详细描述你的目标..."
              rows={3}
            />
          </div>
          
          <div className="form-row">
            <div className="form-group">
              <label>分类</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value as Goal['category'] }))}
              >
                <option value="学习">学习</option>
                <option value="技能">技能</option>
                <option value="健康">健康</option>
                <option value="社交">社交</option>
                <option value="其他">其他</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>优先级</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData(prev => ({ ...prev, priority: e.target.value as Goal['priority'] }))}
              >
                <option value="高">高</option>
                <option value="中">中</option>
                <option value="低">低</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>目标日期</label>
              <input
                type="date"
                value={formData.targetDate}
                onChange={(e) => setFormData(prev => ({ ...prev, targetDate: e.target.value }))}
              />
            </div>
          </div>
          
          <div className="form-actions">
            <button className="btn-primary" onClick={addGoal}>
              创建目标
            </button>
            <button className="btn-secondary" onClick={() => setShowAddForm(false)}>
              取消
            </button>
          </div>
        </div>
      )}

      {showAIAssistant && (
        <div className="ai-assistant">
          <h3>🤖 AI学习目标建议</h3>
          <div className="ai-suggestion-content">
            {isGeneratingSuggestion ? (
              <div className="loading">AI正在思考中...</div>
            ) : (
              <pre>{aiSuggestion}</pre>
            )}
          </div>
          <div className="ai-actions">
            <button 
              className="btn-secondary"
              onClick={generateAISuggestion}
              disabled={isGeneratingSuggestion}
            >
              🔄 重新生成
            </button>
            <button 
              className="btn-primary"
              onClick={() => setShowAIAssistant(false)}
            >
              关闭
            </button>
          </div>
        </div>
      )}

      <div className="goals-list">
        {filteredGoals.length === 0 ? (
          <div className="empty-state">
            <h3>还没有设定目标</h3>
            <p>点击"新增目标"开始你的成长之旅！</p>
          </div>
        ) : (
          filteredGoals.map(goal => (
            <div key={goal.id} className={`goal-card priority-${goal.priority}`}>
              <div className="goal-header">
                <div className="goal-title">
                  <h3>{goal.title}</h3>
                  <span className={`priority-badge priority-${goal.priority}`}>
                    {goal.priority}
                  </span>
                </div>
                <div className="goal-actions">
                  <button 
                    className="btn-small"
                    onClick={() => {
                      // TODO: 实现编辑功能
                      alert('编辑功能待实现')
                    }}
                  >
                    ✏️
                  </button>
                  <button 
                    className="btn-small btn-danger"
                    onClick={() => deleteGoal(goal.id)}
                  >
                    🗑️
                  </button>
                </div>
              </div>
              
              {goal.description && (
                <p className="goal-description">{goal.description}</p>
              )}
              
              <div className="goal-meta">
                <span className="category">{goal.category}</span>
                {goal.targetDate && (
                  <span className="target-date">
                    目标日期: {new Date(goal.targetDate).toLocaleDateString()}
                  </span>
                )}
              </div>
              
              <div className="progress-section">
                <div className="progress-header">
                  <span>进度</span>
                  <span>{goal.progress}%</span>
                </div>
                <div className="progress-bar">
                  <div 
                    className="progress-fill"
                    style={{ width: `${goal.progress}%` }}
                  ></div>
                </div>
                <div className="progress-controls">
                  <button 
                    onClick={() => updateGoalProgress(goal.id, goal.progress - 10)}
                    disabled={goal.progress <= 0}
                  >
                    -10%
                  </button>
                  <button 
                    onClick={() => updateGoalProgress(goal.id, goal.progress + 10)}
                    disabled={goal.progress >= 100}
                  >
                    +10%
                  </button>
                </div>
              </div>
              
              <div className="milestones-section">
                <h4>里程碑</h4>
                <div className="milestones-list">
                  {goal.milestones.map(milestone => (
                    <div 
                      key={milestone.id} 
                      className={`milestone ${milestone.completed ? 'completed' : ''}`}
                    >
                      <input
                        type="checkbox"
                        checked={milestone.completed}
                        onChange={() => toggleMilestone(goal.id, milestone.id)}
                      />
                      <span>{milestone.title}</span>
                    </div>
                  ))}
                </div>
                <div className="add-milestone">
                  <input
                    type="text"
                    placeholder="添加里程碑..."
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        addMilestone(goal.id, e.currentTarget.value)
                        e.currentTarget.value = ''
                      }
                    }}
                  />
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
