<script setup>
import { computed } from 'vue'

const props = defineProps({
  series: { type: Array, default: () => [] },
})

function buildSparklinePath(values, width = 192, height = 54) {
  if (!values.length) return ''

  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1

  return values
    .map((value, index) => {
      const x = (index / Math.max(1, values.length - 1)) * width
      const y = height - ((value - min) / range) * height
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')
}

const cards = computed(() => {
  const latest = props.series[props.series.length - 1] || {
    topTenShare: 0,
    aliveCount: 0,
    inequalityGap: 0,
    debtCount: 0,
  }

  return [
    {
      key: 'topTenShare',
      label: 'Top 10% 占比',
      color: '#fbbf24',
      value: `${(latest.topTenShare * 100).toFixed(1)}%`,
      path: buildSparklinePath(props.series.map((item) => item.topTenShare)),
    },
    {
      key: 'aliveCount',
      label: '活跃人口',
      color: '#4ade80',
      value: `${latest.aliveCount}`,
      path: buildSparklinePath(props.series.map((item) => item.aliveCount)),
    },
    {
      key: 'inequalityGap',
      label: '均值-中位差',
      color: '#60a5fa',
      value: `$${latest.inequalityGap.toFixed(1)}`,
      path: buildSparklinePath(props.series.map((item) => item.inequalityGap)),
    },
    {
      key: 'debtCount',
      label: '负债人数',
      color: '#f87171',
      value: `${latest.debtCount}`,
      path: buildSparklinePath(props.series.map((item) => item.debtCount)),
    },
  ]
})
</script>

<template>
  <div class="trend-panel">
    <div class="panel-head">
      <div class="panel-title">制度温度计</div>
      <div class="panel-subtitle">宏观指标四联屏</div>
    </div>
    <div class="trend-grid">
      <article v-for="card in cards" :key="card.key" class="trend-card">
        <div class="trend-head">
          <span class="trend-label">{{ card.label }}</span>
          <span class="trend-value" :style="{ color: card.color }">{{ card.value }}</span>
        </div>
        <svg viewBox="0 0 192 54" class="sparkline">
          <path
            v-if="card.path"
            :d="card.path"
            fill="none"
            :stroke="card.color"
            stroke-width="2.5"
            stroke-linecap="round"
          />
        </svg>
      </article>
    </div>
  </div>
</template>

<style scoped>
.trend-panel {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.panel-title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #555570;
  font-weight: 600;
}

.panel-subtitle {
  font-size: 11px;
  color: #8888a0;
}

.trend-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.trend-card {
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
  padding: 12px;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.03);
}

.trend-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.trend-label {
  font-size: 12px;
  color: #8888a0;
}

.trend-value {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
}

.sparkline {
  width: 100%;
  height: 56px;
  display: block;
  border-radius: 8px;
  background:
    linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px),
    rgba(255, 255, 255, 0.012);
  background-size: 100% 18px, 24px 100%, auto;
}

@media (max-width: 720px) {
  .trend-grid {
    grid-template-columns: 1fr;
  }
}
</style>