<script setup>
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { Simulation } from './engine/Simulation.js'
import { throttle } from './utils/throttle.js'
import { presets } from './config/presets.js'
import About from './components/About.vue'
import ControlPanel from './components/ControlPanel.vue'
import ParticlePool from './components/ParticlePool.vue'
import Histogram from './components/Histogram.vue'
import TrendPanel from './components/TrendPanel.vue'
import EventFeed from './components/EventFeed.vue'
import AgentInspector from './components/AgentInspector.vue'

const params = reactive({
  population: 150,
  initialWealth: 100,
  tradeAmount: 1,
  taxRate: 0,
  taxInterval: 600,
  allowDebt: false,
  killLine: 0,
  simulationSpeed: 8,
  isPaused: false,
})

const stats = reactive({
  aliveCount: 0,
  totalWealth: 0,
  avgWealth: 0,
  medianWealth: 0,
  topTenShare: 0,
  debtCount: 0,
  physicsFrame: 0,
  renderFrame: 0,
  richestWealth: 0,
  smashThreshold: 0,
})

const histogramData = ref([])
const trendSeries = ref([])
const recentEvents = ref([])
const hoveredAgentId = ref(null)
const lockedAgentId = ref(null)
const hoveredAgent = ref(null)
const lockedAgent = ref(null)
const interactionMode = ref('track')
const transientEffects = ref([])

const simulation = new Simulation()
const particlePoolRef = ref(null)
const simulationScreenRef = ref(null)
const showAbout = ref(true)
const hasStarted = ref(false)
const resumeAfterAbout = ref(false)

let rafId = null
let resizeTimer = null
let effectId = 0

const focusedAgent = computed(() => lockedAgent.value || hoveredAgent.value)

const summaryCards = computed(() => [
  {
    label: '活跃人口',
    value: `${stats.aliveCount}`,
    accent: 'lime',
  },
  {
    label: 'Top 10% 占比',
    value: `${(stats.topTenShare * 100).toFixed(1)}%`,
    accent: 'gold',
  },
  {
    label: '巨无霸阈值',
    value: `$${stats.smashThreshold.toFixed(0)}`,
    accent: 'orange',
  },
  {
    label: '制度速度',
    value: `${params.simulationSpeed}x`,
    accent: 'blue',
  },
])

const ruleCards = computed(() => [
  {
    title: '巨无霸富豪',
    body: '体量按财富面积分段放大，进入高财富区后会更明显地成长为支配碰撞网络的巨无霸。',
  },
  {
    title: '绝对财富着色',
    body: '颜色只由粒子自己的财富决定：负债为红，低财富正值为绿，富豪逐步过渡到高饱和橙色。',
  },
  {
    title: '高速但可读',
    body: `当前屏幕每次刷新前会静默推进 ${params.simulationSpeed} 次物理演化，但显示层会做平滑追踪和尾迹辅助。`,
  },
])

function syncTrackedAgents() {
  hoveredAgent.value =
    hoveredAgentId.value !== null
      ? simulation.getAgentSnapshot(hoveredAgentId.value)
      : null

  if (hoveredAgentId.value !== null && !hoveredAgent.value) {
    hoveredAgentId.value = null
  }

  lockedAgent.value =
    lockedAgentId.value !== null
      ? simulation.getAgentSnapshot(lockedAgentId.value)
      : null

  if (lockedAgentId.value !== null && !lockedAgent.value) {
    lockedAgentId.value = null
  }
}

function pushTrendPoint(snapshot) {
  const point = {
    frame: snapshot.physicsFrame,
    topTenShare: snapshot.topTenShare,
    aliveCount: snapshot.aliveCount,
    inequalityGap: snapshot.avgWealth - snapshot.medianWealth,
    debtCount: snapshot.debtCount,
  }

  const lastPoint = trendSeries.value[trendSeries.value.length - 1]
  if (lastPoint && lastPoint.frame === point.frame) {
    trendSeries.value[trendSeries.value.length - 1] = point
  } else {
    trendSeries.value.push(point)
    if (trendSeries.value.length > 140) {
      trendSeries.value.shift()
    }
  }
}

