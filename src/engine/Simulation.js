import { Agent } from './Agent.js'
import { Physics } from './Physics.js'
import { Economics } from './Economics.js'

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export class Simulation {
  constructor() {
    this.agents = []
    this.physicsFrame = 0
    this.renderFrame = 0
    this.width = 800
    this.height = 450
    this.maxAgents = 420
    this.eventId = 0
    this.recentEvents = []
  }

  /** 用当前参数初始化种群 */
  init(params) {
    Agent.configureSizing(params.initialWealth)
    Agent.resetIdCounter()
    this.agents = []
    this.physicsFrame = 0
    this.renderFrame = 0
    this.recentEvents = []
    this.eventId = 0

    const padding = 20
    for (let i = 0; i < params.population; i++) {
      const x = padding + Math.random() * (this.width - padding * 2)
      const y = padding + Math.random() * (this.height - padding * 2)
      this.agents.push(new Agent(x, y, params.initialWealth))
    }
  }

  /** 设置画布（物理空间）尺寸 */
  setSize(width, height) {
    this.width = width
    this.height = height
  }

  registerEvent(event) {
    this.recentEvents.push({
      id: `evt-${++this.eventId}`,
      frame: this.physicsFrame,
      severity: 'info',
      ...event,
    })

    if (this.recentEvents.length > 64) {
      this.recentEvents.shift()
    }
  }

  getRecentEvents(limit = 12) {
    return this.recentEvents.slice(-limit).reverse()
  }

  getAliveCount() {
    let count = 0
    for (let i = 0; i < this.agents.length; i++) {
      if (this.agents[i].isAlive) count++
    }
    return count
  }

  /** 推进一个物理 step */
  runPhysicsStep(params) {
    if (params.isPaused) return

    this.physicsFrame++

    // 物理更新 & 碰撞交易
    const { alive, trades } = Physics.update(
      this.agents,
      this.width,
      this.height,
      params,
      this.physicsFrame,
    )

    // 周期性征税
    if (
      params.taxRate > 0 &&
      params.taxInterval > 0 &&
      this.physicsFrame % params.taxInterval === 0
    ) {
      const taxResult = Economics.collectTax(this.agents, params)
      if (taxResult.pool > 0) {
        this.registerEvent({
          type: 'tax',
          severity: 'neutral',
          text: `征税触发：从 ${taxResult.taxedCount} 人抽取 $${taxResult.pool.toFixed(0)}，向 ${taxResult.aliveCount} 人返还`,
        })
      }
    }

    // 斩杀线检查
    const executed = Economics.checkExecution(
      this.agents,
      params.killLine,
      this.physicsFrame,
    )
    if (executed.length > 0) {
      this.registerEvent({
        type: 'execution',
        severity: 'danger',
        text: `斩杀线触发：${executed.length} 个体被系统抹除，存活人数降至 ${this.getAliveCount()}`,
      })
    }

    if (trades.length >= Math.max(12, Math.floor(alive.length * 0.18))) {
      this.registerEvent({
        type: 'surge',
        severity: 'highlight',
        text: `交易潮汐：本物理刻发生 ${trades.length} 次有效碰撞交易`,
      })
    }
  }

  tick(params) {
    this.runPhysicsStep(params)
  }

  recordRenderFrame() {
    this.renderFrame += 1
  }

  captureHistorySample() {
    for (let i = 0; i < this.agents.length; i++) {
      if (this.agents[i].isAlive) {
        this.agents[i].recordHistory(this.physicsFrame)
      }
    }
  }

  /** 返回当前存活 Agent 列表（轻量操作，每帧可调） */
  getAliveAgents() {
    const alive = []
    for (let i = 0; i < this.agents.length; i++) {
      if (this.agents[i].isAlive) alive.push(this.agents[i])
    }
    return alive
  }

  getSmashThreshold() {
    const alive = this.getAliveAgents()
    if (alive.length === 0) return Infinity

    const wealths = new Array(alive.length)
    let total = 0
    for (let i = 0; i < alive.length; i++) {
      wealths[i] = alive[i].wealth
      total += alive[i].wealth
    }

    wealths.sort((a, b) => a - b)
    const average = total / alive.length
    const p90Index = Math.min(wealths.length - 1, Math.floor(wealths.length * 0.9))
    const p90 = wealths[p90Index]
    return Math.max(average * 1.75, p90)
  }

  getAgentById(agentId) {
    for (let i = 0; i < this.agents.length; i++) {
      if (this.agents[i].id === agentId) return this.agents[i]
    }
    return null
  }

  canSmashAgent(agentId) {
    const agent = this.getAgentById(agentId)
    if (!agent || !agent.isAlive) return false

    const cooldownPassed = this.physicsFrame - agent.lastSmashFrame >= 90
    return cooldownPassed && agent.wealth >= this.getSmashThreshold()
  }

  robinHoodSmash(agentId, params) {
    const target = this.getAgentById(agentId)
    if (!target || !target.isAlive) {
      return { success: false, reason: 'missing' }
    }

    if (!this.canSmashAgent(agentId)) {
      return { success: false, reason: 'not-eligible' }
    }

    const extractedWealth = target.wealth * 0.5
    if (extractedWealth <= 0) {
      return { success: false, reason: 'empty' }
    }

    target.lastSmashFrame = this.physicsFrame
    target.cooldown = Math.max(target.cooldown, 24)
    target.adjustWealth(-extractedWealth)

    const alive = this.getAliveAgents()
    const spawnSlots = this.maxAgents - alive.length

    if (spawnSlots < 3) {
      const beneficiaries = alive.filter((agent) => agent.id !== target.id)
      if (beneficiaries.length > 0) {
        const share = extractedWealth / beneficiaries.length
        for (let i = 0; i < beneficiaries.length; i++) {
          beneficiaries[i].adjustWealth(share)
        }
      }

      this.registerEvent({
        type: 'smash',
        severity: 'highlight',
        text: `罗宾汉重击命中 #${target.id}，$${extractedWealth.toFixed(0)} 被全民瓜分`,
      })

      return {
        success: true,
        mode: 'redistribute',
        targetId: target.id,
        x: target.x,
        y: target.y,
        radius: target.radius,
        extractedWealth,
        spawnCount: 0,
      }
    }

    const roughCount = Math.round(extractedWealth / Math.max(params.initialWealth * 0.18, 16))
    const spawnCount = clamp(roughCount, 3, Math.min(6, spawnSlots))
    const fragmentWealth = extractedWealth / spawnCount
    const fragments = []

    for (let i = 0; i < spawnCount; i++) {
      const angle = (Math.PI * 2 * i) / spawnCount + Math.random() * 0.28
      const speed = 1.6 + Math.random() * 1.8
      const distance = target.radius + 7 + Math.random() * 6
      const fragmentX = clamp(
        target.x + Math.cos(angle) * distance,
        0,
        this.width,
      )
      const fragmentY = clamp(
        target.y + Math.sin(angle) * distance,
        0,
        this.height,
      )
      const fragment = new Agent(fragmentX, fragmentY, fragmentWealth, {
        vx: target.vx * 0.35 + Math.cos(angle) * speed,
        vy: target.vy * 0.35 + Math.sin(angle) * speed,
        cooldown: 22,
        birthFrame: this.physicsFrame,
        isFragment: true,
      })
      this.agents.push(fragment)
      fragments.push(fragment)
    }

    this.registerEvent({
      type: 'smash',
      severity: 'highlight',
      text: `罗宾汉重击命中 #${target.id}，炸出 ${spawnCount} 个碎片球并释放 $${extractedWealth.toFixed(0)}`,
    })

    return {
      success: true,
      mode: 'fragment',
      targetId: target.id,
      x: target.x,
      y: target.y,
      radius: target.radius,
      extractedWealth,
      spawnCount,
      fragments,
    }
  }

  getAgentSnapshot(agentId) {
    const agent = this.getAgentById(agentId)
    if (!agent) return null

    const alive = this.getAliveAgents().sort((a, b) => b.wealth - a.wealth)
    const totalWealth = alive.reduce((sum, item) => sum + item.wealth, 0)
    const rank = alive.findIndex((item) => item.id === agent.id) + 1
    const percentile =
      rank > 0 && alive.length > 0 ? 1 - (rank - 1) / alive.length : null

    return {
      id: agent.id,
      wealth: agent.wealth,
      radius: agent.radius,
      tradeCount: agent.tradeCount,
      birthFrame: agent.birthFrame,
      age: this.physicsFrame - agent.birthFrame,
      lastTradeFrame: agent.lastTradeFrame,
      lastSmashFrame: agent.lastSmashFrame,
      isAlive: agent.isAlive,
      isFragment: agent.isFragment,
      rank,
      percentile,
      shareOfTotal: totalWealth > 0 ? agent.wealth / totalWealth : 0,
      smashable: this.canSmashAgent(agent.id),
      wealthHistory: agent.wealthHistory.slice(),
    }
  }

  /** 返回完整统计快照（较重，应节流调用） */
  getSnapshot() {
    const alive = this.getAliveAgents()
    const n = alive.length

    if (n === 0) {
      return {
        aliveCount: 0,
        totalWealth: 0,
        avgWealth: 0,
        medianWealth: 0,
        topTenShare: 0,
        debtCount: 0,
        physicsFrame: this.physicsFrame,
        renderFrame: this.renderFrame,
        wealths: [],
        minWealth: 0,
        maxWealth: 0,
        richestWealth: 0,
        smashThreshold: Infinity,
      }
    }

    const wealths = new Array(n)
    let totalWealth = 0
    let debtCount = 0
    for (let i = 0; i < n; i++) {
      wealths[i] = alive[i].wealth
      totalWealth += alive[i].wealth
      if (alive[i].wealth < 0) debtCount++
    }

    wealths.sort((a, b) => a - b)

    const avgWealth = totalWealth / n
    const medianWealth =
      n % 2 === 0
        ? (wealths[n / 2 - 1] + wealths[n / 2]) / 2
        : wealths[Math.floor(n / 2)]

    // Top 10% 财富占比
    const top10Start = Math.floor(n * 0.9)
    let top10Wealth = 0
    for (let i = top10Start; i < n; i++) {
      top10Wealth += wealths[i]
    }
    const topTenShare = totalWealth > 0 ? top10Wealth / totalWealth : 0
    const smashThreshold = Math.max(
      avgWealth * 1.75,
      wealths[Math.min(n - 1, Math.floor(n * 0.9))],
    )

    return {
      aliveCount: n,
      totalWealth,
      avgWealth,
      medianWealth,
      topTenShare,
      debtCount,
      physicsFrame: this.physicsFrame,
      renderFrame: this.renderFrame,
      wealths,
      minWealth: wealths[0],
      maxWealth: wealths[n - 1],
      richestWealth: wealths[n - 1],
      smashThreshold,
    }
  }

  /** 重置模拟 */
  reset(params) {
    this.init(params)
  }
}
