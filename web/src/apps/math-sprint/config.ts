import type { AppConfig } from '../../types/app'
import MathSprintApp from './MathSprintApp'

export const mathSprintConfig: AppConfig = {
  id: 'math-sprint',
  name: '数学冲刺',
  description: '数学速算挑战游戏，支持多种难度和运算类型，锻炼快速计算能力',
  icon: '⚡',
  category: 'games',
  difficulty: 'medium',
  estimatedTime: 10,
  tags: ['数学', '速算', '游戏', '挑战', '计时'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: MathSprintApp
}

export default mathSprintConfig
