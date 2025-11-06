import type { AppConfig } from '../../types/app'
import PathfindingApp from './PathfindingApp'

export const pathfindingConfig: AppConfig = {
  id: 'pathfinding',
  name: '迷宫寻路可视化',
  description: 'BFS探索过程动画，对比障碍设置对路径的影响',
  icon: '🧭',
  category: 'games',
  difficulty: 'easy',
  estimatedTime: 6,
  tags: ['算法', '可视化'],
  version: '1.0.0',
  component: PathfindingApp
}


