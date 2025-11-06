import type { AppConfig } from '../../types/app'
import { APP_CATEGORIES } from '../apps/registry'
import { Link } from 'react-router-dom'

interface AppCardProps {
  app: AppConfig
  onClick: () => void
}

export default function AppCard({ app, onClick }: AppCardProps) {
  const { name, description, icon, tags, category } = app
  const displayVersion = (app as any).version || '1.0.0'
  const displayEstimated = (app as any).estimatedTime ?? 5
  
  // 从APP_CATEGORIES中获取分类信息
  const categoryInfo = APP_CATEGORIES.find(cat => cat.id === category)

    return (
    <Link to={`/app/${app.id}`} onClick={onClick} style={{ textDecoration: 'none', color: 'inherit' }}>
        <div        
            style={{
                border: '1px solid #e0e0e0',
                borderRadius: '12px',
                padding: '20px',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                backgroundColor: '#fff',
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative'
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(0,0,0,0.15)';
                e.currentTarget.style.borderColor = categoryInfo?.color || '#4CAF50';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)';
                e.currentTarget.style.borderColor = '#e0e0e0';
            }}
        >
            {/* 应用图标和标题 */}
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '12px' }}>
                <span style={{ fontSize: '2em', marginRight: '12px' }}>{icon}</span>
                <div>
                    <h3 style={{ margin: '0 0 4px 0', fontSize: '1.2em', color: '#333' }}>
                        {name}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                            style={{
                                fontSize: '0.8em',
                                padding: '2px 8px',
                                borderRadius: '12px',
                                backgroundColor: categoryInfo?.color || '#ddd',
                                color: 'white'
                            }}
                        >
                            {categoryInfo?.name}
                        </span>
                        {app.difficulty && (
                          <span
                              style={{
                                  fontSize: '0.8em',
                                  padding: '2px 8px',
                                  borderRadius: '12px',
                                  backgroundColor: app.difficulty,
                                  color: 'white'
                              }}
                          >
                              {app.difficulty}
                          </span>
                        )}
                    </div>
                </div>
            </div>

            {/* 描述 */}
            <p style={{ 
                color: '#444', 
                fontSize: '0.9em', 
                lineHeight: '1.5',
                margin: '0 0 12px 0',
                flex: 1
            }}>
                {description}
            </p>

            {/* 标签 */}
            <div style={{ marginBottom: '12px' }}>
                {tags.slice(0, 3).map(tag => (
                    <span
                        key={tag}
                        style={{
                            display: 'inline-block',
                            fontSize: '0.75em',
                            padding: '2px 6px',
                            margin: '0 4px 4px 0',
                            backgroundColor: '#f0f0f0',
                            color: '#444',
                            borderRadius: '8px'
                        }}
                    >
                        {tag}
                    </span>
                ))}
            </div>

            {/* 底部信息 */}
            <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center',
                fontSize: '0.8em',
                color: '#888',
                marginTop: 'auto'
            }}>
                <span>⏱️ 约 {displayEstimated} 分钟</span>
                <span>v{displayVersion}</span>
            </div>
        </div>
    </Link>
    )
}
