import { useState, useEffect } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'

// 支持的编程语言
const SUPPORTED_LANGUAGES = [
  { id: 'javascript', name: 'JavaScript', icon: '🟨' },
  { id: 'python', name: 'Python', icon: '🐍' },
  { id: 'java', name: 'Java', icon: '☕' },
  { id: 'cpp', name: 'C++', icon: '🔧' },
  { id: 'html', name: 'HTML/CSS', icon: '🌐' },
  { id: 'sql', name: 'SQL', icon: '🗄️' }
]

// 编程任务类型
const TASK_TYPES = [
  { id: 'explain', name: '解释代码', icon: '📖', description: '解释现有代码的功能和逻辑' },
  { id: 'generate', name: '生成代码', icon: '✨', description: '根据需求生成新代码' },
  { id: 'optimize', name: '优化代码', icon: '🚀', description: '优化现有代码的性能和可读性' },
  { id: 'debug', name: '调试代码', icon: '🐛', description: '找出并修复代码中的bug' },
  { id: 'refactor', name: '重构代码', icon: '🔄', description: '重构代码以提高质量' },
  { id: 'test', name: '生成测试', icon: '🧪', description: '为代码生成单元测试' }
]

// History item type
interface HistoryItem {
  timestamp: number;
  language: string;
  task: string;
  input: string;
  existingCode: string;
  response: string;
}

// 预设的编程问题示例
const PRESET_EXAMPLES = [
  {
    title: '斐波那契数列',
    language: 'python',
    task: 'generate',
    description: '用递归和非递归两种方式实现斐波那契数列'
  },
  {
    title: '排序算法',
    language: 'javascript',
    task: 'generate',
    description: '实现快速排序和归并排序算法'
  },
  {
    title: '数据库查询',
    language: 'sql',
    task: 'generate',
    description: '创建一个学生成绩管理系统的数据表结构和查询语句'
  },
  {
    title: 'Web页面布局',
    language: 'html',
    task: 'generate',
    description: '创建一个响应式的个人简历页面'
  }
]