function applySnapshot() {
  simulation.captureHistorySample()
  const snapshot = simulation.getSnapshot()

  histogramData.value = snapshot.wealths
  stats.aliveCount = snapshot.aliveCount
  stats.totalWealth = snapshot.totalWealth
  stats.avgWealth = snapshot.avgWealth
  stats.medianWealth = snapshot.medianWealth
  stats.topTenShare = snapshot.topTenShare
  stats.debtCount = snapshot.debtCount
  stats.physicsFrame = snapshot.physicsFrame
  stats.renderFrame = snapshot.renderFrame
  stats.richestWealth = snapshot.richestWealth
  stats.smashThreshold = snapshot.smashThreshold

  pushTrendPoint(snapshot)
  recentEvents.value = simulation.getRecentEvents(14)
  syncTrackedAgents()
}

const updateSnapshot = throttle(applySnapshot, 240)

function enqueueEffect({ x, y, radius, text, color = '#fb923c', duration = 920 }) {
  transientEffects.value.push({
    id: `fx-${++effectId}`,
    x,
    y,
    radius,
    text,
    color,
    duration,
    createdAt: performance.now(),
  })

  if (transientEffects.value.length > 10) {
    transientEffects.value.shift()
  }
}

function trimEffects(now) {
  transientEffects.value = transientEffects.value.filter(
    (effect) => now - effect.createdAt < effect.duration,
  )
}

function tick(now) {
  if (!params.isPaused) {
    for (let step = 0; step < params.simulationSpeed; step++) {
      simulation.runPhysicsStep(params)
    }
  }

  simulation.recordRenderFrame()
  trimEffects(now)

  if (particlePoolRef.value) {
    particlePoolRef.value.draw({
      agents: simulation.getAliveAgents(),
      hoveredAgentId: hoveredAgentId.value,
      lockedAgentId: lockedAgentId.value,
      interactionMode: interactionMode.value,
      effects: transientEffects.value,
      smashThreshold: stats.smashThreshold,
      now,
      physicsFrame: simulation.physicsFrame,
      initialWealth: params.initialWealth,
      killLine: params.killLine,
      simulationSpeed: params.simulationSpeed,
    })
  }

  updateSnapshot()
  rafId = requestAnimationFrame(tick)
}

function syncCanvasSize() {
  const pool = particlePoolRef.value
  if (!pool) return

  pool.resize()
  const size = pool.getSize()
  simulation.setSize(size.width, size.height)

  if (!hasStarted.value) {
    pool.draw({
      agents: [],
      hoveredAgentId: null,
      lockedAgentId: null,
      interactionMode: interactionMode.value,
      effects: [],
      smashThreshold: stats.smashThreshold,
      now: performance.now(),
      physicsFrame: simulation.physicsFrame,
      initialWealth: params.initialWealth,
      killLine: params.killLine,
      simulationSpeed: params.simulationSpeed,
    })
  }
}

function ensureAnimationLoop() {
  if (!rafId) {
    rafId = requestAnimationFrame(tick)
  }
}

function scrollToSimulation() {
  simulationScreenRef.value?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  })
}

function openAbout() {
  if (hasStarted.value && !params.isPaused) {
    resumeAfterAbout.value = true
    params.isPaused = true
  } else {
    resumeAfterAbout.value = false
  }

  showAbout.value = true
}

function dismissAbout() {
  showAbout.value = false

  if (hasStarted.value && resumeAfterAbout.value) {
    params.isPaused = false
  }

  resumeAfterAbout.value = false
}

function enterDemo() {
  showAbout.value = false

  nextTick(() => {
    syncCanvasSize()

    if (!hasStarted.value) {
      hasStarted.value = true
      params.isPaused = false
      resetSimulation()
      ensureAnimationLoop()
    } else if (resumeAfterAbout.value) {
      params.isPaused = false
    }

    resumeAfterAbout.value = false
    scrollToSimulation()
  })
}

function resetSimulation() {
  syncCanvasSize()
  simulation.reset(params)
  hoveredAgentId.value = null
  lockedAgentId.value = null
  hoveredAgent.value = null
  lockedAgent.value = null
  transientEffects.value = []
  trendSeries.value = []
  recentEvents.value = []
  applySnapshot()
}

function applyPreset(key) {
  const preset = presets[key]
  if (!preset) return

  params.population = preset.population
  params.initialWealth = preset.initialWealth
  params.tradeAmount = preset.tradeAmount
  params.taxRate = preset.taxRate
  params.taxInterval = preset.taxInterval
  params.allowDebt = preset.allowDebt
  params.killLine = preset.killLine
  params.simulationSpeed = preset.simulationSpeed
  params.isPaused = false
  interactionMode.value = 'track'
  resetSimulation()
}

