import { useMemo, useState, useEffect } from 'react'

type Word = { en: string; zh: string; level?: number }

const DEFAULT_WORDS: Word[] = [
  { en: 'ability', zh: '能力' },
  { en: 'achieve', zh: '实现; 达到' },
  { en: 'adventure', zh: '冒险' },
  { en: 'ancient', zh: '古老的' },
  { en: 'balance', zh: '平衡' },
  { en: 'brave', zh: '勇敢的' },
  { en: 'challenge', zh: '挑战' },
  { en: 'choice', zh: '选择' },
  { en: 'community', zh: '社区' },
  { en: 'creative', zh: '有创造力的' },
  { en: 'curious', zh: '好奇的' },
  { en: 'develop', zh: '发展; 开发' },
  { en: 'discover', zh: '发现' },
  { en: 'education', zh: '教育' },
  { en: 'energy', zh: '能量' },
  { en: 'environment', zh: '环境' },
  { en: 'experience', zh: '经历; 经验' },
  { en: 'future', zh: '未来' },
  { en: 'goal', zh: '目标' },
  { en: 'habit', zh: '习惯' },
  { en: 'improve', zh: '提高; 改善' },
  { en: 'inspire', zh: '激励; 启发' },
  { en: 'knowledge', zh: '知识' },
  { en: 'mission', zh: '任务; 使命' },
  { en: 'moment', zh: '时刻; 片刻' },
  { en: 'nature', zh: '自然; 本质' },
  { en: 'opinion', zh: '观点' },
  { en: 'possible', zh: '可能的' },
  { en: 'practice', zh: '练习' },
  { en: 'progress', zh: '进步' },
  { en: 'reason', zh: '原因; 理由' },
  { en: 'respect', zh: '尊重' },
  { en: 'science', zh: '科学' },
  { en: 'solution', zh: '解决办法' },
  { en: 'success', zh: '成功' },
  { en: 'talent', zh: '天赋' },
  { en: 'teamwork', zh: '团队合作' },
  { en: 'understand', zh: '理解' },
  { en: 'value', zh: '价值' },
  { en: 'wisdom', zh: '智慧' },
]

function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5)
}

