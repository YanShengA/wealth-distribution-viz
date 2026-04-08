<script setup>
import { computed } from 'vue'

const props = defineProps({
	lockedAgent: { type: Object, default: null },
	hoveredAgent: { type: Object, default: null },
	interactionMode: { type: String, default: 'track' },
})

const displayAgent = computed(() => props.lockedAgent || props.hoveredAgent)
const inspectorState = computed(() => {
	if (props.lockedAgent) return '锁定追踪'
	if (props.hoveredAgent) return '悬停预览'
	return '尚未聚焦'
})

function buildPath(points, width = 252, height = 86) {
	if (!points || points.length === 0) return ''

	const values = points.map((point) => point.wealth)
	const min = Math.min(...values)
	const max = Math.max(...values)
	const range = max - min || 1

	return points
		.map((point, index) => {
			const x = (index / Math.max(1, points.length - 1)) * width
			const y = height - ((point.wealth - min) / range) * height
			return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
		})
		.join(' ')
}

const sparkline = computed(() => buildPath(displayAgent.value?.wealthHistory || []))
const wealthDelta = computed(() => {
	const history = displayAgent.value?.wealthHistory || []
	if (history.length < 2) return '$0.0'

	const delta = history[history.length - 1].wealth - history[0].wealth
	return `${delta > 0 ? '+' : ''}$${delta.toFixed(1)}`
})
</script>

<template>
	<div class="agent-inspector">
		<div class="panel-head">
			<span class="panel-title">目标观察舱</span>
			<span class="state-pill">{{ inspectorState }}</span>
		</div>

		<template v-if="displayAgent">
			<div class="agent-header">
				<div>
					<div class="agent-id">Agent #{{ displayAgent.id }}</div>
					<div class="agent-status">
						{{ displayAgent.isAlive ? '仍在场内交易' : '已经出局' }}
					</div>
				</div>
				<div class="agent-wealth">${{ displayAgent.wealth.toFixed(1) }}</div>
			</div>

			<div class="agent-meta">
				<span>排名 #{{ displayAgent.rank || '—' }}</span>
				<span>交易 {{ displayAgent.tradeCount }} 次</span>
				<span>年龄 {{ displayAgent.age }} 帧</span>
				<span>财富份额 {{ (displayAgent.shareOfTotal * 100).toFixed(1) }}%</span>
			</div>

			<div class="sparkline-shell">
				<svg viewBox="0 0 252 86" class="wealth-chart">
					<path
						v-if="sparkline"
						:d="sparkline"
						fill="none"
						stroke="#c084fc"
						stroke-width="2.5"
						stroke-linecap="round"
					/>
				</svg>
				<div class="sparkline-footer">
					<span>个人资产折线</span>
					<span :class="{ positive: wealthDelta.startsWith('+'), negative: wealthDelta.startsWith('-') }">
						{{ wealthDelta }}
					</span>
				</div>
			</div>

			<div class="stat-grid">
				<div class="stat-card">
					<span>当前半径</span>
					<strong>{{ displayAgent.radius.toFixed(1) }} px</strong>
				</div>
				<div class="stat-card">
					<span>财富分位</span>
					<strong>{{ displayAgent.percentile ? (displayAgent.percentile * 100).toFixed(1) : '—' }}%</strong>
				</div>
				<div class="stat-card">
					<span>重击资格</span>
					<strong>{{ displayAgent.smashable ? '已达阈值' : '尚未达阈值' }}</strong>
				</div>
				<div class="stat-card">
					<span>来源</span>
					<strong>{{ displayAgent.isFragment ? '碎裂子球' : '原始居民' }}</strong>
				</div>
			</div>
		</template>

		<div v-else class="empty-state">
			<p>把视线留在粒子池附近即可：悬停会即时预览，点击会把个体锁在这里持续观察。</p>
			<p>切到“罗宾汉重击”模式后，点中富豪球还会在这里继续显示其坍塌后的命运。</p>
			<p v-if="interactionMode === 'smash'">当前是重击模式，若想持续跟踪个体，可随时切回锁定追踪。</p>
		</div>
	</div>
