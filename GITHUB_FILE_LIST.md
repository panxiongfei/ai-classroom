# 📦 GitHub 提交文件清单

本文档详细列出了AI课堂项目需要提交到GitHub的文件，以及不需要提交的文件。

---

## ✅ 必须提交的文件和目录

### 1. 核心源代码

#### `web/src/` - 所有源代码
```
web/src/
├── App.tsx
├── App.css
├── main.tsx
├── index.css
├── vite-env.d.ts
├── apps/                    # 所有应用模块
│   ├── registry.ts
│   ├── README.md
│   ├── ai-coding/
│   ├── ai-debate/
│   ├── ai-group-chat/
│   ├── ecosim/
│   ├── goal-tracker/
│   ├── llm-test/
│   ├── log-viewer/
│   ├── math-sprint/
│   ├── mind-map/
│   ├── pathfinding/
│   ├── planning/
│   ├── probability-lab/
│   ├── projectile-lab/
│   ├── prompt-tester/
│   ├── question-coach/
│   ├── vocab-game/
│   └── voting/
├── components/              # 共享组件
│   ├── AppCard.tsx
│   ├── AppRouter.tsx
│   ├── AppRouterEnhanced.tsx
│   ├── AppRouterSimple.tsx
│   └── StatsDisplay.tsx
├── pages/                   # 页面组件
│   ├── AppCenter.tsx
│   ├── AppCenterEnhanced.tsx
│   ├── DocViewer.tsx
│   ├── Home.tsx
│   ├── LogViewer.tsx
│   ├── LogViewer.css
│   ├── PresentationSlides.tsx
│   ├── PresentationSlides.css
│   ├── UsageStats.tsx
│   └── VoteApp.tsx
├── services/                # 服务层
│   ├── analytics/
│   │   └── AccessTracker.ts
│   ├── llm/
│   │   ├── CacheManager.ts
│   │   ├── CostTracker.ts
│   │   ├── index.ts
│   │   ├── LLMClient.ts
│   │   ├── ModelManager.ts
│   │   └── types.ts
│   └── logger/
│       ├── AccessLogger.ts
│       └── Logger.ts
├── config/                  # 配置文件
│   └── llm.ts
├── styles/                  # 全局样式
│   ├── globals.css
│   └── responsive.css
├── templates/               # 模板文件
│   └── AppTemplate.tsx
├── types/                   # 类型定义
│   └── app.ts
└── assets/                  # 静态资源
    └── react.svg
```

**注意**：排除测试图片和临时文件
- ❌ `web/src/apps/ai-coding/image/test/` (测试图片)

---

### 2. 配置文件

#### 构建和开发配置
```
web/
├── package.json              # 项目依赖配置
├── package-lock.json        # 锁定依赖版本
├── vite.config.ts           # Vite构建配置
├── tsconfig.json            # TypeScript配置
├── tsconfig.app.json        # TypeScript应用配置
├── tsconfig.node.json       # TypeScript Node配置
├── eslint.config.js         # ESLint配置
└── index.html               # HTML入口文件
```

#### 根目录配置
```
根目录/
├── package.json             # 根目录依赖（如果有）
└── .gitignore              # Git忽略规则
```

---

### 3. 公共静态资源

#### `web/public/` - 公开资源
```
web/public/
├── vite.svg                 # Vite图标
├── images/                  # 应用展示图片（演示文稿用）
│   ├── 1757216539216.png    # AI类比示意图
│   ├── 1757216647746.png    # AI工作原理示意图
│   ├── 1757673494763.png    # 提示词技巧总结
│   ├── 1757814590495.png    # 智能体示意图
│   ├── 1757216927923.png    # AI员工示意图
│   └── 1757216982492.png    # 三个世界示意图
└── docs/                    # 应用文档
    ├── index.md
    ├── brief.md
    ├── appendix-a.md
    ├── appendix-b.md
    └── appendix-c.md
```

**排除**：
- ❌ `web/public/image/准备稿/` (课程准备图片，已排除)
- ✅ `web/public/images/` (应用展示图片，**需要提交**)

---

### 4. 技术文档

#### 开发和用户文档
```
web/
├── README.md                # 项目主README
├── DEVELOPMENT_GUIDE.md     # 开发指南
├── LOGGING_GUIDE.md         # 日志指南
└── src/apps/README.md       # 应用开发说明
```

#### 项目文档（可选）
```
根目录/
├── SECURITY_AUDIT_REPORT.md           # 安全审计报告（可选）
├── SENSITIVE_FILES_CHECKLIST.md       # 敏感文件清单（可选）
└── GITHUB_FILE_LIST.md                # 本文件
```

---

### 5. 环境变量模板

```
web/
└── .env.example             # 环境变量示例文件
```

---

## ❌ 不需要提交的文件和目录

### 1. 同步和部署脚本（包含敏感信息）

