import MindMapApp from './MindMapApp'

export const mindMapConfig = {
  id: 'mind-map',
  name: '思维导图生成器',
  description: 'AI辅助创建学习思维导图，让知识结构更清晰',
  category: 'learning' as const,
  icon: '🧠',
  difficulty: 'medium' as const,
  estimatedTime: 15,
  tags: ['思维导图', '知识整理', 'AI生成', '可视化'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: MindMapApp
}
