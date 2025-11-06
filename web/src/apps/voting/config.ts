import type { AppConfig } from '../../types/app'
import VoteApp from './VoteApp'

export const voteAppConfig: AppConfig = {
  id: 'vote-system',
  name: '班级投票系统',
  description: '支持多种投票模式的实时投票系统，可用于班级活动决策、意见收集等场景',
  icon: '🗳️',
  category: 'interactive',
  difficulty: 'easy',
  estimatedTime: 10,
  tags: ['投票', '决策', '互动', '统计'],
  version: '2.0.0',
  author: 'AI课堂团队',
  component: VoteApp
}

export default voteAppConfig