```
根目录/
├── sync-to-server.sh        # 包含服务器密码
├── sync-advanced.sh        # 包含服务器密码
├── start-presentation.sh    # 演示脚本
└── web/resources/
    └── start-server.sh      # 服务器启动脚本
```

**说明**：这些脚本包含服务器IP、用户名、密码等敏感信息，不应提交。

---

### 2. 课程内容和准备材料

#### 课程演讲稿
```
根目录/
├── AI课堂演讲稿-主讲精简版.md
├── AI课堂演讲稿-分页展示版本.md
├── AI课堂演讲稿-分页展示版本.pdf
├── AI课堂演讲稿-完善版.md
├── 准备稿.md
├── PPT分页详细规划.md
├── 网页PPT使用指南.md
├── 提示词重要性页面说明.md
└── 附录A - Vibe Coding.md
├── 附录B - AI电影制作完全指南.md
└── 附录C - 工具与模板合集.md
```

#### 课程图片
```
根目录/
└── image/                   # 课程准备图片
    ├── AI课堂演讲稿-分页展示版本/
    ├── AI课堂演讲稿-完善版/
    └── 准备稿/

web/public/
└── image/
    └── 准备稿/              # 课程准备图片
```

---

### 3. 日志和临时文件

```
根目录/
├── logs/                    # 所有日志文件
│   ├── *.log
│   ├── *.gz
│   ├── *.txt
│   ├── *.csv
│   └── *.md                 # 日志分析报告
├── log.md                   # 日志记录
└── ai-classroom.tar.gz      # 打包文件
```

---

### 4. 构建产物和依赖

```
web/
├── dist/                    # 构建输出目录
└── node_modules/           # 依赖包（通过npm install安装）

根目录/
└── node_modules/           # 依赖包
```

---

### 5. 环境变量和敏感配置

```
web/
├── .env
├── .env.local
└── .env.*.local
```

---

### 6. 项目内部文档（非技术文档）

```
根目录/
├── DEPLOYMENT_REPORT.md     # 部署报告
├── 系统状态确认.md          # 系统状态
├── 宽屏优化完成报告.md      # 优化报告

web/
├── FINAL_STATUS_REPORT.md
├── AI_CLASSROOM_APPS_SUMMARY.md
├── AI_DEBATE_ARENA_UPGRADE.md
├── AI_GROUP_CHAT_FEATURES.md
├── README-Presentation.md   # 演示相关
└── 演示增强功能说明.md
```

---

### 7. 测试和临时文件

```
web/src/apps/ai-coding/
└── image/test/              # 测试图片

web/srcs/                     # 可能是临时目录
```

---

## 📋 文件提交清单总结

### ✅ 需要提交的目录结构

```
AI课堂-初中/
├── .gitignore
├── package.json
├── web/
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tsconfig.app.json
│   ├── tsconfig.node.json
│   ├── eslint.config.js
│   ├── index.html
│   ├── .env.example
│   ├── README.md
│   ├── DEVELOPMENT_GUIDE.md
│   ├── LOGGING_GUIDE.md
│   ├── src/
│   │   ├── **/*.ts
│   │   ├── **/*.tsx
│   │   ├── **/*.css
│   │   └── assets/
│   └── public/
│       ├── vite.svg
│       └── docs/
└── GITHUB_FILE_LIST.md
```

### ❌ 不需要提交的文件类型

- 所有 `.sh` 脚本文件（同步、部署脚本）
- 所有课程相关的 `.md` 和 `.pdf` 文件
- 所有课程图片目录（`image/`, `web/public/image/准备稿/`）
- 所有日志文件（`logs/` 目录）
- 所有构建产物（`dist/`, `node_modules/`）
- 所有环境变量文件（`.env*`，除了 `.env.example`）
- 项目内部报告文档（非技术文档）

---

## 🔍 验证清单

在提交到GitHub之前，请确认：

- [ ] 所有源代码文件（`web/src/`）已包含
- [ ] 所有配置文件（`package.json`, `tsconfig.json`, `vite.config.ts`等）已包含
- [ ] 技术文档（`README.md`, `DEVELOPMENT_GUIDE.md`）已包含
- [ ] 同步脚本（`sync-*.sh`）已排除
- [ ] 课程内容文件（演讲稿、图片）已排除
- [ ] 日志文件（`logs/`）已排除
- [ ] 构建产物（`dist/`, `node_modules/`）已排除
- [ ] 环境变量文件（`.env.local`）已排除
- [ ] `.gitignore` 已正确配置

---

## 📝 快速检查命令

```bash
# 检查哪些文件会被Git跟踪
git status

# 检查哪些文件被忽略
git status --ignored

# 验证特定文件是否被忽略
git check-ignore -v sync-to-server.sh logs/ web/.env.local
```

---

**最后更新**: 2025-10-08

