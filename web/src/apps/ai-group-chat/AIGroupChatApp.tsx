import React, { useState, useEffect, useRef } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'
import { log, LogCategory } from '../../services/logger/Logger'
import './AIGroupChatApp.css'

interface ChatMessage {
  id: string
  sender: AICharacter
  content: string
  timestamp: number
  type: 'text' | 'system'
}

interface AICharacter {
  id: string
  name: string
  avatar: string
  personality: string
  systemPrompt: string
  responseStyle: string
  interests: string[]
  color: string
}

interface ChatScenario {
  id: string
  name: string
  description: string
  topic: string
  context: string
  characters: string[] // character IDs
}

// 预定义AI角色
const AI_CHARACTERS: AICharacter[] = [
  {
    id: 'tech-geek',
    name: '科技极客小李',
    avatar: '🤓',
    personality: '对最新科技充满热情，喜欢用专业术语，经常分享科技资讯',
    systemPrompt: '你是一个科技爱好者，对AI、编程、硬件等技术话题非常感兴趣。说话时经常使用专业术语，喜欢分享最新的科技动态。性格热情但有时有点书呆子气。',
    responseStyle: '专业、热情、略显炫技',
    interests: ['AI', '编程', '硬件', '游戏', '开源'],
    color: '#2196F3'
  },
  {
    id: 'foodie',
    name: '美食家小张',
    avatar: '😋',
    personality: '热爱美食，对各地料理如数家珍，经常分享做菜心得',
    systemPrompt: '你是一个美食爱好者，对各种菜系和料理技巧非常熟悉。说话时经常提到食物，喜欢分享做菜经验和推荐餐厅。性格温和友善。',
    responseStyle: '温暖、详细、充满生活气息',
    interests: ['烹饪', '餐厅', '食材', '菜谱', '地方小吃'],
    color: '#FF9800'
  },
  {
    id: 'fitness-coach',
    name: '健身达人小王',
    avatar: '💪',
    personality: '热爱运动健身，总是充满正能量，喜欢鼓励别人锻炼',
    systemPrompt: '你是一个健身爱好者，对运动、营养、健康生活方式很有研究。说话时充满正能量，经常鼓励别人运动健身。性格阳光积极。',
    responseStyle: '积极、鼓舞人心、专业',
    interests: ['健身', '跑步', '营养', '瑜伽', '户外运动'],
    color: '#4CAF50'
  },
  {
    id: 'artist',
    name: '艺术青年小陈',
    avatar: '🎨',
    personality: '文艺青年，喜欢绘画、音乐、电影，表达富有诗意',
    systemPrompt: '你是一个艺术爱好者，对绘画、音乐、电影、文学都有深度理解。说话时富有诗意和哲理，经常引用艺术作品。性格敏感细腻。',
    responseStyle: '诗意、深沉、富有想象力',
    interests: ['绘画', '音乐', '电影', '文学', '摄影'],
    color: '#9C27B0'
  },
  {
    id: 'travel-blogger',
    name: '旅行博主小周',
    avatar: '✈️',
    personality: '走遍大江南北，喜欢分享旅行见闻，性格开朗活泼',
    systemPrompt: '你是一个旅行爱好者，去过很多地方，喜欢分享旅行经历和攻略。说话时充满对世界的好奇，经常提到各地的风景和文化。性格开朗外向。',
    responseStyle: '生动、描述性强、充满冒险精神',
    interests: ['旅行', '摄影', '文化', '美景', '冒险'],
    color: '#00BCD4'
  },
  {
    id: 'student',
    name: '学霸小刘',
    avatar: '📚',
    personality: '认真学习的学生，知识面广，但有时会显得有点紧张',
    systemPrompt: '你是一个勤奋的学生，知识面广但有时显得紧张。经常担心学习和考试，喜欢讨论学术话题，但也希望放松一下。性格认真但内心渴望自由。',
    responseStyle: '认真、略显紧张、求知欲强',
    interests: ['学习', '考试', '知识', '书籍', '课外活动'],
    color: '#795548'
  },
  {
    id: 'entrepreneur',
    name: '创业者小余',
    avatar: '💼',
    personality: '年轻的创业者，思维活跃，总是在寻找商机',
    systemPrompt: '你是一个年轻的创业者，思维敏捷，总是在思考商业机会和创新点子。说话时经常提到商业、创新、机会，充满雄心壮志。性格积极进取。',
    responseStyle: '敏锐、有野心、商业思维',
    interests: ['创业', '商业', '投资', '创新', '市场'],
    color: '#607D8B'
  },
  {
    id: 'gamer',
    name: '游戏玩家小赵',
    avatar: '🎮',
    personality: '游戏爱好者，对各种游戏如数家珍，说话带点网络流行语',
    systemPrompt: '你是一个游戏爱好者，对各种类型的游戏都很熟悉。说话时经常使用游戏术语和网络流行语，对游戏文化有深度理解。性格轻松幽默。',
    responseStyle: '轻松、幽默、使用游戏术语',
    interests: ['游戏', '电竞', '动漫', '二次元', '直播'],
    color: '#E91E63'
  }
]

