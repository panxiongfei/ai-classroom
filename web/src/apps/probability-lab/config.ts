import type { AppConfig } from '../../types/app'
import ProbabilityLabApp from './ProbabilityLabApp'

export const probabilityLabConfig: AppConfig = {
  id: 'probability-lab',
  name: '概率直觉机',
  description: '重复试验感受频率→概率的收敛，支持偏置设置与可视化',
  icon: '🎲',
  category: 'games',
  difficulty: 'easy',
  estimatedTime: 5,
  tags: ['数学', '概率', '可视化'],
  version: '1.0.0',
  component: ProbabilityLabApp
}


