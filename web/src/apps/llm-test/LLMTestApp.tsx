import { useState, useEffect } from 'react'
import { LLMConfigManager, callLLM, isLLMConfigured } from '../../services/llm'
import type { LLMResponse } from '../../services/llm'

export default function LLMTestApp() {
  const [apiKey, setApiKey] = useState('')
  const [isConfigured, setIsConfigured] = useState(false)
  const [testPrompt, setTestPrompt] = useState('请说"你好，这是一个测试消息。"')
  const [isLoading, setIsLoading] = useState(false)
  const [testResult, setTestResult] = useState<LLMResponse | null>(null)
  const [error, setError] = useState<string>('')
  const [saveHint, setSaveHint] = useState<string>('')
  const [testing, setTesting] = useState<boolean>(false)

  useEffect(() => {
    const current = LLMConfigManager.getApiKey()
    setApiKey(current || '')
    
    // 如果有 API Key，自动保存并配置
    if (current) {
      LLMConfigManager.updateApiKey(current)
      setIsConfigured(true)
      setSaveHint('API Key 已自动配置 ✅')
      setTimeout(() => setSaveHint(''), 3000)
    } else {
      setIsConfigured(isLLMConfigured())
    }
  }, [])

  const handleSaveApiKey = async () => {
    if (!apiKey.trim()) {
      setError('请输入有效的API Key')
      return
    }
    
    try {
      LLMConfigManager.updateApiKey(apiKey.trim())
      setIsConfigured(true)
      setError('')
      setSaveHint('已保存 ✅')
      setTimeout(() => setSaveHint(''), 2500)

      // 轻量连通性检测
      try {
        setTesting(true)
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 10000) // 10秒超时
        
        const res = await fetch('https://openrouter.ai/api/v1/models', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey.trim()}`,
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
        } else {
          const errorText = await res.text().catch(() => '无响应内容')
          setSaveHint(`连接失败 (${res.status}): ${errorText.substring(0, 50)}`)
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
      } finally {
        setTesting(false)
        setTimeout(() => setSaveHint(''), 5000)
      }
    } catch (err) {
      setError('保存API Key失败：' + String(err))
    }
  }

  const handleTestLLM = async () => {
    if (!isConfigured) {
      setError('请先配置API Key')
      return
    }

    setIsLoading(true)
    setError('')
    setTestResult(null)

    try {
      const response = await callLLM(
        testPrompt,
        '你是一个友好的AI助手。请简洁地回复用户的消息。',
        {
          taskType: 'chat',
          maxTokens: 150,
          temperature: 0.3
        }
      )
      
      setTestResult(response)
    } catch (err) {
      setError('LLM调用失败：' + String(err))
    } finally {
      setIsLoading(false)
    }
  }

  const clearConfig = () => {
    if (window.confirm('确定要清除LLM配置吗？')) {
      localStorage.removeItem('llm-config-v1')
      setApiKey('')
      setIsConfigured(false)
      setTestResult(null)
      setError('')
      alert('配置已清除')
    }
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: '20px' }}>
      <h1>🧪 LLM服务测试</h1>
      
      {/* 配置状态 */}
      <div style={{
        padding: '16px',
        backgroundColor: isConfigured ? '#e8f5e8' : '#fff3cd',
        border: `1px solid ${isConfigured ? '#4CAF50' : '#ffc107'}`,
        borderRadius: '8px',
        marginBottom: '24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '20px' }}>{isConfigured ? '✅' : '⚠️'}</span>
          <strong>{isConfigured ? 'LLM服务已配置' : '需要配置LLM服务'}</strong>
        </div>
        <p style={{ margin: '8px 0 0 28px', fontSize: '14px', color: '#333' }}>
          {isConfigured 
            ? 'OpenRouter API Key已配置，可以进行LLM调用测试' 
            : '请配置OpenRouter API Key以启用LLM功能'}
        </p>
      </div>

      {/* API Key配置 */}
      <section style={{ marginBottom: '32px' }}>
        <h2>🔑 API Key配置</h2>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
              OpenRouter API Key:
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-or-v1-..."
              style={{
                width: '100%',
                padding: '12px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                fontSize: '16px'
              }}
            />
          </div>
          <button
            onClick={handleSaveApiKey}
            disabled={!apiKey.trim() || testing}
            style={{
              padding: '12px 24px',
              backgroundColor: '#4CAF50',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: testing ? 'wait' : 'pointer',
              fontSize: '16px',
              opacity: (!apiKey.trim() || testing) ? 0.6 : 1
            }}
          >
            {testing ? '测试中…' : '保存并验证'}
          </button>
          <button
            onClick={clearConfig}
            style={{
              padding: '12px 24px',
              backgroundColor: '#f44336',
              color: 'white',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            清除配置
          </button>
        </div>
        
        {saveHint && (
          <div style={{ 
            marginTop: '12px', 
            padding: '8px 12px', 
            borderRadius: '6px',
            background: saveHint.includes('成功') ? '#e8f5e8' : '#fff3cd',
            border: `1px solid ${saveHint.includes('成功') ? '#4CAF50' : '#ffc107'}`,
            fontSize: '14px'
          }}>
            {saveHint}
          </div>
        )}
        
        <div style={{ marginTop: '12px', fontSize: '14px', color: '#444' }}>
          <p>🔗 获取API Key：<a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">https://openrouter.ai/keys</a></p>
          <p>💡 OpenRouter提供多种免费模型，无需付费即可测试LLM功能</p>
        </div>
      </section>

      {/* LLM测试 */}
      <section style={{ marginBottom: '32px' }}>
        <h2>🚀 LLM调用测试</h2>
        
        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
            测试提示词:
          </label>
          <textarea
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            rows={3}
            style={{
              width: '100%',
              padding: '12px',
              border: '1px solid #ddd',
              borderRadius: '8px',
              fontSize: '16px',
              resize: 'vertical'
            }}
          />
        </div>

        <button
          onClick={handleTestLLM}
          disabled={!isConfigured || isLoading}
          style={{
            padding: '12px 24px',
            backgroundColor: isConfigured && !isLoading ? '#2196F3' : '#ccc',
            color: 'white',
            border: 'none',
            borderRadius: '8px',
            cursor: isConfigured && !isLoading ? 'pointer' : 'not-allowed',
            fontSize: '16px'
          }}
        >
          {isLoading ? '🔄 测试中...' : '🧪 开始测试'}
        </button>
      </section>

      {/* 错误信息 */}
      {error && (
        <div style={{
          padding: '12px',
          backgroundColor: '#ffebee',
          border: '1px solid #f44336',
          borderRadius: '8px',
          marginBottom: '16px',
          color: '#c62828'
        }}>
          <strong>❌ 错误：</strong> {error}
        </div>
      )}

      {/* 测试结果 */}
      {testResult && (
        <section>
          <h2>📋 测试结果</h2>
          <div style={{
            padding: '16px',
            backgroundColor: '#f8f9fa',
            border: '1px solid #ddd',
            borderRadius: '8px'
          }}>
            <div style={{ marginBottom: '16px' }}>
              <strong>✅ 调用成功！</strong>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
              <div>
                <strong>模型：</strong> {testResult.model || 'N/A'}
              </div>
              <div>
                <strong>Token使用：</strong> {testResult.usage?.totalTokens || 'N/A'}
              </div>
              <div>
                <strong>耗时：</strong> {testResult.executionTime ? `${testResult.executionTime}ms` : 'N/A'}
              </div>
              <div>
                <strong>成本：</strong> 约 $0.000001
              </div>
            </div>
            
            <div>
              <strong>AI回复：</strong>
              <div style={{
                marginTop: '8px',
                padding: '12px',
                backgroundColor: 'white',
                border: '1px solid #ddd',
                borderRadius: '4px',
                whiteSpace: 'pre-wrap',
                lineHeight: '1.6'
              }}>
                {testResult.content}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 使用说明 */}
      <section style={{ marginTop: '40px', padding: '20px', backgroundColor: '#f0f8ff', borderRadius: '8px' }}>
        <h3>📖 使用说明</h3>
        <ol style={{ lineHeight: '1.8' }}>
          <li>前往 <a href="https://openrouter.ai" target="_blank" rel="noopener noreferrer">OpenRouter.ai</a> 注册账号</li>
          <li>在 <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer">API Keys页面</a> 创建新的API Key</li>
          <li>将API Key粘贴到上方输入框中并点击"保存配置"</li>
          <li>输入测试提示词，点击"开始测试"验证LLM服务</li>
          <li>测试成功后，所有AI应用（AI辩论、AI编程助手等）都将正常工作</li>
        </ol>
        
        <div style={{ marginTop: '16px', padding: '12px', backgroundColor: '#e8f5e8', borderRadius: '4px' }}>
          <strong>💡 提示：</strong> OpenRouter提供多种免费模型，包括Qwen 2.5 72B、Llama 3.1 405B等，足够满足教学演示需求。
        </div>
      </section>
    </div>
  )
}
