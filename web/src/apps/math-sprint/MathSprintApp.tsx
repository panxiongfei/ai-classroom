import { useState, useEffect, useCallback, useMemo } from 'react'
import './MathSprintApp.css'

// 难度等级配置
const DIFFICULTY_LEVELS = [
  {
    id: 'easy',
    name: '简单',
    icon: '🟢',
    timeLimit: 60, // 60秒
    questionCount: 20,
    operations: ['+', '-'],
    maxNumber: 20,
    description: '基础加减法，适合初学者',
    scoreMultiplier: 1
  },
  {
    id: 'medium',
    name: '中等',
    icon: '🟡',
    timeLimit: 45,
    questionCount: 25,
    operations: ['+', '-', '×'],
    maxNumber: 50,
    description: '包含乘法，适合有一定基础的学生',
    scoreMultiplier: 1.5
  },
  {
    id: 'hard',
    name: '困难',
    icon: '🔴',
    timeLimit: 30,
    questionCount: 30,
    operations: ['+', '-', '×', '÷'],
    maxNumber: 100,
    description: '包含除法，挑战你的极限',
    scoreMultiplier: 2
  },
  {
    id: 'expert',
    name: '专家',
    icon: '💎',
    timeLimit: 20,
    questionCount: 35,
    operations: ['+', '-', '×', '÷'],
    maxNumber: 200,
    description: '高难度模式，只为数学精英',
    scoreMultiplier: 3
  }
]

// 题目接口
interface MathQuestion {
  id: number
  question: string
  answer: number
  operation: string
  difficulty: string
}

// 游戏状态接口
interface GameState {
  isPlaying: boolean
  isPaused: boolean
  timeLeft: number
  currentQuestion: number
  score: number
  correctCount: number
  wrongCount: number
  questions: MathQuestion[]
  startTime: number
  answers: Array<{ questionId: number, userAnswer: number, correct: boolean, timeSpent: number }>
}

// 游戏记录接口
interface GameRecord {
  id: string
  difficulty: string
  score: number
  correctCount: number
  totalQuestions: number
  timeSpent: number
  accuracy: number
  averageTime: number
  timestamp: number
}

