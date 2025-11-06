import { useEffect, useMemo, useState } from 'react'

type Candidate = { id: string; name: string; description?: string }
type Vote = { candidateId: string; timestamp: number; voterInfo?: string }
type VoteSession = { id: string; title: string; candidates: Candidate[]; votes: Vote[]; mode: 'single' | 'multiple'; maxVotes?: number }

const STORAGE_KEY = 'vote-app-v2'

export default function VoteApp() {
  const [sessions, setSessions] = useState<VoteSession[]>([])
  const [currentSession, setCurrentSession] = useState<string | null>(null)
  const [hasVoted, setHasVoted] = useState<boolean>(false)
  const [selectedVotes, setSelectedVotes] = useState<string[]>([])
  const [showResults, setShowResults] = useState<boolean>(false)

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      const data = JSON.parse(saved)
      setSessions(data.sessions || [])
      setCurrentSession(data.currentSession || null)
    } else {
      // 初始化示例投票
      const defaultSession: VoteSession = {
        id: 'demo',
        title: '班级活动投票',
        candidates: [
          { id: 'a', name: '春游', description: '去公园踏青野餐' },
          { id: 'b', name: '观影', description: '电影院看新上映电影' },
          { id: 'c', name: '运动会', description: '班级内部小型运动会' },
        ],
        votes: [],
        mode: 'single',
      }
      setSessions([defaultSession])
      setCurrentSession('demo')
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions, currentSession }))
  }, [sessions, currentSession])

  const session = useMemo(() => sessions.find(s => s.id === currentSession), [sessions, currentSession])

  const voteStats = useMemo(() => {
    if (!session) return {}
    const stats: Record<string, number> = {}
    session.votes.forEach(vote => {
      stats[vote.candidateId] = (stats[vote.candidateId] || 0) + 1
    })
    return stats
  }, [session])

  const totalVotes = useMemo(() => Object.values(voteStats).reduce((a, b) => a + b, 0), [voteStats])

  const submitVote = () => {
    if (!session || selectedVotes.length === 0) return
    
    const newVotes: Vote[] = selectedVotes.map(candidateId => ({
      candidateId,
      timestamp: Date.now(),
      voterInfo: `用户${Math.random().toString(36).slice(2, 6)}`,
    }))

    setSessions(prev => prev.map(s => 
      s.id === session.id 
        ? { ...s, votes: [...s.votes, ...newVotes] }
        : s
    ))
    
    setHasVoted(true)
    setSelectedVotes([])
    setShowResults(true)
  }

  const createNewSession = () => {
    const title = prompt('投票主题：')
    if (!title) return
    
    const id = Math.random().toString(36).slice(2, 8)
    const newSession: VoteSession = {
      id,
      title,
      candidates: [],
      votes: [],
      mode: 'single',
    }
    
    setSessions(prev => [...prev, newSession])
    setCurrentSession(id)
    setHasVoted(false)
    setShowResults(false)
  }

  const addCandidate = (name: string, description?: string) => {
    if (!session) return
    
    const id = Math.random().toString(36).slice(2, 8)
    setSessions(prev => prev.map(s => 
      s.id === session.id 
        ? { ...s, candidates: [...s.candidates, { id, name, description }] }
        : s
    ))
  }

  const exportResults = () => {
    if (!session) return

    const results = session.candidates.map(c => ({
      选项: c.name,
      描述: c.description || '',
      票数: voteStats[c.id] || 0,
      占比: totalVotes ? `${(((voteStats[c.id] || 0) / totalVotes) * 100).toFixed(1)}%` : '0%'
    }))

    const csv = [
      ['选项', '描述', '票数', '占比'],
      ...results.map(r => [r.选项, r.描述, r.票数.toString(), r.占比])
    ].map(row => row.join(',')).join('\n')

    // 添加UTF-8 BOM以确保中文正确显示
    const BOM = '\uFEFF'
    const csvWithBOM = BOM + csv

    const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `投票结果-${session.title}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()

    // 清理URL对象
    setTimeout(() => URL.revokeObjectURL(url), 100)
  }

  const resetVoting = () => {
    if (confirm('确定要重置投票吗？所有投票数据将被清除。')) {
      setHasVoted(false)
      setSelectedVotes([])
      setShowResults(false)
    }
  }

  if (!session) {
    return (
      <div>
        <h1>投票系统</h1>
        <p>选择或创建一个投票：</p>
        <button onClick={createNewSession}>创建新投票</button>
        {sessions.map(s => (
          <div key={s.id} style={{ margin: '8px 0', padding: 8, border: '1px solid #ddd' }}>
            <strong>{s.title}</strong>
            <span style={{ marginLeft: 8, color: '#444' }}>({s.votes.length} 票)</span>
            <button onClick={() => setCurrentSession(s.id)} style={{ marginLeft: 8 }}>
              进入
            </button>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h1>{session.title}</h1>
        <div>
          <button onClick={() => setCurrentSession(null)}>返回列表</button>
          <button onClick={() => setShowResults(!showResults)} style={{ marginLeft: 8 }}>
            {showResults ? '隐藏结果' : '查看结果'}
          </button>
        </div>
      </header>

      {!hasVoted && !showResults && (
        <section>
          <h2>投票选择</h2>
          <p>模式：{session.mode === 'single' ? '单选' : '多选'}</p>
          {session.candidates.map(c => (
            <label key={c.id} style={{ display: 'block', margin: '8px 0', padding: 8, border: '1px solid #ddd', borderRadius: 4 }}>
              <input
                type={session.mode === 'single' ? 'radio' : 'checkbox'}
                name="vote"
                checked={selectedVotes.includes(c.id)}
                onChange={(e) => {
                  if (session.mode === 'single') {
                    setSelectedVotes(e.target.checked ? [c.id] : [])
                  } else {
                    setSelectedVotes(prev => 
                      e.target.checked 
                        ? [...prev, c.id]
                        : prev.filter(id => id !== c.id)
                    )
                  }
                }}
              />
              <strong style={{ marginLeft: 8 }}>{c.name}</strong>
              {c.description && <div style={{ color: '#444', fontSize: '0.9em', marginTop: 4 }}>{c.description}</div>}
            </label>
          ))}
          <button 
            onClick={submitVote} 
            disabled={selectedVotes.length === 0}
            style={{ marginTop: 16 }}
          >
            提交投票
          </button>
        </section>
      )}

      {(hasVoted || showResults) && (
        <section>
          <h2>投票结果</h2>
          {session.candidates.map(c => {
            const votes = voteStats[c.id] || 0
            const percentage = totalVotes ? (votes / totalVotes) * 100 : 0
            return (
              <div key={c.id} style={{ margin: '12px 0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <strong>{c.name}</strong>
                  <span>{votes} 票 ({percentage.toFixed(1)}%)</span>
                </div>
                <div style={{ 
                  height: 8, 
                  backgroundColor: '#f0f0f0', 
                  borderRadius: 4, 
                  overflow: 'hidden',
                  marginTop: 4 
                }}>
                  <div style={{ 
                    height: '100%', 
                    backgroundColor: '#4CAF50', 
                    width: `${percentage}%`,
                    transition: 'width 0.3s ease'
                  }} />
                </div>
              </div>
            )
          })}
          <div style={{ marginTop: 16 }}>
            <button onClick={exportResults}>导出结果</button>
            <button onClick={resetVoting} style={{ marginLeft: 8 }}>重置投票</button>
          </div>
        </section>
      )}

      <section style={{ marginTop: 24 }}>
        <h3>管理</h3>
        <AddCandidateForm onAdd={addCandidate} />
        {hasVoted && (
          <p style={{ color: '#0a0', marginTop: 8 }}>
            已投票（本地限制）。可点击"重置投票"重新参与。
          </p>
        )}
      </section>
    </div>
  )
}

function AddCandidateForm({ onAdd }: { onAdd: (name: string, description?: string) => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) return
        onAdd(name.trim(), description.trim() || undefined)
        setName('')
        setDescription('')
      }}
      style={{ display: 'grid', gap: 8, maxWidth: 400 }}
    >
      <input 
        value={name} 
        onChange={(e) => setName(e.target.value)} 
        placeholder="候选项名称" 
        required
      />
      <input 
        value={description} 
        onChange={(e) => setDescription(e.target.value)} 
        placeholder="描述（可选）" 
      />
      <button type="submit">添加候选项</button>
    </form>
  )
}
