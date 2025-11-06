import { useState, useEffect } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'

// 预设提示词模板
const PROMPT_TEMPLATES = [
  {
    name: '创意写作',
    icon: '✍️',
    prompt: '写一个关于[主题]的短故事，要求情节有趣，人物鲜明，结局出人意料。',
    description: '适合生成创意故事、诗歌、小说等'
  },
  {
    name: '问题解答',
    icon: '❓',
    prompt: '请解释[概念]的原理和应用场景，并举例说明。',
    description: '适合科普、教育、知识问答'
  },
  {
    name: '代码生成',
    icon: '💻',
    prompt: '用[语言]编写一个[功能]的程序，要求代码简洁高效，并添加注释。',
    description: '适合编程辅助、算法实现'
  },
  {
    name: '数据分析',
    icon: '📊',
    prompt: '分析以下数据：[数据]，找出规律和趋势，并提供优化建议。',
    description: '适合商业分析、市场研究'
  },
  {
    name: '教学辅导',
    icon: '📚',
    prompt: '以初中生能理解的方式解释[概念]，并提供练习题目。',
    description: '适合教育辅导、知识普及'
  }
]

// 可用模型列表
const AVAILABLE_MODELS = [
  { id: 'qwen/qwen-2.5-72b-instruct:free', name: 'Qwen 2.5 72B', icon: '🐉' },
  { id: 'meta-llama/llama-3.3-70b-instruct:free', name: 'Llama 3.3 70B', icon: '🦙' },
  { id: 'deepseek/deepseek-chat:free', name: 'DeepSeek Chat', icon: '🧠' },
  { id: 'microsoft/wizardlm-2-8x22b:free', name: 'WizardLM 2', icon: '🧙' }
]

interface TestResult {
  id: string
  model: string
  modelName: string
  prompt: string
  response: string
  executionTime: number
  timestamp: number
  rating?: number
}

interface SavedPrompt {
  id: string;
  name: string;
  prompt: string;
  timestamp: number;
}

