import { useEffect, useState } from 'react'

type PlanDay = { 
  day: number
  focus: string
  tasks: string[]
  completed?: boolean
  completedAt?: number
  notes?: string
}

type StudyPlan = {
  id: string
  subject: string
  level: string
  target: number
  hours: number
  days: PlanDay[]
  createdAt: number
  currentDay: number
}

const STORAGE_KEY = 'plan-assistant-v2'

export default function PlanAssistant() {
  const [subject, setSubject] = useState('数学')
  const [level, setLevel] = useState<keyof typeof LEVEL_TYPES>('一般')
  const [target, setTarget] = useState(85)
  const [hours, setHours] = useState(1.5)
  const [difficulty, setDifficulty] = useState<keyof typeof DIFFICULTY_TYPES>('标准')
  const [currentPlan, setCurrentPlan] = useState<StudyPlan | null>(null)
  const [savedPlans, setSavedPlans] = useState<StudyPlan[]>([])

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const data = JSON.parse(saved)
      setSavedPlans(data.plans || [])
      if (data.currentPlan) setCurrentPlan(data.currentPlan)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ 
      plans: savedPlans, 
      currentPlan,
      lastSaved: Date.now() 
    }))
  }, [savedPlans, currentPlan])

  const subjects = {
    数学: ['代数基础', '几何图形', '函数概念', '方程求解', '统计概率', '综合应用'],
    语文: ['现代文阅读', '文言文理解', '诗歌鉴赏', '作文写作', '语言基础', '文学常识'],
    英语: ['词汇记忆', '语法学习', '阅读理解', '完形填空', '写作技巧', '听力训练'],
    物理: ['力学基础', '电学概念', '光学现象', '热学规律', '实验技能', '综合计算'],
    化学: ['基础概念', '元素化合物', '化学反应', '实验操作', '计算技巧', '综合应用'],
    生物: ['细胞结构', '生命活动', '遗传变异', '生态环境', '实验观察', '知识应用'],
  }

  const generatePlan = () => {
    const totalDays = 30
    const topics = subjects[subject as keyof typeof subjects] || subjects.数学
    
    // 难度调节系数
    const levelMultiplier = {
      '基础薄弱': 0.7,
      '一般': 1.0,
      '较好': 1.3,
      '优秀': 1.6
    }[level]
    
    const difficultyMultiplier = {
      '简单': 0.8,
      '标准': 1.0,
      '困难': 1.3
    }[difficulty]
    
    const intensity = levelMultiplier * difficultyMultiplier
    
    // 分配天数
    const topicDays = Math.floor(totalDays / topics.length)
    const extraDays = totalDays % topics.length
    
    const result: PlanDay[] = []
    let day = 1
    
    topics.forEach((topic, i) => {
      const daysForTopic = topicDays + (i < extraDays ? 1 : 0)
      
      for (let d = 0; d < daysForTopic; d++) {
        const isFirstDay = d === 0
        const isLastDay = d === daysForTopic - 1
        
        let focus = topic
        let tasks: string[] = []
        
        if (isFirstDay) {
          focus = `${topic}（入门）`
          tasks = [
            `基础概念学习（${(hours * 0.4 * intensity).toFixed(1)}h）`,
            `简单例题练习（${(hours * 0.4 * intensity).toFixed(1)}h）`,
            `知识点总结（${(hours * 0.2 * intensity).toFixed(1)}h）`
          ]
        } else if (isLastDay) {
          focus = `${topic}（巩固）`
          tasks = [
            `综合练习（${(hours * 0.5 * intensity).toFixed(1)}h）`,
            `错题整理（${(hours * 0.3 * intensity).toFixed(1)}h）`,
            `自我测试（${(hours * 0.2 * intensity).toFixed(1)}h）`
          ]
        } else {
          focus = `${topic}（深入）`
          tasks = [
            `重点难点攻克（${(hours * 0.4 * intensity).toFixed(1)}h）`,
            `变式题训练（${(hours * 0.4 * intensity).toFixed(1)}h）`,
            `思维方法总结（${(hours * 0.2 * intensity).toFixed(1)}h）`
          ]
        }
        
        result.push({ day, focus, tasks })
        day++
      }
    })
    
    // 最后几天冲刺
    if (result.length < totalDays) {
      result.push({
        day: day++,
        focus: '综合模拟',
        tasks: ['模拟考试', '时间控制训练', '心理调节']
      })
      result.push({
        day: day++,
        focus: '查漏补缺',
        tasks: ['薄弱环节强化', '知识体系梳理', '考前准备']
      })
    }
    
    const newPlan: StudyPlan = {
      id: Math.random().toString(36).slice(2, 8),
      subject,
      level,
      target,
      hours,
      days: result.slice(0, totalDays),
      createdAt: Date.now(),
      currentDay: 1
    }
    
    setCurrentPlan(newPlan)
    setSavedPlans(prev => [newPlan, ...prev.slice(0, 4)]) // 保留最近5个计划
  }

  const markDayComplete = (dayNum: number, notes?: string) => {
    if (!currentPlan) return
    
    const updatedPlan = {
      ...currentPlan,
      days: currentPlan.days.map(d => 
        d.day === dayNum 
          ? { ...d, completed: true, completedAt: Date.now(), notes }
          : d
      ),
      currentDay: Math.min(dayNum + 1, currentPlan.days.length)
    }
    
    setCurrentPlan(updatedPlan)
    setSavedPlans(prev => prev.map(p => p.id === updatedPlan.id ? updatedPlan : p))
  }

  const exportPlan = () => {
    if (!currentPlan) return
    
    const csv = [
      ['天数', '学习重点', '任务1', '任务2', '任务3', '完成状态', '完成时间', '备注'],
      ...currentPlan.days.map(d => [
        `第${d.day}天`,
        d.focus,
        d.tasks[0] || '',
        d.tasks[1] || '',
        d.tasks[2] || '',
        d.completed ? '已完成' : '未完成',
        d.completedAt ? new Date(d.completedAt).toLocaleString() : '',
        d.notes || ''
      ])
    ].map(row => row.join(',')).join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `学习计划-${currentPlan.subject}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const completedDays = currentPlan?.days.filter(d => d.completed).length || 0
  const progress = currentPlan ? Math.round((completedDays / currentPlan.days.length) * 100) : 0

  return (
    <div>
      <h1>学习计划助手</h1>
      <p>根据你的基础水平和目标，生成个性化的30天学习计划。</p>

      {/* 生成计划表单 */}
      <div style={{ 
        display: 'grid', 
        gap: 12, 
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
        marginBottom: 16,
        padding: 16,
        backgroundColor: '#f8f9fa',
        borderRadius: 8
      }}>
        <label>
          科目：
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>
            {Object.keys(subjects).map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          基础水平：
          <select value={level} onChange={(e) => setLevel(e.target.value as keyof typeof LEVEL_TYPES)}>
            <option>基础薄弱</option>
            <option>一般</option>
            <option>较好</option>
            <option>优秀</option>
          </select>
        </label>
        <label>
          难度设置：
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as keyof typeof DIFFICULTY_TYPES)}>
            <option>简单</option>
            <option>标准</option>
            <option>困难</option>
          </select>
        </label>
        <label>
          目标分数：
          <input type="number" value={target} onChange={(e) => setTarget(Number(e.target.value))} min="60" max="100" />
        </label>
        <label>
          每日学习时长（小时）：
          <input type="number" step="0.5" value={hours} onChange={(e) => setHours(Number(e.target.value))} min="0.5" max="8" />
        </label>
        <button onClick={generatePlan} style={{ gridColumn: 'span 2' }}>
          生成新计划
        </button>
      </div>

      {/* 当前计划进度 */}
      {currentPlan && (
        <div style={{ marginBottom: 16, padding: 16, backgroundColor: '#e8f5e8', borderRadius: 8 }}>
          <h3>当前计划：{currentPlan.subject}</h3>
          <p>
            进度：{progress}% ({completedDays}/{currentPlan.days.length} 天) · 
            目标分数：{currentPlan.target} · 
            创建时间：{new Date(currentPlan.createdAt).toLocaleDateString()}
          </p>
          <button onClick={exportPlan}>导出计划</button>
        </div>
      )}

      {/* 计划详情 */}
      {currentPlan && (
        <div>
          {currentPlan.days.map((p) => (
            <div key={p.day} style={{ 
              margin: '12px 0',
              padding: 16,
              border: '1px solid #ddd',
              borderRadius: 8,
              backgroundColor: p.completed ? '#f0f8f0' : p.day === currentPlan.currentDay ? '#fff3cd' : '#fff',
              borderLeft: `4px solid ${p.completed ? '#4CAF50' : p.day === currentPlan.currentDay ? '#ffc107' : '#ddd'}`
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>第{p.day}天：{p.focus}</strong>
                {!p.completed && (
                  <button 
                    onClick={() => markDayComplete(p.day)}
                    style={{ backgroundColor: '#4CAF50', color: 'white', border: 'none', padding: '4px 8px', borderRadius: 4 }}
                  >
                    标记完成
                  </button>
                )}
              </div>
              <ul style={{ margin: '8px 0' }}>
                {p.tasks.map((t, i) => (
                  <li key={i} style={{ opacity: p.completed ? 0.7 : 1 }}>{t}</li>
                ))}
              </ul>
              {p.completed && (
                <div style={{ fontSize: '0.9em', color: '#444' }}>
                  ✅ 完成于 {p.completedAt ? new Date(p.completedAt).toLocaleString() : ''}
                  {p.notes && <div>备注：{p.notes}</div>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 历史计划 */}
      {savedPlans.length > 1 && (
        <div style={{ marginTop: 24 }}>
          <h3>历史计划</h3>
          {savedPlans.slice(1).map(plan => (
            <div key={plan.id} style={{ margin: '8px 0', padding: 12, border: '1px solid #ddd', borderRadius: 4 }}>
              <strong>{plan.subject}</strong>
              <span style={{ marginLeft: 8, color: '#444' }}>
                目标 {plan.target}分 · {plan.days.filter(d => d.completed).length}/{plan.days.length} 天 · 
                {new Date(plan.createdAt).toLocaleDateString()}
              </span>
              <button onClick={() => setCurrentPlan(plan)} style={{ marginLeft: 8 }}>
                恢复
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
