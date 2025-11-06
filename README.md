# 🎓 AI课堂 - 教育应用平台

一个为教育场景设计的现代化Web应用平台，提供19个教育小应用，支持AI功能集成、响应式设计和模块化架构。

![Version](https://img.shields.io/badge/version-2.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)
![React](https://img.shields.io/badge/React-19.1.1-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8.3-blue)

## ✨ 核心特性

- **🎯 19个教育应用**：AI辩论、数学练习、学习规划、思维导图等
- **🤖 AI功能集成**：支持OpenRouter API，可配置多个AI模型
- **📱 响应式设计**：完美适配桌面端和移动端
- **🔧 模块化架构**：每个应用独立开发，易于扩展
- **💾 数据持久化**：本地存储，支持数据导入导出
- **🎨 统一UI风格**：一致的设计语言和交互体验

## 📦 应用列表

### AI应用
- **AI辩论场** - 多AI模型辩论系统
- **AI群聊** - 多AI角色对话
- **AI编程助手** - 代码生成和解释
- **提示词测试器** - 提示词优化工具

### 学习工具
- **学习计划助手** - 个性化学习计划生成
- **学习计划清单** - 任务管理和进度跟踪
- **提问助手** - 问题分析和解答
- **数学冲刺** - 数学练习和测试

### 教学演示
- **概率实验室** - 概率可视化
- **路径寻找** - 算法演示
- **生态模拟** - 生态系统模拟
- **抛射实验室** - 物理模拟

### 其他工具
- **班级投票** - 投票系统
- **思维导图** - 思维导图工具
- **目标追踪** - 目标管理
- **日志查看器** - 访问日志分析

## 🛠️ 技术栈

- **前端框架**: React 19.1.1 + TypeScript 5.8.3
- **构建工具**: Vite 7.1.2
- **路由**: React Router DOM 7.8.2
- **Markdown**: React Markdown + Remark GFM
- **二维码**: QRCode React
- **样式**: CSS-in-JS (内联样式)

## 📋 系统要求

- **Node.js**: >= 18.0.0 (推荐 20.x)
- **npm**: >= 8.0.0 (或 yarn, pnpm)
- **操作系统**: Windows, macOS, Linux

## 🚀 快速开始

### 1. 克隆项目

```bash
git clone https://github.com/panxiongfei/ai-classroom.git
cd ai-classroom
```

### 2. 安装依赖

```bash
cd web
npm install
```

**注意**: 如果遇到依赖安装问题，可以尝试：
```bash
# 清除缓存后重新安装
npm cache clean --force
npm install

# 或使用 yarn
yarn install

# 或使用 pnpm
pnpm install
```

### 3. 配置环境变量（可选）

```bash
# 复制环境变量模板
cp .env.example .env.local

# 编辑 .env.local，填入你的配置
# 主要配置项：
# VITE_OPENROUTER_API_KEY=your-api-key-here
```

**环境变量说明**：
- `VITE_OPENROUTER_API_KEY`: OpenRouter API密钥（用于AI功能）
  - 获取地址：https://openrouter.ai/keys
  - 如果不配置，部分AI功能可能无法使用，但其他功能正常

### 4. 启动开发服务器

```bash
npm run dev
```

服务器将在 `http://localhost:3002` 启动。

### 5. 访问应用

在浏览器中打开：
- **本地访问**: http://localhost:3002
- **局域网访问**: http://[你的IP地址]:3002
- **应用中心**: http://localhost:3002/app-center
- **演示文稿**: http://localhost:3002/presentation

## 📝 详细使用说明

### 首次使用

1. **访问应用中心**
   - 打开浏览器访问 http://localhost:3002
   - 点击"应用中心"查看所有可用应用

2. **配置AI功能（可选）**
   - 访问"LLM测试"应用
   - 输入你的OpenRouter API密钥
   - 点击"保存并验证"
   - 配置成功后，AI相关功能即可使用

3. **体验应用**
   - 点击任意应用卡片进入应用
   - 每个应用都有独立的功能和界面
   - 数据会自动保存到浏览器本地存储

### 常用命令

```bash
# 启动开发服务器
npm run dev

# 构建生产版本
npm run build

# 预览构建结果
npm run preview

# 代码检查
npm run lint
```

### 项目结构

```
ai-classroom/
├── web/                      # 前端项目目录
│   ├── src/                  # 源代码
│   │   ├── apps/             # 应用模块（19个应用）
│   │   ├── components/       # 共享组件
│   │   ├── pages/            # 页面组件
│   │   ├── services/         # 服务层（LLM、日志等）
│   │   ├── config/           # 配置文件
│   │   └── styles/           # 全局样式
│   ├── public/               # 公共资源
│   │   ├── images/           # 应用展示图片
│   │   └── docs/             # 文档文件
│   ├── package.json          # 项目配置
│   └── vite.config.ts       # Vite配置
├── .gitignore                # Git忽略规则
├── README.md                  # 本文件
└── GITHUB_FILE_LIST.md       # 文件清单说明
```

## 🔧 配置说明

### AI功能配置

项目支持通过OpenRouter使用多个AI模型。配置步骤：

1. **获取API密钥**
   - 访问 https://openrouter.ai/
   - 注册账号并获取API密钥

2. **配置API密钥**
   - 方式1：在应用内配置（推荐）
     - 访问"LLM测试"应用
     - 输入API密钥并保存
   - 方式2：通过环境变量
     - 创建 `.env.local` 文件
     - 添加 `VITE_OPENROUTER_API_KEY=your-key-here`

3. **支持的模型**
   - DeepSeek Chat V3.1（付费，推荐）
   - Qwen 2.5 72B（免费）
   - Llama 3.1 405B（免费）
   - 更多模型请查看 `web/src/config/llm.ts`

### 开发配置

修改 `web/vite.config.ts` 可以调整：
- 开发服务器端口（默认3002）
- 主机绑定（默认允许所有IP）
- 其他Vite配置项

## 🐛 常见问题

### 1. 端口被占用

**问题**: `Error: Port 3002 is already in use`

**解决方案**:
```bash
# 方案1: 修改端口
# 编辑 web/vite.config.ts，将 port: 3002 改为其他端口

# 方案2: 关闭占用端口的进程
# macOS/Linux:
lsof -ti:3002 | xargs kill -9

# Windows:
netstat -ano | findstr :3002
taskkill /PID <PID> /F
```

### 2. 依赖安装失败

**问题**: `npm ERR!` 或依赖安装超时

**解决方案**:
```bash
# 清除npm缓存
npm cache clean --force

# 使用国内镜像
npm config set registry https://registry.npmmirror.com

# 重新安装
rm -rf node_modules package-lock.json
npm install
```

### 3. 模块找不到

**问题**: `Cannot find module` 或 `Module not found`

**解决方案**:
```bash
# 确保在 web 目录下
cd web

# 重新安装依赖
rm -rf node_modules
npm install
```

### 4. AI功能无法使用

**问题**: AI相关功能报错或无法响应

**解决方案**:
1. 检查是否配置了API密钥
2. 检查API密钥是否正确
3. 检查网络连接（需要访问OpenRouter API）
4. 查看浏览器控制台的错误信息

### 5. 构建失败

**问题**: `npm run build` 失败

**解决方案**:
```bash
# 检查TypeScript错误
npm run lint

# 清理并重新构建
rm -rf dist
npm run build
```

### 6. 页面空白或404

**问题**: 访问页面显示空白或404

**解决方案**:
1. 确保开发服务器正在运行
2. 检查浏览器控制台是否有错误
3. 尝试清除浏览器缓存
4. 确保访问的URL正确（如 `/app-center`）

## 📚 开发文档

- **开发指南**: [web/DEVELOPMENT_GUIDE.md](./web/DEVELOPMENT_GUIDE.md)
- **日志指南**: [web/LOGGING_GUIDE.md](./web/LOGGING_GUIDE.md)
- **应用开发**: [web/src/apps/README.md](./web/src/apps/README.md)

## 🌐 部署

### 构建生产版本

```bash
cd web
npm run build
```

构建产物在 `web/dist/` 目录。

### 部署到服务器

可以使用以下方式部署：
- **Nginx**: 配置静态文件服务
- **Vercel**: 直接连接GitHub仓库
- **Netlify**: 拖拽dist目录
- **GitHub Pages**: 使用GitHub Actions

详细部署说明请参考项目的部署文档。

## 🤝 贡献

欢迎贡献代码！请遵循以下步骤：

1. Fork 本项目
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 🙏 致谢

- React 团队
- Vite 团队
- OpenRouter 提供的AI模型服务
- 所有贡献者

## 📞 支持

如有问题或建议，请：
- 提交 [Issue](https://github.com/panxiongfei/ai-classroom/issues)
- 查看 [文档](./web/DEVELOPMENT_GUIDE.md)
- 联系项目维护者

---

**祝你使用愉快！** 🎉