function VocabGameApp() {
  const [mode, setMode] = useState<'en2zh' | 'zh2en'>('en2zh')
  const [round, setRound] = useState(1)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [timeLeft, setTimeLeft] = useState(60)
  const [selected, setSelected] = useState<string>('')
  const [showResult, setShowResult] = useState<boolean>(false)
  const [gameStarted, setGameStarted] = useState(false)

  const wordPool = useMemo(() => shuffle(DEFAULT_WORDS).slice(0, 20), [])
  const current = wordPool[(round - 1) % wordPool.length] || wordPool[0]

  const options: string[] = useMemo(() => {
    if (!current) return []
    const correct = mode === 'en2zh' ? current.zh : current.en
    const allWords = shuffle([...DEFAULT_WORDS])
    const candidates = allWords
      .filter(w => (mode === 'en2zh' ? w.zh !== correct : w.en !== correct))
      .slice(0, 3)
      .map(w => (mode === 'en2zh' ? w.zh : w.en))
    
    // 确保有4个选项
    while (candidates.length < 3) {
      const randomWord = DEFAULT_WORDS[Math.floor(Math.random() * DEFAULT_WORDS.length)]
      const candidate = mode === 'en2zh' ? randomWord.zh : randomWord.en
      if (candidate !== correct && !candidates.includes(candidate)) {
        candidates.push(candidate)
      }
    }
    
    return shuffle([correct, ...candidates])
  }, [current, mode, round])

  useEffect(() => {
    if (!gameStarted || timeLeft <= 0) return
    const t = setTimeout(() => setTimeLeft(s => s - 1), 1000)
    return () => clearTimeout(t)
  }, [timeLeft, gameStarted])

  const isCorrect = (opt: string) => {
    const correct = mode === 'en2zh' ? current.zh : current.en
    return opt === correct
  }

  const handleSelect = (opt: string) => {
    if (showResult || timeLeft <= 0) return
    setSelected(opt)
    const correct = isCorrect(opt)
    setShowResult(true)
    setScore(s => s + (correct ? 10 : 0))
    setStreak(s => (correct ? s + 1 : 0))
    setTimeout(() => {
      if (timeLeft > 0) {
        setShowResult(false)
        setSelected('')
        setRound(r => r + 1)
      }
    }, 700)
  }

  const startGame = () => {
    setRound(1)
    setScore(0)
    setStreak(0)
    setSelected('')
    setShowResult(false)
    setGameStarted(true)
    setTimeLeft(60)
  }

  const restart = () => {
    setRound(1)
    setScore(0)
    setStreak(0)
    setTimeLeft(60)
    setShowResult(false)
    setSelected('')
    setGameStarted(false)
  }

  const displayQuestion = mode === 'en2zh' ? current.en : current.zh

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2 style={{ margin: 0 }}>🧠 背单词挑战</h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <span>⏱️ {timeLeft}s</span>
          <span>⭐ 分数: {score}</span>
          <span>🔥 连对: {streak}</span>
          <select value={mode} onChange={(e) => setMode(e.target.value as any)} style={{ padding: '6px 10px', borderRadius: 8 }}>
            <option value="en2zh">英→中</option>
            <option value="zh2en">中→英</option>
          </select>
          <button onClick={restart} style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd' }}>重新开始</button>
        </div>
      </div>

      {!gameStarted ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
          color: 'white',
          borderRadius: 16,
          marginBottom: 20
        }}>
          <div style={{ fontSize: '4em', marginBottom: 16 }}>🧠</div>
          <h3 style={{ fontSize: '2em', margin: '0 0 16px 0' }}>背单词挑战</h3>
          <p style={{ fontSize: '1.2em', margin: '0 0 24px 0', opacity: 0.9 }}>
            60秒内答对尽可能多的单词，挑战你的词汇量！
          </p>
          <button 
            onClick={startGame}
            style={{
              padding: '16px 32px',
              fontSize: '1.2em',
              borderRadius: 12,
              border: 'none',
              background: '#4CAF50',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            🚀 开始挑战
          </button>
        </div>
      ) : timeLeft <= 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          background: 'linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)',
          color: 'white',
          borderRadius: 16,
          marginBottom: 20
        }}>
          <div style={{ fontSize: '4em', marginBottom: 16 }}>⏳</div>
          <h3 style={{ fontSize: '2em', margin: '0 0 16px 0' }}>时间到！</h3>
          <p style={{ fontSize: '1.2em', margin: '0 0 8px 0' }}>本次得分：{score} 分</p>
          <p style={{ fontSize: '1.1em', margin: '0 0 24px 0', opacity: 0.9 }}>最高连对：{streak} 题</p>
          <button 
            onClick={restart}
            style={{
              padding: '16px 32px',
              fontSize: '1.2em',
              borderRadius: 12,
              border: 'none',
              background: '#4CAF50',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 'bold'
            }}
          >
            🔄 再来一局
          </button>
        </div>
      ) : (
        <>
          <div style={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            padding: '24px 20px',
            borderRadius: 16,
            textAlign: 'center',
            marginBottom: 16,
            boxShadow: '0 6px 18px rgba(102,126,234,0.25)'
          }}>
            <div style={{ fontSize: 18, opacity: 0.95, marginBottom: 8 }}>
              第 {round} 题 {streak > 0 && `🔥${streak}连对`}
            </div>
            <div style={{ fontSize: 32, fontWeight: 800 }}>{displayQuestion}</div>
            {showResult && (
              <div style={{ fontSize: 16, marginTop: 8, opacity: 0.9 }}>
                {selected && isCorrect(selected) ? '🎉 正确！+10分' : '❌ 答错了'}
              </div>
            )}
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12
          }}>
            {options.map((opt, index) => {
              const correct = isCorrect(opt)
              const isSelected = selected === opt
              return (
                <button
                  key={`${opt}-${index}`}
                  onClick={() => handleSelect(opt)}
                  disabled={showResult || timeLeft <= 0}
                  style={{
                    padding: '16px 14px',
                    borderRadius: 12,
                    border: '1px solid #e0e0e0',
                    background: showResult 
                      ? (correct ? '#e8f5e8' : (isSelected ? '#ffebee' : (correct ? '#e8f5e8' : 'white'))) 
                      : 'white',
                    color: showResult && correct ? '#2e7d32' : (showResult && isSelected && !correct ? '#d32f2f' : '#333'),
                    boxShadow: showResult && isSelected 
                      ? '0 6px 18px rgba(76,175,80,0.25)' 
                      : '0 2px 8px rgba(0,0,0,0.06)',
                    cursor: (showResult || timeLeft <= 0) ? 'not-allowed' : 'pointer',
                    fontSize: 18,
                    opacity: (showResult || timeLeft <= 0) ? 0.7 : 1,
                    fontWeight: showResult && correct ? 'bold' : 'normal'
                  }}
                >
                  {showResult && correct ? `✓ ${opt}` : showResult && isSelected && !correct ? `✗ ${opt}` : opt}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

export default VocabGameApp
