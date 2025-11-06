import fs from 'fs'
import path from 'path'

const appsDir = 'src/apps'
const apps = [
  'math-sprint',
  'projectile-lab', 
  'ecosim',
  'ai-coding',
  'prompt-tester',
  'planning',
  'voting'
]

console.log('🔍 快速应用检查报告\n')

for (const appName of apps) {
  const appPath = path.join(appsDir, appName)
  
  console.log(`📱 检查应用: ${appName}`)
  
  // 检查目录是否存在
  if (!fs.existsSync(appPath)) {
    console.log(`  ❌ 目录不存在: ${appPath}`)
    continue
  }
  
  // 检查主要文件
  const files = fs.readdirSync(appPath)
  const hasMainComponent = files.some(f => f.includes('App.tsx') || f.includes('App.ts'))
  const hasConfig = files.some(f => f.includes('config.ts'))
  const hasCSS = files.some(f => f.includes('.css'))
  
  console.log(`  📁 文件检查:`)
  console.log(`    ${hasMainComponent ? '✅' : '❌'} 主组件文件`)
  console.log(`    ${hasConfig ? '✅' : '❌'} 配置文件`)
  console.log(`    ${hasCSS ? '✅' : '❌'} 样式文件`)
  
  // 检查文件内容错误
  if (hasMainComponent) {
    const mainFile = files.find(f => f.includes('App.tsx'))
    if (mainFile) {
      const content = fs.readFileSync(path.join(appPath, mainFile), 'utf8')
      const hasImports = content.includes('import')
      const hasExport = content.includes('export') || content.includes('default')
      const hasJSX = content.includes('return')
      
      console.log(`    ${hasImports ? '✅' : '❌'} 导入语句`)
      console.log(`    ${hasExport ? '✅' : '❌'} 导出语句`) 
      console.log(`    ${hasJSX ? '✅' : '❌'} JSX内容`)
      
      // 检查常见错误
      if (content.includes('useState') && !content.includes('import') && !content.includes('useState')) {
        console.log(`    ⚠️  可能缺少React hooks导入`)
      }
    }
  }
  
  console.log('')
}

console.log('检查完成！')

