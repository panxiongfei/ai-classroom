import { useState } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'
import './QuestionCoachApp.css'

export default function QuestionCoachApp() {
  const [topic, setTopic] = useState('如何提高数学成绩？')
  const [steps, setSteps] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [generatedPrompt, setGeneratedPrompt] = useState('')
  const [llmAnswer, setLlmAnswer] = useState('')
  const [answerLoading, setAnswerLoading] = useState(false)
  const configured = isLLMConfigured()

  const run = async () => {
    setLoading(true)
    setSteps([])
    setGeneratedPrompt('')
    setLlmAnswer('')
    
    try {
      if (!configured) {
        setSteps(['把问题具体化（哪一科/哪类题）','每天10道定向练习并复盘错误','遇到卡点先复述问题→拆分小问题'])
      } else {
        const client = getLLMClient()
        const systemPrompt = '你是学习教练，擅长把"大问题"拆成循序渐进的小问题和行动。用中文，最多6步，每步不超过18字。直接输出每步一行文本。'
        const userPrompt = `主题：${topic}\n请给出循序提问与行动步骤：`
        
        const res = await client.callLLMWithPrompt(userPrompt, systemPrompt, { 
          taskType: 'analysis', 
          temperature: 0.2, 
          maxTokens: 220, 
          model: 'deepseek/deepseek-chat-v3.1' 
        })
        
        const lines = (res?.content || '').split(/\n|；|。/).map(s=>s.trim()).filter(Boolean).slice(0,6)
        setSteps(lines.length ? lines : ['先把问题具体化','制定可执行的小目标'])
      }
    } catch (error) {
      console.error('生成步骤失败:', error)
      setSteps(['先把问题具体化','制定可执行的小目标'])
    } finally { 
      setLoading(false) 
    }
  }

  const generatePrompt = () => {
    if (steps.length === 0) {
      alert('请先生成行动步骤')
      return
    }

    const prompt = `问题：${topic}

行动步骤：
${steps.map((step, index) => `${index + 1}. ${step}`).join('\n')}

请针对以上问题和步骤，提供详细的解答和具体的实施建议：`

    setGeneratedPrompt(prompt)
  }

  const callLLMForAnswer = async () => {
    if (!generatedPrompt) {
      alert('请先生成完整Prompt')
      return
    }

    setAnswerLoading(true)
    setLlmAnswer('')

    try {
      if (!configured) {
        setLlmAnswer(`针对"${topic}"这个问题，这里是一个示例回答：

1. **分析当前数学学习难点**
   - 确定具体薄弱知识点（如函数、几何、代数等）
   - 分析错题类型和出错原因
   - 评估当前学习方法的有效性

2. **制定每日固定学习时间表**
   - 建议每天至少1小时专门数学时间
   - 分配：40分钟新知识学习 + 20分钟复习巩固
   - 选择注意力最集中的时间段

3. **练习基础题型巩固知识点**
   - 从基础题开始，确保概念理解清晰
   - 每个知识点至少练习10-15道基础题
   - 重点关注解题步骤的逻辑性

4. **攻克错题并总结解题方法**
   - 建立错题本，记录错误原因和正确解法
   - 每周复习一次错题本
   - 总结相似题型的解题模板

5. **定期模拟测试检验进步**
   - 每两周进行一次模拟测试
   - 记录得分和用时，追踪进步情况
   - 根据测试结果调整学习重点

6. **调整策略持续优化学习**
   - 根据学习效果及时调整方法
   - 寻求老师或同学的建议
   - 保持积极心态，相信持续努力必有收获

**注意：当前为离线示例回答，请配置LLM后获取个性化建议。**`)
      } else {
        const client = getLLMClient()
        const systemPrompt = '你是一位经验丰富的学习顾问，擅长提供具体可行的学习建议。请针对用户的问题和步骤，给出详细、实用的解答和实施指导。回答要条理清晰、具体可操作。'
        
        const res = await client.callLLMWithPrompt(generatedPrompt, systemPrompt, {
          taskType: 'reasoning',
          temperature: 0.7,
          maxTokens: 1000,
          model: 'deepseek/deepseek-chat-v3.1'
        })

        setLlmAnswer(res?.content || '抱歉，无法获取回答，请重试。')
      }
    } catch (error) {
      console.error('LLM调用失败:', error)
      setLlmAnswer('调用AI服务时发生错误，请检查网络连接或稍后重试。')
    } finally {
      setAnswerLoading(false)
    }
  }

  return (
    <div className="question-coach">
      <h2>❓ 提问助手（循序提问法）</h2>
      <p className="description">把"大问题"拆成 3-6 个可执行的小问题/步骤，聚焦下一步行动。</p>
      
      <div className="input-panel">
        <input 
          value={topic} 
          onChange={e => setTopic(e.target.value)} 
          placeholder="请输入你的问题或目标..."
          aria-label="问题或目标输入"
        />
        <button 
          className="btn btn-primary generate-button" 
          onClick={run} 
          disabled={loading}
        >
          {loading ? (
            <span className="loading-text">
              <span className="loading-spinner"></span>
              生成中...
            </span>
          ) : (
            '🎯 生成步骤'
          )}
        </button>
      </div>
      
      <div className="steps-container">
        <h3>
          📋 行动步骤
          {steps.length > 0 && <span>({steps.length} 步)</span>}
        </h3>
        
        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            正在分析问题，生成行动步骤...
          </div>
        ) : steps.length > 0 ? (
          <ol className="steps-list">
            {steps.map((step, index) => (
              <li key={index}>{step}</li>
            ))}
          </ol>
        ) : (
          <div className="empty-state">
            <div className="icon">💡</div>
            <div className="title">等待输入</div>
            <div className="subtitle">
              输入您的问题或目标，我们将帮您拆解成可执行的步骤
            </div>
          </div>
        )}
      </div>
      
      {!configured && (
        <div className="offline-notice">
          <span className="icon">⚠️</span>
          尚未配置AI，当前展示离线示例步骤。
        </div>
      )}

      {/* 新增：生成完整Prompt区域 */}
      {steps.length > 0 && (
        <div className="prompt-section">
          <div className="section-header">
            <h3>📝 完整Prompt生成</h3>
            <button 
              className="btn btn-secondary"
              onClick={generatePrompt}
              disabled={loading}
            >
              🎯 生成完整Prompt
            </button>
          </div>
          
          {generatedPrompt && (
            <div className="prompt-display">
              <h4>生成的Prompt：</h4>
              <div className="prompt-content">
                <pre>{generatedPrompt}</pre>
              </div>
              
              <div className="llm-actions">
                <button 
                  className="btn btn-primary llm-call-button"
                  onClick={callLLMForAnswer}
                  disabled={answerLoading || !configured}
                >
                  {answerLoading ? (
                    <span className="loading-text">
                      <span className="loading-spinner"></span>
                      AI思考中...
                    </span>
                  ) : (
                    '🤖 调用大模型'
                  )}
                </button>
                {!configured && (
                  <span className="config-hint">请先配置LLM以启用AI功能</span>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 新增：LLM回答区域 */}
      {llmAnswer && (
        <div className="answer-section">
          <h3>🎓 AI详细解答</h3>
          <div className="answer-content">
            <div className="answer-text">
              {llmAnswer.split('\n').map((line, index) => (
                <p key={index}>{line}</p>
              ))}
            </div>
          </div>
        </div>
      )}

      {answerLoading && (
        <div className="answer-loading">
          <div className="loading-spinner-large"></div>
          <p>AI正在为您生成详细解答，请稍候...</p>
        </div>
      )}
    </div>
  )
}


