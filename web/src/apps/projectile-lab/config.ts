import type { AppConfig } from '../../types/app'
import ProjectileLabApp from './ProjectileLabApp'

export const projectileLabConfig: AppConfig = {
  id: 'projectile-lab',
  name: '抛射运动实验室',
  description: '可视化抛射运动轨迹，学习物理学原理，支持参数调节和实验记录',
  icon: '🚀',
  category: 'tools',
  difficulty: 'medium',
  estimatedTime: 20,
  tags: ['物理', '抛射运动', '可视化', '实验', '轨迹'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: ProjectileLabApp
}

export default projectileLabConfig
