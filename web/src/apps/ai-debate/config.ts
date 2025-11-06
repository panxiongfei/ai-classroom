import type { AppConfig } from '../../types/app'
import AIDebateApp from './AIDebateApp'

export const aiDebateConfig: AppConfig = {
  id: 'ai-debate',
  name: 'AI智能辩论',
  description: '设置两个AI模型进行智能辩论，观察不同AI的思维方式和论证能力，支持多种话题和实时对话',
  icon: '🎭',
  category: 'interactive',
  difficulty: 'hard',
  estimatedTime: 25,
  tags: ['AI对话', '辩论', '智能交互', '教育演示'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: AIDebateApp
}

export default aiDebateConfig