</template>

<style scoped>
.agent-inspector {
	display: flex;
	flex-direction: column;
	gap: 14px;
}

.panel-head {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding-bottom: 8px;
	border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.panel-title {
	font-size: 11px;
	text-transform: uppercase;
	letter-spacing: 1.5px;
	color: #555570;
	font-weight: 600;
}

.state-pill {
	border-radius: 999px;
	padding: 5px 10px;
	background: linear-gradient(180deg, rgba(96, 165, 250, 0.15), rgba(255, 255, 255, 0.04));
	color: #c8c0d8;
	font-size: 11px;
	font-family: ui-monospace, Consolas, monospace;
}

.agent-header {
	display: flex;
	justify-content: space-between;
	align-items: flex-start;
	gap: 16px;
	padding: 12px;
	border: 1px solid rgba(255, 255, 255, 0.06);
	border-radius: 14px;
	background:
		linear-gradient(180deg, rgba(255, 255, 255, 0.035), rgba(255, 255, 255, 0.015)),
		rgba(255, 255, 255, 0.02);
}

.agent-id {
	font-size: 18px;
	color: #f3edf8;
	font-family: ui-monospace, Consolas, monospace;
}

.agent-status {
	font-size: 12px;
	color: #8b8ba1;
}

.agent-wealth {
	font-size: 20px;
	color: #fbbf24;
	font-family: ui-monospace, Consolas, monospace;
}

.agent-meta {
	display: flex;
	flex-wrap: wrap;
	gap: 8px 12px;
	font-size: 12px;
	color: #8b8ba1;
	padding: 2px 4px 0;
}

.sparkline-shell {
	border: 1px solid rgba(255, 255, 255, 0.06);
	border-radius: 12px;
	padding: 12px;
	background:
		linear-gradient(180deg, rgba(12, 16, 26, 0.92), rgba(10, 12, 18, 0.96)),
		rgba(255, 255, 255, 0.02);
	position: relative;
	overflow: hidden;
}

.sparkline-shell::before {
	content: '';
	position: absolute;
	inset: 0;
	background:
		linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px),
		linear-gradient(90deg, rgba(255, 255, 255, 0.03) 1px, transparent 1px);
	background-size: 100% 24px, 32px 100%;
	pointer-events: none;
	opacity: 0.35;
}

.wealth-chart {
	width: 100%;
	height: 90px;
	display: block;
	position: relative;
	z-index: 1;
}

.sparkline-footer {
	display: flex;
	justify-content: space-between;
	font-size: 12px;
	color: #8888a0;
	position: relative;
	z-index: 1;
}

.positive {
	color: #4ade80;
}

.negative {
	color: #f87171;
}

.stat-grid {
	display: grid;
	grid-template-columns: repeat(2, minmax(0, 1fr));
	gap: 10px;
}

.stat-card {
	border: 1px solid rgba(255, 255, 255, 0.06);
	border-radius: 12px;
	padding: 10px 12px;
	background:
		linear-gradient(180deg, rgba(255, 255, 255, 0.035), rgba(255, 255, 255, 0.015)),
		rgba(255, 255, 255, 0.02);
	display: flex;
	flex-direction: column;
	gap: 4px;
	font-size: 12px;
	color: #8b8ba1;
}

.stat-card strong {
	color: #f3edf8;
	font-family: ui-monospace, Consolas, monospace;
	font-weight: 500;
}

.empty-state {
	display: flex;
	flex-direction: column;
	gap: 8px;
	padding: 12px;
	border: 1px dashed rgba(255, 255, 255, 0.1);
	border-radius: 12px;
	background: rgba(255, 255, 255, 0.015);
	font-size: 13px;
	color: #8b8ba1;
	line-height: 1.55;
}

@media (max-width: 720px) {
	.stat-grid {
		grid-template-columns: 1fr;
	}
}
</style>
