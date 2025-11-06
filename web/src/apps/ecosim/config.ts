import type { AppConfig } from '../../types/app'
import EcoSimApp from './EcoSimApp'

export const ecosimConfig: AppConfig = {
  id: 'ecosim',
  name: '生态演化模拟',
  description: '可视化生物进化、食物链关系和生态平衡的动态模拟系统',
  icon: '🌿',
  category: 'games',
  difficulty: 'medium',
  estimatedTime: 25,
  tags: ['生态学', '进化', '模拟', '生物', '食物链', '环境'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: EcoSimApp
}

export default ecosimConfig