function onParamUpdate(key, value) {
  params[key] = value
}

function onInteractionModeChange(mode) {
  interactionMode.value = mode
}

function togglePause() {
  params.isPaused = !params.isPaused
}

function handleAgentHover(payload) {
  hoveredAgentId.value = payload?.agentId ?? null
  hoveredAgent.value =
    hoveredAgentId.value !== null
      ? simulation.getAgentSnapshot(hoveredAgentId.value)
      : null
}

function handleCanvasLeave() {
  hoveredAgentId.value = null
  hoveredAgent.value = null
}

function handleAgentClick(payload) {
  if (!payload) {
    if (interactionMode.value === 'track') {
      lockedAgentId.value = null
      lockedAgent.value = null
    }
    return
  }

  if (interactionMode.value === 'smash') {
    if (simulation.canSmashAgent(payload.agentId)) {
      const result = simulation.robinHoodSmash(payload.agentId, params)
      if (result.success) {
        enqueueEffect({
          x: result.x,
          y: result.y,
          radius: result.radius,
          text: `CRIT -$${result.extractedWealth.toFixed(0)}`,
        })
        applySnapshot()
      }
      return
    }

    lockedAgentId.value = payload.agentId
    lockedAgent.value = simulation.getAgentSnapshot(payload.agentId)
    enqueueEffect({
      x: payload.x,
      y: payload.y,
      radius: 12,
      text: '未达富豪线',
      color: '#fbbf24',
      duration: 760,
    })
    return
  }

  if (lockedAgentId.value === payload.agentId) {
    lockedAgentId.value = null
    lockedAgent.value = null
  } else {
    lockedAgentId.value = payload.agentId
    lockedAgent.value = simulation.getAgentSnapshot(payload.agentId)
  }
}

function handleResize() {
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(() => {
    syncCanvasSize()
  }, 180)
}

onMounted(() => {
  syncCanvasSize()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleResize)
  clearTimeout(resizeTimer)
  document.body.classList.remove('about-open')
})

watch(
  showAbout,
  (value) => {
    document.body.classList.toggle('about-open', value)
  },
  { immediate: true },
)
</script>

