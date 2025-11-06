# ⚡ 快速开始指南

这是最简化的快速开始指南，适合快速上手。

## 一键启动

```bash
# 1. 克隆项目
git clone https://github.com/panxiongfei/ai-classroom.git
cd ai-classroom

# 2. 进入web目录并安装依赖
cd web
npm install

# 3. 启动开发服务器
npm run dev
```

## 访问应用

打开浏览器访问：http://localhost:3002

## 配置AI功能（可选）

1. 访问 http://localhost:3002/app/llm-test
2. 输入你的OpenRouter API密钥
3. 点击"保存并验证"

**获取API密钥**: https://openrouter.ai/keys

## 常见问题

### 端口被占用？
修改 `web/vite.config.ts` 中的 `port: 3002` 为其他端口。

### 依赖安装失败？
```bash
npm cache clean --force
npm install
```

### 需要更多帮助？
查看 [完整README.md](./README.md)

---

**就这么简单！** 🎉

