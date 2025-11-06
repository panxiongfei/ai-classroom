import GoalTrackerApp from './GoalTrackerApp'

export const goalTrackerConfig = {
  id: 'goal-tracker',
  name: '学习目标追踪器',
  description: '帮助学生设定和追踪学习目标，培养自律习惯',
  category: 'learning' as const,
  icon: '🎯',
  difficulty: 'easy' as const,
  estimatedTime: 10,
  tags: ['学习', '目标管理', '进度追踪', 'AI建议'],
  version: '1.0.0',
  author: 'AI课堂团队',
  component: GoalTrackerApp
}