export default function PromptTesterApp() {
  const [isConfigured, setIsConfigured] = useState(isLLMConfigured())
  const [currentPrompt, setCurrentPrompt] = useState('')
  const [selectedTemplate, setSelectedTemplate] = useState('')
  const [selectedModels, setSelectedModels] = useState<string[]>(['qwen/qwen-2.5-72b-instruct:free'])
  const [isTesting, setIsTesting] = useState(false)
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [showComparison, setShowComparison] = useState(false)
  const [savedPrompts, setSavedPrompts] = useState<SavedPrompt[]>([])

  // 检查配置状态
  useEffect(() => {
    setIsConfigured(isLLMConfigured())
  }, [])

  // 加载保存的提示词
  useEffect(() => {
    const saved = localStorage.getItem('prompt-tester-saved')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setSavedPrompts(parsed.slice(0, 10)) // 只保留最近10个
      } catch (e) {
        console.warn('Failed to load saved prompts:', e)
      }
    }
  }, [])

  // 使用预设模板
  const applyTemplate = (template: typeof PROMPT_TEMPLATES[0]) => {
    setCurrentPrompt(template.prompt)
    setSelectedTemplate(template.name)
  }

  // 保存提示词
  const savePrompt = () => {
    if (!currentPrompt.trim()) return

    const newSaved = [{
      id: Date.now().toString(),
      name: selectedTemplate || '自定义提示词',
      prompt: currentPrompt,
      timestamp: Date.now()
    }, ...savedPrompts].slice(0, 10)

    setSavedPrompts(newSaved)
    localStorage.setItem('prompt-tester-saved', JSON.stringify(newSaved))
    alert('提示词已保存！')
  }

  // 加载保存的提示词
  const loadSavedPrompt = (saved: SavedPrompt) => {
    setCurrentPrompt(saved.prompt)
    setSelectedTemplate(saved.name)
  }

  // 开始测试
  const startTest = async () => {
    if (!currentPrompt.trim()) {
      alert('请输入提示词')
      return
    }

    if (selectedModels.length === 0) {
      alert('请至少选择一个AI模型')
      return
    }

    if (!isConfigured) {
      alert('请先配置LLM服务（OpenRouter API Key）')
      return
    }

    setIsTesting(true)
    setShowComparison(false)
    const newResults: TestResult[] = []

    try {
      const client = getLLMClient()

      // 并发测试所有选中的模型
      const testPromises = selectedModels.map(async (modelId) => {
        const startTime = Date.now()
        try {
          const response = await client.callLLMWithPrompt(
            currentPrompt,
            undefined,
            {
              model: modelId,
              temperature: 0.7,
              taskType: 'creative'
            }
          )

          const executionTime = Date.now() - startTime
          const modelInfo = AVAILABLE_MODELS.find(m => m.id === modelId)

          return {
            id: `${modelId}-${Date.now()}`,
            model: modelId,
            modelName: modelInfo?.name || modelId,
            prompt: currentPrompt,
            response: response.content,
            executionTime,
            timestamp: Date.now()
          } as TestResult

        } catch (error) {
          console.error(`测试模型 ${modelId} 失败:`, error)
          const modelInfo = AVAILABLE_MODELS.find(m => m.id === modelId)
          return {
            id: `${modelId}-${Date.now()}`,
            model: modelId,
            modelName: modelInfo?.name || modelId,
            prompt: currentPrompt,
            response: `❌ 测试失败：${error instanceof Error ? error.message : '未知错误'}`,
            executionTime: Date.now() - startTime,
            timestamp: Date.now()
          } as TestResult
        }
      })

      const results = await Promise.all(testPromises)
      newResults.push(...results)

    } catch (error) {
      console.error('批量测试失败:', error)
    } finally {
      setIsTesting(false)
    }

    setTestResults(newResults)
    setShowComparison(true)
  }

  // 评分结果
  const rateResult = (resultId: string, rating: number) => {
    setTestResults(prev => prev.map(result =>
      result.id === resultId ? { ...result, rating } : result
    ))
  }

  // 复制响应
  const copyResponse = async (response: string) => {
    try {
      await navigator.clipboard.writeText(response)
      alert('响应已复制到剪贴板！')
    } catch (err) {
      console.error('复制失败:', err)
    }
  }

  if (!isConfigured) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px', textAlign: 'center' }}>
        <h2>⚠️ 需要配置LLM服务</h2>
        <p style={{ color: '#444', marginBottom: '20px' }}>
          提示词测试工具需要配置OpenRouter API Key才能使用
        </p>
        <button
          onClick={() => window.location.href = '/app/ai-debate'}
          style={{
            padding: '12px 24px',
            backgroundColor: '#4CAF50',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '16px'
          }}
        >
          前往AI辩论配置页面
        </button>
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* 标题 */}
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h1 style={{ marginBottom: '8px' }}>🧪 AI提示词测试实验室</h1>
        <p style={{ color: '#444', margin: 0 }}>
          测试和优化你的AI提示词，在多个模型间进行对比
        </p>
      </div>

      {/* 提示词输入区域 */}
      <div style={{ marginBottom: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h2 style={{ margin: 0 }}>📝 提示词编辑</h2>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={savePrompt}
              disabled={!currentPrompt.trim()}
              style={{
                padding: '8px 16px',
                border: '1px solid #4CAF50',
                borderRadius: '6px',
                backgroundColor: 'white',
                color: '#4CAF50',
                cursor: currentPrompt.trim() ? 'pointer' : 'not-allowed',
                fontSize: '14px'
              }}
            >
              💾 保存
            </button>
          </div>
        </div>

        {/* 预设模板 */}
        <div style={{ marginBottom: '16px' }}>
          <h3 style={{ marginBottom: '8px', fontSize: '16px' }}>🎯 快速模板</h3>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '8px'
          }}>
            {PROMPT_TEMPLATES.map((template, index) => (
              <button
                key={index}
                onClick={() => applyTemplate(template)}
                style={{
                  padding: '12px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  backgroundColor: selectedTemplate === template.name ? '#e8f5e8' : 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = selectedTemplate === template.name ? '#e8f5e8' : '#f8f9fa'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = selectedTemplate === template.name ? '#e8f5e8' : 'white'
                }}
              >
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                  {template.icon} {template.name}
                </div>
                <div style={{ fontSize: '12px', color: '#444' }}>
                  {template.description}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* 提示词输入框 */}
        <textarea
          value={currentPrompt}
          onChange={(e) => setCurrentPrompt(e.target.value)}
          placeholder="输入你的提示词，或者使用上面的模板..."
          rows={6}
          style={{
            width: '100%',
            padding: '16px',
            border: '2px solid #e0e0e0',
            borderRadius: '12px',
            fontSize: '16px',
            lineHeight: '1.5',
            resize: 'vertical',
            outline: 'none',
            transition: 'border-color 0.3s ease'
          }}
          onFocus={(e) => e.target.style.borderColor = '#4CAF50'}
          onBlur={(e) => e.target.style.borderColor = '#e0e0e0'}
        />

        {/* 字符统计 */}
        <div style={{ textAlign: 'right', marginTop: '8px', fontSize: '14px', color: '#444' }}>
          {currentPrompt.length} 字符
        </div>
      </div>

      {/* 模型选择 */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '12px' }}>🤖 选择测试模型</h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '8px'
        }}>
          {AVAILABLE_MODELS.map(model => (
            <label
              key={model.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '12px',
                border: `2px solid ${selectedModels.includes(model.id) ? '#4CAF50' : '#e0e0e0'}`,
                borderRadius: '8px',
                backgroundColor: selectedModels.includes(model.id) ? '#f0f8f0' : 'white',
                cursor: 'pointer',
                transition: 'all 0.2s ease'
              }}
            >
              <input
                type="checkbox"
                checked={selectedModels.includes(model.id)}
                onChange={(e) => {
                  if (e.target.checked) {
                    setSelectedModels([...selectedModels, model.id])
                  } else {
                    setSelectedModels(selectedModels.filter(id => id !== model.id))
                  }
                }}
                style={{ marginRight: '8px' }}
              />
              <span style={{ fontSize: '18px', marginRight: '8px' }}>{model.icon}</span>
              <span style={{ fontWeight: 'bold' }}>{model.name}</span>
            </label>
          ))}
        </div>

        <div style={{ marginTop: '12px', textAlign: 'right' }}>
          <button
            onClick={startTest}
            disabled={isTesting || !currentPrompt.trim() || selectedModels.length === 0}
            style={{
              padding: '14px 28px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: isTesting ? '#ccc' : '#4CAF50',
              color: 'white',
              cursor: isTesting || !currentPrompt.trim() || selectedModels.length === 0 ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {isTesting ? '🧪 测试中...' : `🚀 开始测试 (${selectedModels.length} 个模型)`}
          </button>
        </div>
      </div>

      {/* 测试结果 */}
      {showComparison && testResults.length > 0 && (
        <div style={{ marginBottom: '24px' }}>
          <h2 style={{ marginBottom: '16px' }}>📊 测试结果对比</h2>

          <div style={{
            display: 'grid',
            gap: '16px'
          }}>
            {testResults.map(result => (
              <div
                key={result.id}
                style={{
                  border: '1px solid #e0e0e0',
                  borderRadius: '12px',
                  padding: '20px',
                  backgroundColor: 'white'
                }}
              >
                {/* 模型信息 */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '16px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '20px' }}>
                      {AVAILABLE_MODELS.find(m => m.id === result.model)?.icon || '🤖'}
                    </span>
                    <h3 style={{ margin: 0 }}>{result.modelName}</h3>
                    <span style={{
                      fontSize: '12px',
                      color: '#444',
                      backgroundColor: '#f0f0f0',
                      padding: '2px 6px',
                      borderRadius: '4px'
                    }}>
                      {result.executionTime}ms
                    </span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {/* 评分 */}
                    <div style={{ display: 'flex', gap: '4px' }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          onClick={() => rateResult(result.id, star)}
                          style={{
                            border: 'none',
                            background: 'none',
                            cursor: 'pointer',
                            fontSize: '18px',
                            color: result.rating && result.rating >= star ? '#FFD700' : '#ddd'
                          }}
                        >
                          ★
                        </button>
                      ))}
                    </div>

                    {/* 复制按钮 */}
                    <button
                      onClick={() => copyResponse(result.response)}
                      style={{
                        padding: '6px 12px',
                        border: '1px solid #4CAF50',
                        borderRadius: '6px',
                        backgroundColor: 'white',
                        color: '#4CAF50',
                        cursor: 'pointer',
                        fontSize: '14px'
                      }}
                    >
                      📋 复制
                    </button>
                  </div>
                </div>

                {/* 响应内容 */}
                <div style={{
                  backgroundColor: '#f8f9fa',
                  padding: '16px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  lineHeight: '1.6',
                  whiteSpace: 'pre-wrap',
                  maxHeight: '300px',
                  overflow: 'auto'
                }}>
                  {result.response}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 保存的提示词 */}
      {savedPrompts.length > 0 && (
        <div>
          <h3 style={{ marginBottom: '12px' }}>💾 保存的提示词</h3>
          <div style={{
            display: 'grid',
            gap: '8px'
          }}>
            {savedPrompts.map(saved => (
              <button
                key={saved.id}
                onClick={() => loadSavedPrompt(saved)}
                style={{
                  padding: '12px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8f9fa'
                  e.currentTarget.style.borderColor = '#4CAF50'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'white'
                  e.currentTarget.style.borderColor = '#e0e0e0'
                }}
              >
                <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
                  {saved.name}
                </div>
                <div style={{ fontSize: '12px', color: '#444', marginBottom: '8px' }}>
                  {saved.prompt.slice(0, 100)}...
                </div>
                <div style={{ fontSize: '11px', color: '#888' }}>
                  {new Date(saved.timestamp).toLocaleString()}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
