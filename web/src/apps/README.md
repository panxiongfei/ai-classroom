# 如何添加新应用

本项目采用模块化架构，添加新应用非常简单。以刚刚创建的AI辩论应用为例：

## 1. 创建应用文件夹

```bash
mkdir -p web/src/apps/your-app-name
```

## 2. 创建应用组件

创建 `web/src/apps/your-app-name/YourApp.tsx`，参考现有应用：
- `voting/VoteApp.tsx` - 投票系统
- `planning/PlanChecklist.tsx` - 学习计划清单
- `ai-debate/AIDebateApp.tsx` - AI辩论（最新）

## 3. 创建应用配置

创建 `web/src/apps/your-app-name/config.ts`：

```typescript
import { AppConfig } from '../../types/app'
import YourApp from './YourApp'

export const yourAppConfig: AppConfig = {
  id: 'your-app-id',
  name: '您的应用名称',
  description: '应用功能描述',
  icon: '🎯', // 选择合适的emoji图标
  category: 'interactive', // interactive | learning | tools | games
  difficulty: 'easy', // easy | medium | hard
  estimatedTime: 10, // 预计使用时间（分钟）
  tags: ['标签1', '标签2'],
  version: '1.0.0',
  author: '作者名称',
  component: YourApp
}
```

## 4. 注册到应用中心

在 `web/src/pages/AppCenterEnhanced.tsx` 的 `apps` 数组中添加：

```typescript
{
  id: 'your-app-id',
  name: '您的应用名称',
  description: '应用功能描述',
  icon: '🎯',
  category: 'interactive',
  difficulty: 'easy',
  estimatedTime: 10,
  tags: ['标签1', '标签2'],
  version: '1.0.0',
  author: '作者名称',
  downloads: 0, // 初始下载量
  rating: 5.0, // 初始评分
  featured: false // 是否推荐
}
```

## 5. 添加到路由器

在 `web/src/components/AppRouterEnhanced.tsx` 中：

1. 导入组件：
```typescript
import YourApp from '../apps/your-app-name/YourApp'
```

2. 添加到 `appRegistry`：
```typescript
'your-app-id': {
  name: '您的应用名称',
  description: '应用功能描述',
  icon: '🎯',
  component: YourApp
}
```

## 6. 测试应用

启动开发服务器，访问：
- 应用中心：`/app-center`
- 直接访问：`/app/your-app-id`

## 应用开发最佳实践

### 1. 数据持久化
```typescript
const STORAGE_KEY = 'your-app-name-v1'

// 加载数据
useEffect(() => {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) setData(JSON.parse(saved))
}, [])

// 保存数据
useEffect(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}, [data])
```

### 2. 导出功能
```typescript
const exportData = () => {
  const csv = data.map(item => [item.field1, item.field2]).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${appName}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
}
```

### 3. 响应式设计
使用灵活的样式确保在不同设备上正常显示：

```typescript
style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
  gap: '16px'
}}
```

### 4. 错误处理
```typescript
const [error, setError] = useState<string | null>(null)

try {
  // 可能出错的操作
} catch (err) {
  setError(err instanceof Error ? err.message : '操作失败')
}
```

## 示例应用

### AI辩论应用特性
- ✅ 多AI模型配置
- ✅ 实时对话交互
- ✅ 辩论历史记录
- ✅ 话题预设功能
- ✅ 数据导出支持
- ✅ 状态管理（进行中/暂停/结束）
- ✅ 响应式界面设计

### 技术要点
- 使用 React Hooks 进行状态管理
- localStorage 实现数据持久化
- 模拟API调用（可替换为真实API）
- 组件化设计，易于维护
- TypeScript 类型安全

## 部署说明

应用会自动集成到现有系统中：
- 应用中心自动显示新应用
- 搜索功能自动索引新应用
- 使用统计自动跟踪访问情况
- 响应式设计自动适配移动端
