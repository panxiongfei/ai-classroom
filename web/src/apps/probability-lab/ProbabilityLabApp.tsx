import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import './ProbabilityLabApp.css'

interface TrialRecord { n: number; heads: number; tails: number }

export default function ProbabilityLabApp() {
  const [trials, setTrials] = useState<TrialRecord>({ n: 0, heads: 0, tails: 0 })
  const [batch, setBatch] = useState(10)
  const [bias, setBias] = useState(0.5)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const runBatch = useCallback(() => {
    let heads = 0
    for (let i = 0; i < batch; i++) if (Math.random() < bias) heads++
    const tails = batch - heads
    setTrials(prev => ({ n: prev.n + batch, heads: prev.heads + heads, tails: prev.tails + tails }))
  }, [batch, bias])

  const reset = useCallback(() => setTrials({ n: 0, heads: 0, tails: 0 }), [])

  const freq = useMemo(() => ({
    pHeads: trials.n ? trials.heads / trials.n : 0,
    pTails: trials.n ? trials.tails / trials.n : 0
  }), [trials])

  const drawBar = useCallback(() => {
    const cvs = canvasRef.current
    if (!cvs) return
    const ctx = cvs.getContext('2d')!
    const w = (cvs.width = 560)
    const h = (cvs.height = 200)
    ctx.clearRect(0, 0, w, h)
    const data = [freq.pHeads, freq.pTails]
    const colors = ['#4CAF50', '#2196F3']
    const labels = ['正面(Heads)', '反面(Tails)']
    const barW = 200
    data.forEach((v, i) => {
      const x = 60 + i * (barW + 80)
      const y = h - 20
      const bh = Math.max(2, (h - 50) * v)
      ctx.fillStyle = colors[i]
      ctx.fillRect(x, y - bh, barW, bh)
      ctx.fillStyle = '#333'
      ctx.fillText(labels[i], x, y + 14)
      ctx.fillText((v * 100).toFixed(1) + '%', x + barW - 60, y - bh - 6)
    })
  }, [freq])

  // 自动刷新图表：当试验数据变化时重绘
  useEffect(() => {
    drawBar()
  }, [drawBar, trials])

  return (
    <div className="probability-lab">
      <h2>🎲 概率直觉机</h2>
      <p className="description">通过重复试验感受频率向概率收敛的过程。可以设置硬币偏置（p(正面)）。</p>

      <div className="control-panel">
        <label>
          每次试验次数
          <input 
            type="number" 
            min={1} 
            max={10000} 
            value={batch} 
            onChange={e => setBatch(Math.max(1, Number(e.target.value)))}
            aria-label="每次试验次数"
          />
        </label>
        <label>
          硬币偏置 p(正面)
          <input 
            type="number" 
            step={0.01} 
            min={0} 
            max={1} 
            value={bias} 
            onChange={e => setBias(Math.min(1, Math.max(0, Number(e.target.value))))}
            aria-label="硬币偏置概率"
          />
        </label>
        <div className="stats-display">
          <div>总试验：<strong>{trials.n}</strong></div>
          <div>正面：<strong>{trials.heads}</strong>，反面：<strong>{trials.tails}</strong></div>
        </div>
        <div className="control-buttons">
          <button className="btn btn-primary" onClick={runBatch}>
            🎯 开始一批
          </button>
          <button className="btn btn-secondary" onClick={drawBar}>
            🔄 刷新图表
          </button>
          <button className="btn btn-warning" onClick={reset}>
            🗑️ 清空
          </button>
        </div>
      </div>

      <div className="chart-container">
        <canvas ref={canvasRef} />
      </div>

      <div className="observation-panel">
        <strong>观察</strong>：当试验次数增加时，频率 {`(Heads≈${(bias*100).toFixed(0)}%)`} 会趋近真实概率。
      </div>
    </div>
  )
}


