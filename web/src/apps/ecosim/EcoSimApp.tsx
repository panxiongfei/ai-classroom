import { useState, useEffect, useRef, useCallback, useMemo } from 'react'

// 生物类型定义
interface Creature {
  id: string
  x: number
  y: number
  species: string
  energy: number
  maxEnergy: number
  size: number
  speed: number
  color: string
  age: number
  generation: number
  traits: {
    strength: number
    agility: number
    metabolism: number
    reproductionRate: number
  }
  target?: { x: number; y: number }
  lastReproduction: number
}

// 食物资源
interface Food {
  id: string
  x: number
  y: number
  energy: number
  size: number
  color: string
}

// 环境参数
interface Environment {
  temperature: number
  resources: number
  predators: number
  drought: boolean
  season: 'spring' | 'summer' | 'autumn' | 'winter'
}

// 物种配置类型
interface SpeciesConfig {
  name: string
  color: string
  maxEnergy: number
  size: number
  speed: number
  traits: {
    strength: number
    agility: number
    metabolism: number
    reproductionRate: number
  }
  diet: 'herbivore' | 'carnivore' | 'omnivore'
  preyTypes?: string[]
}

// 物种配置
const SPECIES_CONFIG: Record<string, SpeciesConfig> = {
  rabbit: {
    name: '兔子',
    color: '#D2691E',
    maxEnergy: 100,
    size: 3,
    speed: 2,
    traits: { strength: 1, agility: 8, metabolism: 6, reproductionRate: 8 },
    diet: 'herbivore'
  },
  wolf: {
    name: '狼',
    color: '#696969',
    maxEnergy: 200,
    size: 6,
    speed: 3,
    traits: { strength: 9, agility: 6, metabolism: 4, reproductionRate: 3 },
    diet: 'carnivore',
    preyTypes: ['rabbit', 'deer', 'squirrel']
  },
  deer: {
    name: '鹿',
    color: '#DAA520',
    maxEnergy: 150,
    size: 5,
    speed: 4,
    traits: { strength: 4, agility: 7, metabolism: 5, reproductionRate: 5 },
    diet: 'herbivore'
  },
  fox: {
    name: '狐狸',
    color: '#FF4500',
    maxEnergy: 120,
    size: 4,
    speed: 3.5,
    traits: { strength: 6, agility: 8, metabolism: 7, reproductionRate: 4 },
    diet: 'carnivore',
    preyTypes: ['rabbit', 'squirrel']
  },
  bear: {
    name: '熊',
    color: '#8B4513',
    maxEnergy: 300,
    size: 8,
    speed: 1.5,
    traits: { strength: 10, agility: 2, metabolism: 3, reproductionRate: 2 },
    diet: 'omnivore',
    preyTypes: ['rabbit', 'deer', 'wolf']
  },
  squirrel: {
    name: '松鼠',
    color: '#A0522D',
    maxEnergy: 80,
    size: 2,
    speed: 2.5,
    traits: { strength: 2, agility: 9, metabolism: 8, reproductionRate: 7 },
    diet: 'herbivore'
  }
}

// 添加CSS动画样式
const styles = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }

  .fade-in {
    animation: fadeIn 0.3s ease-in;
  }

  @keyframes fadeIn {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .pulse {
    animation: pulse 2s infinite;
  }

  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.05); }
    100% { transform: scale(1); }
  }
