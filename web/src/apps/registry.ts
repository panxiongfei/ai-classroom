import type { AppConfig, AppCategory } from '../types/app'
import { voteAppConfig } from './voting/config'
import { planChecklistConfig, planAssistantConfig } from './planning/config'
import { aiCodingConfig } from './ai-coding/config'
import { promptTesterConfig } from './prompt-tester/config'
import { mathSprintConfig } from './math-sprint/config'
import { projectileLabConfig } from './projectile-lab/config'
import { ecosimConfig } from './ecosim/config'
import { probabilityLabConfig } from './probability-lab/config'
import { pathfindingConfig } from './pathfinding/config'
import { questionCoachConfig } from './question-coach/config'
import { aiDebateConfig } from './ai-debate/config'
import { debateArenaConfig } from './ai-debate/arena-config'
import { aiGroupChatConfig } from './ai-group-chat/config'
import { llmTestConfig } from './llm-test/config'
import { logViewerConfig } from './log-viewer/config'
import { goalTrackerConfig } from './goal-tracker/config'
import { mindMapConfig } from './mind-map/config'
import { vocabGameConfig } from './vocab-game/config'

// 应用分类定义
export const APP_CATEGORIES: AppCategory[] = [
  {
    id: 'interactive',
    name: '互动应用',
    description: '课堂互动和参与工具',
    color: '#4CAF50'
  },
  {
    id: 'learning',
    name: '学习工具',
    description: '学习计划和进度管理',
    color: '#2196F3'
  },
  {
    id: 'tools',
    name: '实用工具',
    description: '日常学习辅助工具',
    color: '#FF9800'
  },
  {
    id: 'games',
    name: '教育游戏',
    description: '寓教于乐的学习游戏',
    color: '#9C27B0'
  },
  {
    id: 'system',
    name: '系统工具',
    description: '系统监控和调试工具',
    color: '#607D8B'
  }
]

// 应用注册表 - 自动导入所有应用配置
export const APP_REGISTRY: AppConfig[] = [
  llmTestConfig,  // 置顶，用于LLM配置和测试
  logViewerConfig,  // 系统监控工具
  voteAppConfig,
  planChecklistConfig,
  planAssistantConfig,
  goalTrackerConfig,  // 新增：学习目标追踪器
  mindMapConfig,      // 新增：思维导图生成器
  aiDebateConfig,
  debateArenaConfig,
  aiGroupChatConfig,
  aiCodingConfig,
  promptTesterConfig,
  mathSprintConfig,
  projectileLabConfig,
  ecosimConfig,
  probabilityLabConfig,
  pathfindingConfig,
  questionCoachConfig,
  vocabGameConfig
]

// 工具函数
export function getAppById(id: string): AppConfig | undefined {
  return APP_REGISTRY.find(app => app.id === id)
}

export function getAppsByCategory(categoryId: string): AppConfig[] {
  return APP_REGISTRY.filter(app => app.category === categoryId)
}

export function getCategoryById(id: string): AppCategory | undefined {
  return APP_CATEGORIES.find(category => category.id === id)
}

export function searchApps(query: string): AppConfig[] {
  const lowerQuery = query.toLowerCase()
  return APP_REGISTRY.filter(app => 
    app.name.toLowerCase().includes(lowerQuery) ||
    app.description.toLowerCase().includes(lowerQuery) ||
    app.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  )
}
