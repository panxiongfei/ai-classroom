import { useState, useEffect, useRef } from 'react'
import { getLLMClient, LLMConfigManager, isLLMConfigured } from '../../services/llm'
import { log, LogCategory } from '../../services/logger/Logger'

interface AIModel {
  id: string
  name: string
  systemPrompt: string
  temperature: number
  maxTokens: number
}

interface DebateMessage {
  id: string
  speaker: 'ai1' | 'ai2' | 'moderator'
  content: string
  timestamp: number
  round: number
  roleLabel?: string
  isTemporary?: boolean // 标记临时消息（如"思考中..."）
}

interface DebateSession {
  id: string
  topic: string
  position1: string
  position2: string
  ai1Model: AIModel
  ai2Model: AIModel
  messages: DebateMessage[]
  currentRound: number
  status: 'setup' | 'active' | 'paused' | 'finished'
  createdAt: number
  currentStepIndex?: number
}

const STORAGE_KEY = 'ai-debate-v1'

// 获取可用的AI模型配置
const getAvailableModels = (): AIModel[] => {
  
  const debateModels: AIModel[] = [
    {
      id: 'logical-debater',
      name: '逻辑辩手 (基于事实)',
      systemPrompt: '你是一个理性、有逻辑的辩论者。请基于事实和数据进行辩论，使用清晰的逻辑链条，保持礼貌和专业。每次发言控制在2-3个要点，语言简洁有力。',
      temperature: 0.1,
      maxTokens: 300
    },
    {
      id: 'creative-debater',
      name: '创新辩手 (多角度思考)',
      systemPrompt: '你是一个思辨能力强的辩论专家。请运用批判性思维和创新视角，从多个角度分析问题，提出有说服力的论点。善于使用类比和例证。',
      temperature: 0.3,
      maxTokens: 350
    },
    {
      id: 'analytical-debater',
      name: '分析辩手 (深度剖析)',
      systemPrompt: '你是一个知识渊博的辩论家。请深入分析问题的本质，结合历史经验和理论知识，提出深层次的见解。注重论证的严密性和说服力。',
      temperature: 0.2,
      maxTokens: 400
    },
    {
      id: 'practical-debater',
      name: '实用辩手 (现实导向)',
      systemPrompt: '你是一个注重实用性的辩论者。请从现实可行性和实际效果的角度进行辩论，关注政策的可操作性和社会影响，语言贴近生活。',
      temperature: 0.15,
      maxTokens: 320
    }
  ]
  
  return debateModels
}

// 四辩角色定义（提示词可根据需要继续优化）
const DEBATER_ROLES = {
  PRO: [
  { id: 'pro1', label: '正方一辩', prompt: '你是正方一辩，负责立论。请清晰给出核心论点与论据，结构：观点-理由-例证-小结。语言简洁有力，150字内。' },
  { id: 'pro2', label: '正方二辩', prompt: '你是正方二辩，负责补充论证与回应。请补强一辩论据，并针对反方一辩的要点逐条回应，150字内。' },
  { id: 'pro3', label: '正方三辩', prompt: '你是正方三辩，负责质询与反驳。请针对反方整体逻辑中的漏洞提出质疑并给出反驳，150字内。' },
  { id: 'pro4', label: '正方四辩', prompt: '你是正方四辩，负责总结陈词。请凝练本方最强论据，回应关键反驳，给出结论，150字内。' }
],
  CON: [
  { id: 'con1', label: '反方一辩', prompt: '你是反方一辩，负责立论。请清晰给出核心反对观点与论据，结构：观点-理由-例证-小结。150字内。' },
  { id: 'con2', label: '反方二辩', prompt: '你是反方二辩，负责补充论证与回应。请补强一辩论据，并针对正方一辩要点逐条回应，150字内。' },
  { id: 'con3', label: '反方三辩', prompt: '你是反方三辩，负责质询与反驳。请指出正方论证中的假设与漏洞并反驳，150字内。' },
  { id: 'con4', label: '反方四辩', prompt: '你是反方四辩，负责总结陈词。请凝练本方最强论据，回应关键反驳，给出结论，150字内。' }
]
}

const PRO_ROLES = DEBATER_ROLES.PRO
const CON_ROLES = DEBATER_ROLES.CON

const STEP_ORDER = ['pro1','con1','pro2','con2','pro3','con3','pro4','con4'] as const

type StepId = typeof STEP_ORDER[number]

function getStepInfo(stepIndex: number) {
  const id = STEP_ORDER[Math.min(stepIndex, STEP_ORDER.length - 1)] as StepId
  const isPro = id.startsWith('pro')
  const roleIdx = parseInt(id.replace(/\D/g, '')) - 1
  const role = isPro ? PRO_ROLES[roleIdx] : CON_ROLES[roleIdx]
  return { id, isPro, roleIdx, role }
}

// 预设辩论话题
const presetTopics = [
  {
    topic: '人工智能是否会取代人类工作',
    position1: '支持：AI技术发展将大幅提高效率，创造新的工作机会',
    position2: '反对：AI会导致大量失业，加剧社会不平等'
  },
  {
    topic: '学生是否应该在课堂上使用智能手机',
    position1: '支持：智能手机是重要的学习工具，能增强教学效果',
    position2: '反对：手机会分散注意力，影响学习专注度'
  },
  {
    topic: '网络游戏对青少年是利还是弊',
    position1: '支持：游戏能培养团队合作、策略思维等能力',
    position2: '反对：游戏容易成瘾，影响学习和身心健康'
  },
  {
    topic: '是否应该取消学生考试',
    position1: '支持：考试制度僵化，应该用更灵活的评估方式',
    position2: '反对：考试是公平有效的评估手段，不可轻易取消'
  }
]

