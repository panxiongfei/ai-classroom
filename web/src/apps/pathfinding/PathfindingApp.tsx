import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './PathfindingApp.css'

type Cell = 0 | 1 // 0 空地 1 障碍

export default function PathfindingApp() {
  const [rows, setRows] = useState(16)
  const [cols, setCols] = useState(24)
  const [grid, setGrid] = useState<Cell[][]>(() => Array.from({ length: 16 }, () => Array(24).fill(0)))
  const [start, setStart] = useState<[number, number]>([0, 0])
  const [end, setEnd] = useState<[number, number]>([15, 23])
  const [running, setRunning] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    setGrid(Array.from({ length: rows }, () => Array(cols).fill(0) as Cell[]))
  }, [rows, cols])

  const toggleBlock = useCallback((r: number, c: number) => {
    setGrid(prev => prev.map((row, ri) => row.map((v, ci) => (ri === r && ci === c ? (v ? 0 : 1) : v)) as Cell[]))
  }, [])

  const cellSize = 24

  const draw = useCallback((path: [number, number][]=[]) => {
    const cvs = canvasRef.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')!
    cvs.width = cols * cellSize
    cvs.height = rows * cellSize
    ctx.clearRect(0, 0, cvs.width, cvs.height)
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = grid[r][c] ? '#c62828' : '#fff'
        ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize)
        ctx.strokeStyle = '#e5e7eb'
        ctx.strokeRect(c * cellSize, r * cellSize, cellSize, cellSize)
      }
    }
    // path
    ctx.fillStyle = 'rgba(33,150,243,0.25)'
    path.forEach(([r, c]) => {
      ctx.fillRect(c * cellSize, r * cellSize, cellSize, cellSize)
    })
    // start end
    ctx.fillStyle = '#4CAF50'
    ctx.fillRect(start[1]*cellSize, start[0]*cellSize, cellSize, cellSize)
    ctx.fillStyle = '#FF9800'
    ctx.fillRect(end[1]*cellSize, end[0]*cellSize, cellSize, cellSize)
  }, [rows, cols, grid, start, end])

  useEffect(() => { draw() }, [draw])

  const bfs = async () => {
    setRunning(true)
    const q: [number, number][] = [start]
    const visited = new Set<string>([start.join(',')])
    const parent = new Map<string, string>()
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]]
    let found = false

    const inBounds = (r:number,c:number)=> r>=0 && r<rows && c>=0 && c<cols
    while (q.length && !found) {
      const [r, c] = q.shift()!
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc
        if (!inBounds(nr,nc) || grid[nr][nc] === 1) continue
        const key = `${nr},${nc}`
        if (visited.has(key)) continue
        visited.add(key)
        parent.set(key, `${r},${c}`)
        q.push([nr, nc])
        // 增量绘制探索动画
        draw(Array.from(visited).map(v=>v.split(',').map(Number) as [number,number]))
        await new Promise(res=>setTimeout(res, rows * cols > 600 ? 2 : 10))
        if (nr === end[0] && nc === end[1]) { found = true; break }
      }
    }
    const path: [number,number][] = []
    if (found) {
      let cur = `${end[0]},${end[1]}`
      while (cur !== `${start[0]},${start[1]}`) {
        const [r,c] = cur.split(',').map(Number) as [number,number]
        path.push([r,c])
        cur = parent.get(cur)!
      }
      path.push(start)
      path.reverse()
    }
    draw(path)
    setRunning(false)
  }

  return (
    <div className="pathfinding-app">
      <h2>🧭 迷宫寻路可视化</h2>
      <p className="description">点击网格可添加/移除障碍，绿色为起点，橙色为终点。运行BFS查看最短路径探索。</p>
      
      {running && (
        <div className="running-indicator">
          <div className="spinner"></div>
          <span>算法运行中，正在寻找路径...</span>
        </div>
      )}
      
      <div className="pathfinding-controls">
        <div className="control-group">
          <label>迷宫行数</label>
          <input 
            type="number" 
            min={5} 
            max={40} 
            value={rows} 
            onChange={e=>setRows(Number(e.target.value))}
            disabled={running}
          />
        </div>
        <div className="control-group">
          <label>迷宫列数</label>
          <input 
            type="number" 
            min={5} 
            max={60} 
            value={cols} 
            onChange={e=>setCols(Number(e.target.value))}
            disabled={running}
          />
        </div>
        <div className="action-buttons">
          <button className="btn btn-primary" onClick={bfs} disabled={running}>
            {running ? '⏳ 运行中...' : '🚀 开始BFS'}
          </button>
          <button 
            className="btn btn-secondary" 
            onClick={() => {
              setGrid(Array.from({ length: rows }, () => Array(cols).fill(0) as Cell[]))
              draw()
            }}
            disabled={running}
          >
            🔄 清空迷宫
          </button>
        </div>
      </div>
      
      <div className="maze-container">
        <canvas
          ref={canvasRef}
          className="maze-canvas"
          onClick={(e)=>{
            const rect = e.currentTarget.getBoundingClientRect()
            const x = e.clientX - rect.left, y = e.clientY - rect.top
            const c = Math.floor(x / cellSize), r = Math.floor(y / cellSize)
            if (r===start[0] && c===start[1]) { setStart(end); setEnd([r,c]); return }
            if (r===end[0] && c===end[1]) { setEnd(start); setStart([r,c]); return }
            toggleBlock(r,c)
          }}
        />
      </div>
      
      <div className="legend">
        <h4>🎨 图例说明</h4>
        <div className="legend-items">
          <div className="legend-item">
            <div className="legend-color empty"></div>
            <span>空白区域 - 可通行</span>
          </div>
          <div className="legend-item">
            <div className="legend-color wall"></div>
            <span>障碍物 - 不可通行</span>
          </div>
          <div className="legend-item">
            <div className="legend-color start"></div>
            <span>起点 - 绿色标记</span>
          </div>
          <div className="legend-item">
            <div className="legend-color end"></div>
            <span>终点 - 橙色标记</span>
          </div>
          <div className="legend-item">
            <div className="legend-color path"></div>
            <span>最短路径 - 蓝色区域</span>
          </div>
        </div>
      </div>
    </div>
  )
}