<template>
  <div class="app-root">
    <Teleport to="body">
      <About
        v-if="showAbout"
        :can-close="hasStarted"
        :has-started="hasStarted"
        @close="dismissAbout"
        @enter-demo="enterDemo"
      />
    </Teleport>

    <header class="header">
      <div class="header-bar">
        <div class="header-copy">
          <span class="header-eyebrow">课程作业 2 · 交互式可视化研究报告与演示系统</span>
          <h1>财富分配的隐形剪刀</h1>
        </div>
        <button type="button" class="about-trigger" @click="openAbout">
          📝 查看研究报告 (About)
        </button>
      </div>
    </header>

    <section class="summary-strip">
      <article
        v-for="card in summaryCards"
        :key="card.label"
        class="summary-card"
        :class="card.accent"
      >
        <span>{{ card.label }}</span>
        <strong>{{ card.value }}</strong>
      </article>
    </section>

    <div id="simulation-screen" ref="simulationScreenRef" class="workspace">
      <aside class="sidebar">
        <ControlPanel
          :params="params"
          :stats="stats"
          :presets="presets"
          :interaction-mode="interactionMode"
          :selected-agent="focusedAgent"
          @update:param="onParamUpdate"
          @reset="resetSimulation"
          @toggle-pause="togglePause"
          @apply-preset="applyPreset"
          @update:interactionMode="onInteractionModeChange"
        />
      </aside>

      <main class="stage-column">
        <section class="panel pool-panel">
          <div class="panel-head">
            <div>
              <span class="section-label">微观粒子碰撞池</span>
              <div class="meta-row">
                <span class="metric-chip blue">{{ params.simulationSpeed }}x 制度速度</span>
                <span class="metric-chip">{{ interactionMode === 'track' ? '锁定追踪' : '罗宾汉重击' }}</span>
                <span class="metric-chip orange">重击阈值 ${{ stats.smashThreshold.toFixed(0) }}</span>
              </div>
            </div>
            <span class="canvas-hint" v-if="params.isPaused">⏸ 已暂停</span>
          </div>

          <ParticlePool
            ref="particlePoolRef"
            @hover-agent="handleAgentHover"
            @leave-canvas="handleCanvasLeave"
            @click-agent="handleAgentClick"
          />

          <div class="stage-legend">
            <div class="legend-group">
              <span class="legend-item">
                <i class="legend-swatch debt"></i>
                负债 / 红
              </span>
              <span class="legend-item">
                <i class="legend-swatch modest"></i>
                低财富 / 绿
              </span>
              <span class="legend-item">
                <i class="legend-swatch elite"></i>
                富豪 / 橙
              </span>
            </div>
            <div class="stage-focus">
              <span class="stage-focus-label">当前焦点</span>
              <strong v-if="focusedAgent">
                #{{ focusedAgent.id }} · ${{ focusedAgent.wealth.toFixed(1) }}
              </strong>
              <strong v-else>悬停任意粒子即可在右侧观察舱中同步查看详情</strong>
            </div>
          </div>

          <div class="panel-foot">
            <span>悬停即看详情，点击可锁定；制度速度变快时，显示层仍保留平滑轨迹、尾迹与冲击反馈。</span>
            <span>物理帧 {{ stats.physicsFrame }} / 渲染帧 {{ stats.renderFrame }}</span>
          </div>
        </section>

        <div class="macro-grid">
          <section class="panel histogram-panel">
            <div class="section-label">宏观财富分布</div>
            <Histogram :wealths="histogramData" />
          </section>

          <section class="panel trend-panel-wrap">
            <TrendPanel :series="trendSeries" />
          </section>
        </div>
      </main>

      <aside class="detail-column">
        <section class="panel inspector-panel sticky-card">
          <AgentInspector
            :locked-agent="lockedAgent"
            :hovered-agent="hoveredAgent"
            :interaction-mode="interactionMode"
          />
        </section>

        <section class="panel event-panel">
          <EventFeed :events="recentEvents" />
        </section>

        <section class="panel notes-panel">
          <div class="section-label">阅读提示</div>
          <article v-for="card in ruleCards" :key="card.title" class="note-card">
            <h3>{{ card.title }}</h3>
            <p>{{ card.body }}</p>
          </article>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.app-root {
  max-width: 1500px;
  margin: 0 auto;
  padding: 22px 24px 32px;
  position: relative;
  isolation: isolate;
}

.app-root::before,
.app-root::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: -1;
}

.app-root::before {
  background:
    radial-gradient(circle at 18% 12%, rgba(96, 165, 250, 0.12), transparent 26%),
    radial-gradient(circle at 84% 8%, rgba(251, 146, 60, 0.12), transparent 22%),
    radial-gradient(circle at 52% 44%, rgba(192, 132, 252, 0.08), transparent 30%);
  filter: blur(12px);
}

.app-root::after {
  inset: 12px;
  border: 1px solid rgba(255, 255, 255, 0.03);
  border-radius: 28px;
}

.header {
  margin-bottom: 20px;
}

.header-bar {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 24px;
}

.header-copy {
  display: flex;
  flex-direction: column;
  gap: 8px;
  text-align: left;
}

.header-eyebrow {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.6px;
  color: #7f88a1;
  font-weight: 600;
}

.header h1 {
  margin: 0;
  font-size: 30px;
  font-weight: 600;
  color: #f2edf7;
  letter-spacing: -0.6px;
}

.about-trigger {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  border: 1px solid rgba(96, 165, 250, 0.18);
  background:
    linear-gradient(135deg, rgba(96, 165, 250, 0.16), rgba(96, 165, 250, 0.06)),
    rgba(255, 255, 255, 0.02);
  color: #eef5ff;
  padding: 11px 16px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background 0.18s ease;
}

.about-trigger:hover,
.about-trigger:focus-visible {
  transform: translateY(-1px);
  border-color: rgba(96, 165, 250, 0.34);
}

.summary-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}

.summary-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #8b8ba1;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 18px 34px rgba(0, 0, 0, 0.16);
}

.summary-card strong {
  color: #f2edf7;
  font-size: 22px;
  font-family: ui-monospace, Consolas, monospace;
  font-weight: 500;
}

.summary-card.gold strong {
  color: #fbbf24;
}

.summary-card.orange strong {
  color: #fb923c;
}

