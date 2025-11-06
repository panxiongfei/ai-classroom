export interface AppConfig {
  id: string
  name: string
  description: string
  icon: string
  category: 'interactive' | 'tools' | 'learning' | 'games' | 'system'
  difficulty: 'easy' | 'medium' | 'hard'
  estimatedTime: number // 预计使用时间（分钟）
  tags: string[]
  version: string
  author?: string
  component: React.ComponentType
}

export interface AppCardProps {
  app: AppConfig
  onClick: (app: AppConfig) => void
}

export interface AppCategory {
  id: string
  name: string
  description: string
  color: string
}
