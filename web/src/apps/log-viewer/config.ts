import type { AppConfig } from '../../types/app'
import LogViewer from '../../pages/LogViewer'

export const logViewerConfig: AppConfig = {
  id: 'log-viewer',
  name: '系统日志监控',
  description: '实时监控所有应用的运行日志，支持过滤、搜索和性能分析',
  icon: '🔍',
  category: 'system',
  component: LogViewer,
  tags: ['监控', '调试', '性能', '日志'],
  difficulty: 'easy',
  estimatedTime: 5,
  version: '1.0.0',
  author: 'AI课堂系统'
}