export default function AICodingApp() {
  const [isConfigured, setIsConfigured] = useState(isLLMConfigured())
  const [selectedLanguage, setSelectedLanguage] = useState('python')
  const [selectedTask, setSelectedTask] = useState('generate')
  const [userInput, setUserInput] = useState('')
  const [existingCode, setExistingCode] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [response, setResponse] = useState('')
  const [error, setError] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>([])

  // 检查配置状态
  useEffect(() => {
    setIsConfigured(isLLMConfigured())
  }, [])

  // 从历史记录加载
  useEffect(() => {
    const saved = localStorage.getItem('ai-coding-history')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setHistory(parsed.slice(0, 10)) // 只保留最近10条
      } catch (e) {
        console.warn('Failed to load coding history:', e)
      }
    }
  }, [])

  // 保存历史记录
  const saveToHistory = (item: HistoryItem) => {
    const newHistory = [item, ...history].slice(0, 10)
    setHistory(newHistory)
    localStorage.setItem('ai-coding-history', JSON.stringify(newHistory))
  }

  // 使用预设示例
  const applyPresetExample = (example: typeof PRESET_EXAMPLES[0]) => {
    setSelectedLanguage(example.language)
    setSelectedTask(example.task)
    setUserInput(example.description)
    setExistingCode('')
    setResponse('')
    setError('')
  }

  // 生成AI响应
  const generateResponse = async () => {
    if (!userInput.trim()) {
      setError('请输入编程问题或需求')
      return
    }

    if (!isConfigured) {
      setError('请先配置LLM服务（OpenRouter API Key）')
      return
    }

    setIsGenerating(true)
    setError('')
    setResponse('')

    try {
      const client = getLLMClient()
      let prompt = ''

      switch (selectedTask) {
        case 'explain':
          prompt = `请详细解释以下${selectedLanguage}代码的功能、逻辑和工作原理：\n\n${existingCode || userInput}`
          break
        case 'generate':
          prompt = `请用${selectedLanguage}编写代码，实现以下需求：\n\n${userInput}\n\n请提供完整的、可运行的代码，并添加适当的注释。`
          break
        case 'optimize':
          prompt = `请优化以下${selectedLanguage}代码，提高性能、可读性和最佳实践：\n\n${existingCode}\n\n请提供优化后的代码和改进说明。`
          break
        case 'debug':
          prompt = `请调试以下${selectedLanguage}代码，找出潜在的bug和问题：\n\n${existingCode}\n\n请指出问题并提供修复后的代码。`
          break
        case 'refactor':
          prompt = `请重构以下${selectedLanguage}代码，提高代码质量和可维护性：\n\n${existingCode}\n\n请提供重构后的代码和重构说明。`
          break
        case 'test':
          prompt = `请为以下${selectedLanguage}代码生成单元测试：\n\n${existingCode}\n\n请提供完整的测试代码和测试用例。`
          break
        default:
          prompt = userInput
      }

      const systemPrompt = `你是一个专业的编程助手，精通多种编程语言。请根据用户的要求提供高质量的代码和详细的解释。你的回答应该：
1. 提供完整的、可运行的代码
2. 添加清晰的注释
3. 解释代码的工作原理
4. 指出重要的编程概念
5. 如果适用，提供优化建议

对于${selectedLanguage}编程，请确保代码符合最佳实践和语言规范。`

      const response = await client.callLLMWithPrompt(prompt, systemPrompt, {
        taskType: 'coding',
        temperature: 0.1
      })

      setResponse(response.content)

      // 保存到历史
      saveToHistory({
        timestamp: Date.now(),
        language: selectedLanguage,
        task: selectedTask,
        input: userInput,
        existingCode: existingCode,
        response: response.content
      })

    } catch (err) {
      console.error('AI编程助手调用失败:', err)
      const errorMsg = err instanceof Error ? err.message : '未知错误'
      setError(`生成失败：${errorMsg}`)
    } finally {
      setIsGenerating(false)
    }
  }

  // 复制代码到剪贴板
  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      alert('代码已复制到剪贴板！')
    } catch (err) {
      console.error('复制失败:', err)
    }
  }

  if (!isConfigured) {
    return (
      <div style={{ maxWidth: '600px', margin: '0 auto', padding: '20px', textAlign: 'center' }}>
        <h2>⚠️ 需要配置LLM服务</h2>
        <p style={{ color: '#444', marginBottom: '20px' }}>
          AI编程助手需要配置OpenRouter API Key才能使用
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
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      {/* 标题和配置区域 */}
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ textAlign: 'center', marginBottom: '8px' }}>💻 AI编程助手</h1>
        <p style={{ textAlign: 'center', color: '#444', marginBottom: '20px' }}>
          让AI帮你编写、解释和优化代码
        </p>

        {/* 语言和任务选择 */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px',
          marginBottom: '16px'
        }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              编程语言
            </label>
            <select
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              {SUPPORTED_LANGUAGES.map(lang => (
                <option key={lang.id} value={lang.id}>
                  {lang.icon} {lang.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              任务类型
            </label>
            <select
              value={selectedTask}
              onChange={(e) => setSelectedTask(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '14px'
              }}
            >
              {TASK_TYPES.map(task => (
                <option key={task.id} value={task.id}>
                  {task.icon} {task.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 预设示例 */}
      <div style={{ marginBottom: '24px' }}>
        <h3 style={{ marginBottom: '12px' }}>🚀 快速开始</h3>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
          gap: '12px'
        }}>
          {PRESET_EXAMPLES.map((example, index) => (
            <button
              key={index}
              onClick={() => applyPresetExample(example)}
              style={{
                padding: '12px',
                border: '1px solid #e0e0e0',
                borderRadius: '8px',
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
                {example.title}
              </div>
              <div style={{ fontSize: '12px', color: '#444', marginBottom: '8px' }}>
                {SUPPORTED_LANGUAGES.find(l => l.id === example.language)?.icon} {example.language} • {TASK_TYPES.find(t => t.id === example.task)?.icon} {TASK_TYPES.find(t => t.id === example.task)?.name}
              </div>
              <div style={{ fontSize: '13px', color: '#555' }}>
                {example.description}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 输入区域 */}
      <div style={{ marginBottom: '24px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
          {TASK_TYPES.find(t => t.id === selectedTask)?.icon} {TASK_TYPES.find(t => t.id === selectedTask)?.name}
        </label>

        {['explain', 'optimize', 'debug', 'refactor', 'test'].includes(selectedTask) && (
          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontSize: '14px' }}>
              现有代码（可选）
            </label>
            <textarea
              value={existingCode}
              onChange={(e) => setExistingCode(e.target.value)}
              placeholder="粘贴你想要分析、优化或调试的代码..."
              rows={6}
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                fontSize: '14px',
                fontFamily: 'monospace',
                resize: 'vertical'
              }}
            />
          </div>
        )}

        <textarea
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder={
            selectedTask === 'generate'
              ? "描述你想要实现的编程功能..."
              : "输入你的编程问题或需求..."
          }
          rows={4}
          style={{
            width: '100%',
            padding: '12px',
            border: '1px solid #ddd',
            borderRadius: '6px',
            fontSize: '14px',
            resize: 'vertical'
          }}
        />

        <div style={{ marginTop: '12px', textAlign: 'right' }}>
          <button
            onClick={generateResponse}
            disabled={isGenerating || !userInput.trim()}
            style={{
              padding: '12px 24px',
              border: 'none',
              borderRadius: '8px',
              backgroundColor: isGenerating ? '#ccc' : '#4CAF50',
              color: 'white',
              cursor: isGenerating ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: 'bold'
            }}
          >
            {isGenerating ? '🤖 AI正在思考...' : '✨ 生成代码'}
          </button>
        </div>
      </div>

      {/* 错误提示 */}
      {error && (
        <div style={{
          padding: '12px',
          backgroundColor: '#ffebee',
          border: '1px solid #f44336',
          borderRadius: '6px',
          marginBottom: '16px',
          color: '#c62828'
        }}>
          ⚠️ {error}
        </div>
      )}

      {/* AI响应区域 */}
      {response && (
        <div style={{ marginBottom: '24px' }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '12px'
          }}>
            <h3 style={{ margin: 0 }}>🤖 AI生成的代码和解释</h3>
            <button
              onClick={() => copyToClipboard(response)}
              style={{
                padding: '8px 16px',
                border: '1px solid #4CAF50',
                borderRadius: '6px',
                backgroundColor: 'white',
                color: '#4CAF50',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              📋 复制代码
            </button>
          </div>

          <div style={{
            padding: '16px',
            backgroundColor: '#f8f9fa',
            border: '1px solid #e9ecef',
            borderRadius: '8px',
            fontFamily: 'monospace',
            whiteSpace: 'pre-wrap',
            fontSize: '14px',
            lineHeight: '1.5',
            maxHeight: '600px',
            overflow: 'auto'
          }}>
            {response}
          </div>
        </div>
      )}

      {/* 历史记录 */}
      {history.length > 0 && (
        <div>
          <h3 style={{ marginBottom: '12px' }}>📚 历史记录</h3>
          <div style={{
            display: 'grid',
            gap: '12px',
            maxHeight: '400px',
            overflow: 'auto'
          }}>
            {history.map((item, index) => (
              <div
                key={index}
                onClick={() => {
                  setSelectedLanguage(item.language)
                  setSelectedTask(item.task)
                  setUserInput(item.input)
                  setExistingCode(item.existingCode || '')
                  setResponse(item.response)
                  setError('')
                }}
                style={{
                  padding: '12px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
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
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 'bold' }}>{item.input.slice(0, 50)}...</span>
                  <span style={{ fontSize: '12px', color: '#444' }}>
                    {SUPPORTED_LANGUAGES.find(l => l.id === item.language)?.icon} {item.language} • {TASK_TYPES.find(t => t.id === item.task)?.icon} {TASK_TYPES.find(t => t.id === item.task)?.name}
                  </span>
                </div>
                <div style={{ fontSize: '12px', color: '#888' }}>
                  {new Date(item.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
