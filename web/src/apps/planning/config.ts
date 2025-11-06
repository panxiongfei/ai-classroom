import type { AppConfig } from '../../types/app'
import PlanChecklist from './PlanChecklist'
import PlanAssistant from './PlanAssistant'

export const planChecklistConfig: AppConfig = {
  id: 'plan-checklist',
  name: '学习计划清单',
  description: '功能强大的任务管理工具，支持分类、优先级、时间统计等功能',
  icon: '✅',
  category: 'learning',
  difficulty: 'medium',
  estimatedTime: 15,
  tags: ['计划', '任务', '时间管理', '进度跟踪'],
  version: '2.0.0',
  author: 'AI课堂团队',
  component: PlanChecklist
}

export const planAssistantConfig: AppConfig = {
  id: 'plan-assistant',
  name: '学习计划助手',
  description: '智能生成30天个性化学习计划，支持多科目、难度调节和进度跟踪',
  icon: '📚',
  category: 'learning',
  difficulty: 'medium',
  estimatedTime: 20,
  tags: ['计划生成', 'AI助手', '个性化', '学习指导'],
  version: '2.0.0',
  author: 'AI课堂团队',
  component: PlanAssistant
}
