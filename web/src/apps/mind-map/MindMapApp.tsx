import { useState, useEffect } from 'react'
import { getLLMClient, isLLMConfigured } from '../../services/llm'
import { log, LogCategory } from '../../services/logger/Logger'
import './MindMapApp.css'

interface MindMapNode {
  id: string
  text: string
  level: number
  parentId?: string
  children: string[]
  x: number
  y: number
  color: string
}

interface MindMap {
  id: string
  title: string
  topic: string
  nodes: MindMapNode[]
  createdAt: number
}

const STORAGE_KEY = 'mind-map-v1'

const NODE_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
  '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9'
]

export default function MindMapApp() {
  const [mindMaps, setMindMaps] = useState<MindMap[]>([])
  const [currentMap, setCurrentMap] = useState<MindMap | null>(null)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedNode, setSelectedNode] = useState<string | null>(null)
  
  const llmConfigured = isLLMConfigured()

  // 表单状态
  const [formData, setFormData] = useState({
    title: '',
    topic: ''
  })

  useEffect(() => {
    log.appStart('mind-map', '1.0.0')
    log.info(LogCategory.APP, 'mind-map', 'Mind Map app initialized')
    
    const saved = localStorage.getItem(STORAGE_KEY)
    if (saved) {
      try {
        const data = JSON.parse(saved)
        setMindMaps(data.mindMaps || [])
        log.info(LogCategory.STORAGE, 'mind-map', 'Loaded mind maps from storage', { 
          count: data.mindMaps?.length || 0 
        })
      } catch (e) {
        log.error(LogCategory.STORAGE, 'mind-map', 'Failed to parse mind maps', { error: e })
      }
    }
  }, [])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mindMaps }))
  }, [mindMaps])

  const generateMindMap = async () => {
    if (!formData.topic.trim()) {
      alert('请输入思维导图主题！')
      return
    }

    setIsGenerating(true)
    
    try {
      let nodes: MindMapNode[] = []
      
      if (llmConfigured) {
        // 使用AI生成思维导图
        const client = getLLMClient()
        const prompt = `请为"${formData.topic}"生成一个思维导图结构。要求：
1. 包含1个中心主题和3-5个主要分支
2. 每个主要分支包含2-3个子分支
3. 使用JSON格式输出，结构如下：
{
  "center": "中心主题",
  "branches": [
    {
      "name": "分支名称",
      "subBranches": ["子分支1", "子分支2"]
    }
  ]
}

请直接输出JSON，不要包含其他内容。`

        const response = await client.callLLMWithPrompt(
          prompt,
          '你是一个专业的思维导图设计师，擅长为学习主题创建清晰的知识结构。',
          {
            model: 'deepseek/deepseek-chat-v3.1',
            temperature: 0.7,
            maxTokens: 800,
            taskType: 'reasoning'
          }
        )

        try {
          const aiData = JSON.parse(response.content)
          nodes = parseAIData(aiData)
          
          log.info(LogCategory.LLM, 'mind-map', 'AI mind map generated successfully')
        } catch (parseError) {
          console.error('AI响应解析失败，使用默认结构:', parseError)
          nodes = generateDefaultStructure(formData.topic)
        }
      } else {
        // 使用默认结构
        nodes = generateDefaultStructure(formData.topic)
      }

      const newMindMap: MindMap = {
        id: Math.random().toString(36).slice(2, 8),
        title: formData.title.trim() || `关于${formData.topic}的思维导图`,
        topic: formData.topic.trim(),
        nodes,
        createdAt: Date.now()
      }

      setMindMaps(prev => [newMindMap, ...prev])
      setCurrentMap(newMindMap)
      setFormData({ title: '', topic: '' })
      setShowCreateForm(false)
      
      log.info(LogCategory.USER, 'mind-map', 'New mind map created', { 
        mapId: newMindMap.id,
        nodeCount: nodes.length
      })
    } catch (error) {
      console.error('思维导图生成失败:', error)
      alert('思维导图生成失败，请重试！')
      
      log.error(LogCategory.LLM, 'mind-map', 'Mind map generation failed', { error })
    } finally {
      setIsGenerating(false)
    }
  }

  const parseAIData = (aiData: any): MindMapNode[] => {
    const nodes: MindMapNode[] = []
    let nodeId = 0

    // 创建中心节点
    const centerNode: MindMapNode = {
      id: `node-${nodeId++}`,
      text: aiData.center || formData.topic,
      level: 0,
      children: [],
      x: 400,
      y: 300,
      color: NODE_COLORS[0]
    }
    nodes.push(centerNode)

    // 创建分支节点
    aiData.branches?.forEach((branch: any, branchIndex: number) => {
      const angle = (branchIndex * 2 * Math.PI) / (aiData.branches.length || 1)
      const radius = 150
      const branchX = centerNode.x + Math.cos(angle) * radius
      const branchY = centerNode.y + Math.sin(angle) * radius

      const branchNode: MindMapNode = {
        id: `node-${nodeId++}`,
        text: branch.name,
        level: 1,
        parentId: centerNode.id,
        children: [],
        x: branchX,
        y: branchY,
        color: NODE_COLORS[(branchIndex % NODE_COLORS.length) + 1]
      }
      nodes.push(branchNode)
      centerNode.children.push(branchNode.id)

      // 创建子分支
      branch.subBranches?.forEach((subBranch: string, subIndex: number) => {
        const subAngle = angle + (subIndex - 1) * 0.3
        const subRadius = 100
        const subX = branchX + Math.cos(subAngle) * subRadius
        const subY = branchY + Math.sin(subAngle) * subRadius

        const subNode: MindMapNode = {
          id: `node-${nodeId++}`,
          text: subBranch,
          level: 2,
          parentId: branchNode.id,
          children: [],
          x: subX,
          y: subY,
          color: branchNode.color
        }
        nodes.push(subNode)
        branchNode.children.push(subNode.id)
      })
    })

    return nodes
  }

  const generateDefaultStructure = (topic: string): MindMapNode[] => {
    const nodes: MindMapNode[] = []
    let nodeId = 0

    // 中心节点
    const centerNode: MindMapNode = {
      id: `node-${nodeId++}`,
      text: topic,
      level: 0,
      children: [],
      x: 400,
      y: 300,
      color: NODE_COLORS[0]
    }
    nodes.push(centerNode)

    // 默认分支
    const defaultBranches = [
      { name: '定义', subBranches: ['概念', '特点'] },
      { name: '应用', subBranches: ['实例', '场景'] },
      { name: '方法', subBranches: ['步骤', '技巧'] },
      { name: '总结', subBranches: ['要点', '思考'] }
    ]

    defaultBranches.forEach((branch, branchIndex) => {
      const angle = (branchIndex * 2 * Math.PI) / defaultBranches.length
      const radius = 150
      const branchX = centerNode.x + Math.cos(angle) * radius
      const branchY = centerNode.y + Math.sin(angle) * radius

      const branchNode: MindMapNode = {
        id: `node-${nodeId++}`,
        text: branch.name,
        level: 1,
        parentId: centerNode.id,
        children: [],
        x: branchX,
        y: branchY,
        color: NODE_COLORS[(branchIndex % NODE_COLORS.length) + 1]
      }
      nodes.push(branchNode)
      centerNode.children.push(branchNode.id)

      branch.subBranches.forEach((subBranch, subIndex) => {
        const subAngle = angle + (subIndex - 0.5) * 0.4
        const subRadius = 100
        const subX = branchX + Math.cos(subAngle) * subRadius
        const subY = branchY + Math.sin(subAngle) * subRadius

        const subNode: MindMapNode = {
          id: `node-${nodeId++}`,
          text: subBranch,
          level: 2,
          parentId: branchNode.id,
          children: [],
          x: subX,
          y: subY,
          color: branchNode.color
        }
        nodes.push(subNode)
        branchNode.children.push(subNode.id)
      })
    })

    return nodes
  }

  const addNode = (parentId: string, text: string) => {
    if (!currentMap || !text.trim()) return

    const parentNode = currentMap.nodes.find(node => node.id === parentId)
    if (!parentNode) return

    const angle = Math.random() * 2 * Math.PI
    const radius = 80
    const newX = parentNode.x + Math.cos(angle) * radius
    const newY = parentNode.y + Math.sin(angle) * radius

    const newNode: MindMapNode = {
      id: `node-${Date.now()}`,
      text: text.trim(),
      level: parentNode.level + 1,
      parentId,
      children: [],
      x: newX,
      y: newY,
      color: parentNode.color
    }

    const updatedMap = {
      ...currentMap,
      nodes: [...currentMap.nodes, newNode]
    }

    // 更新父节点的子节点列表
    updatedMap.nodes = updatedMap.nodes.map(node =>
      node.id === parentId
        ? { ...node, children: [...node.children, newNode.id] }
        : node
    )

    setCurrentMap(updatedMap)
    setMindMaps(prev => prev.map(map => 
      map.id === currentMap.id ? updatedMap : map
    ))
  }

  const deleteNode = (nodeId: string) => {
    if (!currentMap) return

    const nodeToDelete = currentMap.nodes.find(node => node.id === nodeId)
    if (!nodeToDelete) return

    // 递归删除所有子节点
    const deleteNodeRecursive = (id: string): string[] => {
      const node = currentMap.nodes.find(n => n.id === id)
      if (!node) return []

      let toDelete = [id]
      node.children.forEach(childId => {
        toDelete = toDelete.concat(deleteNodeRecursive(childId))
      })
      return toDelete
    }

    const nodesToDelete = deleteNodeRecursive(nodeId)
    
    // 从父节点中移除
    const updatedNodes = currentMap.nodes.map(node => {
      if (node.children.includes(nodeId)) {
        return {
          ...node,
          children: node.children.filter(childId => childId !== nodeId)
        }
      }
      return node
    }).filter(node => !nodesToDelete.includes(node.id))

    const updatedMap = {
      ...currentMap,
      nodes: updatedNodes
    }

    setCurrentMap(updatedMap)
    setMindMaps(prev => prev.map(map => 
      map.id === currentMap.id ? updatedMap : map
    ))
  }

  const deleteMindMap = (mapId: string) => {
    if (confirm('确定要删除这个思维导图吗？')) {
      setMindMaps(prev => prev.filter(map => map.id !== mapId))
      if (currentMap?.id === mapId) {
        setCurrentMap(null)
      }
      log.info(LogCategory.USER, 'mind-map', 'Mind map deleted', { mapId })
    }
  }

  const renderNode = (node: MindMapNode) => {
    const isSelected = selectedNode === node.id

    return (
      <g key={node.id}>
        {/* 连接线 */}
        {node.parentId && (
          <line
            x1={currentMap?.nodes.find(n => n.id === node.parentId)?.x || 0}
            y1={currentMap?.nodes.find(n => n.id === node.parentId)?.y || 0}
            x2={node.x}
            y2={node.y}
            stroke="#ccc"
            strokeWidth="2"
          />
        )}
        
        {/* 节点 */}
        <g
          className={`node ${isSelected ? 'selected' : ''}`}
          onClick={() => setSelectedNode(node.id)}
        >
          <circle
            cx={node.x}
            cy={node.y}
            r={node.level === 0 ? 25 : 20}
            fill={node.color}
            stroke={isSelected ? '#333' : 'white'}
            strokeWidth={isSelected ? 3 : 2}
            style={{ cursor: 'pointer' }}
          />
          <text
            x={node.x}
            y={node.y + 5}
            textAnchor="middle"
            fill="white"
            fontSize={node.level === 0 ? "14" : "12"}
            fontWeight="bold"
            style={{ pointerEvents: 'none' }}
          >
            {node.text.length > 8 ? node.text.substring(0, 8) + '...' : node.text}
          </text>
        </g>
      </g>
    )
  }

  return (
    <div className="mind-map-app">
      <div className="header">
        <h1>🧠 思维导图生成器</h1>
        <p>AI辅助创建学习思维导图，让知识结构更清晰！</p>
      </div>

      <div className="controls">
        <div className="map-list">
          <h3>我的思维导图</h3>
          <div className="map-items">
            {mindMaps.length === 0 ? (
              <p className="empty-text">还没有创建思维导图</p>
            ) : (
              mindMaps.map(map => (
                <div 
                  key={map.id} 
                  className={`map-item ${currentMap?.id === map.id ? 'active' : ''}`}
                  onClick={() => setCurrentMap(map)}
                >
                  <div className="map-title">{map.title}</div>
                  <div className="map-topic">{map.topic}</div>
                  <div className="map-meta">
                    {map.nodes.length} 个节点 • {new Date(map.createdAt).toLocaleDateString()}
                  </div>
                  <button 
                    className="delete-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      deleteMindMap(map.id)
                    }}
                  >
                    🗑️
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="action-buttons">
          <button 
            className="btn-primary"
            onClick={() => setShowCreateForm(true)}
          >
            ➕ 新建思维导图
          </button>
          {currentMap && (
            <button 
              className="btn-secondary"
              onClick={() => setCurrentMap(null)}
            >
              📋 返回列表
            </button>
          )}
        </div>
      </div>

      {showCreateForm && (
        <div className="create-form">
          <h3>创建新思维导图</h3>
          <div className="form-group">
            <label>思维导图标题</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="例如：数学函数学习"
            />
          </div>
          <div className="form-group">
            <label>中心主题 *</label>
            <input
              type="text"
              value={formData.topic}
              onChange={(e) => setFormData(prev => ({ ...prev, topic: e.target.value }))}
              placeholder="例如：二次函数"
            />
          </div>
          <div className="form-actions">
            <button 
              className="btn-primary"
              onClick={generateMindMap}
              disabled={isGenerating || !formData.topic.trim()}
            >
              {isGenerating ? '🤖 AI生成中...' : '🚀 生成思维导图'}
            </button>
            <button 
              className="btn-secondary"
              onClick={() => setShowCreateForm(false)}
            >
              取消
            </button>
          </div>
        </div>
      )}

      {currentMap && (
        <div className="mind-map-container">
          <div className="map-header">
            <h2>{currentMap.title}</h2>
            <div className="map-stats">
              {currentMap.nodes.length} 个节点
            </div>
          </div>

          <div className="map-canvas">
            <svg width="100%" height="600" viewBox="0 0 800 600">
              {currentMap.nodes.map(node => renderNode(node))}
            </svg>
          </div>

          {selectedNode && (
            <div className="node-controls">
              <h4>节点操作</h4>
              <div className="control-group">
                <input
                  type="text"
                  placeholder="添加子节点..."
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      addNode(selectedNode, e.currentTarget.value)
                      e.currentTarget.value = ''
                    }
                  }}
                />
                <button 
                  className="btn-danger"
                  onClick={() => {
                    deleteNode(selectedNode)
                    setSelectedNode(null)
                  }}
                >
                  删除节点
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {!currentMap && !showCreateForm && (
        <div className="welcome">
          <h3>🎯 开始创建你的思维导图</h3>
          <p>思维导图是整理知识、梳理思路的绝佳工具</p>
          <div className="features">
            <div className="feature">
              <span className="icon">🤖</span>
              <h4>AI智能生成</h4>
              <p>输入主题，AI自动生成结构化的思维导图</p>
            </div>
            <div className="feature">
              <span className="icon">✏️</span>
              <h4>自由编辑</h4>
              <p>可以随时添加、删除节点，自定义内容</p>
            </div>
            <div className="feature">
              <span className="icon">💾</span>
              <h4>本地保存</h4>
              <p>所有思维导图自动保存到本地，随时查看</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
