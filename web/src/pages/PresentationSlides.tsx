import React, { useState, useEffect, useRef, useCallback } from 'react'
import './PresentationSlides.css'

interface Slide {
  id: string
  title: string
  content: React.ReactNode
}

// Data for all the mini-apps
const appRegistry = [
    // 系统工具类
    { name: 'LLM测试', category: '系统工具类', emoji: '🛠️', description: '亲手测试不同LLM的应答表现。', url: '/app/llm-test' },
    { name: '日志监控', category: '系统工具类', emoji: '🛠️', description: '实时查看系统运行日志信息。', url: '/app/log-viewer' },
    // 互动应用类
    { name: '投票应用', category: '互动应用类', emoji: '🔄', description: '一个简单的在线投票和结果展示应用。', url: '/app/voting' },
    { name: 'AI辩论', category: '互动应用类', emoji: '🔄', description: '观看两个AI就特定话题进行辩论。', url: '/app/ai-debate' },
    { name: 'AI辩论竞技场', category: '互动应用类', emoji: '🏟️', description: '支持多轮辩论和胜负判定的2.0版本。', url: '/app/debate-arena' },
    { name: 'AI群聊模拟器', category: '互动应用类', emoji: '🫂', description: '体验8个AI角色在微信风格群聊中的互动。', url: '/app/ai-group-chat' },
    // 学习工具类
    { name: '计划清单', category: '学习工具类', emoji: '📚', description: '创建和管理你的学习或任务清单。', url: '/app/planning-checklist' },
    { name: '计划助手', category: '学习工具类', emoji: '📚', description: 'AI辅助你制定更详细的计划。', url: '/app/planning-assistant' },
    { name: '学习目标追踪器', category: '学习工具类', emoji: '🎯', description: '设定和追踪学习目标，培养自律习惯。', url: '/app/goal-tracker' },
    { name: '思维导图生成器', category: '学习工具类', emoji: '🧠', description: 'AI辅助创建学习思维导图，让知识结构更清晰。', url: '/app/mind-map' },
    { name: '提问助手', category: '学习工具类', emoji: '❓', description: '学习如何向AI提出更有效的问题。', url: '/app/question-coach' },
    // 实用工具类
    { name: '编程助手', category: '实用工具类', emoji: '💡', description: 'AI辅助你完成代码编写任务。', url: '/app/ai-coding' },
    { name: '提示词测试', category: '实用工具类', emoji: '💡', description: '测试和优化你的提示词效果。', url: '/app/prompt-tester' },
    { name: '物理实验', category: '实用工具类', emoji: '💡', description: '模拟抛射运动的物理实验。', url: '/app/projectile-lab' },
    // 教育游戏类
    { name: '数学冲刺', category: '教育游戏类', emoji: '🎮', description: '在限定时间内挑战数学计算速度。', url: '/app/math-sprint' },
    { name: '生态模拟', category: '教育游戏类', emoji: '🎮', description: '一个简单的生态系统模拟游戏。', url: '/app/ecosim' },
    { name: '概率实验', category: '教育游戏类', emoji: '🎲', description: '通过模拟实验直观理解概率。', url: '/app/probability-lab' },
    { name: '迷宫寻路', category: '教育游戏类', emoji: '🧭', description: '可视化展示不同寻路算法。', url: '/app/pathfinding' },
    { name: '背单词挑战', category: '教育游戏类', emoji: '🧠', description: '限时答题背单词，支持英↔中。', url: '/app/vocab-game' },
];

const appCategories = ['系统工具类', '互动应用类', '学习工具类', '实用工具类', '教育游戏类'];


