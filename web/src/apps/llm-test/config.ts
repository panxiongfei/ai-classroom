import type { AppConfig } from '../../types/app'
import LLMTestApp from './LLMTestApp'

export const llmTestConfig: AppConfig = {
  id: 'llm-test',
  name: 'LLM服务测试',
  description: '配置和测试大语言模型服务，验证AI功能是否正常工作',
  icon: '🧪',
  category: 'tools',
  difficulty: 'easy',
  estimatedTime: 5,
  tags: ['测试', 'LLM', '配置', 'AI', 'OpenRouter'],
  version: '1.0.0',
  author: 'AI课堂',
  component: LLMTestApp
}