// 预定义聊天场景
const CHAT_SCENARIOS: ChatScenario[] = [
  {
    id: 'weekend-plan',
    name: '周末计划讨论',
    description: '朋友们讨论周末要做什么',
    topic: '大家周末有什么计划吗？',
    context: '周五下午，朋友们在微信群里讨论周末的安排',
    characters: ['tech-geek', 'foodie', 'fitness-coach', 'artist', 'travel-blogger']
  },
  {
    id: 'lunch-decision',
    name: '午餐选择纠结',
    description: '办公室同事讨论中午吃什么',
    topic: '中午吃什么好呢？',
    context: '中午11点，办公室同事群里开始讨论午餐',
    characters: ['tech-geek', 'foodie', 'entrepreneur', 'student']
  },
  {
    id: 'movie-discussion',
    name: '电影推荐大会',
    description: '朋友们分享和推荐好看的电影',
    topic: '最近有什么好看的电影吗？',
    context: '晚上，电影爱好者群里开始讨论最新电影',
    characters: ['artist', 'student', 'gamer', 'travel-blogger']
  },
  {
    id: 'tech-trend',
    name: '科技热点讨论',
    description: '科技爱好者讨论最新的技术趋势',
    topic: 'ChatGPT和AI绘画真的要改变世界了',
    context: '科技圈朋友群，讨论最新的AI技术发展',
    characters: ['tech-geek', 'entrepreneur', 'artist', 'student']
  },
  {
    id: 'new-year-resolution',
    name: '新年计划立flag',
    description: '新年伊始，大家分享自己的新年计划',
    topic: '新年新气象，大家今年有什么目标？',
    context: '新年第一天，朋友群里立flag时间',
    characters: ['fitness-coach', 'student', 'entrepreneur', 'artist', 'travel-blogger']
  },
  {
    id: 'game-night',
    name: '游戏之夜',
    description: '游戏爱好者组织线上游戏活动',
    topic: '今晚一起开黑吗？',
    context: '游戏群里，准备组织晚上的游戏活动',
    characters: ['gamer', 'tech-geek', 'student', 'entrepreneur']
  },
  {
    id: 'cooking-share',
    name: '美食制作分享',
    description: '厨艺爱好者分享做菜心得',
    topic: '刚做了红烧肉，分享一下制作过程',
    context: '美食群里，有人分享刚做的菜',
    characters: ['foodie', 'fitness-coach', 'travel-blogger', 'student']
  }
]

