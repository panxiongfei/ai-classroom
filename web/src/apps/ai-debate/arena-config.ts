import type { AppConfig } from '../../types/app'
import DebateArenaApp from './DebateArenaApp'

export const debateArenaConfig: AppConfig = {
  id: 'debate-arena',
  name: 'AI辩论竞技场',
  description: '全新的AI辩论竞技场，支持多轮辩论、总结陈词、胜负判定，实时API日志和事件跟踪',
  icon: '🏟️',
  category: 'interactive',
  difficulty: 'hard',
  estimatedTime: 30,
  tags: ['AI辩论', '竞技场', '多轮对话', '实时日志', '胜负判定'],
  version: '2.0.0',
  author: 'AI课堂团队',
  component: DebateArenaApp
}

export default debateArenaConfig
