# 🚀 GitHub 提交指南

本文档提供将AI课堂项目提交到GitHub的详细步骤和检查清单。

---

## 📋 提交前检查清单

### ✅ 必须确认的事项

在提交代码之前，请确认以下所有事项：

- [ ] **敏感信息已处理**
  - [ ] 同步脚本已从仓库中排除（通过.gitignore）
  - [ ] 环境变量文件（.env.local）不会被提交
  - [ ] 日志文件不会被提交

- [ ] **课程内容已排除**
  - [ ] 所有演讲稿文件不会被提交
  - [ ] 所有课程图片不会被提交
  - [ ] 课程准备文档不会被提交

- [ ] **构建产物已排除**
  - [ ] dist/ 目录不会被提交
  - [ ] node_modules/ 不会被提交

- [ ] **必需文件已包含**
  - [ ] 所有源代码文件（web/src/）
  - [ ] 所有配置文件（package.json, tsconfig.json等）
  - [ ] 技术文档（README.md, DEVELOPMENT_GUIDE.md等）
  - [ ] .env.example 模板文件

---

## 📝 提交步骤

### 步骤1: 初始化Git仓库（如果还没有）

```bash
cd /Users/peterpan/Projects/AI课堂-初中
git init
```

### 步骤2: 验证.gitignore配置

```bash
# 检查哪些文件会被忽略
git status --ignored

# 验证敏感文件是否被正确忽略
git check-ignore -v sync-to-server.sh logs/ web/.env.local
```

### 步骤3: 添加文件到暂存区

```bash
# 查看会被添加的文件
git status

# 添加所有文件（.gitignore会自动排除不需要的文件）
git add .

# 再次检查，确保没有敏感文件
git status
```

### 步骤4: 创建初始提交

```bash
git commit -m "Initial commit: AI Classroom - Education App Platform

- Core React + TypeScript application
- 19 educational apps (AI debate, math sprint, planning, etc.)
- LLM integration with OpenRouter
- Responsive design for desktop and mobile
- Modular architecture for easy extension"
```

### 步骤5: 创建GitHub仓库并推送

```bash
# 在GitHub上创建新仓库后，添加远程仓库
git remote add origin https://github.com/your-username/ai-classroom.git

# 推送代码
git branch -M main
git push -u origin main
```

---

## 🔍 验证提交内容

### 检查提交的文件列表

```bash
# 查看所有提交的文件
git ls-files

# 查看特定目录的文件
git ls-files web/src/

# 确认敏感文件没有被提交
git ls-files | grep -E "(sync-.*\.sh|logs/|\.env\.local)"
```

### 检查被忽略的文件

```bash
# 查看被忽略的文件列表
git status --ignored

# 确认敏感文件被忽略
git check-ignore -v sync-to-server.sh logs/ web/.env.local
```

---

## ⚠️ 常见问题

### 问题1: 敏感文件被意外提交

**解决方案：**
```bash
# 从Git历史中移除敏感文件
git rm --cached sync-to-server.sh
git rm --cached logs/*.log

# 更新.gitignore确保这些文件被忽略
# 然后提交更改
git commit -m "Remove sensitive files from repository"
```

### 问题2: 课程内容被提交

**解决方案：**
```bash
# 从Git中移除课程内容
git rm --cached "AI课堂演讲稿*.md"
git rm --cached -r image/
git rm --cached -r web/public/image/准备稿/

# 更新.gitignore
# 提交更改
git commit -m "Remove course content from repository"
```

### 问题3: 构建产物被提交

**解决方案：**
```bash
# 从Git中移除构建产物
git rm --cached -r web/dist/
git rm --cached -r node_modules/

# 确保.gitignore已正确配置
# 提交更改
git commit -m "Remove build artifacts from repository"
```

---

## 📊 提交后的验证

### 在GitHub上验证

1. **检查仓库结构**
   - 确认 `web/src/` 目录存在
   - 确认 `web/package.json` 存在
   - 确认 `README.md` 存在

2. **确认敏感文件未提交**
   - 搜索 `sync-to-server.sh` - 应该找不到
   - 搜索 `.env.local` - 应该找不到
   - 检查 `logs/` 目录 - 应该不存在

3. **验证课程内容未提交**
   - 搜索 `AI课堂演讲稿` - 应该找不到
   - 检查 `image/` 目录 - 应该不存在

4. **检查文档**
   - 确认 `README.md` 可读
   - 确认 `.env.example` 存在
   - 确认技术文档完整

---

## 🎯 推荐的项目结构

提交后的GitHub仓库应该包含：

```
ai-classroom/
├── .gitignore
├── .env.example
├── package.json
├── README.md
├── GITHUB_FILE_LIST.md
├── GITHUB_SUBMIT_GUIDE.md
└── web/
    ├── package.json
    ├── package-lock.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.node.json
    ├── eslint.config.js
    ├── index.html
    ├── .env.example
    ├── README.md
    ├── DEVELOPMENT_GUIDE.md
    ├── LOGGING_GUIDE.md
    ├── src/
    │   └── [所有源代码]
    └── public/
        ├── vite.svg
        └── docs/
```

**不应该包含：**
- ❌ `sync-*.sh` 脚本
- ❌ `logs/` 目录
- ❌ `image/` 目录
- ❌ `AI课堂演讲稿*.md`
- ❌ `dist/` 和 `node_modules/`

---

## 📚 相关文档

- **文件清单**: `GITHUB_FILE_LIST.md` - 详细的文件列表
- **安全审计**: `SECURITY_AUDIT_REPORT.md` - 安全检查报告
- **敏感文件**: `SENSITIVE_FILES_CHECKLIST.md` - 敏感文件处理清单

---

**最后更新**: 2025-10-08

