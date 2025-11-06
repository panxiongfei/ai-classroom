# AI课堂应用开发指南

## 架构概述

本项目采用模块化架构，每个小应用都是独立的模块，方便开发、维护和扩展。

### 目录结构
```
web/src/
├── apps/                    # 应用模块目录
│   ├── registry.ts         # 应用注册中心
│   ├── voting/             # 投票应用
│   │   ├── VoteApp.tsx     # 主组件
│   │   └── config.ts       # 应用配置
│   └── planning/           # 学习计划应用
│       ├── PlanChecklist.tsx
│       ├── PlanAssistant.tsx
│       └── config.ts
├── components/             # 共享组件
│   ├── AppCard.tsx        # 应用卡片
│   └── AppRouter.tsx      # 动态路由
├── pages/                 # 页面组件
│   ├── AppCenter.tsx      # 应用中心
│   └── ...
├── types/                 # 类型定义
│   └── app.ts            # 应用相关类型
└── templates/            # 开发模板
    └── AppTemplate.tsx   # 应用模板
```

## 添加新应用

### 1. 创建应用目录
```bash
mkdir -p web/src/apps/your-app-name
```

### 2. 创建应用组件
复制模板文件并修改：
```bash
cp web/src/templates/AppTemplate.tsx web/src/apps/your-app-name/YourApp.tsx
```

### 3. 创建应用配置
创建 `web/src/apps/your-app-name/config.ts`：

```typescript
import { AppConfig } from '../../types/app'
import YourApp from './YourApp'

export const yourAppConfig: AppConfig = {
  id: 'your-app-id',
  name: '您的应用名称',
  description: '应用功能描述',
  icon: '🎯', // 选择合适的emoji图标
  category: 'tools', // interactive | learning | tools | games
  difficulty: 'easy', // easy | medium | hard
  estimatedTime: 10, // 预计使用时间（分钟）
  tags: ['标签1', '标签2'],
  version: '1.0.0',
  author: '作者名称',
  component: YourApp
}

export default yourAppConfig
```

### 4. 注册应用
在 `web/src/apps/registry.ts` 中添加：

```typescript
import { yourAppConfig } from './your-app-name/config'

export const APP_REGISTRY: AppConfig[] = [
  voteAppConfig,
  planChecklistConfig,
  planAssistantConfig,
  yourAppConfig, // 添加这一行
]
```

### 5. 测试应用
启动开发服务器并访问 `/app-center` 查看您的新应用。

## 应用开发最佳实践

### 1. 状态管理
- 使用 React hooks (useState, useEffect) 管理本地状态
- 复杂状态可考虑使用 useReducer
- 持久化数据使用 localStorage

### 2. 数据持久化
```typescript
const STORAGE_KEY = 'your-app-name-v1'

// 加载数据
useEffect(() => {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) {
    setData(JSON.parse(saved))
  }
}, [])

// 保存数据
useEffect(() => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}, [data])
```

### 3. 错误处理
```typescript
const [error, setError] = useState<string | null>(null)

try {
  // 可能出错的操作
} catch (err) {
  setError(err instanceof Error ? err.message : '操作失败')
}
```

### 4. 导出功能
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

### 5. 响应式设计
使用灵活的样式确保在不同设备上正常显示：

```typescript
style={{
  display: 'grid',
  gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
  gap: '16px'
}}
```

## 应用分类

### interactive (互动应用)
- 课堂互动、投票、问答等
- 颜色：#4CAF50

### learning (学习工具)
- 学习计划、进度管理、知识点梳理等
- 颜色：#2196F3

### tools (实用工具)
- 计算器、转换器、小工具等
- 颜色：#FF9800

### games (教育游戏)
- 寓教于乐的学习游戏
- 颜色：#9C27B0

## 应用配置说明

### 必填字段
- `id`: 应用唯一标识符（小写字母、数字、连字符）
- `name`: 应用显示名称
- `description`: 应用功能描述
- `icon`: emoji图标
- `category`: 应用分类
- `component`: React组件

### 可选字段
- `difficulty`: 使用难度
- `estimatedTime`: 预计使用时间
- `tags`: 搜索标签
- `version`: 版本号
- `author`: 作者信息

## 常用工具函数

### 注册中心提供的工具函数
```typescript
import { getAppById, getAppsByCategory, searchApps } from '../apps/registry'

// 根据ID获取应用
const app = getAppById('vote-system')

// 获取分类下的应用
const learningApps = getAppsByCategory('learning')

// 搜索应用
const results = searchApps('投票')
```

## 调试技巧

### 1. 开发者工具
使用浏览器开发者工具查看控制台错误和网络请求。

### 2. React Developer Tools
安装 React Developer Tools 浏览器扩展来调试组件状态。

### 3. 本地存储查看
在开发者工具的 Application > Local Storage 中查看数据存储。

### 4. 热重载
Vite 支持热重载，修改代码后页面会自动更新。

## 部署注意事项

### 1. 构建优化
```bash
npm run build
```

### 2. 静态资源
确保图片、文档等静态资源正确放置在 `public` 目录。

### 3. 路由配置
单页应用需要正确配置服务器路由重定向。

## 贡献指南

### 1. 代码规范
- 使用 TypeScript 进行类型检查
- 组件名称使用 PascalCase
- 文件名称使用 camelCase
- 添加必要的注释

### 2. 提交规范
- 功能新增：`feat: 添加新应用`
- 问题修复：`fix: 修复投票问题`
- 文档更新：`docs: 更新开发指南`

### 3. 测试
在提交前确保应用在不同浏览器和设备上正常运行。

## 技术栈

- **前端框架**: React 18 + TypeScript
- **构建工具**: Vite
- **路由**: React Router DOM
- **状态管理**: React Hooks
- **样式**: 内联样式 + CSS
- **图标**: Emoji
- **数据持久化**: localStorage

## 支持与反馈

如有问题或建议，请联系开发团队或在代码仓库中提交 Issue。
