import type { AppConfig } from '../../types/app'
import AIGroupChatApp from './AIGroupChatApp'

export const aiGroupChatConfig: AppConfig = {
  id: 'ai-group-chat',
  name: 'AI群聊模拟器',
  description: '体验8个不同AI角色的微信群聊互动，包含科技极客、美食家、健身达人等丰富角色，支持多种真实场景模拟',
  icon: '🫂',
  category: 'interactive',
  difficulty: 'medium',
  estimatedTime: 20,
  tags: ['AI对话', '角色扮演', '群聊模拟', '社交互动', '娱乐'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: AIGroupChatApp
}

export default aiGroupChatConfig
