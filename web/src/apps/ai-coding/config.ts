import type { AppConfig } from '../../types/app'
import AICodingApp from './AICodingApp'

export const aiCodingConfig: AppConfig = {
  id: 'ai-coding',
  name: 'AI编程助手',
  description: '让AI帮你编写、解释、优化和调试代码，支持多种编程语言和多种编程任务',
  icon: '💻',
  category: 'tools',
  difficulty: 'medium',
  estimatedTime: 15,
  tags: ['编程', '代码生成', 'AI助手', '代码优化', '调试'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: AICodingApp
}

export default aiCodingConfig