.summary-card.blue strong {
  color: #60a5fa;
}

.summary-card.lime strong {
  color: #4ade80;
}

.workspace {
  display: grid;
  grid-template-columns: 316px minmax(0, 1fr) 360px;
  gap: 20px;
  align-items: start;
}

.sidebar {
  position: sticky;
  top: 20px;
}

.stage-column,
.detail-column {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stage-column {
  gap: 18px;
}

.detail-column {
  position: sticky;
  top: 20px;
  max-height: calc(100vh - 28px);
  overflow-y: auto;
  padding-right: 8px;
  scrollbar-gutter: stable;
}

.sticky-card {
  position: sticky;
  top: 0;
  z-index: 2;
}

.panel {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
  padding: 14px;
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.03),
    0 16px 30px rgba(0, 0, 0, 0.16);
}

.pool-panel {
  background:
    linear-gradient(180deg, rgba(11, 15, 24, 0.94), rgba(7, 10, 15, 0.96)),
    rgba(255, 255, 255, 0.02);
  border-color: rgba(96, 165, 250, 0.14);
}

.inspector-panel {
  background:
    linear-gradient(180deg, rgba(17, 21, 32, 0.98), rgba(10, 12, 18, 0.98)),
    rgba(255, 255, 255, 0.02);
}

.event-panel {
  border-color: rgba(251, 191, 36, 0.12);
}

.notes-panel {
  background: rgba(255, 255, 255, 0.015);
}

.panel-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 10px;
}

.section-label {
  display: block;
  margin-bottom: 8px;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #5f5f78;
  font-weight: 600;
}

.meta-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.metric-chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 5px 10px;
  background: rgba(255, 255, 255, 0.05);
  color: #c8c0d8;
  font-size: 11px;
  font-family: ui-monospace, Consolas, monospace;
}

.metric-chip.blue {
  background: rgba(96, 165, 250, 0.14);
}

.metric-chip.orange {
  background: rgba(249, 115, 22, 0.14);
}

.canvas-hint {
  font-size: 12px;
  color: #fbbf24;
  font-family: ui-monospace, Consolas, monospace;
}

.panel-foot {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  display: flex;
  justify-content: space-between;
  gap: 18px;
  font-size: 12px;
  color: #7b7b94;
}

.stage-legend {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.05);
  background: rgba(255, 255, 255, 0.018);
}

.legend-group {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  color: #b9b4c9;
  letter-spacing: 0.2px;
}

.legend-swatch {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  box-shadow: 0 0 12px currentColor;
}

.legend-swatch.debt {
  color: #ef4444;
  background: #ef4444;
}

.legend-swatch.modest {
  color: #39d353;
  background: #39d353;
}

.legend-swatch.elite {
  color: #ff7a18;
  background: #ff7a18;
}

.stage-focus {
  min-width: 220px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  text-align: right;
}

.stage-focus-label {
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1.3px;
  color: #65657d;
}

.stage-focus strong {
  font-size: 12px;
  line-height: 1.5;
  color: #f0edf7;
  font-weight: 500;
}

.macro-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr);
  gap: 16px;
}

.note-card {
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.018);
  padding: 12px;
}

.note-card + .note-card {
  margin-top: 10px;
}

.note-card h3 {
  margin: 0 0 6px;
  font-size: 14px;
  color: #f2edf7;
}

.note-card p {
  margin: 0;
  color: #8b8ba1;
  font-size: 13px;
  line-height: 1.58;
}

@media (max-width: 1320px) {
  .workspace {
    grid-template-columns: 316px minmax(0, 1fr);
  }

  .detail-column {
    grid-column: 1 / -1;
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    position: static;
    max-height: none;
    overflow-y: visible;
    padding-right: 0;
  }

  .sticky-card {
    position: static;
  }
}

@media (max-width: 980px) {
  .summary-strip,
  .macro-grid,
  .detail-column,
  .workspace {
    grid-template-columns: 1fr;
  }

  .workspace {
    display: flex;
    flex-direction: column;
  }

  .header-bar {
    flex-direction: column;
    align-items: stretch;
  }

  .about-trigger {
    width: 100%;
  }

  .stage-legend,
  .panel-foot {
    flex-direction: column;
  }

  .stage-focus {
    min-width: 0;
    text-align: left;
  }

  .sidebar {
    position: static;
    width: 100%;
  }
}
</style>
