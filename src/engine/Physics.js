import { Economics } from './Economics.js'

export class Physics {
  /**
   * 每帧调用：更新位置、边界反弹、碰撞检测 + 触发交易。
   * 返回当前存活 Agent 数组（供外部渲染使用）。
   */
  static update(agents, width, height, params, physicsFrame) {
    // 收集存活粒子
    const alive = []
    for (let i = 0; i < agents.length; i++) {
      if (agents[i].isAlive) alive.push(agents[i])
    }

    const trades = []

    // ---- 位置更新 & 冷却递减 & 边界反弹 ----
    for (let i = 0; i < alive.length; i++) {
      const a = alive[i]
      const r = a.radius

      if (a.cooldown > 0) a.cooldown--

      a.x += a.vx
      a.y += a.vy

      if (a.x < r) {
        a.x = r
        a.vx = Math.abs(a.vx)
      } else if (a.x > width - r) {
        a.x = width - r
        a.vx = -Math.abs(a.vx)
      }

      if (a.y < r) {
        a.y = r
        a.vy = Math.abs(a.vy)
      } else if (a.y > height - r) {
        a.y = height - r
        a.vy = -Math.abs(a.vy)
      }
    }

    // ---- 碰撞检测 O(n²) ----
    for (let i = 0; i < alive.length; i++) {
      for (let j = i + 1; j < alive.length; j++) {
        const a = alive[i]
        const b = alive[j]
        let dx = a.x - b.x
        let dy = a.y - b.y
        let distSq = dx * dx + dy * dy
        const minDist = a.radius + b.radius

        if (distSq === 0) {
          dx = (Math.random() - 0.5) * 0.01
          dy = (Math.random() - 0.5) * 0.01
          distSq = dx * dx + dy * dy
        }

        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq)
          const nx = dx / dist
          const ny = dy / dist

          // 等质量弹性碰撞，仅修正法向速度分量
          const rvx = b.vx - a.vx
          const rvy = b.vy - a.vy
          const speedAlongNormal = rvx * nx + rvy * ny

          if (speedAlongNormal < 0) {
            const impulse = -speedAlongNormal
            a.vx -= impulse * nx
            a.vy -= impulse * ny
            b.vx += impulse * nx
            b.vy += impulse * ny
          }

          // 分离重叠
          const overlap = minDist - dist
          if (overlap > 0) {
            const sep = overlap / 2 + 0.5
            a.x += sep * nx
            a.y += sep * ny
            b.x -= sep * nx
            b.y -= sep * ny
          }

          // 交易（双方 cooldown === 0 时）
          if (a.cooldown === 0 && b.cooldown === 0) {
            const trade = Economics.trade(a, b, params, physicsFrame)
            if (trade) {
              a.cooldown = 15
              b.cooldown = 15
              trades.push(trade)
            }
          }
        }
      }
    }

    return { alive, trades }
  }
}
