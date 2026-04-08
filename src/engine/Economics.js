export class Economics {
  /**
   * 随机选定一方为支付方，转移 tradeAmount 给另一方。
   * 若 allowDebt === false 且支付方 wealth <= 0，交易失败。
   */
  static trade(a, b, params, physicsFrame) {
    const [payer, receiver] = Math.random() < 0.5 ? [a, b] : [b, a]

    if (!params.allowDebt && payer.wealth <= 0) {
      return null
    }

    payer.adjustWealth(-params.tradeAmount)
    receiver.adjustWealth(params.tradeAmount)
    payer.recordTrade(physicsFrame)
    receiver.recordTrade(physicsFrame)

    return {
      amount: params.tradeAmount,
      payerId: payer.id,
      receiverId: receiver.id,
    }
  }

  /**
   * 征税：对所有存活且 wealth > 0 的 Agent 按 taxRate 扣税，
   * 汇入奖池后均分返还给全部存活者。
   */
  static collectTax(agents, params) {
    const alive = []
    for (let i = 0; i < agents.length; i++) {
      if (agents[i].isAlive) alive.push(agents[i])
    }
    if (params.taxRate <= 0 || alive.length === 0) return 0

    let pool = 0
    let taxedCount = 0
    for (let i = 0; i < alive.length; i++) {
      if (alive[i].wealth > 0) {
        const tax = alive[i].wealth * params.taxRate
        alive[i].adjustWealth(-tax)
        pool += tax
        taxedCount++
      }
    }

    const share = pool / alive.length
    for (let i = 0; i < alive.length; i++) {
      alive[i].adjustWealth(share)
    }

    return {
      aliveCount: alive.length,
      pool,
      share,
      taxedCount,
    }
  }

  /**
   * 抹除规则：wealth < killLine 的个体标记死亡。
   */
  static checkExecution(agents, killLine, physicsFrame) {
    const executedAgents = []
    for (let i = 0; i < agents.length; i++) {
      if (agents[i].isAlive && agents[i].wealth < killLine) {
        agents[i].isAlive = false
        executedAgents.push({
          agentId: agents[i].id,
          wealth: agents[i].wealth,
          frame: physicsFrame,
        })
      }
    }
    return executedAgents
  }
}