`

// 注入样式
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style')
  styleSheet.textContent = styles
  document.head.appendChild(styleSheet)
}

export default function EcoSimApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>()

  // 模拟状态
  const [isRunning, setIsRunning] = useState(false)
  const [creatures, setCreatures] = useState<Creature[]>([])
  const [foods, setFoods] = useState<Food[]>([])
  const [environment, setEnvironment] = useState<Environment>({
    temperature: 20,
    resources: 100,
    predators: 5,
    drought: false,
    season: 'spring'
  })
  const [generation, setGeneration] = useState(1)
  const [selectedSpecies, setSelectedSpecies] = useState<string>('rabbit')
  const [simulationSpeed, setSimulationSpeed] = useState(1)
  const [error, setError] = useState<string | null>(null)

  // 季节循环
  useEffect(() => {
    const seasonTimer = setInterval(() => {
      setEnvironment(prev => {
        const seasons = ['spring', 'summer', 'autumn', 'winter'] as const
        const currentIndex = seasons.indexOf(prev.season)
        const nextSeason = seasons[(currentIndex + 1) % 4]

        let newTemp = prev.temperature
        let newResources = prev.resources
        let drought = false

        switch (nextSeason) {
          case 'spring':
            newTemp = 15
            newResources = Math.min(100, prev.resources + 20)
            break
          case 'summer':
            newTemp = 25
            newResources = Math.max(10, prev.resources - 10)
            break
          case 'autumn':
            newTemp = 10
            newResources = Math.min(100, prev.resources + 15)
            break
          case 'winter':
            newTemp = -5
            newResources = Math.max(5, prev.resources - 25)
            drought = Math.random() < 0.2 // 20%概率干旱
            break
        }

        return {
          ...prev,
          temperature: newTemp,
          resources: newResources,
          season: nextSeason,
          drought
        }
      })
    }, 10000) // 每10秒换季节

    return () => clearInterval(seasonTimer)
  }, [])

  // 初始化生态系统
  const initializeEcosystem = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    // 初始化兔子种群
    const initialRabbits: Creature[] = []
    for (let i = 0; i < 15; i++) {
      initialRabbits.push({
        id: `rabbit-${i}`,
        x: Math.random() * (canvas.width - 40) + 20,
        y: Math.random() * (canvas.height - 40) + 20,
        species: 'rabbit',
        energy: 80,
        maxEnergy: SPECIES_CONFIG.rabbit.maxEnergy,
        size: SPECIES_CONFIG.rabbit.size,
        speed: SPECIES_CONFIG.rabbit.speed,
        color: SPECIES_CONFIG.rabbit.color,
        age: 0,
        generation: 1,
        traits: { ...SPECIES_CONFIG.rabbit.traits },
        lastReproduction: 0
      })
    }

    // 初始化狼种群
    const initialWolves: Creature[] = []
    for (let i = 0; i < 3; i++) {
      initialWolves.push({
        id: `wolf-${i}`,
        x: Math.random() * (canvas.width - 40) + 20,
        y: Math.random() * (canvas.height - 40) + 20,
        species: 'wolf',
        energy: 150,
        maxEnergy: SPECIES_CONFIG.wolf.maxEnergy,
        size: SPECIES_CONFIG.wolf.size,
        speed: SPECIES_CONFIG.wolf.speed,
        color: SPECIES_CONFIG.wolf.color,
        age: 0,
        generation: 1,
        traits: { ...SPECIES_CONFIG.wolf.traits },
        lastReproduction: 0
      })
    }

    setCreatures([...initialRabbits, ...initialWolves])

    // 初始化食物
    const initialFoods: Food[] = []
    for (let i = 0; i < 50; i++) {
      initialFoods.push({
        id: `food-${i}`,
        x: Math.random() * (canvas.width - 20) + 10,
        y: Math.random() * (canvas.height - 20) + 10,
        energy: 20 + Math.random() * 30,
        size: 2,
        color: '#228B22'
      })
    }
    setFoods(initialFoods)

    setGeneration(1)
  }, [])

  // 进化机制
  const evolveCreature = useCallback((creature: Creature): Creature => {
    const mutationRate = 0.1 // 10%变异率

    const newTraits = { ...creature.traits }

    // 随机变异
    Object.keys(newTraits).forEach(trait => {
      if (Math.random() < mutationRate) {
        const change = (Math.random() - 0.5) * 2 // -1到1的变化
        newTraits[trait as keyof typeof newTraits] += change
        // 确保特性在合理范围内
        newTraits[trait as keyof typeof newTraits] = Math.max(1, Math.min(10, newTraits[trait as keyof typeof newTraits]))
      }
    })

    return {
      ...creature,
      traits: newTraits,
      generation: creature.generation + 1
    }
  }, [])

  // 繁殖机制
  const reproduce = useCallback((creature: Creature): Creature | null => {
    const config = SPECIES_CONFIG[creature.species as keyof typeof SPECIES_CONFIG]
    if (!config) return null

    // 繁殖条件检查
    if (creature.energy < creature.maxEnergy * 0.7) return null // 能量不足
    if (creature.age - creature.lastReproduction < 50) return null // 繁殖冷却
    if (Math.random() > creature.traits.reproductionRate / 10) return null // 繁殖概率

    const canvas = canvasRef.current
    if (!canvas) return null

    // 消耗能量进行繁殖
    creature.energy -= creature.maxEnergy * 0.3
    creature.lastReproduction = creature.age

    // 生成后代（轻微变异）
    const offspring = evolveCreature({
      ...creature,
      id: `${creature.species}-${Date.now()}-${Math.random()}`,
      x: creature.x + (Math.random() - 0.5) * 20,
      y: creature.y + (Math.random() - 0.5) * 20,
      energy: creature.maxEnergy * 0.5,
      age: 0,
      lastReproduction: 0
    })

    // 确保后代在画布范围内
    offspring.x = Math.max(offspring.size, Math.min(canvas.width - offspring.size, offspring.x))
    offspring.y = Math.max(offspring.size, Math.min(canvas.height - offspring.size, offspring.y))

    return offspring
  }, [evolveCreature])

  // 寻找最近的食物
  const findNearestFood = useCallback((creature: Creature, foods: Food[]): Food | null => {
    let nearestFood: Food | null = null
    let minDistance = Infinity

    foods.forEach(food => {
      const distance = Math.sqrt(
        Math.pow(creature.x - food.x, 2) + Math.pow(creature.y - food.y, 2)
      )

      if (distance < minDistance) {
        minDistance = distance
        nearestFood = food
      }
    })

    return nearestFood
  }, [])

  // 寻找猎物（基于物种配置的饮食习惯）
  const findNearestPrey = useCallback((predator: Creature, creatures: Creature[]): Creature | null => {
    let nearestPrey: Creature | null = null
    let minDistance = Infinity

    const predatorConfig = SPECIES_CONFIG[predator.species as keyof typeof SPECIES_CONFIG]
    if (!predatorConfig || !predatorConfig.preyTypes) return null

    creatures.forEach(creature => {
      if (creature.id === predator.id) return // 不能吃自己

      const isPrey = predatorConfig.preyTypes!.includes(creature.species)

      if (isPrey) {
        const distance = Math.sqrt(
          Math.pow(predator.x - creature.x, 2) + Math.pow(predator.y - creature.y, 2)
        )

        if (distance < minDistance) {
          minDistance = distance
          nearestPrey = creature
        }
      }
    })

    return nearestPrey
  }, [])

  // 移动生物
  const moveCreature = useCallback((creature: Creature): Creature => {
    let target = creature.target

    // 根据物种选择目标
    if (creature.species === 'rabbit' || creature.species === 'deer' || creature.species === 'squirrel') {
      // 食草动物找食物
      const nearestFood = findNearestFood(creature, foods)
      if (nearestFood) {
        target = { x: nearestFood.x, y: nearestFood.y }
      }
    } else if (creature.species === 'wolf' || creature.species === 'fox') {
      // 食肉动物找猎物
      const nearestPrey = findNearestPrey(creature, creatures)
      if (nearestPrey) {
        target = { x: nearestPrey.x, y: nearestPrey.y }
      }
    }

    if (target) {
      const dx = target.x - creature.x
      const dy = target.y - creature.y
      const distance = Math.sqrt(dx * dx + dy * dy)

      if (distance > 5) {
        const moveX = (dx / distance) * creature.speed * simulationSpeed
        const moveY = (dy / distance) * creature.speed * simulationSpeed

        const canvas = canvasRef.current
        if (canvas) {
          creature.x = Math.max(creature.size, Math.min(canvas.width - creature.size, creature.x + moveX))
          creature.y = Math.max(creature.size, Math.min(canvas.height - creature.size, creature.y + moveY))
        }
      }
    } else {
      // 随机移动
      const canvas = canvasRef.current
      if (canvas) {
        creature.x += (Math.random() - 0.5) * creature.speed * simulationSpeed
        creature.y += (Math.random() - 0.5) * creature.speed * simulationSpeed

        creature.x = Math.max(creature.size, Math.min(canvas.width - creature.size, creature.x))
        creature.y = Math.max(creature.size, Math.min(canvas.height - creature.size, creature.y))
      }
    }

    return creature
  }, [findNearestFood, findNearestPrey, foods, creatures, simulationSpeed])

  // 模拟循环
  const simulationLoop = useCallback(() => {
    setCreatures(prevCreatures => {
      const newCreatures: Creature[] = []
      const newFoods = [...foods]

      // 第一阶段：处理捕食关系
      const eatenCreatures = new Set<string>() // 被吃掉的生物
      const predatorEnergyGain: Record<string, number> = {} // 记录捕食者获得的能量

      prevCreatures.forEach(predator => {
        const predatorConfig = SPECIES_CONFIG[predator.species as keyof typeof SPECIES_CONFIG]
        if (!predatorConfig || (predatorConfig.diet !== 'carnivore' && predatorConfig.diet !== 'omnivore')) return

        const nearestPrey = findNearestPrey(predator, prevCreatures.filter(c => !eatenCreatures.has(c.id)))
        if (nearestPrey && Math.sqrt(Math.pow(predator.x - nearestPrey.x, 2) + Math.pow(predator.y - nearestPrey.y, 2)) < predator.size + nearestPrey.size) {
          // 捕食成功：标记猎物为已死亡，记录捕食者获得的能量
          eatenCreatures.add(nearestPrey.id)
          predatorEnergyGain[predator.id] = (predatorEnergyGain[predator.id] || 0) + nearestPrey.energy
        }
      })

      // 第二阶段：更新所有生物状态
      prevCreatures.forEach(creature => {
        // 如果被吃掉了，跳过
        if (eatenCreatures.has(creature.id)) return

        let updatedCreature = { ...creature }

        // 老化
        updatedCreature.age += 1

        // 能量消耗（基于代谢率和环境温度）
        const energyCost = updatedCreature.traits.metabolism * 0.1 * (1 + Math.abs(environment.temperature - 20) / 50)
        updatedCreature.energy -= energyCost

        // 移动
        updatedCreature = moveCreature(updatedCreature)

        // 寻找和吃食物
        const creatureConfig = SPECIES_CONFIG[creature.species as keyof typeof SPECIES_CONFIG]
        if (!creatureConfig) return

        // 应用捕食获得的能量（如果有的话）
        if (predatorEnergyGain[creature.id]) {
          updatedCreature.energy = Math.min(updatedCreature.maxEnergy, updatedCreature.energy + predatorEnergyGain[creature.id])
        }

        if (creatureConfig.diet === 'herbivore' || creatureConfig.diet === 'omnivore') {
          // 食草动物吃食物
          const nearestFood = findNearestFood(updatedCreature, newFoods)
          if (nearestFood && Math.sqrt(Math.pow(updatedCreature.x - nearestFood.x, 2) + Math.pow(updatedCreature.y - nearestFood.y, 2)) < updatedCreature.size + nearestFood.size) {
            updatedCreature.energy = Math.min(updatedCreature.maxEnergy, updatedCreature.energy + nearestFood.energy)
            newFoods.splice(newFoods.findIndex(f => f.id === nearestFood.id), 1)
          }
        }

        // 繁殖
        if (newCreatures.length < 100) { // 控制种群大小
          const offspring = reproduce(updatedCreature)
          if (offspring) {
            newCreatures.push(offspring)
          }
        }

        // 生存检查
        if (updatedCreature.energy > 0 && updatedCreature.age < 1000) {
          newCreatures.push(updatedCreature)
        }
      })

      setFoods(newFoods)

      // 生成新食物
      if (newFoods.length < 30 && Math.random() < 0.3) {
        const canvas = canvasRef.current
        if (canvas) {
          newFoods.push({
            id: `food-${Date.now()}`,
            x: Math.random() * (canvas.width - 20) + 10,
            y: Math.random() * (canvas.height - 20) + 10,
            energy: 20 + Math.random() * 30,
            size: 2,
            color: '#228B22'
          })
        }
      }

      return newCreatures
    })

    setGeneration(prev => prev + 1)

  }, [foods, environment, moveCreature, findNearestFood, findNearestPrey, reproduce])

  // 使用useMemo缓存统计数据
  const memoizedStats = useMemo(() => {
    const speciesCount: Record<string, number> = {}
    let totalEnergy = 0

    creatures.forEach(creature => {
      speciesCount[creature.species] = (speciesCount[creature.species] || 0) + 1
      totalEnergy += creature.energy
    })

    return {
      totalCreatures: creatures.length,
      bySpecies: speciesCount,
      totalFood: foods.length,
      averageEnergy: creatures.length > 0 ? totalEnergy / creatures.length : 0
    }
  }, [creatures, foods])

  // 优化的绘制函数
  const draw = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    try {
      // 清空画布
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // 绘制背景（根据季节）
      let bgGradient
      switch (environment.season) {
        case 'spring':
          bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
          bgGradient.addColorStop(0, '#87CEEB')
          bgGradient.addColorStop(1, '#98FB98')
          break
        case 'summer':
          bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
          bgGradient.addColorStop(0, '#FFD700')
          bgGradient.addColorStop(1, '#32CD32')
          break
        case 'autumn':
          bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
          bgGradient.addColorStop(0, '#FFA500')
          bgGradient.addColorStop(1, '#DAA520')
          break
        case 'winter':
          bgGradient = ctx.createLinearGradient(0, 0, 0, canvas.height)
          bgGradient.addColorStop(0, '#E6E6FA')
          bgGradient.addColorStop(1, '#F0F8FF')
          break
      }

      ctx.fillStyle = bgGradient
      ctx.fillRect(0, 0, canvas.width, canvas.height)

      // 批量绘制食物（性能优化）
      ctx.fillStyle = '#228B22'
      foods.forEach(food => {
        ctx.beginPath()
        ctx.arc(food.x, food.y, food.size, 0, 2 * Math.PI)
        ctx.fill()
      })

      // 批量绘制生物（性能优化）
      creatures.forEach(creature => {
        const config = SPECIES_CONFIG[creature.species as keyof typeof SPECIES_CONFIG]
        if (!config) return

        // 能量影响颜色深浅
        const energyRatio = creature.energy / creature.maxEnergy
        const alpha = Math.max(0.3, energyRatio)

        ctx.globalAlpha = alpha
        ctx.fillStyle = config.color
        ctx.beginPath()
        ctx.arc(creature.x, creature.y, creature.size, 0, 2 * Math.PI)
        ctx.fill()

        // 年龄环
        if (creature.age > 200) {
          ctx.strokeStyle = '#666'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(creature.x, creature.y, creature.size + 2, 0, 2 * Math.PI)
          ctx.stroke()
        }

        ctx.globalAlpha = 1
      })

      // 绘制环境信息
      ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
      ctx.fillRect(10, 10, 200, 80)
      ctx.fillStyle = 'white'
      ctx.font = '12px Arial'
      ctx.fillText(`季节: ${environment.season}`, 15, 25)
      ctx.fillText(`温度: ${environment.temperature}°C`, 15, 40)
      ctx.fillText(`资源: ${environment.resources}%`, 15, 55)
      if (environment.drought) {
        ctx.fillStyle = '#FFA500'
        ctx.fillText('⚠️ 干旱', 15, 70)
      }
    } catch (error) {
      console.error('绘制错误:', error)
      setError('生态系统绘制出现错误')
    }

  }, [creatures, foods, environment])

  // 动画循环
  useEffect(() => {
    if (isRunning) {
      const animate = () => {
        simulationLoop()
        draw()
        animationRef.current = requestAnimationFrame(animate)
      }
      animationRef.current = requestAnimationFrame(animate)
    } else {
      draw()
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isRunning, simulationLoop, draw])

  // 添加新物种
  const addSpecies = () => {
    const config = SPECIES_CONFIG[selectedSpecies as keyof typeof SPECIES_CONFIG]
    if (!config) return

    const canvas = canvasRef.current
    if (!canvas) return

    const newCreature: Creature = {
      id: `${selectedSpecies}-${Date.now()}`,
      x: Math.random() * (canvas.width - 40) + 20,
      y: Math.random() * (canvas.height - 40) + 20,
      species: selectedSpecies,
      energy: config.maxEnergy,
      maxEnergy: config.maxEnergy,
      size: config.size,
      speed: config.speed,
      color: config.color,
      age: 0,
      generation: 1,
      traits: { ...config.traits },
      lastReproduction: 0
    }

    setCreatures(prev => [...prev, newCreature])
  }

  // 重置模拟
  const resetSimulation = () => {
    setIsRunning(false)
    initializeEcosystem()
  }

  // 初始化
  useEffect(() => {
    initializeEcosystem()
  }, [initializeEcosystem])

  return (
    <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
      {/* 标题 */}
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <h1>🌿 生态演化模拟</h1>
        <p style={{ color: '#444' }}>
          观察生物进化、食物链和生态平衡的动态过程
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: '20px' }}>
        {/* 左侧：模拟区域 */}
        <div>
          {/* 控制面板 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '15px',
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            alignItems: 'center'
          }}>
            <button
              onClick={() => setIsRunning(!isRunning)}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: '6px',
                backgroundColor: isRunning ? '#FF9800' : '#4CAF50',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              {isRunning ? '⏸️ 暂停' : '▶️ 开始'}
            </button>

            <button
              onClick={resetSimulation}
              style={{
                padding: '8px 16px',
                border: '1px solid #ddd',
                borderRadius: '6px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              🔄 重置
            </button>

            <select
              value={simulationSpeed}
              onChange={(e) => setSimulationSpeed(Number(e.target.value))}
              style={{
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '6px'
              }}
            >
              <option value={0.5}>0.5x 慢速</option>
              <option value={1}>1x 正常</option>
              <option value={2}>2x 快速</option>
              <option value={3}>3x 高速</option>
            </select>

            <select
              value={selectedSpecies}
              onChange={(e) => setSelectedSpecies(e.target.value)}
              style={{
                padding: '8px',
                border: '1px solid #ddd',
                borderRadius: '6px'
              }}
            >
              {Object.entries(SPECIES_CONFIG).map(([key, config]) => (
                <option key={key} value={key}>
                  {config.name}
                </option>
              ))}
            </select>

            <button
              onClick={addSpecies}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: '6px',
                backgroundColor: '#2196F3',
                color: 'white',
                cursor: 'pointer'
              }}
            >
              ➕ 添加
            </button>
          </div>

          {/* 模拟画布 */}
          <div style={{
            border: '2px solid #ddd',
            borderRadius: '8px',
            overflow: 'hidden',
            backgroundColor: '#f0f0f0'
          }}>
            <canvas
              ref={canvasRef}
              width={800}
              height={500}
              style={{
                display: 'block',
                width: '100%',
                height: '500px'
              }}
            />
          </div>
        </div>

        {/* 右侧：统计和信息 */}
        <div>
          {/* 错误提示 */}
          {error && (
            <div style={{
              backgroundColor: '#ffebee',
              border: '1px solid #f44336',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '15px',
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

          {/* 生态统计 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '15px'
          }}>
            <h3 style={{ margin: '0 0 15px 0' }}>📊 生态统计</h3>

            <div style={{ display: 'grid', gap: '8px', fontSize: '14px' }}>
              <div>🦌 总生物: {memoizedStats.totalCreatures}</div>
              <div>🌱 食物数量: {memoizedStats.totalFood}</div>
              <div>⚡ 平均能量: {memoizedStats.averageEnergy.toFixed(1)}</div>
              <div>🔄 世代: {generation}</div>

              <div style={{ marginTop: '10px' }}>
                <strong>物种分布:</strong>
                {Object.entries(memoizedStats.bySpecies).map(([species, count]) => {
                  const config = SPECIES_CONFIG[species as keyof typeof SPECIES_CONFIG]
                  return (
                    <div key={species} style={{ margin: '4px 0' }}>
                      {config?.name}: {count}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* 环境信息 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '15px'
          }}>
            <h3 style={{ margin: '0 0 15px 0' }}>🌡️ 环境状况</h3>

            <div style={{ display: 'grid', gap: '8px', fontSize: '14px' }}>
              <div>🌸 季节: {environment.season}</div>
              <div>🌡️ 温度: {environment.temperature}°C</div>
              <div>📦 资源丰富度: {environment.resources}%</div>
              {environment.drought && (
                <div style={{ color: '#FFA500' }}>⚠️ 干旱灾害</div>
              )}
            </div>
          </div>

          {/* 食物链说明 */}
          <div style={{
            backgroundColor: '#e8f5e8',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '15px'
          }}>
            <h4 style={{ margin: '0 0 10px 0' }}>🔗 食物链</h4>
            <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
              <div>🌱 植物 → 🐰兔子 → 🦊狐狸/🐺狼</div>
              <div>🌱 植物 → 🦌鹿 → 🐻熊</div>
              <div>🌰 坚果 → 🐿️松鼠 → 🦊狐狸</div>
            </div>
          </div>

          {/* 进化机制 */}
          <div style={{
            backgroundColor: '#fff3cd',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '15px'
          }}>
            <h4 style={{ margin: '0 0 10px 0' }}>🧬 进化机制</h4>
            <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
              <div>• 能量消耗: 代谢率越高，消耗越快</div>
              <div>• 繁殖: 繁殖率高的物种增长快</div>
              <div>• 捕食: 力量和敏捷影响捕食成功率</div>
              <div>• 变异: 每代有10%变异几率</div>
              <div>• 适应: 环境变化影响生存率</div>
            </div>
          </div>

          {/* 控制说明 */}
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '15px',
            borderRadius: '8px'
          }}>
            <h4 style={{ margin: '0 0 10px 0' }}>🎮 操作说明</h4>
            <div style={{ fontSize: '13px', lineHeight: '1.5' }}>
              <div>• ▶️ 开始/暂停模拟</div>
              <div>• 🔄 重置生态系统</div>
              <div>• ➕ 添加新物种</div>
              <div>• 速度控制模拟节奏</div>
              <div>• 观察食物链平衡</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