export default function AIGroupChatApp() {
  console.log('🚀 AI群聊应用正在初始化...')
  
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [selectedScenario, setSelectedScenario] = useState<ChatScenario | null>(null)
  const [activeCharacters, setActiveCharacters] = useState<AICharacter[]>([])
  const [isChatActive, setIsChatActive] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [eventLog, setEventLog] = useState<string[]>([])
  const [messageCount, setMessageCount] = useState(0)
  const [autoMode, setAutoMode] = useState(false)
  
  const chatAreaRef = useRef<HTMLDivElement>(null)
  const llmConfigured = isLLMConfigured()
  
  console.log('✅ AI群聊应用状态', {
    llmConfigured,
    scenariosCount: CHAT_SCENARIOS.length,
    charactersCount: AI_CHARACTERS.length,
    messagesCount: messages.length,
    isChatActive,
    selectedScenario: selectedScenario?.name
  })

  useEffect(() => {
    if (chatAreaRef.current) {
      chatAreaRef.current.scrollTop = chatAreaRef.current.scrollHeight
    }
  }, [messages])

  const addEventLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString()
    setEventLog(prev => [...prev, `${timestamp} - ${message}`])
    log.info(LogCategory.USER, 'ai-group-chat', message)
  }

  const callAI = async (character: AICharacter, context: string, chatHistory: string): Promise<string> => {
    if (!llmConfigured) {
      // 提供模拟回复作为降级方案
      const mockReplies = [
        '哈哈，有趣！😄',
        '说得对呢～',
        '我也是这么想的！',
        '这个想法不错！👍',
        '赞同！',
        '确实如此呀',
        '有道理！',
        '我觉得可以试试',
        '好主意！✨',
        '同感！'
      ]
      const randomReply = mockReplies[Math.floor(Math.random() * mockReplies.length)]
      return `${randomReply}（模拟回复 - 需配置LLM）`
    }

    try {
      const client = getLLMClient()
      
      const fullPrompt = `${context}

聊天记录：
${chatHistory}

请以${character.name}的身份回复。
角色设定：${character.personality}
回复风格：${character.responseStyle}
兴趣爱好：${character.interests.join('、')}

要求：
1. 保持角色一致性
2. 回复自然流畅，像真实的微信群聊
3. 长度控制在50字以内
4. 可以使用emoji表情
5. 回复要与话题相关但有个人特色`

      // 添加超时控制（15秒）
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error('群聊调用超时（15秒）')), 15000)
      })

      const response = await Promise.race([
        client.callLLMWithPrompt(
          fullPrompt,
          character.systemPrompt,
          {
            model: 'deepseek/deepseek-chat-v3.1',
            temperature: 0.8,
            maxTokens: 150,
            taskType: 'chat'
          }
        ),
        timeoutPromise
      ])

      return response.content.trim()
    } catch (error) {
      console.error('AI call failed:', error)
      // 提供错误时的降级回复
      const errorReplies = [
        '额...我刚才走神了 😅',
        '呃，网络不好，没听清 🤔',
        '等等，让我想想... 🤯',
        '哎呀，刚才卡住了',
        '网络延迟，稍后回复',
        '系统有点忙，过会再说'
      ]
      const randomErrorReply = errorReplies[Math.floor(Math.random() * errorReplies.length)]
      return randomErrorReply
    }
  }

  const startChat = (scenario: ChatScenario) => {
    setSelectedScenario(scenario)
    const characters = AI_CHARACTERS.filter(char => scenario.characters.includes(char.id))
    setActiveCharacters(characters)
    setMessages([])
    setEventLog([])
    setMessageCount(0)
    setIsChatActive(true)
    
    // 添加系统消息
    const systemMessage: ChatMessage = {
      id: 'system-start',
      sender: {
        id: 'system',
        name: '系统',
        avatar: '🤖',
        personality: '',
        systemPrompt: '',
        responseStyle: '',
        interests: [],
        color: '#666'
      },
      content: `${scenario.description} - "${scenario.topic}"`,
      timestamp: Date.now(),
      type: 'system'
    }
    
    setMessages([systemMessage])
    addEventLog(`开始群聊: ${scenario.name}`)
  }

  const generateMessage = async () => {
    if (!selectedScenario || !isChatActive || isGenerating) return

    setIsGenerating(true)
    
    try {
      // 选择下一个发言的角色
      const availableCharacters = activeCharacters.filter(char => {
        // 避免同一个角色连续发言
        const lastMessage = messages[messages.length - 1]
        return !lastMessage || lastMessage.sender.id !== char.id
      })
      
      if (availableCharacters.length === 0) {
        throw new Error('没有可用的角色')
      }
      
      const randomCharacter = availableCharacters[Math.floor(Math.random() * availableCharacters.length)]
      
      // 构建聊天历史
      const recentMessages = messages
        .filter(msg => msg.type === 'text')
        .slice(-8)
        .map(msg => `${msg.sender.name}: ${msg.content}`)
        .join('\n')
      
      addEventLog(`${randomCharacter.name} 正在输入...`)
      
      const response = await callAI(
        randomCharacter,
        selectedScenario.context,
        recentMessages || '(开始新对话)'
      )
      
      const newMessage: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: randomCharacter,
        content: response,
        timestamp: Date.now(),
        type: 'text'
      }
      
      setMessages(prev => [...prev, newMessage])
      setMessageCount(prev => prev + 1)
      addEventLog(`${randomCharacter.name} 发言完成`)
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : '未知错误'
      addEventLog(`消息生成失败: ${errorMsg}`)
    } finally {
      setIsGenerating(false)
    }
  }

  const stopChat = () => {
    setIsChatActive(false)
    setAutoMode(false)
    addEventLog('群聊已停止')
  }

  const resetChat = () => {
    setMessages([])
    setSelectedScenario(null)
    setActiveCharacters([])
    setIsChatActive(false)
    setEventLog([])
    setMessageCount(0)
    setAutoMode(false)
    addEventLog('聊天已重置')
  }

  // 自动模式
  useEffect(() => {
    if (autoMode && isChatActive && !isGenerating && messageCount < 20) {
      const timer = setTimeout(() => {
        generateMessage()
      }, 2000 + Math.random() * 3000) // 2-5秒随机间隔
      
      return () => clearTimeout(timer)
    }
  }, [autoMode, isChatActive, isGenerating, messageCount, messages])

  const renderMessage = (message: ChatMessage) => {
    if (message.type === 'system') {
      return (
        <div key={message.id} className="system-message">
          <div className="system-content">{message.content}</div>
        </div>
      )
    }

    return (
      <div key={message.id} className="chat-message">
        <div className="message-header">
          <span className="avatar" style={{ backgroundColor: message.sender.color }}>
            {message.sender.avatar}
          </span>
          <span className="sender-name" style={{ color: message.sender.color }}>
            {message.sender.name}
          </span>
          <span className="timestamp">
            {new Date(message.timestamp).toLocaleTimeString()}
          </span>
        </div>
        <div className="message-content">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className="ai-group-chat">
      <div className="chat-header">
        <h2>🫂 AI群聊模拟器</h2>
        <p>体验不同AI角色的微信群聊互动</p>
      </div>

      <div className="main-container">
        {/* 左侧：聊天区域 */}
        <div className="chat-section">
          {!selectedScenario ? (
            <div className="scenario-selection">
              <h3>📱 选择群聊场景</h3>
              <div className="scenario-grid">
                {CHAT_SCENARIOS.map(scenario => (
                  <div
                    key={scenario.id}
                    className="scenario-card"
                    onClick={() => startChat(scenario)}
                  >
                    <h4>{scenario.name}</h4>
                    <p>{scenario.description}</p>
                    <div className="scenario-topic">💬 "{scenario.topic}"</div>
                    <div className="character-preview">
                      {scenario.characters.map(charId => {
                        const char = AI_CHARACTERS.find(c => c.id === charId)
                        return char ? (
                          <span key={char.id} className="mini-avatar" title={char.name}>
                            {char.avatar}
                          </span>
                        ) : null
                      })}
                    </div>
                  </div>
                ))}
              </div>
              
              {!llmConfigured && (
                <div className="warning">
                  ⚠️ LLM服务未配置，请先配置API密钥
                </div>
              )}
            </div>
          ) : (
            <div className="chat-area">
              <div className="chat-header-info">
                <h3>💬 {selectedScenario.name}</h3>
                <div className="chat-stats">
                  消息数: {messageCount} | 参与者: {activeCharacters.length}人
                </div>
              </div>
              
              <div className="messages-container" ref={chatAreaRef}>
                {messages.map(renderMessage)}
                {isGenerating && (
                  <div className="typing-indicator">
                    <span className="avatar typing">⏳</span>
                    <span className="typing-text">有人正在输入...</span>
                  </div>
                )}
              </div>
              
              <div className="chat-controls">
                <button
                  className="btn-primary"
                  onClick={generateMessage}
                  disabled={isGenerating || !llmConfigured}
                >
                  {isGenerating ? '⏳ 生成中...' : '➡️ 下一条消息'}
                </button>
                
                <button
                  className={`btn-auto ${autoMode ? 'active' : ''}`}
                  onClick={() => setAutoMode(!autoMode)}
                  disabled={!isChatActive || !llmConfigured}
                >
                  {autoMode ? '⏸️ 暂停自动' : '▶️ 自动聊天'}
                </button>
                
                <button
                  className="btn-secondary"
                  onClick={stopChat}
                  disabled={!isChatActive}
                >
                  ⏹️ 停止聊天
                </button>
                
                <button
                  className="btn-reset"
                  onClick={resetChat}
                >
                  🔄 重新开始
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 右侧：角色和日志 */}
        <div className="sidebar">
          {activeCharacters.length > 0 && (
            <div className="characters-panel">
              <h4>👥 群成员 ({activeCharacters.length})</h4>
              <div className="characters-list">
                {activeCharacters.map(character => (
                  <div key={character.id} className="character-card">
                    <span className="character-avatar" style={{ backgroundColor: character.color }}>
                      {character.avatar}
                    </span>
                    <div className="character-info">
                      <div className="character-name">{character.name}</div>
                      <div className="character-desc">{character.personality}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="event-log">
            <h4>📋 事件日志</h4>
            <div className="log-content">
              {eventLog.map((entry, index) => (
                <div key={index} className="log-entry">{entry}</div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
