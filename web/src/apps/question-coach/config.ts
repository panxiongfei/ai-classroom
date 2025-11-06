import type { AppConfig } from '../../types/app'
import QuestionCoachApp from './QuestionCoachApp'

export const questionCoachConfig: AppConfig = {
  id: 'question-coach',
  name: '提问助手',
  description: '把“大问题”拆成可执行步骤，聚焦下一步行动',
  icon: '❓',
  category: 'learning',
  difficulty: 'easy',
  estimatedTime: 5,
  tags: ['学习方法', 'LLM'],
  version: '1.0.0',
  component: QuestionCoachApp
}


