import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { isLLMConfigured, callLLM } from '../services/llm'
import { log, LogCategory } from '../services/logger/Logger'
import StatsDisplay from '../components/StatsDisplay'

export default function Home() {
  // 动态获取当前URL用于二维码生成
  const url = typeof window !== 'undefined' ? window.location.origin : ''
  // 留言板状态
  type Feedback = { id: string; name: string; content: string; time: number; aiReply?: string }
  const STORAGE_KEY = 'home-feedback-v1'
  const [name, setName] = useState('同学')
  const [content, setContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [items, setItems] = useState<Feedback[]>([])
  const [llmReady, setLlmReady] = useState(false)
  const [notice, setNotice] = useState('')
  // 课堂流程与状态
  const AGENDA = [
    { id: 'intro', name: '开场与目标', min: 3 },
    { id: 'ppt', name: 'AI基础与案例', min: 10 },
    { id: 'apps', name: '互动小应用体验', min: 15 },
    { id: 'qa', name: '问答与反馈', min: 7 }
  ] as const
  const [stats, setStats] = useState<{ online: number; joined: number; votes: number }>({ online: 0, joined: 0, votes: 0 })

  useEffect(() => {
    log.appStart('home', '1.0.0')
    log.info(LogCategory.APP, 'home', 'Home page initialized')
    
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        setItems(JSON.parse(saved))
        log.info(LogCategory.STORAGE, 'home', 'Loaded feedback items from storage', { count: JSON.parse(saved).length })
      }
    } catch (e) {
      log.error(LogCategory.STORAGE, 'home', 'Failed to load feedback items', { error: e })
    }
    
    const llmStatus = isLLMConfigured()
    setLlmReady(llmStatus)
    log.info(LogCategory.LLM, 'home', 'LLM configuration status', { configured: llmStatus })
    
    try {
      const s = localStorage.getItem('home-stats-v1')
      if (s) {
        setStats(JSON.parse(s))
        log.info(LogCategory.STORAGE, 'home', 'Loaded stats from storage', { stats: JSON.parse(s) })
      }
    } catch (e) {
      log.error(LogCategory.STORAGE, 'home', 'Failed to load stats', { error: e })
    }
  }, [])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(items)) } catch {}
  }, [items])

  useEffect(() => {
    try { localStorage.setItem('home-stats-v1', JSON.stringify(stats)) } catch {}
  }, [stats])

  // 生成高质量AI回复的提示词
  const buildReplyPrompts = (studentName: string, text: string) => {
    const sys = [
      '你是中学“家长进课堂 · AI普及”活动的助教。',
      '目标：对学生的留言做积极、专业、简洁的回复，鼓励探索与思考。',
      '准则：',
      '1) 语气友善、尊重、鼓励；2) 主动给1条可执行建议；',
      '3) 若问题与AI/学习相关，给出具体可操作的下一步；',
      '4) 不输出与隐私、歧视、攻击相关内容；',
      '5) 中文回复，尽量口语化，避免术语堆砌；',
      '6) 最多80字；7) 直接输出最终文案，不要前后缀或代码块。'
    ].join('\n')

    const user = [
      `学生称呼：${studentName || '同学'}`,
      `学生留言：${text}`,
      '请面向该学生写一段简短回复（不超过80字），包含：',
      '• 一句共情与肯定；',
      '• 一条具体可执行的建议（如资源/练习/行动）；',
      '• 若是提问，则先简答后给行动建议。'
    ].join('\n')

    return { sys, user }
  }

  // 内容审核：优先使用LLM，其次使用简单关键词兜底
  const moderateContent = async (text: string): Promise<{ allow: boolean; reason?: string }> => {
    const negativeKeywords = ['垃圾', '差劲', '讨厌', '侮辱', '攻击', '骂', '脏话']
    if (!llmReady) {
      const hit = negativeKeywords.some(k => text.includes(k))
      return { allow: !hit, reason: hit ? '包含不当词汇' : '本地规则通过' }
    }
    try {
      const res = await callLLM(
        `请作为内容审核助手，判断以下中文留言是否为正面、建设性和礼貌的内容。仅输出JSON，格式为 {"decision":"allow|reject","reason":"原因(不超过12字)"}。\n留言：${text}`,
        '你是严格但公正的中文内容审核助手。仅输出有效JSON。',
        { taskType: 'analysis', maxTokens: 120, temperature: 0.0 }
      )
      const raw = res?.content || ''
      const s = raw.indexOf('{'); const e = raw.lastIndexOf('}')
      if (s >= 0 && e > s) {
        const j = JSON.parse(raw.slice(s, e + 1))
        return { allow: j.decision === 'allow', reason: j.reason }
      }
      return { allow: false, reason: '审核格式异常' }
    } catch {
      return { allow: false, reason: '审核失败' }
    }
  }

  const submitFeedback = async () => {
    if (!content.trim()) return
    
    const perfId = log.perf('feedback_submission', { contentLength: content.length })
    setSubmitting(true)
    setNotice('')
    
    log.track('home', 'feedback_submit_start', { contentLength: content.length })
    
    const newItem: Feedback = {
      id: `${Date.now()}`,
      name: name.trim() || '同学',
      content: content.trim(),
      time: Date.now()
    }
    
    // 先审核
    log.info(LogCategory.USER, 'home', 'Starting content moderation', { content: newItem.content })
    const audit = await moderateContent(newItem.content)
    
    if (!audit.allow) {
      log.warn(LogCategory.USER, 'home', 'Content moderation failed', { 
        reason: audit.reason,
        content: newItem.content 
      })
      setNotice(`未通过审核：${audit.reason || '请保持积极友善的表达～'}`)
      setSubmitting(false)
      log.endPerf(perfId, false, { reason: 'moderation_failed' })
      return
    }
    
    log.info(LogCategory.USER, 'home', 'Content moderation passed', { reason: audit.reason })

    setItems(prev => [newItem, ...prev])
    setContent('')
    log.info(LogCategory.USER, 'home', 'Feedback item added', { itemId: newItem.id, name: newItem.name })

    try {
      if (llmReady) {
        log.info(LogCategory.LLM, 'home', 'Generating AI reply', { itemId: newItem.id })
        const { sys, user } = buildReplyPrompts(newItem.name, newItem.content)
        const res = await callLLM(user, sys, { taskType: 'chat', maxTokens: 140, temperature: 0.25 })
        let reply = (res?.content || '谢谢你的留言！').trim()
        // 清理潜在的包裹符号与超长
        reply = reply.replace(/^"|"$/g, '').replace(/^`+|`+$/g, '')
        if (reply.length > 80) reply = reply.slice(0, 78) + '…'
        setItems(prev => prev.map(i => i.id === newItem.id ? { ...i, aiReply: reply } : i))
        log.info(LogCategory.LLM, 'home', 'AI reply generated successfully', { 
          itemId: newItem.id, 
          replyLength: reply.length,
          tokens: res?.usage?.totalTokens 
        })
      } else {
        setItems(prev => prev.map(i => i.id === newItem.id ? { ...i, aiReply: '已收到，我们会尽快回复哦～（尚未配置AI）' } : i))
        log.info(LogCategory.LLM, 'home', 'LLM not configured, using fallback reply', { itemId: newItem.id })
      }
    } catch (e) {
      setItems(prev => prev.map(i => i.id === newItem.id ? { ...i, aiReply: '抱歉，自动回复暂时失败了～' } : i))
      log.error(LogCategory.LLM, 'home', 'AI reply generation failed', { 
        itemId: newItem.id, 
        error: e 
      })
    } finally {
      setSubmitting(false)
      log.endPerf(perfId, true, { itemId: newItem.id })
      log.track('home', 'feedback_submit_complete', { itemId: newItem.id })
    }
  }
  return (
    <div style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      maxWidth: '100%',
      margin: '0 auto'
    }}>
      {/* 主要功能菜单 */}
      <section style={{ padding: '30px 20px', background: '#ffffff', display: 'flex', justifyContent: 'center' }}>
        <div style={{ maxWidth: '1200px', width: '100%' }}>
          <div className="home-cards" style={{ 
            display: 'flex', 
            justifyContent: 'center',
            gap: '20px',
            marginBottom: '30px',
            flexWrap: 'wrap'
          }}>
            {/* 应用中心 */}
            <Link to="/app-center" style={{ textDecoration: 'none' }}>
              <div className="app-card home-card" style={{
                background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)',
                color: 'white',
                padding: '20px 15px',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 15px rgba(76, 175, 80, 0.3)',
                minHeight: '140px',
                width: '220px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(76, 175, 80, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(76, 175, 80, 0.3)';
              }}
              >
                <div style={{ fontSize: '2.5em', marginBottom: '8px' }}>🚀</div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '1.2em', textAlign: 'center' }}>应用中心</h3>
                <p style={{ margin: 0, fontSize: '0.8em', opacity: 0.9, textAlign: 'center', lineHeight: '1.3' }}>探索丰富的教育应用，让学习更有趣、更高效</p>
              </div>
            </Link>

            {/* 演示PPT */}
            <Link to="/presentation" style={{ textDecoration: 'none' }}>
              <div className="app-card home-card" style={{
                background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                color: 'white',
                padding: '20px 15px',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 15px rgba(102, 126, 234, 0.3)',
                minHeight: '140px',
                width: '220px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(102, 126, 234, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(102, 126, 234, 0.3)';
              }}
              >
                <div style={{ fontSize: '2.5em', marginBottom: '8px' }}>🎬</div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '1.2em', textAlign: 'center' }}>演示PPT</h3>
                <p style={{ margin: 0, fontSize: '0.8em', opacity: 0.9, textAlign: 'center', lineHeight: '1.3' }}>基于Markdown内容制作的现代化PPT</p>
              </div>
            </Link>

            {/* 使用统计 */}
            <Link to="/usage-stats" style={{ textDecoration: 'none' }}>
              <div className="app-card home-card" style={{
                background: 'linear-gradient(135deg, #FF9800 0%, #F57C00 100%)',
                color: 'white',
                padding: '20px 15px',
                borderRadius: '12px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                boxShadow: '0 4px 15px rgba(255, 152, 0, 0.3)',
                minHeight: '140px',
                width: '220px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-5px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(255, 152, 0, 0.4)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 4px 15px rgba(255, 152, 0, 0.3)';
              }}
              >
                <div style={{ fontSize: '2.5em', marginBottom: '8px' }}>📊</div>
                <h3 style={{ margin: '0 0 6px 0', fontSize: '1.2em', textAlign: 'center' }}>使用统计</h3>
                <p style={{ margin: 0, fontSize: '0.8em', opacity: 0.9, textAlign: 'center', lineHeight: '1.3' }}>实时监控所有应用的使用情况和数据分析</p>
              </div>
            </Link>

            
          </div>

          {/* 用户反馈留言板（移动到卡片下方） */}
          <div style={{ 
            background: '#ffffff', 
            padding: '30px', 
            borderRadius: '15px', 
            boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
            margin: '10px auto 0',
            maxWidth: '1000px',
            width: '100%'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '1.5em', color: '#2c3e50', textAlign: 'center' }}>
              📝 用户反馈留言板 {llmReady ? '' : '（需配置AI以自动回复）'}
            </h3>
            <div className="feedback-grid" style={{ 
              display: 'grid', 
              gridTemplateColumns: '160px 1fr auto', 
              gap: 15, 
              alignItems: 'center',
              marginBottom: 20
            }}>
              <input
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="称呼（选填）"
                style={{ 
                  padding: '12px', 
                  border: '2px solid #e0e0e0', 
                  borderRadius: '8px',
                  fontSize: '1em',
                  outline: 'none'
                }}
              />
              <input
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="写下你的想法、问题或建议..."
                style={{ 
                  padding: '12px', 
                  border: '2px solid #e0e0e0', 
                  borderRadius: '8px',
                  fontSize: '1em',
                  outline: 'none'
                }}
              />
              <button 
                onClick={submitFeedback} 
                disabled={submitting || !content.trim()}
                style={{
                  padding: '12px 20px',
                  borderRadius: '8px',
                  border: 'none',
                  background: submitting || !content.trim() ? '#ccc' : '#4CAF50',
                  color: 'white',
                  cursor: submitting || !content.trim() ? 'not-allowed' : 'pointer',
                  fontSize: '1em',
                  fontWeight: 'bold'
                }}
              >
                {submitting ? '发送中...' : '提交并AI回复'}
              </button>
            </div>
            {/* 弹幕区 */}
            {items.length > 0 && (
              <div className="danmaku-container" style={{
                overflow: 'hidden',
                border: '1px solid #e9ecef',
                borderRadius: '10px',
                background: '#f8f9fa',
                padding: '8px 12px',
                marginBottom: 16,
                maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)'
              }}>
                <div className="danmaku-track" style={{
                  whiteSpace: 'nowrap',
                  display: 'inline-block'
                }}>
                  {items.map((m, idx) => (
                    <span key={m.id + '_' + idx} style={{ marginRight: 24, color: '#495057' }}>
                      <strong style={{ color: '#2c3e50' }}>{m.name}：</strong>{m.content}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="feedback-list" style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: 16
            }}>
              {notice && (
                <div style={{ 
                  marginBottom: 15, 
                  padding: 12, 
                  border: '2px solid #FFC107', 
                  background: '#fff8e1', 
                  borderRadius: '8px' 
                }}>
                  {notice}
                </div>
              )}
              {items.length === 0 ? (
                <p style={{ color: '#7f8c8d', fontStyle: 'italic', textAlign: 'center' }}>还没有留言，欢迎成为第一位发声的同学～</p>
              ) : (
                items.map(item => (
                  <div key={item.id} style={{ 
                    background: '#f8f9fa', 
                    padding: '20px', 
                    borderRadius: '10px',
                    border: '1px solid #e0e0e0'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                      <strong style={{ color: '#2c3e50' }}>{item.name}</strong>
                      <span style={{ fontSize: '0.9em', color: '#7f8c8d' }}>
                        {new Date(item.time).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ marginBottom: 10, lineHeight: 1.5 }}>{item.content}</div>
                    {item.aiReply && (
                      <div style={{ 
                        background: '#e8f5e8', 
                        border: '1px solid #4CAF50', 
                        borderRadius: '8px', 
                        padding: 12 
                      }}>
                        <strong style={{ color: '#2e7d32' }}>AI回复：</strong>
                        <span style={{ marginLeft: 8 }}>{item.aiReply}</span>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 统计数据展示 */}
      <section style={{ 
        padding: '20px',
        display: 'flex',
        justifyContent: 'center'
      }}>
        <div style={{ maxWidth: '1200px', width: '100%' }}>
          <StatsDisplay />
        </div>
      </section>

      {/* 中部分：核心功能区域 */}
      <section style={{ background: '#f8f9fa', padding: '40px 20px', display: 'flex', justifyContent: 'center' }}>
        <div style={{ maxWidth: '1200px', width: '100%', margin: '0 auto', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          {/* 课堂流程与实时状态 */}
          <div style={{ 
            background: '#ffffff', 
            padding: '30px', 
            borderRadius: '15px', 
            boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
            margin: '0 auto 30px',
            maxWidth: '1000px',
            width: '100%'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '1.5em', color: '#2c3e50' }}>📚 本节课流程与实时进度</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 30, alignItems: 'start' }}>
              <div>
                <ol style={{ margin: 0, paddingLeft: 20 }}>
                  {AGENDA.map(step => (
                    <li key={step.id} style={{ margin: '12px 0', fontSize: '1.1em' }}>
                      <strong>{step.name}</strong>
                      <span style={{ marginLeft: 12, color: '#7f8c8d' }}>约 {step.min} 分钟</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div style={{ display: 'grid', gap: 12 }}>
                <div style={{ 
                  background: 'linear-gradient(135deg, #4CAF50 0%, #45a049 100%)', 
                  color: 'white', 
                  padding: '15px', 
                  borderRadius: '10px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '1.5em', fontWeight: 'bold' }}>{stats.online}</div>
                  <div style={{ fontSize: '0.9em', opacity: 0.9 }}>在线设备</div>
                </div>
                <div style={{ 
                  background: 'linear-gradient(135deg, #2196F3 0%, #1976D2 100%)', 
                  color: 'white', 
                  padding: '15px', 
                  borderRadius: '10px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '1.5em', fontWeight: 'bold' }}>{stats.joined}</div>
                  <div style={{ fontSize: '0.9em', opacity: 0.9 }}>已加入互动</div>
                </div>
                <div style={{ 
                  background: 'linear-gradient(135deg, #FF9800 0%, #F57C00 100%)', 
                  color: 'white', 
                  padding: '15px', 
                  borderRadius: '10px',
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: '1.5em', fontWeight: 'bold' }}>{stats.votes}</div>
                  <div style={{ fontSize: '0.9em', opacity: 0.9 }}>投票次数</div>
                </div>
              </div>
            </div>
            {/* 教师快速控制 */}
            <div style={{ marginTop: 20, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button 
                onClick={() => setStats(s => ({ ...s, online: s.online + 1 }))}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#4CAF50', color: 'white', cursor: 'pointer' }}
              >+1 在线</button>
              <button 
                onClick={() => setStats(s => ({ ...s, joined: s.joined + 1 }))}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#2196F3', color: 'white', cursor: 'pointer' }}
              >+1 加入</button>
              <button 
                onClick={() => setStats(s => ({ ...s, votes: s.votes + 1 }))}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#FF9800', color: 'white', cursor: 'pointer' }}
              >+1 投票</button>
              <button 
                onClick={() => setStats({ online: 0, joined: 0, votes: 0 })}
                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#f44336', color: 'white', cursor: 'pointer' }}
              >清零统计</button>
            </div>
          </div>

          

          {/* 二维码与快速访问 */}
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'auto 1fr', 
            gap: 30, 
            background: '#ffffff', 
            padding: '30px', 
            borderRadius: '15px', 
            boxShadow: '0 4px 15px rgba(0,0,0,0.1)',
            alignItems: 'center',
            maxWidth: '1000px',
            width: '100%',
            margin: '0 auto'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                padding: '15px',
                backgroundColor: '#fff',
                borderRadius: '15px',
                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                display: 'inline-block',
                marginBottom: '10px'
              }}>
                <QRCodeSVG 
                  value={url} 
                  size={140} 
                  level="H"
                  includeMargin={true}
                  style={{ display: 'block' }}
                />
              </div>
              <p style={{ margin: 0, fontSize: '0.9em', color: '#7f8c8d' }}>扫码访问系统</p>
            </div>
            <div>
              <h4 style={{ margin: '0 0 15px 0', color: '#2c3e50' }}>📚 演讲稿文档</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                <Link to="/docs/brief" style={{ 
                  color: '#4CAF50', 
                  textDecoration: 'none', 
                  padding: '8px 12px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px', 
                  border: '1px solid #e0e0e0'
                }}>📄 主讲精简版</Link>
                <Link to="/docs/full" style={{ 
                  color: '#4CAF50', 
                  textDecoration: 'none', 
                  padding: '8px 12px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px', 
                  border: '1px solid #e0e0e0'
                }}>📖 完整演讲稿</Link>
                <Link to="/docs/appendix-a" style={{ 
                  color: '#4CAF50', 
                  textDecoration: 'none', 
                  padding: '8px 12px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px', 
                  border: '1px solid #e0e0e0'
                }}>💻 Vibe Coding</Link>
                <Link to="/docs/appendix-b" style={{ 
                  color: '#4CAF50', 
                  textDecoration: 'none', 
                  padding: '8px 12px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px', 
                  border: '1px solid #e0e0e0'
                }}>🎬 AI电影制作</Link>
                <Link to="/docs/appendix-c" style={{ 
                  color: '#4CAF50', 
                  textDecoration: 'none', 
                  padding: '8px 12px', 
                  background: '#f8f9fa', 
                  borderRadius: '8px', 
                  border: '1px solid #e0e0e0'
                }}>🛠️ 工具合集</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 下部分：底部信息和快速入口 */}
      <footer style={{ 
        background: 'linear-gradient(135deg, #2c3e50 0%, #34495e 100%)', 
        color: 'white', 
        padding: '40px 20px',
        marginTop: '0'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '30px' }}>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '1.5em', color: 'white' }}>🎯 快速功能入口</h3>
            <p style={{ margin: 0, opacity: 0.9 }}>本服务运行于本地端口 3002 · 同网段设备可通过"Network 地址:3002"访问</p>
          </div>
          
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '16px',
            marginBottom: '30px'
          }}>
            <Link to="/app/ai-debate" style={{ 
              padding: '16px', 
              background: 'rgba(156, 39, 176, 0.2)', 
              border: '1px solid rgba(156, 39, 176, 0.3)',
              color: 'white', 
              textDecoration: 'none', 
              borderRadius: '12px', 
              textAlign: 'center', 
              transition: 'all 0.3s ease' 
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(156, 39, 176, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(156, 39, 176, 0.2)';
            }}
            >
              <div style={{ fontSize: '2em', marginBottom: '8px' }}>🎭</div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>AI辩论</div>
              <div style={{ fontSize: '0.8em', opacity: 0.9 }}>智能辩论对话</div>
            </Link>
            
            <Link to="/app/ai-group-chat" style={{ 
              padding: '16px', 
              background: 'rgba(76, 175, 80, 0.2)', 
              border: '1px solid rgba(76, 175, 80, 0.3)',
              color: 'white', 
              textDecoration: 'none', 
              borderRadius: '12px', 
              textAlign: 'center', 
              transition: 'all 0.3s ease' 
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(76, 175, 80, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(76, 175, 80, 0.2)';
            }}
            >
              <div style={{ fontSize: '2em', marginBottom: '8px' }}>🫂</div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>AI群聊</div>
              <div style={{ fontSize: '0.8em', opacity: 0.9 }}>多角色群聊模拟</div>
            </Link>

            <Link to="/app/pathfinding" style={{ 
              padding: '16px', 
              background: 'rgba(33, 150, 243, 0.2)', 
              border: '1px solid rgba(33, 150, 243, 0.3)',
              color: 'white', 
              textDecoration: 'none', 
              borderRadius: '12px', 
              textAlign: 'center', 
              transition: 'all 0.3s ease' 
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(33, 150, 243, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(33, 150, 243, 0.2)';
            }}
            >
              <div style={{ fontSize: '2em', marginBottom: '8px' }}>🧭</div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>寻路算法</div>
              <div style={{ fontSize: '0.8em', opacity: 0.9 }}>可视化路径搜索</div>
            </Link>

            <Link to="/app/debate-arena" style={{ 
              padding: '16px', 
              background: 'rgba(255, 152, 0, 0.2)', 
              border: '1px solid rgba(255, 152, 0, 0.3)',
              color: 'white', 
              textDecoration: 'none', 
              borderRadius: '12px', 
              textAlign: 'center', 
              transition: 'all 0.3s ease' 
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(255, 152, 0, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(255, 152, 0, 0.2)';
            }}
            >
              <div style={{ fontSize: '2em', marginBottom: '8px' }}>🏟️</div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>辩论竞技场</div>
              <div style={{ fontSize: '0.8em', opacity: 0.9 }}>高级辩论系统</div>
            </Link>

            <Link to="/app/ai-coding" style={{ 
              padding: '16px', 
              background: 'rgba(96, 125, 139, 0.2)', 
              border: '1px solid rgba(96, 125, 139, 0.3)',
              color: 'white', 
              textDecoration: 'none', 
              borderRadius: '12px', 
              textAlign: 'center', 
              transition: 'all 0.3s ease' 
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(96, 125, 139, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(96, 125, 139, 0.2)';
            }}
            >
              <div style={{ fontSize: '2em', marginBottom: '8px' }}>💻</div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>AI编程</div>
              <div style={{ fontSize: '0.8em', opacity: 0.9 }}>智能代码助手</div>
            </Link>

            <Link to="/app/math-sprint" style={{ 
              padding: '16px', 
              background: 'rgba(244, 67, 54, 0.2)', 
              border: '1px solid rgba(244, 67, 54, 0.3)',
              color: 'white', 
              textDecoration: 'none', 
              borderRadius: '12px', 
              textAlign: 'center', 
              transition: 'all 0.3s ease' 
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.background = 'rgba(244, 67, 54, 0.3)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.background = 'rgba(244, 67, 54, 0.2)';
            }}
            >
              <div style={{ fontSize: '2em', marginBottom: '8px' }}>⚡</div>
              <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>数学冲刺</div>
              <div style={{ fontSize: '0.8em', opacity: 0.9 }}>速算挑战游戏</div>
            </Link>
          </div>

          <div style={{ 
            textAlign: 'center', 
            padding: '20px', 
            borderTop: '1px solid rgba(255,255,255,0.1)',
            fontSize: '0.9em',
            opacity: 0.8
          }}>
            <p style={{ margin: 0 }}>🎓 AI课堂演示系统 | 上海戏剧学院附属浦东实验中学 | 家长进课堂活动</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
