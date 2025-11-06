# 📸 图片文件处理指南

## ✅ 需要提交到GitHub的图片

### 1. 应用展示图片（必需）

**位置**: `web/public/images/`

**用途**: 演示文稿功能（PresentationSlides）中使用的图片

**文件列表**:
- `1757216539216.png` - AI类比示意图
- `1757216647746.png` - AI工作原理示意图
- `1757673494763.png` - 提示词技巧总结
- `1757814590495.png` - 智能体示意图
- `1757216927923.png` - AI员工示意图
- `1757216982492.png` - 三个世界示意图

**代码引用**:
```tsx
// web/src/pages/PresentationSlides.tsx
<img src="/images/1757216539216.png" alt="AI类比" />
<img src="/images/1757216647746.png" alt="AI工作原理示意图" />
<img src="/images/1757673494763.png" alt="提示词技巧总结" />
<img src="/images/1757814590495.png" alt="智能体示意图" />
<img src="/images/1757216927923.png" alt="AI员工" />
<img src="/images/1757216982492.png" alt="三个世界" />
```

**说明**: 这些图片是应用功能的一部分，用于演示文稿展示，**必须提交**。

---

### 2. 图标和Logo文件（必需）

**位置**: `web/public/`
- `vite.svg` - Vite图标

**位置**: `web/src/assets/`
- `react.svg` - React图标

**说明**: 这些是项目的基础图标文件，**必须提交**。

---

## ❌ 不需要提交的图片

### 1. 课程准备图片（已排除）

**位置**: 
- `image/` (根目录)
- `web/public/image/准备稿/`

**说明**: 这些是课程准备阶段的图片，不属于应用代码，**已通过.gitignore排除**。

---

### 2. 测试图片（已排除）

**位置**: `web/src/apps/ai-coding/image/test/`

**文件**:
- `1757492866816.png`
- `1757492875140.png`
- `1757492879057.png`

**说明**: 这些是开发测试用的图片，**已通过.gitignore排除**。

---

## 📋 图片文件清单总结

### ✅ 需要提交

```
web/public/images/
├── 1757216539216.png    ✅ AI类比
├── 1757216647746.png    ✅ AI工作原理
├── 1757673494763.png    ✅ 提示词技巧
├── 1757814590495.png    ✅ 智能体示意图
├── 1757216927923.png    ✅ AI员工
└── 1757216982492.png    ✅ 三个世界

web/public/
└── vite.svg              ✅ Vite图标

web/src/assets/
└── react.svg             ✅ React图标
```

### ❌ 不需要提交（已排除）

```
image/                          ❌ 课程准备图片（根目录）
web/public/image/准备稿/        ❌ 课程准备图片
web/src/apps/ai-coding/image/test/  ❌ 测试图片
```

---

## 🔍 验证清单

在提交到GitHub之前，请确认：

- [ ] `web/public/images/` 目录中的6张展示图片已包含
- [ ] `web/public/vite.svg` 已包含
- [ ] `web/src/assets/react.svg` 已包含
- [ ] `image/` 目录（根目录）已排除
- [ ] `web/public/image/准备稿/` 已排除
- [ ] `web/src/apps/ai-coding/image/test/` 已排除

---

## 📝 更新说明

**重要**: 之前版本的 `.gitignore` 错误地排除了 `web/public/images/`，但该目录中的图片是应用功能的一部分，需要提交。

**已修正**: 更新了 `.gitignore`，现在只排除课程准备图片，保留应用展示图片。

---

**最后更新**: 2025-10-08