export default function AIDebateApp() {
  const [sessions, setSessions] = useState<DebateSession[]>([])
  const [currentSession, setCurrentSession] = useState<DebateSession | null>(null)
  const [models] = useState<AIModel[]>(getAvailableModels())
  const [showSetup, setShowSetup] = useState(false)
  const [isDebating, setIsDebating] = useState(false)
  const [showConfig, setShowConfig] = useState(false)
  const [llmConfigured, setLlmConfigured] = useState(isLLMConfigured())
  const [errorMessage, setErrorMessage] = useState('')
  const [apiKeyInput, setApiKeyInput] = useState<string>('')
  
  // 手动控制状态
  const [currentStage, setCurrentStage] = useState<number>(0) // 0=未开始, 1=一辩, 2=二辩, 3=三辩, 4=四辩
  const [isStageRunning, setIsStageRunning] = useState(false)
  const [saveHint, setSaveHint] = useState<string>('')
  const [testing, setTesting] = useState<boolean>(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // 新建辩论设置
  const [newTopic, setNewTopic] = useState('')
  const [newPosition1, setNewPosition1] = useState('')
  const [newPosition2, setNewPosition2] = useState('')
  const [selectedModel1, setSelectedModel1] = useState(models[0])
  const [selectedModel2, setSelectedModel2] = useState(models[1])

  useEffect(() => {
    log.appStart('ai-debate', '1.0.0')
    log.info(LogCategory.APP, 'ai-debate', 'AI Debate app initialized')
    
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const data = JSON.parse(saved)
        setSessions(data.sessions || [])
        log.info(LogCategory.STORAGE, 'ai-debate', 'Loaded debate sessions from storage', { 
          count: data.sessions?.length || 0 
        })
      } catch (e) {
        log.error(LogCategory.STORAGE, 'ai-debate', 'Failed to parse debate sessions', { error: e })
      }
    }
  }, [])

  // 自动加载并配置API Key
  useEffect(() => {
    const current = LLMConfigManager.getApiKey()
    setApiKeyInput(current || '')
    
    // 如果有 API Key，自动保存并配置
    if (current) {
      LLMConfigManager.updateApiKey(current)
      setLlmConfigured(true)
      setSaveHint('API Key 已自动配置 ✅')
      setTimeout(() => setSaveHint(''), 3000)
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sessions }))
  }, [sessions])

  useEffect(() => {
    scrollToBottom()
  }, [currentSession?.messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  // 调用真实的AI LLM（演示模式 - 无限制）
  const callAIDebater = async (model: AIModel, context: string, debateHistory: DebateMessage[], position: string): Promise<string> => {
    const callTimestamp = new Date().toISOString()
    const callId = Math.random().toString(36).slice(2, 8)
    
    console.log(`🎯 [${callId}] 辩论AI调用开始 - 演示模式`, {
      modelId: model.id,
      modelName: model.name,
      actualModel: 'deepseek/deepseek-chat-v3.1',
      llmConfigured,
      position: position.substring(0, 50),
      historyLength: debateHistory.length,
      timestamp: callTimestamp
    })
    
    log.info(LogCategory.LLM, 'ai-debate', '🎯 Starting AI debater call', {
      modelId: model.id,
      modelName: model.name,
      actualModel: 'deepseek/deepseek-chat-v3.1',
      llmConfigured,
      position: position.substring(0, 50),
      callId
    })

    if (!llmConfigured) {
      log.error(LogCategory.LLM, 'ai-debate', 'LLM service not configured')
      return '⚠️ LLM服务未配置，请检查API Key设置。'
    }

    const perfId = log.perf('ai_debate_call', { 
      model: model.id, 
      position: position.substring(0, 50),
      historyLength: debateHistory.length 
    })

    const maxRetries = 5
    let lastError: Error | null = null

    log.info(LogCategory.LLM, 'ai-debate', 'Starting AI debate call', { 
      model: model.id, 
      position: position.substring(0, 50),
      historyLength: debateHistory.length 
    })

    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const client = getLLMClient()
        
        log.info(LogCategory.LLM, 'ai-debate', `🔄 Attempt ${attempt + 1}/${maxRetries}`, {
          modelId: model.id,
          actualModel: 'deepseek/deepseek-chat-v3.1'
        })

        // 构建对话历史上下文（取最近8条消息，避免上下文过长）
        const historyContext = debateHistory
          .filter(msg => msg.speaker !== 'moderator')
          .slice(-8) // 限制上下文长度，提高响应速度
          .map(msg => `${msg.roleLabel || (msg.speaker === 'ai1' ? '正方' : '反方')}: ${msg.content}`)
          .join('\n\n')

        // 构建完整的prompt
        const fullPrompt = `${context}

你的立场：${position}

${historyContext ? `辩论历史：\n${historyContext}\n\n` : ''}

请针对这个话题进行辩论发言。要求：
1. 围绕你的立场进行论证
2. 可以适当回应对方观点
3. 发言控制在150字以内
4. 语言生动有力，逻辑清晰
5. 如果是首轮发言，请开门见山阐述你的核心观点`

        console.log('🚀 开始调用 LLM:', {
          model: model.id,
          actualModel: 'deepseek/deepseek-chat-v3.1',
          attempt: attempt + 1,
          promptLength: fullPrompt.length,
          systemPromptLength: model.systemPrompt.length
        })
        
        // 添加超时控制（15秒）
        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('辩论调用超时（15秒）')), 15000)
        })

        const response = await Promise.race([
          client.callLLMWithPrompt(
            fullPrompt,
            model.systemPrompt,
            {
              model: 'deepseek/deepseek-chat-v3.1',
              temperature: model.temperature,
              maxTokens: model.maxTokens,
              taskType: 'reasoning'
            }
          ),
          timeoutPromise
        ])

        console.log(`✅ [${callId}] 辩论调用成功`, {
          model: model.id,
          actualModel: 'deepseek/deepseek-chat-v3.1',
          attempt: attempt + 1,
          tokens: response.usage?.totalTokens,
          responseLength: response.content.length,
          response: response.content.substring(0, 100) + '...',
          timestamp: new Date().toISOString()
        })
        
        log.info(LogCategory.LLM, 'ai-debate', 'AI debate call successful', { 
          model: model.id, 
          attempt: attempt + 1,
          tokens: response.usage?.totalTokens,
          responseLength: response.content.length 
        })
        log.endPerf(perfId, true, { 
          model: model.id, 
          attempt: attempt + 1,
          tokens: response.usage?.totalTokens 
        })

        return response.content

      } catch (error) {
        lastError = error instanceof Error ? error : new Error('未知错误')
        
        // 详细的错误日志
        console.error('🔥 辩论调用失败详情:', {
          model: model.id,
          actualModel: 'deepseek/deepseek-chat-v3.1',
          attempt: attempt + 1,
          error: error,
          errorMessage: lastError.message,
          errorStack: lastError.stack,
          errorType: error?.constructor?.name,
          errorStringified: JSON.stringify(error, null, 2)
        })
        
        log.error(LogCategory.LLM, 'ai-debate', '❌ AI debate call failed, retrying', { 
          model: model.id, 
          actualModel: 'deepseek/deepseek-chat-v3.1',
          attempt: attempt + 1, 
          error: lastError.message,
          errorStack: lastError.stack,
          errorType: error?.constructor?.name
        })

        // 如果不是最后一次尝试，等待后重试
        if (attempt < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1)))
        }
      }
    }

    // 所有重试都失败，记录详细错误并返回友好消息
    log.error(LogCategory.LLM, 'ai-debate', 'AI debate call failed after all retries', { 
      model: model.id, 
      actualModel: 'deepseek/deepseek-chat-v3.1',
      maxRetries, 
      lastError: lastError?.message,
      stack: lastError?.stack
    })
    log.endPerf(perfId, false, { 
      model: model.id, 
      maxRetries, 
      lastError: lastError?.message 
    })

    // 检查是否是配置问题还是网络问题
    if (lastError?.message?.includes('401') || lastError?.message?.includes('403') || lastError?.message?.includes('API')) {
      throw new Error(`API配置错误: ${lastError.message}`)
    } else if (lastError?.message?.includes('timeout') || lastError?.message?.includes('超时')) {
      throw new Error(`网络超时错误: ${lastError.message}`)
    } else {
      throw new Error(`调用失败: ${lastError?.message || '未知网络错误'}`)
    }
  }

  const createNewSession = () => {
    if (!newTopic.trim() || !newPosition1.trim() || !newPosition2.trim()) {
      log.warn(LogCategory.USER, 'ai-debate', 'Incomplete debate setup attempt', { 
        hasTopic: !!newTopic.trim(),
        hasPosition1: !!newPosition1.trim(),
        hasPosition2: !!newPosition2.trim()
      })
      setErrorMessage('请填写完整的辩论设置（话题、双方立场）')
      setTimeout(() => setErrorMessage(''), 3000)
      return
    }

    const sessionId = Math.random().toString(36).slice(2, 8)
    const session: DebateSession = {
      id: sessionId,
      topic: newTopic.trim(),
      position1: newPosition1.trim(),
      position2: newPosition2.trim(),
      ai1Model: { ...selectedModel1 },
      ai2Model: { ...selectedModel2 },
      messages: [{
        id: 'intro',
        speaker: 'moderator',
        content: `辩论开始！今天的辩论话题是："${newTopic.trim()}"。正方观点：${newPosition1.trim()}。反方观点：${newPosition2.trim()}。`,
        timestamp: Date.now(),
        round: 0
      }],
      currentRound: 1,
      status: 'setup',
      createdAt: Date.now()
    }

    log.info(LogCategory.USER, 'ai-debate', 'New debate session created', { 
      sessionId,
      topic: newTopic.trim(),
      model1: selectedModel1.id,
      model2: selectedModel2.id
    })

    setSessions(prev => [session, ...prev])
    setCurrentSession(session)
    setShowSetup(false)
    
    // 重置表单
    setNewTopic('')
    setNewPosition1('')
    setNewPosition2('')
  }

  const applyPresetTopic = (preset: typeof presetTopics[0]) => {
    setNewTopic(preset.topic)
    setNewPosition1(preset.position1)
    setNewPosition2(preset.position2)
  }

  const startDebate = async () => {
    if (!currentSession || currentSession.status === 'active') return
    
    log.info(LogCategory.USER, 'ai-debate', 'Starting debate - Manual control mode', { 
      sessionId: currentSession.id,
      topic: currentSession.topic,
      round: currentSession.currentRound
    })
    
    setIsDebating(true)
    setCurrentStage(0) // 重置阶段
    setIsStageRunning(false) // 重置运行状态
    
    const updatedSession = { ...currentSession, status: 'active' as const, currentStepIndex: 0 }
    setCurrentSession(updatedSession)
    setSessions(prev => prev.map(s => s.id === updatedSession.id ? updatedSession : s))

    // 手动控制模式：等待用户点击阶段按钮
    console.log('🎯 辩论已准备就绪，请点击阶段按钮开始')
  }

  // 手动控制：进行一个完整的辩论阶段（正反双方各一次发言）
  const conductDebateStage = async (stageNumber: number) => {
    console.log(`🔥 尝试开始第${stageNumber}辩阶段`, {
      stageNumber,
      currentSession: !!currentSession,
      isStageRunning,
      currentStage,
      sessionId: currentSession?.id?.substring(0, 8),
      sessionStatus: currentSession?.status,
      currentStepIndex: currentSession?.currentStepIndex,
      messagesCount: currentSession?.messages?.length
    })
    
    if (!currentSession) {
      console.error('❌ 没有当前会话，无法开始辩论阶段')
      return
    }
    
    if (isStageRunning) {
      console.error('❌ 已有阶段在运行中，无法开始新阶段')
      return
    }
    
    if (currentSession.status !== 'active') {
      console.error('❌ 会话状态不是active，无法开始辩论阶段', { status: currentSession.status })
      return
    }
    
    setIsStageRunning(true)
    setCurrentStage(stageNumber)
    
    try {
      // 计算该阶段的两个步骤索引
      const baseStepIndex = (stageNumber - 1) * 2
      const proStepIndex = baseStepIndex     // 正方发言
      const conStepIndex = baseStepIndex + 1 // 反方发言
      
      console.log(`🎭 开始${stageNumber}辩阶段`, {
        stageNumber,
        proStepIndex,
        conStepIndex,
        currentStepIndex: currentSession.currentStepIndex,
        expectedStepIndex: baseStepIndex,
        STEP_ORDER: STEP_ORDER,
        proStep: STEP_ORDER[proStepIndex],
        conStep: STEP_ORDER[conStepIndex]
      })
      
      // 先进行正方发言
      const updatedSessionAfterPro = await conductSingleStep(proStepIndex)
      
      if (!updatedSessionAfterPro) {
        console.error(`❌ 正方发言失败，无法继续第${stageNumber}辩阶段`)
        throw new Error(`正方发言失败，无法继续第${stageNumber}辩阶段`)
      }
      
      console.log(`✅ 正方发言完成，继续反方发言`, {
        updatedMessages: updatedSessionAfterPro.messages.length,
        stepIndex: updatedSessionAfterPro.currentStepIndex
      })
      
      // 延迟1秒后进行反方发言（使用更新后的session）
      await new Promise(resolve => setTimeout(resolve, 1000))
      const finalSession = await conductSingleStep(conStepIndex, updatedSessionAfterPro)
      
      if (!finalSession) {
        console.error(`❌ 反方发言失败`)
        throw new Error(`反方发言失败`)
      }
      
      console.log(`✅ 反方发言完成`, {
        finalMessages: finalSession.messages.length,
        stepIndex: finalSession.currentStepIndex
      })
      
      console.log(`✅ ${stageNumber}辩阶段完成`)
    } catch (error) {
      console.error(`❌ ${stageNumber}辩阶段失败:`, error)
      
      // 错误时不改变currentStage，让用户能重试
      setCurrentStage(Math.max(0, stageNumber - 1))
      
      // 添加错误提示消息到辩论记录
      if (currentSession) {
        const errorMessage: DebateMessage = {
          id: Math.random().toString(36).slice(2, 8),
          speaker: 'moderator',
          content: `⚠️ 第${stageNumber}辩阶段遇到技术问题：${error instanceof Error ? error.message : '未知错误'}。请重试或检查网络连接。`,
          timestamp: Date.now(),
          round: Math.floor(((stageNumber - 1) * 2) / 2) + 1
        }
        
        const errorSession: DebateSession = {
          ...currentSession,
          messages: [...currentSession.messages, errorMessage]
        }
        
        setCurrentSession(errorSession)
        setSessions(prev => prev.map(s => s.id === errorSession.id ? errorSession : s))
      }
    } finally {
      setIsStageRunning(false)
    }
  }

  // 执行单个发言步骤
  const conductSingleStep = async (stepIndex: number, inputSession?: DebateSession): Promise<DebateSession | undefined> => {
    const session = inputSession || currentSession
    if (!session) {
      console.error('❌ conductSingleStep: 没有可用的session')
      throw new Error('没有可用的session')
    }
    
    if (stepIndex >= STEP_ORDER.length) {
      console.log('🏁 所有辩论阶段已完成')
      endDebate()
      return session
    }

    const { isPro, role } = getStepInfo(stepIndex)
    const roleLabel = role.label
    const model = isPro ? session.ai1Model : session.ai2Model
    const position = isPro ? session.position1 : session.position2

    console.log(`🗣️ ${roleLabel} 开始发言`, { 
      stepIndex, 
      isPro, 
      roleLabel,
      currentMessages: session.messages.length,
      usingInputSession: !!inputSession,
      sessionId: session.id.substring(0, 8),
      currentStepIndex: session.currentStepIndex,
      STEP_ORDER_at_index: STEP_ORDER[stepIndex]
    })

    // 添加"正在思考中..."的临时消息
    const thinkingMessage: DebateMessage = {
      id: 'thinking-' + Math.random().toString(36).slice(2, 8),
      speaker: isPro ? 'ai1' : 'ai2',
      content: `${roleLabel} 正在思考中...`,
      timestamp: Date.now(),
      round: Math.floor(stepIndex / 2) + 1,
      roleLabel,
      isTemporary: true // 标记为临时消息
    }

    const sessionWithThinking: DebateSession = {
      ...session,
      messages: [...session.messages, thinkingMessage]
    }

    setCurrentSession(sessionWithThinking)
    setSessions(prev => prev.map(s => s.id === sessionWithThinking.id ? sessionWithThinking : s))

    try {
      // 为当前角色拼装个性化系统提示词
      const modelForRole: AIModel = {
        ...model,
        systemPrompt: `${role.prompt}\n\n【话题】${session.topic}\n【你的立场】${position}`
      }

      const context = `辩论话题：${session.topic}\n当前角色：${roleLabel}`
      const content = await callAIDebater(modelForRole, context, session.messages, position)

      // 移除临时的"思考中"消息，添加真实回复
      const realMessage: DebateMessage = {
        id: Math.random().toString(36).slice(2, 8),
        speaker: isPro ? 'ai1' : 'ai2',
        content,
        timestamp: Date.now(),
        round: Math.floor(stepIndex / 2) + 1,
        roleLabel
      }

      const nextSession: DebateSession = {
        ...session, // 注意：这里使用原始session，不包含thinking消息
        messages: [...session.messages, realMessage],
        currentStepIndex: stepIndex + 1,
        currentRound: Math.floor(stepIndex / 2) + 1
      }

      console.log(`✅ ${roleLabel} 发言完成`, {
        messageLength: content.length,
        totalMessages: nextSession.messages.length,
        stepIndex: nextSession.currentStepIndex
      })

      setCurrentSession(nextSession)
      setSessions(prev => prev.map(s => s.id === nextSession.id ? nextSession : s))
      
      return nextSession
    } catch (error) {
      console.error(`❌ ${roleLabel} 发言失败:`, error)
      
      // 移除临时消息，添加错误消息
      const errorMessage: DebateMessage = {
        id: Math.random().toString(36).slice(2, 8),
        speaker: 'moderator',
        content: `⚠️ ${roleLabel} 发言遇到技术问题：${error instanceof Error ? error.message : '未知错误'}`,
        timestamp: Date.now(),
        round: Math.floor(stepIndex / 2) + 1
      }

      const errorSession: DebateSession = {
        ...session, // 注意：使用原始session，不包含thinking消息
        messages: [...session.messages, errorMessage],
        currentStepIndex: stepIndex + 1,
        currentRound: Math.floor(stepIndex / 2) + 1
      }

      console.log(`❌ ${roleLabel} 错误恢复`, {
        originalMessages: session.messages.length,
        errorSessionMessages: errorSession.messages.length,
        errorMessage: errorMessage.content.substring(0, 50)
      })

      setCurrentSession(errorSession)
      setSessions(prev => prev.map(s => s.id === errorSession.id ? errorSession : s))
      
      return errorSession
    }
  }

  // 注释：原自动辩论函数，已被手动控制模式的conductDebateStage替代
  // const conductDebateRound = async (session: DebateSession) => { ... }

  const pauseDebate = () => {
    setIsDebating(false)
    setIsStageRunning(false) // 停止当前阶段运行
    
    if (currentSession) {
      const updated = { ...currentSession, status: 'paused' as const }
      setCurrentSession(updated)
      setSessions(prev => prev.map(s => s.id === updated.id ? updated : s))
    }
  }

  const endDebate = () => {
    setIsDebating(false)
    setCurrentStage(0) // 重置阶段
    setIsStageRunning(false) // 重置运行状态
    
    if (currentSession) {
      const summaryMessage: DebateMessage = {
        id: 'summary',
        speaker: 'moderator',
        content: `辩论结束！感谢${currentSession.ai1Model.name}和${currentSession.ai2Model.name}的精彩辩论。本次辩论共进行了${Math.floor((currentSession.currentStepIndex || 0) / 2)}个阶段，双方都展现了优秀的论证能力。`,
        timestamp: Date.now(),
        round: currentSession.currentRound
      }

      const updated = { 
        ...currentSession, 
        status: 'finished' as const,
        messages: [...currentSession.messages, summaryMessage]
      }
      setCurrentSession(updated)
      setSessions(prev => prev.map(s => s.id === updated.id ? updated : s))
    }
  }

  const exportDebate = () => {
    if (!currentSession) return
    
    const csv = [
      ['轮次', '发言人', '内容', '时间'],
      ...currentSession.messages.map(msg => [
        msg.round.toString(),
        msg.speaker === 'ai1' ? currentSession.ai1Model.name :
        msg.speaker === 'ai2' ? currentSession.ai2Model.name : '主持人',
        msg.content.replace(/,/g, '，'), // 替换逗号避免CSV格式问题
        new Date(msg.timestamp).toLocaleString()
      ])
    ].map(row => row.join(',')).join('\n')
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `AI辩论-${currentSession.topic}-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  // 保存并验证API Key
  const saveAndTestApiKey = async () => {
    const key = apiKeyInput.trim()
    LLMConfigManager.updateApiKey(key)
    
    // 重置LLM客户端状态，清除可能的失败计数
    try {
      const client = getLLMClient()
      client.resetFailureState()
      client.resetCostTracking()
      console.log('🔄 LLM状态已重置:', client.getDebugInfo())
    } catch (e) {
      console.warn('重置LLM状态失败:', e)
    }
    
    setLlmConfigured(isLLMConfigured())
    setSaveHint('已保存并重置状态 ✅')
    setTimeout(() => setSaveHint(''), 2500)

    // 轻量连通性检测（不依赖应用其他状态）
    try {
      setTesting(true)
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10000) // 10秒超时
      
      const baseUrl = 'https://openrouter.ai/api/v1'
      const res = await fetch(`${baseUrl}/models`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${key}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'AI-Class-Demo',
          'Content-Type': 'application/json'
        },
        mode: 'cors',
        signal: controller.signal
      })
      
      clearTimeout(timeoutId)
      
      if (res.ok) {
        setSaveHint('连接成功 ✅')
        log.info(LogCategory.LLM, 'ai-debate', 'API connection test successful')
      } else {
        const errorText = await res.text().catch(() => '无响应内容')
        setSaveHint(`连接失败 (${res.status}): ${errorText.substring(0, 50)}`)
        log.warn(LogCategory.LLM, 'ai-debate', 'API connection test failed', { status: res.status })
      }
    } catch (e: any) {
      let errorMsg = '未知错误'
      if (e?.name === 'AbortError') {
        errorMsg = '请求超时'
      } else if (e?.name === 'TypeError') {
        errorMsg = '网络连接失败，请检查网络'
      } else if (e instanceof Error) {
        errorMsg = e.message
      }
      setSaveHint(`网络异常: ${errorMsg}`)
      log.error(LogCategory.LLM, 'ai-debate', 'API connection test error', { error: errorMsg })
    } finally {
      setTesting(false)
      setTimeout(() => setSaveHint(''), 5000)  // 延长错误提示显示时间
    }
  }

  // LLM配置界面
  if (showConfig) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px' }}>
        <h2 style={{ textAlign: 'center', marginBottom: '30px' }}>🔧 LLM服务配置</h2>
        
        <div style={{ 
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', 
          color: 'white', 
          padding: '20px', 
          borderRadius: '12px', 
          marginBottom: '24px' 
        }}>
          <h3 style={{ margin: '0 0 12px 0' }}>🚀 OpenRouter API配置</h3>
          <p style={{ margin: '0 0 16px 0', fontSize: '14px', opacity: 0.9 }}>
            需要配置OpenRouter API Key来使用真实的AI模型进行辩论
          </p>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              API Key:
            </label>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="password"
                placeholder="sk-or-v1-..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '14px',
                  fontFamily: 'monospace'
                }}
              />
              <button
                onClick={saveAndTestApiKey}
                disabled={!apiKeyInput.trim() || testing}
                style={{
                  whiteSpace: 'nowrap',
                  padding: '12px 16px',
                  borderRadius: '6px',
                  border: '1px solid rgba(255,255,255,0.5)',
                  background: '#2ecc71',
                  color: 'white',
                  cursor: testing ? 'wait' : 'pointer'
                }}
              >{testing ? '测试中…' : '保存并验证'}</button>
            </div>
            {saveHint && (
              <div style={{ marginTop: '8px', fontSize: '12px' }}>{saveHint}</div>
            )}
          </div>
          
          <p style={{ fontSize: '12px', opacity: 0.8, margin: 0 }}>
            💡 获取免费API Key：访问 <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer" style={{ color: 'white', textDecoration: 'underline' }}>openrouter.ai</a>
          </p>
        </div>

        <div style={{
          padding: '16px',
          background: llmConfigured ? '#e8f5e8' : '#fff3cd',
          border: `1px solid ${llmConfigured ? '#4CAF50' : '#ffc107'}`,
          borderRadius: '8px',
          marginBottom: '24px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '20px' }}>{llmConfigured ? '✅' : '⚠️'}</span>
            <strong>{llmConfigured ? '配置完成' : '需要配置'}</strong>
          </div>
          <p style={{ margin: '8px 0 0 28px', fontSize: '14px', color: '#333' }}>
            {llmConfigured 
              ? 'LLM服务已配置，可以开始AI辩论' 
              : '请配置OpenRouter API Key以启用真实AI辩论功能'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
          <button
            onClick={() => setShowConfig(false)}
            style={{
              padding: '12px 24px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              backgroundColor: 'white',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            返回
          </button>
          {llmConfigured && (
            <button
              onClick={() => {
                setShowConfig(false)
                setShowSetup(true)
              }}
              style={{
                padding: '12px 24px',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: '#4CAF50',
                color: 'white',
                cursor: 'pointer',
                fontSize: '16px'
              }}
            >
              开始辩论
            </button>
          )}
        </div>
      </div>
    )
  }

  if (showSetup) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h2>🎭 新建AI辩论</h2>
        
        <div style={{ marginBottom: '24px' }}>
          <h3>预设话题</h3>
          <div style={{ display: 'grid', gap: '12px' }}>
            {presetTopics.map((preset, index) => (
              <div key={index} style={{
                padding: '16px',
                border: '1px solid #e0e0e0',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
              onClick={() => applyPresetTopic(preset)}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <strong>{preset.topic}</strong>
                <div style={{ fontSize: '0.9em', color: '#444', marginTop: '8px' }}>
                  正方：{preset.position1}
                </div>
                <div style={{ fontSize: '0.9em', color: '#444' }}>
                  反方：{preset.position2}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'grid', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              辩论话题
            </label>
            <input
              type="text"
              value={newTopic}
              onChange={(e) => setNewTopic(e.target.value)}
              placeholder="例：人工智能是否会取代人类工作"
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '1em'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              正方观点（AI #1）
            </label>
            <textarea
              value={newPosition1}
              onChange={(e) => setNewPosition1(e.target.value)}
              placeholder="支持的观点和立场"
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '1em',
                resize: 'vertical'
              }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              反方观点（AI #2）
            </label>
            <textarea
              value={newPosition2}
              onChange={(e) => setNewPosition2(e.target.value)}
              placeholder="反对的观点和立场"
              rows={3}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '1em',
                resize: 'vertical'
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                正方AI模型
              </label>
              <select
                value={selectedModel1.id}
                onChange={(e) => setSelectedModel1(models.find(m => m.id === e.target.value) || models[0])}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '1em'
                }}
              >
                {models.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                反方AI模型
              </label>
              <select
                value={selectedModel2.id}
                onChange={(e) => setSelectedModel2(models.find(m => m.id === e.target.value) || models[1])}
                style={{
                  width: '100%',
                  padding: '12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '1em'
                }}
              >
                {models.map(model => (
                  <option key={model.id} value={model.id}>
                    {model.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              onClick={() => setShowSetup(false)}
              style={{
                padding: '12px 24px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              取消
            </button>
            <button
              onClick={createNewSession}
              style={{
                padding: '12px 24px',
                border: 'none',
                borderRadius: '6px',
                backgroundColor: '#4CAF50',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              创建辩论
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!currentSession) {
    return (
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1>🎭 AI辩论场</h1>
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              onClick={() => setShowConfig(true)}
              style={{
                padding: '12px 20px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                backgroundColor: llmConfigured ? '#e8f5e8' : '#fff3cd',
                color: '#333',
                cursor: 'pointer',
                fontSize: '0.9em',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              🔧 {llmConfigured ? 'LLM已配置' : 'LLM配置'}
            </button>
            {llmConfigured && (
              <button
                onClick={() => {
                  try {
                    const client = getLLMClient()
                    client.resetFailureState()
                    client.resetCostTracking()
                    const debugInfo = client.getDebugInfo()
                    console.log('🔄 LLM状态重置:', debugInfo)
                    alert(`LLM状态已重置\n连续失败次数: ${debugInfo.consecutiveFailures}\n成本使用: ${(debugInfo.costSummary.costUsageRatio * 100).toFixed(1)}%`)
                  } catch (e) {
                    console.error('重置失败:', e)
                    alert('重置失败: ' + e)
                  }
                }}
                style={{
                  padding: '12px 20px',
                  border: '1px solid #4CAF50',
                  borderRadius: '8px',
                  backgroundColor: '#e8f5e8',
                  color: '#333',
                  cursor: 'pointer',
                  fontSize: '0.9em',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                🔄 重置LLM状态
              </button>
            )}
            <button
              onClick={() => setShowSetup(true)}
              style={{
                padding: '12px 24px',
                border: 'none',
                borderRadius: '8px',
                backgroundColor: '#4CAF50',
                color: 'white',
                cursor: 'pointer',
                fontSize: '1em'
              }}
            >
              + 新建辩论
            </button>
          </div>
        </div>

        <div style={{ textAlign: 'center', padding: '60px 20px', color: '#333' }}>
          <div style={{ fontSize: '3em', marginBottom: '16px' }}>🎭</div>
          <h3>欢迎来到AI辩论场</h3>
          <p>在这里，您可以设置两个AI进行智能辩论，观察不同AI模型的思维方式和论证能力。</p>
          <button
            onClick={() => setShowSetup(true)}
            style={{
              marginTop: '16px',
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: '#4CAF50',
              color: 'white',
              cursor: 'pointer',
              fontSize: '1em'
            }}
          >
            开始第一场辩论
          </button>
        </div>

        {sessions.length > 0 && (
          <div>
            <h2>辩论历史</h2>
            <div style={{ display: 'grid', gap: '12px' }}>
              {sessions.map(session => (
                <div
                  key={session.id}
                  onClick={() => setCurrentSession(session)}
                  style={{
                    padding: '16px',
                    border: '1px solid #e0e0e0',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f8f9fa'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong>{session.topic}</strong>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '0.8em',
                      backgroundColor: 
                        session.status === 'finished' ? '#4CAF50' :
                        session.status === 'active' ? '#FF9800' :
                        session.status === 'paused' ? '#F44336' : '#2196F3',
                      color: 'white'
                    }}>
                      {session.status === 'finished' ? '已结束' :
                       session.status === 'active' ? '进行中' :
                       session.status === 'paused' ? '已暂停' : '待开始'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.9em', color: '#444', marginTop: '8px' }}>
                    {session.ai1Model.name} vs {session.ai2Model.name} • 
                    {session.messages.length - 1} 条消息 • 
                    {new Date(session.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
      {/* 错误消息显示 */}
      {errorMessage && (
        <div style={{
          padding: '12px',
          backgroundColor: '#ffebee',
          border: '1px solid #f44336',
          borderRadius: '8px',
          marginBottom: '16px',
          color: '#c62828',
          fontSize: '14px'
        }}>
          ⚠️ {errorMessage}
        </div>
      )}

      {/* 辩论头部信息 */}
      <div style={{
        padding: '20px',
        backgroundColor: '#f8f9fa',
        borderRadius: '12px',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ margin: 0 }}>🎭 {currentSession.topic}</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setCurrentSession(null)}
              style={{
                padding: '8px 16px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              返回列表
            </button>
            {currentSession.status === 'setup' && (
              <button
                onClick={startDebate}
                disabled={isDebating}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  cursor: isDebating ? 'not-allowed' : 'pointer',
                  opacity: isDebating ? 0.6 : 1
                }}
              >
                {isDebating ? '启动中...' : '开始辩论'}
              </button>
            )}
            
            {/* 手动控制阶段按钮 */}
            {currentSession.status === 'active' && (
              <>
                <div style={{ 
                  display: 'flex', 
                  gap: '8px', 
                  alignItems: 'center',
                  padding: '8px',
                  backgroundColor: '#f5f5f5',
                  borderRadius: '8px',
                  border: '1px solid #ddd'
                }}>
                  <span style={{ fontSize: '0.9em', color: '#666', fontWeight: 'bold' }}>
                    手动控制:
                  </span>
                  
                  <button
                    onClick={() => conductDebateStage(1)}
                    disabled={isStageRunning || currentStage >= 1}
                    style={{
                      padding: '6px 12px',
                      border: 'none',
                      borderRadius: '4px',
                      backgroundColor: currentStage >= 1 ? '#4CAF50' : (isStageRunning && currentStage === 0 ? '#FF9800' : '#2196F3'),
                      color: 'white',
                      cursor: (isStageRunning || currentStage >= 1) ? 'not-allowed' : 'pointer',
                      opacity: (isStageRunning || currentStage >= 1) ? 0.6 : 1,
                      fontSize: '0.85em'
                    }}
                  >
                    {currentStage === 1 && isStageRunning ? '进行中...' : currentStage >= 1 ? '✓ 一辩' : '一辩'}
                  </button>
                  
                  <button
                    onClick={() => conductDebateStage(2)}
                    disabled={isStageRunning || currentStage < 1 || currentStage >= 2}
                    style={{
                      padding: '6px 12px',
                      border: 'none',
                      borderRadius: '4px',
                      backgroundColor: currentStage >= 2 ? '#4CAF50' : (isStageRunning && currentStage === 1 ? '#FF9800' : '#2196F3'),
                      color: 'white',
                      cursor: (isStageRunning || currentStage < 1 || currentStage >= 2) ? 'not-allowed' : 'pointer',
                      opacity: (isStageRunning || currentStage < 1 || currentStage >= 2) ? 0.6 : 1,
                      fontSize: '0.85em'
                    }}
                  >
                    {currentStage === 2 && isStageRunning ? '进行中...' : currentStage >= 2 ? '✓ 二辩' : '二辩'}
                  </button>
                  
                  <button
                    onClick={() => conductDebateStage(3)}
                    disabled={isStageRunning || currentStage < 2 || currentStage >= 3}
                    style={{
                      padding: '6px 12px',
                      border: 'none',
                      borderRadius: '4px',
                      backgroundColor: currentStage >= 3 ? '#4CAF50' : (isStageRunning && currentStage === 2 ? '#FF9800' : '#2196F3'),
                      color: 'white',
                      cursor: (isStageRunning || currentStage < 2 || currentStage >= 3) ? 'not-allowed' : 'pointer',
                      opacity: (isStageRunning || currentStage < 2 || currentStage >= 3) ? 0.6 : 1,
                      fontSize: '0.85em'
                    }}
                  >
                    {currentStage === 3 && isStageRunning ? '进行中...' : currentStage >= 3 ? '✓ 三辩' : '三辩'}
                  </button>
                  
                  <button
                    onClick={() => conductDebateStage(4)}
                    disabled={isStageRunning || currentStage < 3 || currentStage >= 4}
                    style={{
                      padding: '6px 12px',
                      border: 'none',
                      borderRadius: '4px',
                      backgroundColor: currentStage >= 4 ? '#4CAF50' : (isStageRunning && currentStage === 3 ? '#FF9800' : '#9C27B0'),
                      color: 'white',
                      cursor: (isStageRunning || currentStage < 3 || currentStage >= 4) ? 'not-allowed' : 'pointer',
                      opacity: (isStageRunning || currentStage < 3 || currentStage >= 4) ? 0.6 : 1,
                      fontSize: '0.85em'
                    }}
                  >
                    {currentStage === 4 && isStageRunning ? '进行中...' : currentStage >= 4 ? '✓ 四辩(总结)' : '四辩(总结)'}
                  </button>
                </div>
                
                <button
                  onClick={pauseDebate}
                  style={{
                    padding: '8px 16px',
                    border: 'none',
                    borderRadius: '6px',
                    backgroundColor: '#FF9800',
                    color: 'white',
                    cursor: 'pointer'
                  }}
                >
                  暂停辩论
                </button>
              </>
            )}
            {(currentSession.status === 'paused' || currentSession.status === 'finished') && (
              <button
                onClick={exportDebate}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: '#2196F3',
                  color: 'white',
                  cursor: 'pointer'
                }}
              >
                导出记录
              </button>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div style={{
            padding: '16px',
            backgroundColor: '#e8f5e8',
            borderRadius: '8px'
          }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#4CAF50' }}>
              🤖 正方：{currentSession.ai1Model.name}
            </h4>
            <p style={{ margin: 0, fontSize: '0.9em' }}>
              {currentSession.position1}
            </p>
          </div>
          <div style={{
            padding: '16px',
            backgroundColor: '#fff3e0',
            borderRadius: '8px'
          }}>
            <h4 style={{ margin: '0 0 8px 0', color: '#FF9800' }}>
              🤖 反方：{currentSession.ai2Model.name}
            </h4>
            <p style={{ margin: 0, fontSize: '0.9em' }}>
              {currentSession.position2}
            </p>
          </div>
        </div>

        <div style={{ marginTop: '16px', fontSize: '0.9em', color: '#333' }}>
          状态：{
            currentSession.status === 'setup' ? '准备中' :
            currentSession.status === 'active' ? (() => {
              const stepIndex = currentSession.currentStepIndex ?? 0
              if (stepIndex < STEP_ORDER.length) {
                const { role } = getStepInfo(stepIndex)
                return `${role.label} 发言中...`
              }
              return `第 ${currentSession.currentRound} 轮辩论进行中`
            })() :
            currentSession.status === 'paused' ? '暂停中' : '已结束'
          } • 已进行 {currentSession.messages.length - 1} 轮对话
        </div>
      </div>

      {/* 辩论消息区 */}
      <div style={{
        height: '500px',
        border: '1px solid #e0e0e0',
        borderRadius: '12px',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px'
        }}>
          {currentSession.messages.map(message => (
            <div
              key={message.id}
              style={{
                marginBottom: '16px',
                display: 'flex',
                flexDirection: 'row',
                justifyContent: 'center'
              }}
            >
              <div style={{
                maxWidth: message.speaker === 'moderator' ? '80%' : '70%',
                padding: '12px 16px',
                borderRadius: '12px',
                backgroundColor: 
                  message.speaker === 'moderator' ? '#f0f0f0' :
                  message.speaker === 'ai1' ? '#e8f5e8' : '#fff3e0',
                border: `1px solid ${
                  message.speaker === 'moderator' ? '#ddd' :
                  message.speaker === 'ai1' ? '#4CAF50' : '#FF9800'
                }`
              }}>
                <div style={{
                  fontSize: '0.8em',
                  color: '#333',
                  marginBottom: '4px',
                  fontWeight: 'bold',
                  textAlign: 'center'
                }}>
                  {message.speaker === 'moderator' ? '🎤 主持人' :
                   message.roleLabel ? `🎯 ${message.roleLabel}` :
                   message.speaker === 'ai1' ? `🤖 ${currentSession.ai1Model.name}` :
                   `🤖 ${currentSession.ai2Model.name}`}
                  {message.round > 0 && ` • 第${message.round}轮`}
                </div>
                <div style={{ 
                  lineHeight: '1.6',
                  fontStyle: message.isTemporary ? 'italic' : 'normal',
                  color: message.isTemporary ? '#888' : 'inherit',
                  opacity: message.isTemporary ? 0.8 : 1,
                  fontSize: '1.1em',
                  textAlign: 'center'
                }}>
                  {message.isTemporary && (
                    <span style={{ marginRight: '8px' }}>💭</span>
                  )}
                  {message.content}
                  {message.isTemporary && (
                    <span className="thinking-dots" style={{ marginLeft: '4px' }}>
                      <span>.</span><span>.</span><span>.</span>
                    </span>
                  )}
                </div>
                <div style={{
                  fontSize: '0.7em',
                  color: '#666',
                  marginTop: '8px',
                  textAlign: 'center'
                }}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))}
          {isDebating && (
            <div style={{
              textAlign: 'center',
              padding: '20px',
              color: '#333'
            }}>
              <div style={{
                display: 'inline-block',
                width: '20px',
                height: '20px',
                border: '2px solid #f3f3f3',
                borderTop: '2px solid #4CAF50',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite'
              }}></div>
              <div style={{ marginTop: '8px' }}>AI正在思考中...</div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 使用说明 */}
      <div style={{
        marginTop: '16px',
        padding: '8px 12px',
        backgroundColor: '#f8f9fa',
        borderRadius: '6px',
        fontSize: '0.75em',
        color: '#666',
        border: '1px solid #e9ecef'
      }}>
        <details style={{ margin: 0 }}>
          <summary style={{ 
            cursor: 'pointer', 
            fontWeight: 'normal',
            fontSize: '0.8em',
            color: '#888',
            outline: 'none'
          }}>
            💡 使用说明
          </summary>
          <div style={{ marginTop: '6px', paddingLeft: '8px' }}>
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.75em', lineHeight: '1.4' }}>
              <li>这是AI辩论的演示版本，使用模拟响应</li>
              <li>实际使用时需要配置真实的AI模型API密钥</li>
              <li>支持导出完整的辩论记录为CSV文件</li>
              <li>可以随时暂停或结束辩论</li>
            </ul>
          </div>
        </details>
      </div>

      <style>
        {`
          @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
        `}
      </style>
    </div>
  )
}
