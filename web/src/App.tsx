import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import './App.css'
import './styles/responsive.css'
import { accessTracker } from './services/analytics/AccessTracker'
import { accessLogger } from './services/logger/AccessLogger'

import Home from './pages/Home'
import DocViewer from './pages/DocViewer'
import AppCenterEnhanced from './pages/AppCenterEnhanced'
import AppRouterEnhanced from './components/AppRouterEnhanced'
import PresentationSlides from './pages/PresentationSlides'
import UsageStats from './pages/UsageStats'
import LogViewer from './pages/LogViewer'

// 路由追踪组件
function RouteTracker() {
  const location = useLocation()

  useEffect(() => {
    // 记录页面访问
    accessTracker.recordPageView(location.pathname, {
      search: location.search,
      hash: location.hash
    })

    // 记录到访问日志
    accessLogger.logInfo('NAVIGATION', `Page view: ${location.pathname}`, {
      path: location.pathname,
      search: location.search,
      hash: location.hash
    })
  }, [location])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteTracker />
      <Routes>
        <Route path="/presentation" element={<PresentationSlides />} />
        <Route path="/app/:appId" element={<AppRouterEnhanced />} />
        <Route path="/*" element={
          <div style={{ minHeight: '100vh', backgroundColor: '#f5f5f5' }}>
            {/* 学校标题置顶 */}
            <div style={{ 
              backgroundColor: '#f8f9fa', 
              padding: '16px 0',
              borderBottom: '1px solid #e9ecef'
            }}>
              <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>
                <div style={{
                  backgroundColor: '#ffffff',
                  borderRadius: '12px',
                  padding: '20px',
                  textAlign: 'center',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.1)',
                  border: '1px solid #e9ecef'
                }}>
                  <h1 style={{ 
                    fontSize: '1.4em', 
                    color: '#495057',
                    margin: '0 0 8px 0',
                    fontWeight: 'bold'
                  }}>
                    上海戏剧学院附属浦东实验中学
                  </h1>
                  <h2 style={{ 
                    fontSize: '1.1em', 
                    color: '#495057',
                    margin: '0 0 6px 0',
                    fontWeight: '500'
                  }}>
                    家长进课堂·AI普及
                  </h2>
                  <p style={{ 
                    fontSize: '0.9em', 
                    color: '#6c757d',
                    margin: '0',
                    fontWeight: '400'
                  }}>
                    演讲稿在线浏览·互动小应用·在线演示
                  </p>
                </div>
              </div>
            </div>
            
            {/* 主要内容区域 */}
            <div className="main-container" style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px' }}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/app-center" element={<AppCenterEnhanced />} />
              <Route path="/usage-stats" element={<UsageStats />} />
              <Route path="/log-viewer" element={<LogViewer />} />
              <Route path="/docs/brief" element={<DocViewer src="/docs/brief.md" />} />
              <Route path="/docs/full" element={<DocViewer src="/docs/index.md" />} />
              <Route path="/docs/appendix-a" element={<DocViewer src="/docs/appendix-a.md" />} />
              <Route path="/docs/appendix-b" element={<DocViewer src="/docs/appendix-b.md" />} />
              <Route path="/docs/appendix-c" element={<DocViewer src="/docs/appendix-c.md" />} />
            </Routes>
            </div>
          </div>
        } />
      </Routes>
    </BrowserRouter>
  )
}
