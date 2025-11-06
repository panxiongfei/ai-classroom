import { useState, useEffect, useRef, useCallback } from 'react'

// 物理常量
const GRAVITY = 9.8 // 重力加速度 m/s²

// 轨迹点数据结构
interface TrajectoryPoint {
  x: number
  y: number
  time: number
  velocityX: number
  velocityY: number
}

// 实验记录
interface ExperimentRecord {
  id: string
  name: string
  angle: number
  velocity: number
  height: number
  maxHeight: number
  range: number
  flightTime: number
  timestamp: number
}

export default function ProjectileLabApp() {
  // 物理参数
  const [angle, setAngle] = useState(45) // 发射角度（度）
  const [velocity, setVelocity] = useState(20) // 初速度（m/s）
  const [height, setHeight] = useState(0) // 发射高度（m）

  // 动画控制
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [trajectory, setTrajectory] = useState<TrajectoryPoint[]>([])
  const [animationSpeed, setAnimationSpeed] = useState(1)

  // 计算结果
  const [maxHeight, setMaxHeight] = useState(0)
  const [range, setRange] = useState(0)
  const [flightTime, setFlightTime] = useState(0)

  // 实验记录
  const [records, setRecords] = useState<ExperimentRecord[]>([])
  const [showRecords, setShowRecords] = useState(false)
  const [experimentName, setExperimentName] = useState('')
  const [error, setError] = useState<string | null>(null)

  // 画布引用
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>()

  // 物理计算函数
  const calculateTrajectory = useCallback(() => {
    const angleRad = (angle * Math.PI) / 180
    const v0x = velocity * Math.cos(angleRad)
    const v0y = velocity * Math.sin(angleRad)

    const points: TrajectoryPoint[] = []
    const timeStep = 0.05 // 时间步长
    let t = 0

    // 计算飞行时间（落地时间）
    const discriminant = v0y * v0y + 2 * GRAVITY * height
    const tFlight = (v0y + Math.sqrt(discriminant)) / GRAVITY

    setFlightTime(Number(tFlight.toFixed(2)))

    // 生成轨迹点
    while (t <= tFlight + 0.1) {
      const x = v0x * t
      const y = height + v0y * t - 0.5 * GRAVITY * t * t
      const vx = v0x
      const vy = v0y - GRAVITY * t

      if (y >= -0.1) { // 只记录地面以上的点
        points.push({
          x: Number(x.toFixed(3)),
          y: Number(Math.max(0, y).toFixed(3)),
          time: Number(t.toFixed(3)),
          velocityX: Number(vx.toFixed(3)),
          velocityY: Number(vy.toFixed(3))
        })
      }

      t += timeStep
    }

    setTrajectory(points)

    // 计算最大高度
    const hMax = height + (v0y * v0y) / (2 * GRAVITY)
    setMaxHeight(Number(hMax.toFixed(2)))

    // 计算射程
    const r = (velocity * velocity * Math.sin(2 * angleRad)) / GRAVITY
    setRange(Number(r.toFixed(2)))

    return points
  }, [angle, velocity, height])

  // 绘制轨迹
  const drawTrajectory = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    // 清空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height)

    // 设置画布大小
    const maxX = Math.max(range * 1.2, 50)
    const maxY = Math.max(maxHeight * 1.2, 20)
    const scaleX = canvas.width / maxX
    const scaleY = canvas.height / maxY

    // 绘制网格
    ctx.strokeStyle = '#e0e0e0'
    ctx.lineWidth = 1

    // 垂直网格线
    for (let x = 0; x <= maxX; x += 10) {
      const canvasX = x * scaleX
      ctx.beginPath()
      ctx.moveTo(canvasX, 0)
      ctx.lineTo(canvasX, canvas.height)
      ctx.stroke()

      // 坐标标签
      ctx.fillStyle = '#666'
      ctx.font = '12px Arial'
      ctx.fillText(`${x}m`, canvasX + 2, canvas.height - 2)
    }

    // 水平网格线
    for (let y = 0; y <= maxY; y += 5) {
      const canvasY = canvas.height - y * scaleY
      ctx.beginPath()
      ctx.moveTo(0, canvasY)
      ctx.lineTo(canvas.width, canvasY)
      ctx.stroke()

      // 坐标标签
      ctx.fillStyle = '#666'
      ctx.font = '12px Arial'
      ctx.fillText(`${y}m`, 2, canvasY - 2)
    }

    // 绘制轨迹
    if (trajectory.length > 0) {
      ctx.strokeStyle = '#4CAF50'
      ctx.lineWidth = 3
      ctx.beginPath()

      trajectory.forEach((point, index) => {
        const canvasX = point.x * scaleX
        const canvasY = canvas.height - point.y * scaleY

        if (index === 0) {
          ctx.moveTo(canvasX, canvasY)
        } else {
          ctx.lineTo(canvasX, canvasY)
        }

        // 绘制当前点（动画中）
        if (isPlaying && index <= Math.floor(currentTime * trajectory.length / flightTime)) {
          ctx.fillStyle = '#FF5722'
          ctx.beginPath()
          ctx.arc(canvasX, canvasY, 6, 0, 2 * Math.PI)
          ctx.fill()

          // 显示当前信息
          ctx.fillStyle = '#333'
          ctx.font = '14px Arial'
          const info = `t=${point.time.toFixed(1)}s, v=${Math.sqrt(point.velocityX ** 2 + point.velocityY ** 2).toFixed(1)}m/s`
          ctx.fillText(info, canvasX + 10, canvasY - 10)
        }
      })

      ctx.stroke()

      // 绘制起点
      const startX = 0
      const startY = height
      ctx.fillStyle = '#2196F3'
      ctx.beginPath()
      ctx.arc(startX * scaleX, canvas.height - startY * scaleY, 8, 0, 2 * Math.PI)
      ctx.fill()

      // 绘制终点
      const endX = trajectory[trajectory.length - 1].x
      const endY = 0
      ctx.fillStyle = '#F44336'
      ctx.beginPath()
      ctx.arc(endX * scaleX, canvas.height - endY * scaleY, 8, 0, 2 * Math.PI)
      ctx.fill()

      // 绘制最大高度点
      const maxHeightPoint = trajectory.reduce((max, point) => point.y > max.y ? point : max)
      ctx.fillStyle = '#FF9800'
      ctx.beginPath()
      ctx.arc(maxHeightPoint.x * scaleX, canvas.height - maxHeightPoint.y * scaleY, 6, 0, 2 * Math.PI)
      ctx.fill()
    }

    // 绘制地面
    ctx.strokeStyle = '#8B4513'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(0, canvas.height - 2)
    ctx.lineTo(canvas.width, canvas.height - 2)
    ctx.stroke()

  }, [trajectory, currentTime, flightTime, isPlaying, range, maxHeight, height])

  // 动画循环
  useEffect(() => {
    if (isPlaying) {
      const animate = () => {
        setCurrentTime(prev => {
          const next = prev + 0.1 * animationSpeed
          if (next >= flightTime) {
            setIsPlaying(false)
            return flightTime
          }
          return next
        })
        animationRef.current = requestAnimationFrame(animate)
      }
      animationRef.current = requestAnimationFrame(animate)
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isPlaying, flightTime, animationSpeed])

  // 参数验证
  const validateParameters = useCallback(() => {
    const errors: string[] = []

    if (angle < 0 || angle > 90) {
      errors.push('发射角度应在0-90度之间')
    }
    if (velocity <= 0 || velocity > 100) {
      errors.push('初速度应在0-100m/s之间')
    }
    if (height < 0 || height > 50) {
      errors.push('发射高度应在0-50m之间')
    }

    return errors
  }, [angle, velocity, height])

  // 当参数改变时重新计算
  useEffect(() => {
    const errors = validateParameters()
    if (errors.length > 0) {
      // 可以在这里设置错误状态
      setError(errors.join(', '))
      return
    } else {
      setError(null)
    }
    calculateTrajectory()
    setCurrentTime(0)
  }, [calculateTrajectory, validateParameters])

  // 绘制更新
  useEffect(() => {
    drawTrajectory()
  }, [drawTrajectory])

  // 保存实验记录
  const saveExperiment = () => {
    const record: ExperimentRecord = {
      id: Date.now().toString(),
      name: experimentName || `实验 ${new Date().toLocaleTimeString()}`,
      angle,
      velocity,
      height,
      maxHeight,
      range,
      flightTime,
      timestamp: Date.now()
    }

    const updatedRecords = [record, ...records].slice(0, 20)
    setRecords(updatedRecords)
    localStorage.setItem('projectile-records', JSON.stringify(updatedRecords))
    setExperimentName('')
    alert('实验记录已保存！')
  }

  // 加载实验记录
  useEffect(() => {
    const saved = localStorage.getItem('projectile-records')
    if (saved) {
      try {
        setRecords(JSON.parse(saved))
      } catch (e) {
        console.warn('Failed to load experiment records:', e)
      }
    }
  }, [])

  // 加载实验
  const loadExperiment = (record: ExperimentRecord) => {
    setAngle(record.angle)
    setVelocity(record.velocity)
    setHeight(record.height)
    setShowRecords(false)
  }

  if (showRecords) {
    return (
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h1>📊 实验记录</h1>
          <button
            onClick={() => setShowRecords(false)}
            style={{
              padding: '8px 16px',
              border: '1px solid #ddd',
              borderRadius: '6px',
              backgroundColor: 'white',
              cursor: 'pointer'
            }}
          >
            返回实验室
          </button>
        </div>

        {records.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: '#444' }}>
            <div style={{ fontSize: '3em', marginBottom: '16px' }}>📈</div>
            <h3>暂无实验记录</h3>
            <p>快去进行抛射运动实验吧！</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {records.map(record => (
              <div
                key={record.id}
                style={{
                  padding: '16px',
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = '#f8f9fa'
                  e.currentTarget.style.borderColor = '#4CAF50'
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'white'
                  e.currentTarget.style.borderColor = '#e0e0e0'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 style={{ margin: 0 }}>{record.name}</h3>
                  <div style={{ fontSize: '12px', color: '#444' }}>
                    {new Date(record.timestamp).toLocaleString()}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px', fontSize: '14px' }}>
                  <div>📐 角度: {record.angle}°</div>
                  <div>🚀 初速度: {record.velocity} m/s</div>
                  <div>🏔️ 最大高度: {record.maxHeight} m</div>
                  <div>🎯 射程: {record.range} m</div>
                  <div>⏱️ 飞行时间: {record.flightTime} s</div>
                </div>

                <div style={{ marginTop: '12px' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      loadExperiment(record)
                    }}
                    style={{
                      padding: '6px 12px',
                      border: '1px solid #4CAF50',
                      borderRadius: '4px',
                      backgroundColor: 'white',
                      color: '#4CAF50',
                      cursor: 'pointer',
                      fontSize: '12px'
                    }}
                  >
                    加载实验
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    )
  }

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* 错误提示 */}
      {error && (
        <div style={{
          backgroundColor: '#ffebee',
          border: '1px solid #f44336',
          borderRadius: '8px',
          padding: '12px',
          marginBottom: '16px',
          color: '#c62828',
          fontSize: '14px'
        }}>
          ⚠️ {error}
          <button
            onClick={() => setError(null)}
            style={{
              float: 'right',
              border: 'none',
              background: 'none',
              color: '#c62828',
              cursor: 'pointer',
              fontSize: '16px'
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 标题 */}
      <div style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h1 style={{ marginBottom: '8px' }}>🚀 抛射运动物理实验室</h1>
        <p style={{ color: '#444', margin: 0 }}>
          可视化抛射运动轨迹，学习物理学原理
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '24px' }}>
        {/* 左侧：可视化区域 */}
        <div>
          {/* 控制面板 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '20px'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>🎛️ 参数设置</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '16px' }}>
              {/* 发射角度 */}
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  📐 发射角度: {angle}°
                </label>
                <input
                  type="range"
                  min="0"
                  max="90"
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              {/* 初速度 */}
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  🚀 初速度: {velocity} m/s
                </label>
                <input
                  type="range"
                  min="5"
                  max="50"
                  value={velocity}
                  onChange={(e) => setVelocity(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>

              {/* 发射高度 */}
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>
                  🏔️ 发射高度: {height} m
                </label>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={height}
                  onChange={(e) => setHeight(Number(e.target.value))}
                  style={{ width: '100%' }}
                />
              </div>
            </div>

            {/* 动画控制 */}
            <div style={{ marginTop: '16px', display: 'flex', gap: '12px', alignItems: 'center' }}>
              <button
                onClick={() => {
                  if (isPlaying) {
                    setIsPlaying(false)
                  } else {
                    setCurrentTime(0)
                    setIsPlaying(true)
                  }
                }}
                style={{
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: isPlaying ? '#FF9800' : '#4CAF50',
                  color: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                {isPlaying ? '⏸️ 暂停' : '▶️ 播放'}
              </button>

              <button
                onClick={() => setCurrentTime(0)}
                style={{
                  padding: '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                🔄 重置
              </button>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontSize: '14px' }}>动画速度:</label>
                <select
                  value={animationSpeed}
                  onChange={(e) => setAnimationSpeed(Number(e.target.value))}
                  style={{
                    padding: '4px 8px',
                    border: '1px solid #ddd',
                    borderRadius: '4px',
                    fontSize: '14px'
                  }}
                >
                  <option value={0.5}>0.5x</option>
                  <option value={1}>1x</option>
                  <option value={1.5}>1.5x</option>
                  <option value={2}>2x</option>
                </select>
              </div>
            </div>
          </div>

          {/* 轨迹可视化 */}
          <div style={{
            backgroundColor: 'white',
            border: '2px solid #e0e0e0',
            borderRadius: '12px',
            padding: '20px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <h3 style={{ margin: 0 }}>📈 轨迹可视化</h3>
              <div style={{ fontSize: '12px', color: '#444' }}>
                蓝色: 起点 | 红色: 终点 | 橙色: 最高点 | 绿色: 轨迹
              </div>
            </div>

            <canvas
              ref={canvasRef}
              width={800}
              height={400}
              style={{
                width: '100%',
                height: '400px',
                border: '1px solid #ddd',
                borderRadius: '8px',
                backgroundColor: '#fafafa'
              }}
            />

            {/* 进度条 */}
            <div style={{ marginTop: '16px' }}>
              <div style={{
                width: '100%',
                height: '8px',
                backgroundColor: '#e0e0e0',
                borderRadius: '4px',
                overflow: 'hidden'
              }}>
                <div style={{
                  width: `${flightTime > 0 ? (currentTime / flightTime) * 100 : 0}%`,
                  height: '100%',
                  backgroundColor: '#4CAF50',
                  transition: 'width 0.1s ease'
                }}></div>
              </div>
              <div style={{ textAlign: 'center', marginTop: '4px', fontSize: '12px', color: '#444' }}>
                {currentTime.toFixed(1)}s / {flightTime.toFixed(1)}s
              </div>
            </div>
          </div>
        </div>

        {/* 右侧：数据和控制面板 */}
        <div>
          {/* 物理计算结果 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '20px'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>🧮 物理计算结果</h3>

            <div style={{ display: 'grid', gap: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e0e0e0' }}>
                <span>🏔️ 最大高度:</span>
                <strong>{maxHeight} m</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e0e0e0' }}>
                <span>🎯 射程:</span>
                <strong>{range} m</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e0e0e0' }}>
                <span>⏱️ 飞行时间:</span>
                <strong>{flightTime} s</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #e0e0e0' }}>
                <span>📐 最佳角度:</span>
                <strong>45°</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0' }}>
                <span>🚀 水平初速度:</span>
                <strong>{(velocity * Math.cos(angle * Math.PI / 180)).toFixed(2)} m/s</strong>
              </div>
            </div>
          </div>

          {/* 实验记录 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '20px'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>💾 实验记录</h3>

            <div style={{ marginBottom: '12px' }}>
              <input
                type="text"
                placeholder="实验名称..."
                value={experimentName}
                onChange={(e) => setExperimentName(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  fontSize: '14px'
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={saveExperiment}
                disabled={!experimentName.trim()}
                style={{
                  flex: 1,
                  padding: '8px 16px',
                  border: 'none',
                  borderRadius: '6px',
                  backgroundColor: '#4CAF50',
                  color: 'white',
                  cursor: experimentName.trim() ? 'pointer' : 'not-allowed',
                  fontSize: '14px'
                }}
              >
                💾 保存实验
              </button>
              <button
                onClick={() => setShowRecords(true)}
                style={{
                  flex: 1,
                  padding: '8px 16px',
                  border: '1px solid #ddd',
                  borderRadius: '6px',
                  backgroundColor: 'white',
                  cursor: 'pointer',
                  fontSize: '14px'
                }}
              >
                📊 查看记录
              </button>
            </div>
          </div>

          {/* 物理知识 */}
          <div style={{
            backgroundColor: '#e8f5e8',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '20px'
          }}>
            <h3 style={{ margin: '0 0 16px 0' }}>📚 物理知识</h3>

            <div style={{ fontSize: '14px', lineHeight: '1.6' }}>
              <h4>抛射运动的基本原理：</h4>
              <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                <li><strong>水平方向：</strong>匀速直线运动</li>
                <li><strong>竖直方向：</strong>匀变速运动（重力加速度 g = 9.8 m/s²）</li>
                <li><strong>轨迹方程：</strong>y = x·tanθ - (g·x²)/(2·v₀²·cos²θ)</li>
                <li><strong>最佳角度：</strong>45°时射程最大</li>
              </ul>

              <h4>关键公式：</h4>
              <ul style={{ margin: '8px 0', paddingLeft: '20px' }}>
                <li>射程 R = (v₀²·sin2θ)/g</li>
                <li>最大高度 H = (v₀²·sin²θ)/(2g)</li>
                <li>飞行时间 T = (2·v₀·sinθ)/g</li>
              </ul>
            </div>
          </div>

          {/* 实验建议 */}
          <div style={{
            backgroundColor: '#fff3cd',
            padding: '16px',
            borderRadius: '8px'
          }}>
            <h4 style={{ margin: '0 0 8px 0' }}>💡 实验建议</h4>
            <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '14px' }}>
              <li>尝试不同的发射角度，观察射程变化</li>
              <li>保持角度不变，改变初速度，观察轨迹变化</li>
              <li>从不同高度发射，比较轨迹差异</li>
              <li>记录实验数据，分析物理规律</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
