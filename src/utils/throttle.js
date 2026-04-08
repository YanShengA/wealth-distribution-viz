/**
 * 轻量节流：在 wait 毫秒内最多执行一次 fn。
 */
export function throttle(fn, wait) {
  let lastTime = 0
  return function (...args) {
    const now = performance.now()
    if (now - lastTime >= wait) {
      lastTime = now
      return fn.apply(this, args)
    }
  }
}
