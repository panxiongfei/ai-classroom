import { useState, useEffect, useRef } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'
import { log, LogCategory } from '../../services/logger/Logger'
import './DebateArenaApp.css'

interface DebateMessage {
  id: string
  side: 'for' | 'against' | 'summary' | 'judgment'
  content: string
  timestamp: number
  round?: number
  type: 'argument' | 'summary' | 'judgment'
}

interface ApiLogEntry {
  type: 'request' | 'response'
  data: any
  timestamp: number
}

// 预设辩题
const presetTopics = [
  '人工智能是否会取代人类工作',
  '学生是否应该在课堂上使用智能手机',
  '网络游戏对青少年是利还是弊',
  '是否应该取消学生考试',
  '远程工作是否比传统办公更高效',
  '社交媒体对人际关系的影响是正面还是负面',
  '是否应该允许高中生谈恋爱',
  '电子书是否会完全取代纸质书',
  '是否应该对网络言论进行更严格的监管',
  '在线教育是否能完全替代传统教育',
  '是否应该提高法定退休年龄',
  '自动驾驶汽车是否比人类驾驶更安全',
  '是否应该禁止动物实验',
  '核能是否是清洁能源的最佳选择',
  '是否应该允许基因编辑技术用于人类'
]

export default function DebateArenaApp() {
  const [topic, setTopic] = useState('')
  const [showPresetTopics, setShowPresetTopics] = useState(false)
  const [debateHistory, setDebateHistory] = useState<DebateMessage[]>([])
  const [currentRound, setCurrentRound] = useState(0)
  const [isDebating, setIsDebating] = useState(false)
  const [eventLog, setEventLog] = useState<string[]>([])
  const [apiLog, setApiLog] = useState<ApiLogEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  
  const debateAreaRef = useRef<HTMLDivElement>(null)
  const eventLogRef = useRef<HTMLDivElement>(null)
  const apiLogRef = useRef<HTMLDivElement>(null)

  const llmConfigured = isLLMConfigured()

  useEffect(() => {
    // 自动滚动到最新内容
    if (debateAreaRef.current) {
      debateAreaRef.current.scrollTop = 0
    }
    if (eventLogRef.current) {
      eventLogRef.current.scrollTop = eventLogRef.current.scrollHeight
    }
    if (apiLogRef.current) {
      apiLogRef.current.scrollTop = apiLogRef.current.scrollHeight
    }
  }, [debateHistory, eventLog, apiLog])

  const addEventLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setEventLog(prev => [...prev, `${timestamp} - ${message}`])
    log.info(LogCategory.USER, 'debate-arena', message)
  }

  const addApiLog = (type: 'request' | 'response', data: any) => {
    setApiLog(prev => [...prev, {
      type,
      data,
      timestamp: Date.now()
    }])
  }

  const selectPresetTopic = (presetTopic: string) => {
    setTopic(presetTopic)
    setShowPresetTopics(false)
    addEventLog(`选择预设辩题: ${presetTopic}`)
  }

  const callAI = async (prompt: string, side: string): Promise<string> => {
    if (!llmConfigured) {
      // 提供模拟回复作为降级方案
      const mockReplies = {
        for: [
          '我认为这个观点有其合理性，主要基于以下几个方面的考虑...',
          '从实际应用的角度来看，这确实能够带来显著的益处...',
          '支持这一观点的数据和研究表明...',
          '这种做法在多个成功案例中都得到了验证...'
        ],
        against: [
          '然而，我们也必须看到这个问题的另一面...',
          '虽然听起来很有道理，但实际实施中会遇到诸多挑战...',
          '反对的理由主要基于以下几个关键问题...',
          '从长远来看，这可能会带来意想不到的负面影响...'
        ]
      }
      const replies = (side === 'for' || side === 'against') ? mockReplies[side] : mockReplies.for
      const randomReply = replies[Math.floor(Math.random() * replies.length)]
      return `${randomReply}（模拟回复 - 需配置LLM服务）`
    }

    const requestData = { prompt, side, model: 'deepseek/deepseek-chat-v3.1' }
    addApiLog('request', requestData)

    const maxRetries = 3
    let lastError: Error | null = null

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const client = getLLMClient()
        const systemPrompt = side === 'for' 
          ? '你是正方辩手，请为你的立场提供有力论证。语言简洁有力，逻辑清晰。回复控制在200字以内。'
          : side === 'against'
          ? '你是反方辩手，请为你的立场提供有力论证。语言简洁有力，逻辑清晰。回复控制在200字以内。'
          : '你是公正的评审，请客观分析双方观点并给出判定。语言中立，逻辑严谨。'

        // 添加超时控制（15秒）
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('辩论调用超时（15秒）')), 15000)
        })

        const response = await Promise.race([
          client.callLLMWithPrompt(
            prompt,
            systemPrompt,
            {
              model: 'deepseek/deepseek-chat-v3.1',
              temperature: 0.3,
              maxTokens: 400,
              taskType: 'reasoning'
            }
          ),
          timeoutPromise
        ])

        addApiLog('response', {
          content: response.content,
          tokens: response.usage?.totalTokens,
          duration: response.metadata?.duration,
          attempt: attempt + 1
        })

        return response.content.trim()
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('未知错误')
        
        addApiLog('response', { 
          error: lastError.message, 
          attempt: attempt + 1,
          willRetry: attempt < maxRetries - 1 
        })

        // 如果不是最后一次尝试，等待后重试
        if (attempt < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
        }
      }
    }

    // 所有重试都失败，返回友好的错误消息
    const errorMsg = lastError?.message || '未知错误'
    return `🔧 AI调用失败：${errorMsg}。建议检查网络连接或API配置。`
  }

  const startDebate = async () => {
    if (!topic.trim()) {
      alert('请输入辩题！')
      return
    }

    if (!llmConfigured) {
      alert('请先配置LLM服务！')
      return
    }

    setIsDebating(true)
    setCurrentRound(0)
    setDebateHistory([])
    setEventLog([])
    setApiLog([])
    
    addEventLog('辩论开始')
    await nextRound()
  }

  const nextRound = async () => {
    if (!isDebating) {
      alert('请先开始辩论！')
      return
    }

    setIsLoading(true)
    const newRound = currentRound + 1
    setCurrentRound(newRound)

    addEventLog(`第${newRound}轮辩论开始`)

    try {
      // 构建历史上下文
      const historyContext = debateHistory
        .filter(msg => msg.type === 'argument')
        .slice(-6) // 最近3轮
        .map(msg => `${msg.side === 'for' ? '正方' : '反方'}: ${msg.content}`)
        .join('\n\n')

      // 生成正方发言
      const forPrompt = `针对辩题"${topic}"，这是第${newRound}轮辩论。
        
${historyContext ? `辩论历史：\n${historyContext}\n\n` : ''}

作为正方，请发表你的论述。要求：
1. 围绕辩题核心观点
2. 逻辑清晰，论据充分
3. 可以回应对方观点
4. 控制在200字以内`

      const forResponse = await callAI(forPrompt, 'for')

      // 生成反方发言
      const againstPrompt = `针对辩题"${topic}"，这是第${newRound}轮辩论。

${historyContext ? `辩论历史：\n${historyContext}\n\n` : ''}
正方刚才说：${forResponse}

作为反方，请发表你的论述。要求：
1. 围绕辩题核心观点
2. 逻辑清晰，论据充分  
3. 可以回应正方观点
4. 控制在200字以内`

      const againstResponse = await callAI(againstPrompt, 'against')

      // 添加到辩论历史
      const forMessage: DebateMessage = {
        id: `for-${newRound}-${Date.now()}`,
        side: 'for',
        content: forResponse,
        timestamp: Date.now(),
        round: newRound,
        type: 'argument'
      }

      const againstMessage: DebateMessage = {
        id: `against-${newRound}-${Date.now()}`,
        side: 'against',
        content: againstResponse,
        timestamp: Date.now(),
        round: newRound,
        type: 'argument'
      }

      setDebateHistory(prev => [forMessage, againstMessage, ...prev])
      addEventLog(`第${newRound}轮辩论结束`)

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      addEventLog(`第${newRound}轮辩论出错: ${errorMsg}`)
      alert(`辩论出错: ${errorMsg}`)
    } finally {
      setIsLoading(false)
    }
  }

  const generateForSummary = async () => {
    if (!isDebating) {
      alert('请先开始辩论！')
      return
    }

    setIsLoading(true)
    addEventLog('生成正方总结陈词')

    try {
      const historyContext = debateHistory
        .filter(msg => msg.type === 'argument')
        .map(msg => `${msg.side === 'for' ? '正方' : '反方'}: ${msg.content}`)
        .join('\n\n')

      const prompt = `作为正方，请对辩题"${topic}"的辩论进行总结。

辩论历史：
${historyContext}

要求：
1. 提炼主要论点
2. 强化关键证据
3. 指出对方论述的不足
4. 重申自己的立场
5. 控制在400字以内`

      const response = await callAI(prompt, 'for')
      
      const summaryMessage: DebateMessage = {
        id: `summary-for-${Date.now()}`,
        side: 'summary',
        content: `**正方总结陈词：**\n\n${response}`,
        timestamp: Date.now(),
        type: 'summary'
      }

      setDebateHistory(prev => [summaryMessage, ...prev])
      addEventLog('正方总结陈词生成完成')

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      addEventLog(`正方总结陈词生成失败: ${errorMsg}`)
      alert(`生成失败: ${errorMsg}`)
    } finally {
      setIsLoading(false)
    }
  }

  const generateAgainstSummary = async () => {
    if (!isDebating) {
      alert('请先开始辩论！')
      return
    }

    setIsLoading(true)
    addEventLog('生成反方总结陈词')

    try {
      const historyContext = debateHistory
        .filter(msg => msg.type === 'argument')
        .map(msg => `${msg.side === 'for' ? '正方' : '反方'}: ${msg.content}`)
        .join('\n\n')

      const prompt = `作为反方，请对辩题"${topic}"的辩论进行总结。

辩论历史：
${historyContext}

要求：
1. 提炼主要论点
2. 强化关键证据
3. 指出对方论述的不足
4. 重申自己的立场
5. 控制在400字以内`

      const response = await callAI(prompt, 'against')
      
      const summaryMessage: DebateMessage = {
        id: `summary-against-${Date.now()}`,
        side: 'summary',
        content: `**反方总结陈词：**\n\n${response}`,
        timestamp: Date.now(),
        type: 'summary'
      }

      setDebateHistory(prev => [summaryMessage, ...prev])
      addEventLog('反方总结陈词生成完成')

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      addEventLog(`反方总结陈词生成失败: ${errorMsg}`)
      alert(`生成失败: ${errorMsg}`)
    } finally {
      setIsLoading(false)
    }
  }

  const generateJudgment = async () => {
    if (!isDebating) {
      alert('请先开始辩论！')
      return
    }

    setIsLoading(true)
    addEventLog('生成辩论判定')

    try {
      const historyContext = debateHistory
        .map(msg => {
          if (msg.type === 'argument') {
            return `第${msg.round}轮 ${msg.side === 'for' ? '正方' : '反方'}: ${msg.content}`
          } else if (msg.type === 'summary') {
            return msg.content
          }
          return ''
        })
        .filter(Boolean)
        .join('\n\n')

      const prompt = `请作为公正的评审，对辩题"${topic}"的辩论进行判定。

完整辩论内容：
${historyContext}

要求：
1. 分析双方论据的充分性
2. 评估论证的逻辑性
3. 考虑反驳的有效性
4. 给出明确的胜负判定
5. 简要说明判定理由
请控制在300字以内。`

      const response = await callAI(prompt, 'judge')
      
      const judgmentMessage: DebateMessage = {
        id: `judgment-${Date.now()}`,
        side: 'judgment',
        content: response,
        timestamp: Date.now(),
        type: 'judgment'
      }

      setDebateHistory(prev => [judgmentMessage, ...prev])
      addEventLog('辩论判定生成完成')

    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      addEventLog(`辩论判定生成失败: ${errorMsg}`)
      alert(`生成失败: ${errorMsg}`)
    } finally {
      setIsLoading(false)
    }
  }

  const resetDebate = () => {
    setIsDebating(false)
    setCurrentRound(0)
    setDebateHistory([])
    setEventLog([])
    setApiLog([])
    setTopic('')
    addEventLog('辩论已重置')
  }

  const renderDebateMessage = (message: DebateMessage, index: number) => {
    const isArgument = message.type === 'argument'
    const isSummary = message.type === 'summary'
    const isJudgment = message.type === 'judgment'

    if (isArgument && index > 0 && debateHistory[index - 1]?.round === message.round) {
      // 这是一对辩论中的第二个，和前一个组合显示
      return null
    }

    if (isArgument && index < debateHistory.length - 1 && debateHistory[index + 1]?.round === message.round) {
      // 这是一对辩论中的第一个，显示整对
      const nextMessage = debateHistory[index + 1]
      return (
        <div key={`round-${message.round}`} className="debate-round">
          <div className="round-header">第{message.round}轮</div>
          <div className="debate-pair">
            <div className={`message for ${message.side === 'for' ? 'current-side' : ''}`}>
              <div className="timestamp">{new Date(message.timestamp).toLocaleTimeString()}</div>
              <div className="side-label">正方</div>
              <div className="content">{message.side === 'for' ? message.content : nextMessage.content}</div>
            </div>
            <div className={`message against ${nextMessage.side === 'against' ? 'current-side' : ''}`}>
              <div className="timestamp">{new Date(nextMessage.timestamp).toLocaleTimeString()}</div>
              <div className="side-label">反方</div>
              <div className="content">{nextMessage.side === 'against' ? nextMessage.content : message.content}</div>
            </div>
          </div>
        </div>
      )
    }

    if (isSummary) {
      return (
        <div key={message.id} className="debate-round">
          <div className="round-header">总结陈词（{new Date(message.timestamp).toLocaleTimeString()}）</div>
          <div className="message summary">
            <div className="content">{message.content}</div>
          </div>
        </div>
      )
    }

    if (isJudgment) {
      return (
        <div key={message.id} className="debate-round">
          <div className="round-header">判定结果（{new Date(message.timestamp).toLocaleTimeString()}）</div>
          <div className="message judgment">
            <div className="content">{message.content}</div>
          </div>
        </div>
      )
    }

    return null
  }

  return (
    <div className="debate-arena">
      {/* 上：控制面板 */}
      <div className="control-panel">
        <h3>🎮 控制面板</h3>
        
        {/* 辩题输入区域 - 最上面 */}
        <div className="topic-input-container">
          <div className="topic-input-wrapper">
            <input
              type="text"
              className="topic-input"
              placeholder="输入辩题（例：人工智能是否会取代人类工作）"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              disabled={isLoading}
            />
            <button
              className="preset-button"
              onClick={() => setShowPresetTopics(!showPresetTopics)}
              disabled={isLoading}
            >
              📋 预设辩题
            </button>
          </div>
          
          {showPresetTopics && (
            <div className="preset-topics-dropdown">
              <div className="preset-topics-header">
                <span>选择预设辩题：</span>
                <button 
                  className="close-preset"
                  onClick={() => setShowPresetTopics(false)}
                >
                  ✕
                </button>
              </div>
              <div className="preset-topics-list">
                {presetTopics.map((presetTopic, index) => (
                  <div
                    key={index}
                    className="preset-topic-item"
                    onClick={() => selectPresetTopic(presetTopic)}
                  >
                    {presetTopic}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
        
        {/* 按钮组 - 输入框下面 */}
        <div className="button-group">
          <button 
            className="btn-primary" 
            onClick={startDebate}
            disabled={isLoading || !llmConfigured}
          >
            {isLoading ? '⏳ 处理中...' : '🚀 开始辩论'}
          </button>
          
          <button 
            className="btn-secondary" 
            onClick={nextRound}
            disabled={isLoading || !isDebating}
          >
            ➡️ 下一轮
          </button>
          
          <button 
            className="btn-summary" 
            onClick={generateForSummary}
            disabled={isLoading || !isDebating}
          >
            📝 正方总结
          </button>
          
          <button 
            className="btn-summary" 
            onClick={generateAgainstSummary}
            disabled={isLoading || !isDebating}
          >
            📝 反方总结
          </button>
          
          <button 
            className="btn-judgment" 
            onClick={generateJudgment}
            disabled={isLoading || !isDebating}
          >
            ⚖️ 胜负判定
          </button>
          
          <button 
            className="btn-reset" 
            onClick={resetDebate}
            disabled={isLoading}
          >
            🔄 重置辩论
          </button>
        </div>

        {!llmConfigured && (
          <div className="warning">
            ⚠️ LLM服务未配置，请先配置API密钥
          </div>
        )}
      </div>

      {/* 中：辩论内容 */}
      <div className="debate-area" ref={debateAreaRef}>
        {debateHistory.length === 0 && (
          <div className="empty-state">
            <h3>🎭 AI辩论竞技场</h3>
            <p>输入辩题，开始一场精彩的AI辩论吧！</p>
          </div>
        )}
        {debateHistory.map((message, index) => renderDebateMessage(message, index))}
      </div>

      {/* 下：日志区域 */}
      <div className="logs-container">
        <div className="event-log">
          <h4>📋 事件日志</h4>
          <div className="log-content" ref={eventLogRef}>
            {eventLog.map((entry, index) => (
              <div key={index} className="log-entry">{entry}</div>
            ))}
          </div>
        </div>

        <div className="api-log">
          <h4>🔗 API调用日志</h4>
          <div className="api-log-content" ref={apiLogRef}>
            {apiLog.map((entry, index) => (
              <div key={index} className={`api-log-entry ${entry.type}`}>
                <strong>{entry.type.toUpperCase()}</strong> - {new Date(entry.timestamp).toLocaleTimeString()}
                <pre>{JSON.stringify(entry.data, null, 2)}</pre>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