export default function PresentationSlides() {
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showGuides, setShowGuides] = useState(false)

  const slides: Slide[] = [
    // 幻灯片 1: 开场标题
    {
      id: 'title',
      title: 'AI时代的中学生：你们准备好了吗？',
      content: (
        <div className="slide-container title-slide">
          <div className="page-indicator">第1页 | 开场</div>
          <div className="title-main">
            <h1>🤖 AI时代的中学生</h1>
            <h2>你们准备好了吗？</h2>
            <div className="subtitle">
              <p>✨ 从编程启蒙到AI创作</p>
              <p>🚀 探索无限可能的未来</p>
              <p>🎬 与AI一起制作电影</p>
            </div>
          </div>
          <div className="title-sidebar">
            <div className="speaker-card">
              <h3>👨‍💼 分享者</h3>
              <p>学生家长 </p>
              <p>人工智能从业者</p>
              <p>AI工具重度使用者</p>
            </div>
            <div className="session-card">
              <h3>📅 本次分享</h3>
              <p>🕐 40分钟</p>
              <p>🎯 AI技能启蒙</p>
              <p>💡 实用AI工具</p>
            </div>
          </div>
          {showGuides && (
            <div className="presentation-guide">
              <h4>🎤 演讲指导 (2分钟)：</h4>
              <ul>
                <li>开场语："大家好！今天我要和大家分享一个激动人心的话题..."</li>
                <li>核心信息：建立亲和力，激发好奇心，预告分享亮点。</li>
                <li>声音控制：音量适中，语速稍慢，用热情感染学生。</li>
              </ul>
            </div>
          )}
        </div>
      ),
    },

    // 幻灯片 2: 个人故事
    {
      id: 'story',
      title: '一个初中生的编程梦想',
      content: (
        <div className="slide-container story-slide">
          <div className="page-indicator">第2页 | 我的故事</div>
          <h2>📖 我的技术启蒙之路</h2>
          <div className="story-timeline">
            <div className="timeline-item">
              <div className="year">1990s</div>
              <div className="event">
                <h3>🖥️ 初一：Pascal编程</h3>
                <p>一台价值8000元的486电脑</p>
              </div>
            </div>
            <div className="timeline-arrow">→</div>
            <div className="timeline-item">
              <div className="year">大学</div>
              <div className="event">
                <h3>🎓 计算机科学</h3>
                <p>从代码到智能的探索</p>
              </div>
            </div>
            <div className="timeline-arrow">→</div>
            <div className="timeline-item">
              <div className="year">现在</div>
              <div className="event">
                <h3>💼 AI从业者</h3>
                <p>在IBM、百胜中国推动AI应用</p>
              </div>
            </div>
          </div>
          <div className="story-highlight">
            <h3>🎬 你们已经站在更高的起点！</h3>
            <p>从 <span className="highlight-text">Pascal编程</span> 到 <span className="highlight-text">AI电影制作</span>，技术的发展超乎想象！</p>
          </div>
          {showGuides && (
            <div className="presentation-guide">
              <h4>🎤 演讲指导 (3分钟)：</h4>
              <ul>
                <li>核心信息：通过个人经历建立连接，展示技术发展的巨大变迁。</li>
                <li>情感色彩：怀旧、激动、惊喜的语调变化，在"8000元"处停顿。</li>
                <li>互动：提问“你们的技术梦想是什么？”并用眼神与学生交流。</li>
                <li>过渡语："这让我意识到，你们这一代，正站在一个前所未有的、巨人的肩膀上！"</li>
              </ul>
            </div>
          )}
        </div>
      ),
    },

    // 幻灯片 3: 开场互动
    {
        id: 'interaction1',
        title: '开场互动',
        content: (
          <div className="slide-container interaction-slide">
            <div className="page-indicator">第3页 | 互动环节</div>
            <h2>🤝 让我们先来一个快速互动！</h2>
            <div className="interaction-cards-grid">
              <div className="interaction-card">
                <h3>✋ 快速举手 (1分钟)</h3>
                <p>过去一周，用过AI的同学请举手！</p>
                <p>(例如：聊天、搜答案、画画)</p>
              </div>
              <div className="interaction-card">
                <h3>👥 配对交流 (2分钟)</h3>
                <p>和你的同桌聊一聊：</p>
                <p>你用AI做过最酷的一件事是什么？</p>
              </div>
              <div className="interaction-card">
                <h3>⚡️ 闪电回答 (1分钟)</h3>
                <p>如果AI能帮你完成一件事，你最希望是什么？</p>
              </div>
            </div>
            {showGuides && (
                <div className="presentation-guide">
                <h4>🎤 演讲指导 (4分钟)：</h4>
                <ul>
                    <li>核心信息：调研学生AI使用情况，活跃气氛，收集真实案例。</li>
                    <li>时间管控：准备计时器，严格按时执行。</li>
                    <li>引导技巧：主动邀请学生分享，对每个回答给予正面反馈。</li>
                    <li>过渡语："非常好！看来AI已经融入了大家的生活。那它到底是怎么工作的呢？"</li>
                </ul>
                </div>
            )}
          </div>
        ),
    },

    // 幻灯片 4: 第一章标题页
    {
      id: 'chapter1-title',
      title: '第一章：揭秘AI',
      content: (
        <div className="slide-container chapter-title-slide">
          <div className="page-indicator">第一章</div>
          <h1>🧠 揭秘AI</h1>
          <h2>它如何像你一样“思考”？</h2>
        </div>
      ),
    },
    
    // 幻灯片 5: 超级聪明的鹦鹉
    {
        id: 'parrot-analogy',
        title: '类比：超级聪明的鹦鹉',
        content: (
            <div className="slide-container analogy-slide">
            <div className="page-indicator">第5页 | AI如何工作？</div>
            <h2>🦜 AI就像一只超级聪明的鹦鹉</h2>
            <div className="analogy-main-content">
                <div className="analogy-steps">
                    <div className="step">
                        <span className="step-number">1</span>
                        <h4>海量学习</h4>
                        <p>它阅读了互联网上几乎所有的文本和知识。</p>
                    </div>
                    <div className="step">
                        <span className="step-number">2</span>
                        <h4>疯狂猜词</h4>
                        <p>通过无数次练习，它学会了预测下一个最合理的词。</p>
                    </div>
                    <div className="step">
                        <span className="step-number">3</span>
                        <h4>能力涌现</h4>
                        <p>当“猜词”能力达到极致，便涌现出推理、创作等惊人能力！</p>
                    </div>
                </div>
                <div className="analogy-image">
                    <img src="/images/1757216539216.png" alt="AI类比" />
                </div>
            </div>
             {showGuides && (
                <div className="presentation-guide">
                <h4>🎤 演讲指导 (3分钟)：</h4>
                <ul>
                    <li>核心信息：用生动的比喻，将AI原理简化为“学习-&gt;猜词-&gt;涌现”。</li>
                    <li>互动：可以现场出一个句子，让学生猜下一个词，模拟AI的工作。</li>
                    <li>过渡语："所以，AI的核心本质，其实是一个基于概率的‘猜词’游戏..."</li>
                </ul>
                </div>
            )}
            </div>
        ),
    },

    // 幻灯片 6: 概率猜词游戏
    {
        id: 'probability-game',
        title: 'AI工作原理：概率猜词',
        content: (
            <div className="slide-container principle-slide">
                <div className="page-indicator">第6页 | 核心原理</div>
                <h2>🎲 AI工作的核心：基于概率猜出下一个词</h2>
                <div className="principle-content-area">
                    <div className="principle-explanation">
                        <p>当你输入：“今天天气”</p>
                        <p>AI会计算所有可能性，发现“怎么样”的概率最高。</p>
                        <p>接着，根据“今天天气怎么样”，它又会计算出“不错”、“晴朗”等词的概率...</p>
                        <p>正是这简单的机制，构建了AI的智能大厦。</p>
                    </div>
                    <div className="principle-image-container">
                        <img src="/images/1757216647746.png" alt="AI工作原理示意图" />
                        <a href="/app/probability-lab" target="_blank" className="inline-app-link">【体验概率直觉机】</a>
                    </div>
                </div>
                {showGuides && (
                    <div className="presentation-guide">
                    <h4>🎤 演讲指导 (2分钟)：</h4>
                    <ul>
                        <li>核心信息：强化“概率猜词”这一核心概念。</li>
                        <li>讲解技巧：指着图示，一步步解释预测链条。</li>
                        <li>过渡语："既然AI是靠‘猜’来工作的，我们怎样才能让它猜得更准呢？这就需要我们的‘魔法咒语’了！"</li>
                    </ul>
                    </div>
                )}
            </div>
        ),
    },

    // 幻灯片 7: 提示词的重要性
    {
        id: 'prompt-importance',
        title: '提示词的重要性',
        content: (
            <div className="slide-container prompt-slide">
                <div className="page-indicator">第7页 | 关键技能</div>
                <h2>✨ 提示词：指挥AI的“魔法咒语”</h2>
                <div className="prompt-main-layout">
                    <div className="prompt-image-area">
                        <img src="/images/1757673494763.png" alt="提示词技巧总结" />
                    </div>
                    <div className="prompt-elements">
                        <h3>优秀提示词四要素 (R.T.R.E)</h3>
                        <div className="prompt-element-card">
                            <h4><strong>R</strong>ole (角色)</h4>
                            <p>命令AI扮演一个身份，如“你是一位资深科幻编剧...”。</p>
                        </div>
                        <div className="prompt-element-card">
                            <h4><strong>T</strong>ask (任务)</h4>
                            <p>清晰地告诉它需要做什么，如“请创作一个关于...的短篇故事”。</p>
                        </div>
                        <div className="prompt-element-card">
                            <h4><strong>R</strong>equirements (要求)</h4>
                            <p>提出具体要求，如“要求情节反转，风格暗黑，500字左右”。</p>
                        </div>
                         <div className="prompt-element-card">
                            <h4><strong>E</strong>xamples (范例)</h4>
                            <p>给出一个参考范例，AI能更好地理解你的期望。</p>
                        </div>
                        <div className="app-links-container">
                            <a href="/app/prompt-tester" target="_blank" className="inline-app-link">【体验提示词测试】</a>
                            <a href="/app/question-coach" target="_blank" className="inline-app-link">【体验提问助手】</a>
                        </div>
                    </div>
                </div>
                {showGuides && (
                    <div className="presentation-guide">
                    <h4>🎤 演讲指导 (4分钟)：</h4>
                    <ul>
                        <li>核心信息：强调提示词是与AI协作的最核心、最基础的技能。</li>
                        <li>互动：可以现场进行“提示词优化”比赛，将一个坏提示词变好。</li>
                        <li>过渡语："掌握了提示词，就等于掌握了开启AI能力的钥匙。接下来，让我们看看拥有这种能力的AI，已经进化到了什么程度。"</li>
                    </ul>
                    </div>
                )}
            </div>
        ),
    },

    // 幻灯片 8: 第二章标题页
    {
      id: 'chapter2-title',
      title: '第二章：AI的超能力',
      content: (
        <div className="slide-container chapter-title-slide">
          <div className="page-indicator">第二章</div>
          <h1>🦸‍♂️ AI的超能力</h1>
          <h2>从“超级大脑”到“超级英雄”</h2>
        </div>
      ),
    },

    // 幻灯片 9: 什么是智能体
    {
        id: 'what-is-agent',
        title: '什么是智能体 (Agent)?',
        content: (
            <div className="slide-container agent-slide">
                <div className="page-indicator">第9页 | AI进阶形态</div>
                <h2>🤖 什么是智能体 (Agent)？</h2>
                <div className="agent-content-layout">
                    <div className="agent-explanation-text">
                        <p>如果说大模型是一个"超级大脑"，</p>
                        <p>那么<span className="highlight-text">智能体</span>，就是给这个大脑装上了"眼睛、耳朵、手和脚"，让它能感知世界、使用工具、自主行动！</p>
                        <p>它不再仅仅是聊天，而是能真正<span className="highlight-text">"做事"</span>的超级英雄！</p>
                    </div>
                    <div className="agent-image-area">
                        <img src="/images/1757814590495.png" alt="智能体示意图" />
                    </div>
                </div>
                {showGuides && (
                    <div className="presentation-guide">
                    <h4>🎤 演讲指导 (3分钟)：</h4>
                    <ul>
                        <li>核心信息：清晰传达“智能体=大脑+工具”的核心概念。</li>
                        <li>比喻：用“超级英雄”的比喻来激发学生的想象。</li>
                        <li>过渡语："听起来很抽象？别急，让我们来看一个最酷的例子：用AI智能体导演一部电影！"</li>
                    </ul>
                    </div>
                )}
            </div>
        ),
    },

    // 幻灯片 10: AI电影制作案例
    {
      id: 'ai-movie-case-study',
      title: '案例研究：用AI导演一部电影！',
      content: (
        <div className="slide-container casestudy-slide">
            <div className="page-indicator">第10页 | 案例研究</div>
            <h2>🎬 案例研究：用AI导演一部电影！</h2>
            <p className="case-subtitle">你们的同学已经在实践了！一个AI电影工作室，就是一套协同工作的“智能体系统”。</p>
            <div className="movie-pipeline">
                <div className="pipeline-step">
                    <div className="step-icon">📝</div>
                    <h3>第一步: 剧本创作</h3>
                    <p><strong>工具:</strong> 豆包/文心一言</p>
                    <p>用一个精心设计的提示词，生成故事大纲、角色设定和分镜脚本。</p>
                </div>
                <div className="pipeline-arrow">↓</div>
                <div className="pipeline-step">
                    <div className="step-icon">🎨</div>
                    <h3>第二步: 视觉设计</h3>
                    <p><strong>工具:</strong> 文心一格/意间AI</p>
                    <p>设计独一无二的角色形象和宏大的电影场景。</p>
                </div>
                <div className="pipeline-arrow">↓</div>
                <div className="pipeline-step">
                    <div className="step-icon">🎥</div>
                    <h3>第三步: 动画制作</h3>
                    <p><strong>工具:</strong> 可灵 Kling / 生数 Vidu</p>
                    <p>通过“文生视频”或“图生视频”，让你的世界动起来。</p>
                </div>
                <div className="pipeline-arrow">↓</div>
                 <div className="pipeline-step">
                    <div className="step-icon">🎵</div>
                    <h3>第四步: 声音设计</h3>
                    <p><strong>工具:</strong> 剑南春/DreamTalk</p>
                    <p>创作匹配情绪的背景音乐，并为角色配音。</p>
                </div>
                 <div className="pipeline-arrow">↓</div>
                 <div className="pipeline-step">
                    <div className="step-icon">✂️</div>
                    <h3>第五步: 后期制作</h3>
                    <p><strong>工具:</strong> CapCut/剪映</p>
                    <p>将所有素材整合，剪辑成最终的影片。</p>
                </div>
            </div>
             {showGuides && (
                <div className="presentation-guide">
                <h4>🎤 演讲指导 (5分钟)：</h4>
                <ul>
                    <li>核心信息：展示一个完整、酷炫的智能体应用案例，将抽象概念具象化。</li>
                    <li>互动：可以询问学生在制作电影时，具体使用了哪些工具，遇到了什么问题。</li>
                    <li>过渡语："看到了吗？这就是智能体的力量：化繁为简，让每个人都能成为创造者。而这样的场景，正在塑造我们的未来。"</li>
                </ul>
                </div>
            )}
        </div>
      )
    },

    // 幻灯片 11: 第三章标题页
    {
      id: 'chapter3-title',
      title: '第三章：你的AI时代',
      content: (
        <div className="slide-container chapter-title-slide">
          <div className="page-indicator">第三章</div>
          <h1>🚀 你的AI时代</h1>
          <h2>从“使用者”到“创造者”</h2>
        </div>
      ),
    },

    // 幻灯片 12: 未来的工作场景
    {
        id: 'future-work',
        title: '未来的工作场景',
        content: (
            <div className="slide-container future-work-slide">
                <div className="page-indicator">第12页 | 未来展望</div>
                <h2>🏢 未来的工作场景：人机协作新时代</h2>
                <div className="future-work-layout">
                    <div className="future-work-column">
                        <img src="/images/1757216927923.png" alt="AI员工" />
                        <h3>三类“员工”</h3>
                        <p><strong>人类员工:</strong> 创意、决策</p>
                        <p><strong>AI员工:</strong> 数据、分析</p>
                        <p><strong>机器员工:</strong> 生产、执行</p>
                    </div>
                    <div className="future-work-column">
                        <img src="/images/1757216982492.png" alt="三个世界" />
                        <h3>三个“世界”</h3>
                        <p><strong>物理世界:</strong> 现实空间</p>
                        <p><strong>数字世界:</strong> 虚拟空间</p>
                        <p><strong>意念世界:</strong> AI实现的创意</p>
                    </div>
                </div>
                <div className="future-prediction">
                    <p>🔮 **未来预测**: 到你们大学毕业时，每个人都将拥有并管理一个由多个AI智能体组成的“个人团队”！</p>
                </div>
                {showGuides && (
                    <div className="presentation-guide">
                    <h4>🎤 演讲指导 (3分钟)：</h4>
                    <ul>
                        <li>核心信息：描绘一个具体、可感知的未来人机协作图景。</li>
                        <li>讲解技巧：用更通俗的语言解释“三个世界”的融合。</li>
                        <li>过渡语："面对这样的未来，我们该如何准备，才能成为驾驭AI的创造者，而不是被时代抛下呢？"</li>
                    </ul>
                    </div>
                )}
            </div>
        ),
    },

    // 幻灯片 13: 成为创造者的四步
    {
      id: 'four-steps-to-creator',
      title: '如何成为AI时代的“创造者”？',
      content: (
        <div className="slide-container steps-slide">
            <div className="page-indicator">第13页 | 成长路径</div>
            <h2>💪 如何成为AI时代的“创造者”？</h2>
            <div className="steps-container">
                <div className="step-card">
                    <div className="step-card-number">1</div>
                    <div className="step-card-content">
                        <h3>掌握“魔法咒语”</h3>
                        <p>精通提示词艺术，与AI高效沟通。</p>
                    </div>
                </div>
                <div className="step-card">
                    <div className="step-card-number">2</div>
                    <div className="step-card-content">
                        <h3>善用“神兵利器”</h3>
                        <p>建立你的AI工具箱，组合使用解决复杂问题。</p>
                    </div>
                </div>
                <div className="step-card">
                     <div className="step-card-number">3</div>
                    <div className="step-card-content">
                        <h3>创建“专属伙伴”</h3>
                        <p>DIY个性化智能体，满足你的专属需求。</p>
                    </div>
                </div>
                <div className="step-card ultimate-step">
                    <div className="step-card-number">4</div>
                    <div className="step-card-content">
                        <h3>释放终极潜力</h3>
                        <p>通过 Vibe Coding，直接将想法变为现实！</p>
                    </div>
                </div>
            </div>
            {showGuides && (
                <div className="presentation-guide">
                <h4>🎤 演讲指导 (2分钟)：</h4>
                <ul>
                    <li>核心信息：提供一个清晰、可执行的成长路径图。</li>
                    <li>讲解技巧：简明扼要地介绍每一步的核心。</li>
                    <li>过渡语："前三步是基础，而第四步，将是颠覆你们认知的全新编程方式..."</li>
                </ul>
                </div>
            )}
        </div>
      )
    },

    // 幻灯片 14: Vibe Coding
    {
      id: 'vibe-coding',
      title: 'Vibe Coding',
      content: (
        <div className="slide-container vibecoding-slide">
            <div className="page-indicator">第14页 | 终极技能</div>
            <h2>🎆 Vibe Coding：编程的未来，现在体验！</h2>
            <p className="case-subtitle">不再是复杂的代码和语法，而是通过<span className="highlight-text">与AI对话</span>，将你的想法直接变成应用！</p>
            <div className="vibe-coding-formula">
                Vibe Coding = 直觉编程 + AI协作 + 创意实现
            </div>
            <div className="vibe-coding-demo-area">
                <div className="demo-box">
                    <h4>🎯 实例1: 智能学习计划器</h4>
                    <pre><code>你：“我想做一个网页，帮同学制定学习计划...”</code></pre>
                    <pre><code>AI：“好的！马上为您生成HTML、CSS和JS代码...”</code></pre>
                    <p className="result"><strong>结果: 5分钟后，一个功能完整的应用诞生！</strong></p>
                     <a href="/app/planning-assistant" target="_blank" className="inline-app-link">【体验计划助手】</a>
                </div>
                <div className="demo-box">
                    <h4>🎯 实例2: 班级投票系统</h4>
                    <pre><code>你：“我们需要一个在线投票系统，要能实时计票...”</code></pre>
                    <pre><code>AI：“没问题！这个系统将具备防刷票功能...”</code></pre>
                    <p className="result"><strong>结果: 8分钟后，一个适配手机的投票系统上线！</strong></p>
                    <a href="/app/voting" target="_blank" className="inline-app-link">【体验投票应用】</a>
                </div>
            </div>
            <div className="vibe-coding-recommendation">
                <p><strong>🛠️ 推荐工具：</strong> 豆包编程助手 / 智谱清言 CodeGeeX</p>
                <a href="/app/ai-coding" target="_blank" className="inline-app-link">【体验编程助手】</a>
            </div>
            {showGuides && (
                <div className="presentation-guide">
                <h4>🎤 演讲指导 (6分钟)：</h4>
                <ul>
                    <li>核心信息：展示Vibe Coding的颠覆性和易用性，激发学生尝试的兴趣。</li>
                    <li>互动：强烈建议进行**现场演示**！让学生出题，现场用AI编程，效果最震撼。</li>
                    <li>过渡语："Vibe Coding的核心理念就是‘想到就能做到’。现在，你们离成为一名创造者，只差最后一步：行动！"</li>
                </ul>
                </div>
            )}
        </div>
      )
    },

    // 幻灯片 15: 第四章标题页
    {
      id: 'chapter4-title',
      title: '第四章：行动起来',
      content: (
        <div className="slide-container chapter-title-slide">
          <div className="page-indicator">第四章</div>
          <h1>🧑‍🏫 行动起来</h1>
          <h2>你的AI第一课</h2>
        </div>
      ),
    },
    
    // 幻灯片 16: 行动计划
    {
        id: 'action-plan',
        title: '课后行动计划',
        content: (
          <div className="slide-container action-plan-slide">
            <div className="page-indicator">第16页 | 课后作业</div>
            <h2>📝 你的AI第一课：行动计划</h2>
            <div className="action-cards-container">
              <div className="action-card required">
                <div className="action-card-header">
                  <h3>任务一：AI工具体验 (必做)</h3>
                </div>
                <div className="action-card-body">
                  <p>✅ 注册并试用至少2个AI工具 (如豆包、文心一格)。</p>
                  <p>✍️ 写一份100字的体验报告。</p>
                </div>
              </div>
              <div className="action-card optional">
                <div className="action-card-header">
                  <h3>任务二：提示词创作 (选做)</h3>
                </div>
                <div className="action-card-body">
                  <p>🧠 围绕你的学习或兴趣，设计3个有趣的提示词。</p>
                  <p>🎉 分享AI生成的最有趣的回答。</p>
                </div>
              </div>
              <div className="action-card recommended">
                <div className="action-card-header">
                  <h3>任务三：Vibe Coding初体验 (强烈推荐)</h3>
                </div>
                <div className="action-card-body">
                  <p>💡 选择一个你想解决的小问题 (如待办事项清单)。</p>
                  <p>💬 使用豆包编程助手，通过对话制作一个简单应用。</p>
                  <p>🚀 体验"想法→AI对话→成品"的神奇过程！</p>
                </div>
              </div>
              <div className="action-card challenge">
                <div className="action-card-header">
                    <h3>任务四：AI辩论/群聊 (挑战任务)</h3>
                </div>
                <div className="action-card-body">
                    <p>🎭 体验AI角色扮演和多智能体协作的魅力。</p>
                    <a href="/app/debate-arena" target="_blank" className="inline-app-link small">【AI辩论竞技场】</a>
                    <a href="/app/ai-group-chat" target="_blank" className="inline-app-link small">【AI群聊模拟器】</a>
                </div>
              </div>
            </div>
            {showGuides && (
              <div className="presentation-guide">
                <h4>🎤 演讲指导 (2分钟)：</h4>
                <ul>
                  <li>核心信息：提供清晰、由易到难的课后任务，鼓励学生立即开始实践。</li>
                  <li>讲解技巧：重点介绍“Vibe Coding初体验”，降低学生对编程的畏惧感。</li>
                  <li>过渡语："真正的学习，从你们亲手实践的那一刻才真正开始。"</li>
                </ul>
              </div>
            )}
          </div>
        )
    },
    
    // 幻灯片 17: 应用中心
    {
      id: 'app-center',
      title: 'AI课堂应用中心',
      content: (
        <div className="slide-container app-center-slide">
          <div className="page-indicator">第17页 | 应用实践</div>
          <h2>🚀 AI课堂应用中心</h2>
          <p className="case-subtitle">理论结合实践，立即体验AI的力量！点击卡片进入应用。</p>
          <div className="app-center-grid">
            {appCategories.map(category => (
              <div key={category} className="app-category-column">
                <h3>{appRegistry.find(app => app.category === category)?.emoji} {category}</h3>
                <div className="app-category-cards">
                  {appRegistry.filter(app => app.category === category).map(app => (
                    <a key={app.name} href={app.url} target="_blank" rel="noopener noreferrer" className="app-card-item">
                      <h4>{app.name}</h4>
                      <p>{app.description}</p>
                    </a>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    },

    // 幻灯片 18: 结语
    {
      id: 'conclusion',
      title: '结语',
      content: (
        <div className="slide-container conclusion-slide">
          <div className="page-indicator">结语</div>
          <h2>🌟 拥抱AI，创造未来</h2>
          <p className="conclusion-text">未来不是属于AI的，也不是属于人类的，而是属于<span className="highlight-text">懂得如何与AI协作</span>的人类的。</p>
          <p className="conclusion-text-major">而你们，就是那个未来！</p>
          <div className="keywords">
            <div className="keyword">好奇心</div>
            <div className="keyword">创造力</div>
            <div className="keyword">适应力</div>
            <div className="keyword">责任感</div>
          </div>
          <p className="call-to-action">🎯 现在就开始行动吧！下载一个AI工具，写出你的第一个提示词！</p>
          {showGuides && (
            <div className="presentation-guide">
              <h4>🎤 演讲指导 (2分钟)：</h4>
              <ul>
                <li>核心信息：升华主题，给予学生鼓励和期望。</li>
                <li>情感：用充满激情和力量的语调，进行总结。</li>
                <li>互动：可以邀请大家一起大声读出“好奇心、创造力、适应力、责任感”。</li>
              </ul>
            </div>
          )}
        </div>
      ),
    },

    // 幻灯片 19: Q&A 和资源
    {
      id: 'resources',
      title: 'Q&A 和资源',
      content: (
        <div className="slide-container resources-slide">
          <div className="page-indicator">感谢聆听</div>
          <h2>🙋‍♂️ Q&A / 资源分享</h2>
          <div className="resources-columns">
            <div className="resources-column">
              <h3>🔗 推荐网站</h3>
              <ul>
                <li>豆包官网: www.doubao.com</li>
                <li>文心一言: yiyan.baidu.com</li>
                <li>通义千问: tongyi.aliyun.com</li>
              </ul>
            </div>
            <div className="resources-column">
              <h3>📚 推荐书籍</h3>
              <ul>
                <li>《人工智能简史》</li>
                <li>《与机器人共舞》</li>
              </ul>
            </div>
             <div className="resources-column">
              <h3>💬 交流社区</h3>
              <ul>
                <li>GitHub (开源AI项目)</li>
                <li>Stack Overflow (编程问答)</li>
              </ul>
            </div>
          </div>
          <h2 className="thank-you">谢谢大家！</h2>
        </div>
      ),
    }

  ]

  const slideContainerRef = useRef<HTMLDivElement>(null)

  const nextSlide = useCallback(() => {
    setCurrentSlide(prev => (prev < slides.length - 1 ? prev + 1 : prev))
  }, [slides.length])

  const prevSlide = useCallback(() => {
    setCurrentSlide(prev => (prev > 0 ? prev - 1 : prev))
  }, [])

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      slideContainerRef.current?.requestFullscreen()
    } else {
      document.exitFullscreen()
    }
  }, [])
  
  const handleKeyPress = useCallback((e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault()
      nextSlide()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      prevSlide()
    } else if (e.key === 'f' || e.key === 'F') {
      e.preventDefault()
      toggleFullscreen()
    } else if (e.key === 'g' || e.key === 'G') {
      e.preventDefault()
      setShowGuides(prev => !prev)
    }
  }, [nextSlide, prevSlide, toggleFullscreen])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    document.addEventListener('keydown', handleKeyPress)
    return () => {
        document.removeEventListener('fullscreenchange', handleFullscreenChange)
        document.removeEventListener('keydown', handleKeyPress)
    }
  }, [handleKeyPress])

  return (
    <div 
      ref={slideContainerRef}
      className={`presentation-container ${isFullscreen ? 'fullscreen' : ''}`}
    >
      <div className="slide-wrapper">
        {slides.map((slide, index) => (
            <div 
                key={slide.id}
                className={`slide ${slide.id === 'title' || slide.id.includes('chapter') && slide.id.includes('title') ? 'title-slide-container' : ''} ${index === currentSlide ? 'active' : ''} ${index < currentSlide ? 'prev' : ''} ${index > currentSlide ? 'next' : ''}`}
            >
                {slide.content}
            </div>
        ))}
      </div>
      
      <div className="progress-bar-container">
        <div 
          className="progress-bar" 
          style={{ width: `${((currentSlide + 1) / slides.length) * 100}%` }}
        />
      </div>

      <div className="slide-number">
        {currentSlide + 1} / {slides.length}
      </div>

      <div className="slide-controls">
        <button onClick={(e) => { e.stopPropagation(); prevSlide(); }}>‹</button>
        <button title="Toggle Fullscreen (F)" onClick={(e) => { e.stopPropagation(); toggleFullscreen(); }}>⛶</button>
        <button title="Toggle Speaker Guides (G)" onClick={(e) => { e.stopPropagation(); setShowGuides(s => !s); }}>Notes</button>
        <button onClick={(e) => { e.stopPropagation(); nextSlide(); }}>›</button>
      </div>

      {/* 移动端专用：上一页/下一页 控件（PC端隐藏） */}
      <div className="mobile-controls">
        <button className="mobile-prev" aria-label="上一页" onClick={(e) => { e.stopPropagation(); prevSlide(); }}>上一页</button>
        <button className="mobile-next" aria-label="下一页" onClick={(e) => { e.stopPropagation(); nextSlide(); }}>下一页</button>
      </div>
    </div>
  )
}