export default function MathSprintApp() {
  console.log('🧮 数学冲刺应用已加载')
  
  const [selectedDifficulty, setSelectedDifficulty] = useState(DIFFICULTY_LEVELS[0])
  const [gameState, setGameState] = useState<GameState>({
    isPlaying: false,
    isPaused: false,
    timeLeft: selectedDifficulty.timeLimit,
    currentQuestion: 0,
    score: 0,
    correctCount: 0,
    wrongCount: 0,
    questions: [],
    startTime: 0,
    answers: []
  })
  const [currentAnswer, setCurrentAnswer] = useState('')
  const [showResult, setShowResult] = useState(false)
  const [gameRecords, setGameRecords] = useState<GameRecord[]>([])
  const [showRecords, setShowRecords] = useState(false)
  const [feedback, setFeedback] = useState<{ show: boolean, correct: boolean, message: string }>({
    show: false,
    correct: false,
    message: ''
  })

  // 生成数学题目
  const generateQuestion = useCallback((difficulty: typeof DIFFICULTY_LEVELS[0], id: number): MathQuestion => {
    const operations = difficulty.operations
    const maxNum = difficulty.maxNumber
    const operation = operations[Math.floor(Math.random() * operations.length)]
    
    let num1: number, num2: number, answer: number, question: string

    switch (operation) {
      case '+':
        num1 = Math.floor(Math.random() * maxNum) + 1
        num2 = Math.floor(Math.random() * maxNum) + 1
        answer = num1 + num2
        question = `${num1} + ${num2}`
        break
      case '-':
        num1 = Math.floor(Math.random() * maxNum) + 1
        num2 = Math.floor(Math.random() * num1) + 1
        answer = num1 - num2
        question = `${num1} - ${num2}`
        break
      case '×':
        num1 = Math.floor(Math.random() * Math.min(maxNum / 5, 20)) + 1
        num2 = Math.floor(Math.random() * Math.min(maxNum / 5, 20)) + 1
        answer = num1 * num2
        question = `${num1} × ${num2}`
        break
      case '÷':
        answer = Math.floor(Math.random() * Math.min(maxNum / 5, 20)) + 1
        num2 = Math.floor(Math.random() * 10) + 2
        num1 = answer * num2
        question = `${num1} ÷ ${num2}`
        break
      default:
        num1 = Math.floor(Math.random() * maxNum) + 1
        num2 = Math.floor(Math.random() * maxNum) + 1
        answer = num1 + num2
        question = `${num1} + ${num2}`
    }

    return {
      id,
      question,
      answer,
      operation,
      difficulty: difficulty.id
    }
  }, [])

  // 生成题目列表
  const generateQuestions = useCallback((difficulty: typeof DIFFICULTY_LEVELS[0]): MathQuestion[] => {
    const questions: MathQuestion[] = []
    for (let i = 0; i < difficulty.questionCount; i++) {
      questions.push(generateQuestion(difficulty, i + 1))
    }
    return questions
  }, [generateQuestion])

  // 开始游戏
  const startGame = useCallback(() => {
    const questions = generateQuestions(selectedDifficulty)
    setGameState({
      isPlaying: true,
      isPaused: false,
      timeLeft: selectedDifficulty.timeLimit,
      currentQuestion: 0,
      score: 0,
      correctCount: 0,
      wrongCount: 0,
      questions,
      startTime: Date.now(),
      answers: []
    })
    setCurrentAnswer('')
    setShowResult(false)
    setFeedback({ show: false, correct: false, message: '' })
  }, [selectedDifficulty, generateQuestions])

  // 暂停/继续游戏
  const togglePause = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      isPaused: !prev.isPaused
    }))
  }, [])

  // 结束游戏
  const endGame = useCallback(() => {
    const totalTime = Date.now() - gameState.startTime
    const accuracy = gameState.questions.length > 0 ? (gameState.correctCount / gameState.questions.length) * 100 : 0
    const averageTime = gameState.answers.length > 0 ? gameState.answers.reduce((sum, a) => sum + a.timeSpent, 0) / gameState.answers.length : 0

    // 保存游戏记录
    const record: GameRecord = {
      id: Date.now().toString(),
      difficulty: selectedDifficulty.name,
      score: gameState.score,
      correctCount: gameState.correctCount,
      totalQuestions: gameState.questions.length,
      timeSpent: totalTime,
      accuracy,
      averageTime,
      timestamp: Date.now()
    }

    setGameRecords(prev => [record, ...prev.slice(0, 9)]) // 保留最近10条记录
    setGameState(prev => ({ ...prev, isPlaying: false, isPaused: false }))
    setShowResult(true)
  }, [gameState, selectedDifficulty])

  // 提交答案
  const submitAnswer = useCallback(() => {
    if (!currentAnswer.trim() || gameState.isPaused) return

    const userAnswer = parseInt(currentAnswer.trim(), 10)
    const currentQ = gameState.questions[gameState.currentQuestion]
    const isCorrect = userAnswer === currentQ.answer
    const answerTime = Date.now() - gameState.startTime - (gameState.currentQuestion * 1000) // 简化计算

    // 显示反馈
    setFeedback({
      show: true,
      correct: isCorrect,
      message: isCorrect ? '正确！' : `错误！正确答案是 ${currentQ.answer}`
    })

    setTimeout(() => setFeedback({ show: false, correct: false, message: '' }), 1000)

    const scoreIncrement = isCorrect ? Math.floor(10 * selectedDifficulty.scoreMultiplier) : 0

    setGameState(prev => {
      const newAnswers = [...prev.answers, {
        questionId: currentQ.id,
        userAnswer,
        correct: isCorrect,
        timeSpent: answerTime
      }]

      const newState = {
        ...prev,
        currentQuestion: prev.currentQuestion + 1,
        score: prev.score + scoreIncrement,
        correctCount: isCorrect ? prev.correctCount + 1 : prev.correctCount,
        wrongCount: !isCorrect ? prev.wrongCount + 1 : prev.wrongCount,
        answers: newAnswers
      }

      // 检查游戏是否结束
      if (newState.currentQuestion >= newState.questions.length) {
        setTimeout(() => endGame(), 1000)
      }

      return newState
    })

    setCurrentAnswer('')
  }, [currentAnswer, gameState, selectedDifficulty, endGame])

  // 计时器
  useEffect(() => {
    if (!gameState.isPlaying || gameState.isPaused) return

    const timer = setInterval(() => {
      setGameState(prev => {
        if (prev.timeLeft <= 1) {
          endGame()
          return prev
        }
        return { ...prev, timeLeft: prev.timeLeft - 1 }
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [gameState.isPlaying, gameState.isPaused, endGame])

  // 键盘事件
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && gameState.isPlaying && !gameState.isPaused) {
        submitAnswer()
      }
    }

    window.addEventListener('keypress', handleKeyPress)
    return () => window.removeEventListener('keypress', handleKeyPress)
  }, [gameState.isPlaying, gameState.isPaused, submitAnswer])

  // 当前题目
  const currentQuestion = useMemo(() => {
    return gameState.questions[gameState.currentQuestion]
  }, [gameState.questions, gameState.currentQuestion])

  // 进度百分比
  const progress = useMemo(() => {
    return gameState.questions.length > 0 ? (gameState.currentQuestion / gameState.questions.length) * 100 : 0
  }, [gameState.currentQuestion, gameState.questions.length])

  return (
    <div className="math-sprint">
      <div className="header">
        <h1>⚡ 数学冲刺</h1>
        <p className="subtitle">数学速算挑战游戏，锻炼你的计算能力</p>
      </div>

      {!gameState.isPlaying && !showResult && (
        <div className="difficulty-selection">
          <h3>选择难度等级</h3>
          <div className="difficulty-grid">
            {DIFFICULTY_LEVELS.map(level => (
              <div
                key={level.id}
                className={`difficulty-card ${selectedDifficulty.id === level.id ? 'selected' : ''}`}
                onClick={() => setSelectedDifficulty(level)}
              >
                <div className="difficulty-icon">{level.icon}</div>
                <div className="difficulty-name">{level.name}</div>
                <div className="difficulty-description">{level.description}</div>
                <div className="difficulty-stats">
                  <span>时间: {level.timeLimit}秒</span>
                  <span>题数: {level.questionCount}题</span>
                  <span>倍率: ×{level.scoreMultiplier}</span>
                </div>
              </div>
            ))}
          </div>
          
          <div className="game-controls">
            <button 
              className="btn btn-primary start-button"
              onClick={startGame}
            >
              🚀 开始游戏
            </button>
            
            <button 
              className="btn btn-secondary"
              onClick={() => setShowRecords(!showRecords)}
            >
              📊 历史记录
            </button>
          </div>
        </div>
      )}

      {gameState.isPlaying && currentQuestion && (
        <div className="game-area">
          <div className="game-header">
            <div className="game-stats">
              <div className="stat">
                <label>时间</label>
                <span className={`time ${gameState.timeLeft <= 10 ? 'warning' : ''}`}>
                  {Math.floor(gameState.timeLeft / 60)}:{(gameState.timeLeft % 60).toString().padStart(2, '0')}
                </span>
              </div>
              <div className="stat">
                <label>得分</label>
                <span className="score">{gameState.score}</span>
              </div>
              <div className="stat">
                <label>正确率</label>
                <span className="accuracy">
                  {gameState.currentQuestion > 0 ? Math.round((gameState.correctCount / gameState.currentQuestion) * 100) : 0}%
                </span>
              </div>
            </div>
            
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${progress}%` }}></div>
              <span className="progress-text">
                {gameState.currentQuestion + 1} / {gameState.questions.length}
              </span>
            </div>
          </div>

          <div className="question-container">
            <div className="question-display">
              <span className="question-text">{currentQuestion.question} = ?</span>
            </div>
            
            <div className="answer-input">
              <input
                type="number"
                value={currentAnswer}
                onChange={(e) => setCurrentAnswer(e.target.value)}
                placeholder="输入答案"
                disabled={gameState.isPaused}
                autoFocus
              />
              <button
                onClick={submitAnswer}
                disabled={!currentAnswer.trim() || gameState.isPaused}
                className="submit-button"
              >
                提交
              </button>
            </div>

            <div className="input-hint">
              💡 按回车键快速提交答案
            </div>

            <div className="game-controls">
              <button 
                className="btn btn-warning"
                onClick={togglePause}
              >
                {gameState.isPaused ? '▶️ 继续' : '⏸️ 暂停'}
              </button>
              
              <button 
                className="btn btn-danger"
                onClick={endGame}
              >
                🛑 结束游戏
              </button>
            </div>
          </div>

          {feedback.show && (
            <div className={`feedback ${feedback.correct ? 'correct' : 'incorrect'}`}>
              {feedback.message}
            </div>
          )}

          {gameState.isPaused && (
            <div className="pause-overlay">
              <div className="pause-modal">
                <div className="icon">⏸️</div>
                <h2>游戏暂停</h2>
                <p>点击继续按钮恢复游戏</p>
                <button onClick={togglePause} className="resume-button">
                  ▶️ 继续游戏
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {showResult && (
        <div className="result-screen">
          <h2>🎉 游戏结束</h2>
          <div className="final-stats">
            <div className="stat-item">
              <span className="label">最终得分</span>
              <span className="value score">{gameState.score}</span>
            </div>
            <div className="stat-item">
              <span className="label">正确题数</span>
              <span className="value">{gameState.correctCount} / {gameState.questions.length}</span>
            </div>
            <div className="stat-item">
              <span className="label">正确率</span>
              <span className="value accuracy">
                {Math.round((gameState.correctCount / gameState.questions.length) * 100)}%
              </span>
            </div>
          </div>
          
          <div className="result-actions">
            <button 
              className="btn btn-primary"
              onClick={startGame}
            >
              🔄 再来一局
            </button>
            <button 
              className="btn btn-secondary"
              onClick={() => {
                setShowResult(false)
                setGameState(prev => ({ ...prev, isPlaying: false }))
              }}
            >
              📊 查看详情
            </button>
          </div>
        </div>
      )}

      {showRecords && gameRecords.length > 0 && (
        <div className="records-section">
          <h3>📈 历史记录</h3>
          <div className="records-list">
            {gameRecords.map(record => (
              <div key={record.id} className="record-item">
                <div className="record-header">
                  <span className="difficulty">{record.difficulty}</span>
                  <span className="date">{new Date(record.timestamp).toLocaleDateString()}</span>
                </div>
                <div className="record-stats">
                  <span>得分: {record.score}</span>
                  <span>正确: {record.correctCount}/{record.totalQuestions}</span>
                  <span>正确率: {record.accuracy.toFixed(1)}%</span>
                </div>
              </div>
            ))}
          </div>
          <button 
            className="btn btn-secondary"
            onClick={() => setShowRecords(false)}
          >
            关闭
          </button>
        </div>
      )}
    </div>
  )
}