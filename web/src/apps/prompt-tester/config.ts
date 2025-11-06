import type { AppConfig } from '../../types/app'
import PromptTesterApp from './PromptTesterApp'

export const promptTesterConfig: AppConfig = {
  id: 'prompt-tester',
  name: '提示词测试实验室',
  description: '测试和优化AI提示词，在多个AI模型间进行对比分析，提供提示词优化建议',
  icon: '🧪',
  category: 'tools',
  difficulty: 'medium',
  estimatedTime: 20,
  tags: ['提示词', 'AI模型对比', '优化', '测试', '创意写作'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: PromptTesterApp
}

export default promptTesterConfig
