let nextId = 0

const HISTORY_LIMIT = 180
const MIN_RADIUS = 3.2
const MAX_RADIUS = 34
const BASE_RADIUS = 6.2
const DEFAULT_INITIAL_WEALTH = 100

let configuredInitialWealth = DEFAULT_INITIAL_WEALTH

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function getAreaMultiplier(wealth, initialWealth) {
  const normalizedWealth = Math.max(0, wealth) / initialWealth

  if (normalizedWealth <= 1) {
    return 0.35 + 0.65 * Math.pow(normalizedWealth, 0.85)
  }

  if (normalizedWealth <= 5) {
    return normalizedWealth
  }

  return 5 + Math.log2(normalizedWealth - 4) * 4.2
}

export class Agent {
  constructor(x, y, wealth, options = {}) {
    this.id = nextId++
    this.x = x
    this.y = y
    this.vx = options.vx ?? (Math.random() - 0.5) * 3
    this.vy = options.vy ?? (Math.random() - 0.5) * 3
    this.wealth = wealth
    this.radius = MIN_RADIUS
    this.cooldown = options.cooldown ?? 0
    this.isAlive = options.isAlive ?? true
    this.tradeCount = options.tradeCount ?? 0
    this.birthFrame = options.birthFrame ?? 0
    this.lastTradeFrame = options.lastTradeFrame ?? 0
    this.lastSmashFrame = options.lastSmashFrame ?? -Infinity
    this.isFragment = Boolean(options.isFragment)
    this.wealthHistory = [{ frame: this.birthFrame, wealth }]

    this.updateDerivedState()
  }

  updateDerivedState() {
    const initialWealth = Math.max(10, configuredInitialWealth)
    const areaMultiplier = getAreaMultiplier(this.wealth, initialWealth)
    const debtPenalty = this.wealth < 0 ? 0.92 : 1
    this.radius = clamp(
      BASE_RADIUS * Math.sqrt(areaMultiplier) * debtPenalty,
      MIN_RADIUS,
      MAX_RADIUS,
    )
  }

  setWealth(nextWealth) {
    this.wealth = nextWealth
    this.updateDerivedState()
  }

  adjustWealth(delta) {
    this.setWealth(this.wealth + delta)
  }

  recordTrade(physicsFrame) {
    this.tradeCount += 1
    this.lastTradeFrame = physicsFrame
  }

  recordHistory(physicsFrame) {
    const lastPoint = this.wealthHistory[this.wealthHistory.length - 1]
    if (lastPoint && lastPoint.frame === physicsFrame) {
      lastPoint.wealth = this.wealth
      return
    }

    this.wealthHistory.push({ frame: physicsFrame, wealth: this.wealth })
    if (this.wealthHistory.length > HISTORY_LIMIT) {
      this.wealthHistory.shift()
    }
  }

  static configureSizing(initialWealth = DEFAULT_INITIAL_WEALTH) {
    configuredInitialWealth = Math.max(10, initialWealth)
  }

  static resetIdCounter() {
    nextId = 0
  }
}
