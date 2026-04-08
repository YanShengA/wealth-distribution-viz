<script setup>
import { onMounted, ref } from 'vue'
import { scaleLinear } from 'd3'

const emit = defineEmits(['hover-agent', 'leave-canvas', 'click-agent'])

const canvasRef = ref(null)

let ctx = null
let w = 0
let h = 0
let dpr = 1
let drawnAgents = []
let lastHoverId = null

const displayMap = new Map()

let renderState = {
	hoveredAgentId: null,
	lockedAgentId: null,
	interactionMode: 'track',
	effects: [],
	smashThreshold: Infinity,
	now: 0,
	physicsFrame: 0,
	initialWealth: 100,
	killLine: 0,
	simulationSpeed: 1,
}

onMounted(() => {
	resize()
})

function resize() {
	const el = canvasRef.value
	if (!el) return

	const rect = el.parentElement.getBoundingClientRect()
	dpr = window.devicePixelRatio || 1
	w = Math.max(320, Math.floor(rect.width))
	h = 480

	el.width = w * dpr
	el.height = h * dpr
	el.style.width = `${w}px`
	el.style.height = `${h}px`

	ctx = el.getContext('2d')
	ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function getPointerPosition(event) {
	const rect = canvasRef.value.getBoundingClientRect()
	return {
		x: ((event.clientX - rect.left) / rect.width) * w,
		y: ((event.clientY - rect.top) / rect.height) * h,
	}
}

function hitTest(x, y) {
	for (let i = drawnAgents.length - 1; i >= 0; i--) {
		const agent = drawnAgents[i]
		const radius = agent.radius + 4
		const dx = x - agent.x
		const dy = y - agent.y
		if (dx * dx + dy * dy <= radius * radius) {
			return agent
		}
	}

	return null
}

function handlePointerMove(event) {
	const { x, y } = getPointerPosition(event)
	const target = hitTest(x, y)
	const nextHoverId = target ? target.id : null

	if (canvasRef.value) {
		canvasRef.value.style.cursor = target ? 'pointer' : 'default'
	}

	if (nextHoverId !== lastHoverId) {
		lastHoverId = nextHoverId
		emit('hover-agent', target ? { agentId: target.id, x, y } : null)
	}
}

function handlePointerLeave() {
	lastHoverId = null
	if (canvasRef.value) {
		canvasRef.value.style.cursor = 'default'
	}
	emit('leave-canvas')
}

function handleClick(event) {
	const { x, y } = getPointerPosition(event)
	const target = hitTest(x, y)
	emit('click-agent', target ? { agentId: target.id, x, y } : null)
}

function getSmoothingFactor(simulationSpeed) {
	return Math.max(0.26, 0.74 - Math.log2(simulationSpeed + 1) * 0.11)
}

function buildColorScales(initialWealth, killLine) {
	const debtFloor = Math.min(killLine, -initialWealth * 0.75, -20)

	const negativeScale = scaleLinear()
		.domain([debtFloor, Math.min(-initialWealth * 0.2, -8), 0])
		.range(['#5b1220', '#c2410c', '#ff5a5f'])
		.clamp(true)

	const positiveScale = scaleLinear()
		.domain([
			0,
			initialWealth * 0.38,
			initialWealth,
			initialWealth * 3.4,
			initialWealth * 10,
		])
		.range(['#39d353', '#83e06b', '#c3df45', '#ffb628', '#ff7a18'])
		.clamp(true)

	return { negativeScale, positiveScale }
}

function getDisplayAgents(agents) {
	const smoothing = getSmoothingFactor(renderState.simulationSpeed)
	const maxTrailPoints = Math.min(16, 5 + Math.round(renderState.simulationSpeed * 0.55))
	const seen = new Set()
	const renderAgents = []

	for (let i = 0; i < agents.length; i++) {
		const agent = agents[i]
		seen.add(agent.id)

		let display = displayMap.get(agent.id)
		if (!display) {
			display = {
				x: agent.x,
				y: agent.y,
				radius: agent.radius,
				trail: [],
			}
			displayMap.set(agent.id, display)
		}

		display.x += (agent.x - display.x) * smoothing
		display.y += (agent.y - display.y) * smoothing
		display.radius += (agent.radius - display.radius) * Math.min(0.42, smoothing + 0.12)

		const lastTrailPoint = display.trail[display.trail.length - 1]
		if (
			!lastTrailPoint ||
			Math.abs(lastTrailPoint.x - display.x) + Math.abs(lastTrailPoint.y - display.y) > 0.9
		) {
			display.trail.push({ x: display.x, y: display.y })
			if (display.trail.length > maxTrailPoints) {
				display.trail.shift()
			}
		}

		renderAgents.push({
			...agent,
			x: display.x,
			y: display.y,
			radius: display.radius,
			trail: display.trail,
		})
	}

	for (const id of displayMap.keys()) {
		if (!seen.has(id)) {
			displayMap.delete(id)
		}
	}

	return renderAgents.sort((a, b) => a.radius - b.radius)
}

function drawHud(agent, color) {
	const boxWidth = 216
	const boxHeight = 92
	const x = w - boxWidth - 14
	const y = 14

	const background = ctx.createLinearGradient(x, y, x, y + boxHeight)
	background.addColorStop(0, 'rgba(10, 14, 22, 0.92)')
	background.addColorStop(1, 'rgba(6, 8, 13, 0.9)')
	ctx.fillStyle = background
	ctx.fillRect(x, y, boxWidth, boxHeight)
	ctx.fillStyle = 'rgba(96, 165, 250, 0.12)'
	ctx.fillRect(x, y, boxWidth, 18)
	ctx.strokeStyle = 'rgba(255,255,255,0.08)'
	ctx.strokeRect(x, y, boxWidth, boxHeight)

	ctx.fillStyle = '#9fb5d5'
	ctx.font = '600 10px ui-monospace, Consolas, monospace'
	ctx.textAlign = 'left'
	ctx.fillText('OBSERVE TARGET', x + 12, y + 12)

	ctx.fillStyle = color
	ctx.font = 'bold 13px ui-monospace, Consolas, monospace'
	ctx.fillText(`Agent #${agent.id}`, x + 12, y + 38)

	ctx.fillStyle = '#f3edf8'
	ctx.font = 'bold 20px ui-monospace, Consolas, monospace'
	ctx.fillText(`$${agent.wealth.toFixed(1)}`, x + 12, y + 62)

	ctx.fillStyle = '#8f8fa8'
	ctx.font = '11px ui-monospace, Consolas, monospace'
	const status = agent.wealth >= renderState.smashThreshold ? '巨无霸富豪' : '可追踪个体'
	const modeLabel = renderState.interactionMode === 'smash' ? 'ROBIN HOOD' : 'TRACK'
	ctx.fillText(`${status}  •  ${modeLabel}`, x + 12, y + 80)
}

function drawBackdrop() {
	const background = ctx.createLinearGradient(0, 0, 0, h)
	background.addColorStop(0, '#071019')
	background.addColorStop(0.52, '#090d14')
	background.addColorStop(1, '#05070b')
	ctx.fillStyle = background
	ctx.fillRect(0, 0, w, h)

	const centerGlow = ctx.createRadialGradient(
		w * 0.5,
		h * 0.54,
		18,
		w * 0.5,
		h * 0.54,
		Math.max(w, h) * 0.48,
	)
	centerGlow.addColorStop(0, 'rgba(59, 130, 246, 0.17)')
	centerGlow.addColorStop(0.42, 'rgba(16, 24, 39, 0.06)')
	centerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
	ctx.fillStyle = centerGlow
	ctx.fillRect(0, 0, w, h)

	const warmGlow = ctx.createRadialGradient(
		w * 0.76,
		h * 0.24,
		16,
		w * 0.76,
		h * 0.24,
		Math.max(w, h) * 0.34,
	)
	warmGlow.addColorStop(0, 'rgba(251, 146, 60, 0.12)')
	warmGlow.addColorStop(1, 'rgba(0, 0, 0, 0)')
	ctx.fillStyle = warmGlow
	ctx.fillRect(0, 0, w, h)

	ctx.strokeStyle = 'rgba(160, 174, 192, 0.045)'
	ctx.lineWidth = 1
	for (let x = 0; x < w; x += 48) {
		ctx.beginPath()
		ctx.moveTo(x, 0)
		ctx.lineTo(x, h)
		ctx.stroke()
	}
	for (let y = 0; y < h; y += 32) {
		ctx.beginPath()
		ctx.moveTo(0, y)
		ctx.lineTo(w, y)
		ctx.stroke()
	}

	ctx.strokeStyle = 'rgba(96, 165, 250, 0.09)'
	ctx.lineWidth = 1.2
	ctx.beginPath()
	ctx.arc(w * 0.5, h * 0.54, Math.min(w, h) * 0.17, 0, Math.PI * 2)
	ctx.stroke()
	ctx.beginPath()
	ctx.arc(w * 0.5, h * 0.54, Math.min(w, h) * 0.28, 0, Math.PI * 2)
	ctx.stroke()
}

function drawStageFrame() {
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
	ctx.lineWidth = 1
	ctx.strokeRect(1, 1, w - 2, h - 2)

	const corner = 18
	const inset = 12
	ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
	ctx.lineWidth = 1.4

	ctx.beginPath()
	ctx.moveTo(inset, inset + corner)
	ctx.lineTo(inset, inset)
	ctx.lineTo(inset + corner, inset)
	ctx.moveTo(w - inset - corner, inset)
	ctx.lineTo(w - inset, inset)
	ctx.lineTo(w - inset, inset + corner)
	ctx.moveTo(inset, h - inset - corner)
	ctx.lineTo(inset, h - inset)
	ctx.lineTo(inset + corner, h - inset)
	ctx.moveTo(w - inset - corner, h - inset)
	ctx.lineTo(w - inset, h - inset)
	ctx.lineTo(w - inset, h - inset - corner)
	ctx.stroke()

	ctx.textAlign = 'left'
	ctx.fillStyle = '#9fb5d5'
	ctx.font = '600 10px ui-monospace, Consolas, monospace'
	ctx.fillText('MICRO STAGE', 18, 24)
	ctx.fillStyle = '#6f7991'
	ctx.font = '11px ui-monospace, Consolas, monospace'
	ctx.fillText(
		renderState.interactionMode === 'smash' ? 'MODE ROBIN HOOD STRIKE' : 'MODE TRACKING',
		18,
		40,
	)

	ctx.textAlign = 'right'
	ctx.fillStyle = '#a6aac0'
	ctx.fillText(`P${renderState.physicsFrame}  •  ${renderState.simulationSpeed}x`, w - 18, 24)
	ctx.fillStyle = '#6f7991'
	ctx.fillText('KINETIC EXCHANGE TANK', w - 18, h - 18)
	ctx.textAlign = 'left'
}

function drawRecentPulse(agent, color) {
	if (agent.lastTradeFrame === undefined || agent.lastTradeFrame === null) return
	const age = renderState.physicsFrame - agent.lastTradeFrame
	if (age < 0 || age > 12) return

	const progress = age / 12
	ctx.beginPath()
	ctx.arc(agent.x, agent.y, agent.radius + 4 + progress * 12, 0, Math.PI * 2)
	ctx.strokeStyle = color
	ctx.globalAlpha = 0.28 * (1 - progress)
	ctx.lineWidth = 1.5 + (1 - progress) * 2.4
	ctx.stroke()
	ctx.globalAlpha = 1
}

function draw(state) {
	if (!ctx) return

	renderState = {
		hoveredAgentId: state?.hoveredAgentId ?? null,
		lockedAgentId: state?.lockedAgentId ?? null,
		interactionMode: state?.interactionMode ?? 'track',
		effects: state?.effects ?? [],
		smashThreshold: state?.smashThreshold ?? Infinity,
		now: state?.now ?? performance.now(),
		physicsFrame: state?.physicsFrame ?? 0,
		initialWealth: state?.initialWealth ?? 100,
		killLine: state?.killLine ?? 0,
		simulationSpeed: state?.simulationSpeed ?? 1,
	}

	drawnAgents = getDisplayAgents(state?.agents ?? [])

	ctx.clearRect(0, 0, w, h)
	drawBackdrop()

	if (!drawnAgents.length) {
		drawStageFrame()
		return
	}

	const { negativeScale, positiveScale } = buildColorScales(
		renderState.initialWealth,
		renderState.killLine,
	)

	const focusId = renderState.lockedAgentId ?? renderState.hoveredAgentId
	const trailAlpha = Math.min(0.3, 0.12 + renderState.simulationSpeed * 0.01)

	for (let i = 0; i < drawnAgents.length; i++) {
		const agent = drawnAgents[i]
		const color = agent.wealth < 0 ? negativeScale(agent.wealth) : positiveScale(agent.wealth)
		const isMuted = focusId !== null && agent.id !== focusId

		if (agent.trail.length > 1) {
			ctx.beginPath()
			ctx.moveTo(agent.trail[0].x, agent.trail[0].y)
			for (let trailIndex = 1; trailIndex < agent.trail.length; trailIndex++) {
				ctx.lineTo(agent.trail[trailIndex].x, agent.trail[trailIndex].y)
			}
			ctx.strokeStyle = color
			ctx.lineWidth = Math.max(1, agent.radius * 0.2)
			ctx.globalAlpha = isMuted ? trailAlpha * 0.58 : trailAlpha
			ctx.stroke()
			ctx.globalAlpha = 1
		}
	}

	for (let i = 0; i < drawnAgents.length; i++) {
		const agent = drawnAgents[i]
		const color = agent.wealth < 0 ? negativeScale(agent.wealth) : positiveScale(agent.wealth)
		const isHovered = agent.id === renderState.hoveredAgentId
		const isLocked = agent.id === renderState.lockedAgentId
		const isSmashable = agent.wealth >= renderState.smashThreshold
		const isMuted = focusId !== null && !isHovered && !isLocked && agent.id !== focusId

		drawRecentPulse(agent, color)

		if (isSmashable && renderState.interactionMode === 'smash') {
			ctx.beginPath()
			ctx.arc(agent.x, agent.y, agent.radius + 5, 0, Math.PI * 2)
			ctx.fillStyle = 'rgba(249, 115, 22, 0.14)'
			ctx.fill()
		}

		ctx.save()
		ctx.shadowColor = color
		ctx.shadowBlur = Math.min(30, agent.radius * 1.15)
		ctx.globalAlpha = isMuted ? 0.66 : 0.96
		ctx.beginPath()
		ctx.arc(agent.x, agent.y, agent.radius, 0, Math.PI * 2)
		ctx.fillStyle = color
		ctx.fill()

		ctx.beginPath()
		ctx.arc(
			agent.x - agent.radius * 0.28,
			agent.y - agent.radius * 0.32,
			Math.max(1.6, agent.radius * 0.28),
			0,
			Math.PI * 2,
		)
		ctx.fillStyle = 'rgba(255,255,255,0.34)'
		ctx.fill()
		ctx.restore()

		if (isLocked || isHovered) {
			ctx.beginPath()
			ctx.arc(agent.x, agent.y, agent.radius + 4, 0, Math.PI * 2)
			ctx.lineWidth = isLocked ? 2.8 : 1.5
			ctx.strokeStyle = isLocked ? '#fbbf24' : 'rgba(255,255,255,0.75)'
			ctx.stroke()

			ctx.beginPath()
			ctx.arc(agent.x, agent.y, agent.radius + 10, 0, Math.PI * 2)
			ctx.lineWidth = 1
			ctx.strokeStyle = isLocked ? 'rgba(251, 191, 36, 0.35)' : 'rgba(255,255,255,0.24)'
			ctx.stroke()
		}
	}

	const hudAgent =
		drawnAgents.find((agent) => agent.id === renderState.lockedAgentId) ||
		drawnAgents.find((agent) => agent.id === renderState.hoveredAgentId)

	if (hudAgent) {
		const hudColor =
			hudAgent.wealth < 0
				? negativeScale(hudAgent.wealth)
				: positiveScale(hudAgent.wealth)
		drawHud(hudAgent, hudColor)
	}

	for (let i = 0; i < renderState.effects.length; i++) {
		const effect = renderState.effects[i]
		const age = renderState.now - effect.createdAt
		const progress = Math.max(0, Math.min(1, age / effect.duration))
		if (progress >= 1) continue

		const radius = effect.radius + progress * 54
		ctx.beginPath()
		ctx.arc(effect.x, effect.y, radius, 0, Math.PI * 2)
		ctx.lineWidth = 2 + (1 - progress) * 5
		ctx.strokeStyle = effect.color
		ctx.shadowColor = effect.color
		ctx.shadowBlur = 18
		ctx.globalAlpha = 0.65 - progress * 0.5
		ctx.stroke()

		ctx.globalAlpha = 1 - progress
		ctx.fillStyle = effect.color
		ctx.font = `bold ${16 + progress * 6}px ui-monospace, Consolas, monospace`
		ctx.textAlign = 'center'
		ctx.fillText(effect.text, effect.x, effect.y - 14 - progress * 24)
		ctx.shadowBlur = 0
	}

	ctx.globalAlpha = 1
	ctx.textAlign = 'left'
	drawStageFrame()
}

function getSize() {
	return { width: w, height: h }
}

defineExpose({ draw, resize, getSize })
</script>

<template>
	<canvas
		ref="canvasRef"
		class="particle-canvas"
		@pointermove="handlePointerMove"
		@pointerleave="handlePointerLeave"
		@click="handleClick"
	></canvas>
</template>

<style scoped>
.particle-canvas {
	display: block;
	width: 100%;
	height: 480px;
	border: 1px solid rgba(255, 255, 255, 0.08);
	border-radius: 12px;
	box-shadow:
		inset 0 1px 0 rgba(255, 255, 255, 0.04),
		0 20px 40px rgba(0, 0, 0, 0.26);
}
</style>
