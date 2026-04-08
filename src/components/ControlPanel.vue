<script setup>
defineProps({
  params: Object,
  stats: Object,
  presets: Object,
  interactionMode: String,
  selectedAgent: Object,
})

const emit = defineEmits([
  'update:param',
  'reset',
  'toggle-pause',
  'apply-preset',
  'update:interactionMode',
])

function onParam(key, raw) {
  let value = raw
  if (typeof raw === 'string') {
    value = Number(raw)
  }
  emit('update:param', key, value)
}
</script>

<template>
  <div class="control-panel">
    <div class="section presets-section">
      <div class="section-title">实验预设</div>
      <div class="preset-buttons">
        <button
          v-for="(preset, key) in presets"
          :key="key"
          class="preset-btn"
          :title="preset.description"
          @click="emit('apply-preset', key)"
        >
          <span class="preset-icon">{{ preset.icon }}</span>
          <span>{{ preset.label }}</span>
        </button>
      </div>
    </div>

    <div class="section playback-section">
      <button
        class="action-btn"
        :class="{ active: !params.isPaused }"
        @click="emit('toggle-pause')"
      >
        {{ params.isPaused ? '▶ 播放' : '⏸ 暂停' }}
      </button>
      <button class="action-btn reset-btn" @click="emit('reset')">
        ⟲ 重新生成
      </button>
    </div>

    <div class="section interaction-section">
      <div class="section-title">互动实验室</div>
      <div class="mode-switch">
        <button
          class="mode-btn"
          :class="{ active: interactionMode === 'track' }"
          @click="emit('update:interactionMode', 'track')"
        >
          锁定追踪
        </button>
        <button
          class="mode-btn danger"
          :class="{ active: interactionMode === 'smash' }"
          @click="emit('update:interactionMode', 'smash')"
        >
          罗宾汉重击
        </button>
      </div>
      <p class="interaction-hint" v-if="interactionMode === 'track'">
        悬停即看详情，点击任意粒子可在同屏档案卡里锁定追踪。
      </p>
      <p class="interaction-hint" v-else>
        点击足够富有的大球会触发 50% 财富爆裂，并裂变成小球。
      </p>
    </div>

    <div class="section params-section">
      <div class="section-title">模拟参数</div>

      <label class="param-row">
        <span class="param-label">人口 <span class="hint">⟲</span></span>
        <input
          type="range"
          :min="50"
          :max="300"
          :step="10"
          :value="params.population"
          @input="onParam('population', $event.target.value)"
        />
        <span class="param-value">{{ params.population }}</span>
      </label>

      <label class="param-row">
        <span class="param-label">初始财富 <span class="hint">⟲</span></span>
        <input
          type="range"
          :min="10"
          :max="500"
          :step="10"
          :value="params.initialWealth"
          @input="onParam('initialWealth', $event.target.value)"
        />
        <span class="param-value">${{ params.initialWealth }}</span>
      </label>

      <label class="param-row">
        <span class="param-label">交易金额</span>
        <input
          type="range"
          :min="1"
          :max="10"
          :step="1"
          :value="params.tradeAmount"
          @input="onParam('tradeAmount', $event.target.value)"
        />
        <span class="param-value">${{ params.tradeAmount }}</span>
      </label>

      <label class="param-row">
        <span class="param-label">税率</span>
        <input
          type="range"
          :min="0"
          :max="0.1"
          :step="0.005"
          :value="params.taxRate"
          @input="onParam('taxRate', $event.target.value)"
        />
        <span class="param-value">{{ (params.taxRate * 100).toFixed(1) }}%</span>
      </label>

      <label class="param-row">
        <span class="param-label">征税周期</span>
        <input
          type="range"
          :min="100"
          :max="2000"
          :step="100"
          :value="params.taxInterval"
          @input="onParam('taxInterval', $event.target.value)"
        />
        <span class="param-value">{{ params.taxInterval }} 帧</span>
      </label>

      <label class="param-row">
        <span class="param-label">制度速度</span>
        <input
          type="range"
          :min="1"
          :max="20"
          :step="1"
          :value="params.simulationSpeed"
          @input="onParam('simulationSpeed', $event.target.value)"
        />
        <span class="param-value">{{ params.simulationSpeed }}x</span>
      </label>

      <label class="param-row toggle-row">
        <span class="param-label">允许负债</span>
        <button
          class="toggle-btn"
          :class="{ on: params.allowDebt }"
          @click="emit('update:param', 'allowDebt', !params.allowDebt)"
        >
          {{ params.allowDebt ? 'ON' : 'OFF' }}
        </button>
      </label>

      <label class="param-row">
        <span class="param-label">斩杀线</span>
        <input
          type="range"
          :min="-50"
          :max="0"
          :step="1"
          :value="params.killLine"
          @input="onParam('killLine', $event.target.value)"
        />
        <span class="param-value">${{ params.killLine }}</span>
      </label>

      <p class="params-hint">
        <span class="hint">⟲</span> 标记参数修改后需点击“重新生成”才生效，高速模式只加快制度演化，显示层会做平滑追踪
      </p>
    </div>

    <div class="section focus-section">
      <div class="section-title">当前焦点</div>
      <template v-if="selectedAgent">
        <div class="focus-card">
          <div class="focus-header">
            <span class="focus-id">Agent #{{ selectedAgent.id }}</span>
            <span class="focus-wealth">${{ selectedAgent.wealth.toFixed(1) }}</span>
          </div>
          <div class="focus-grid">
            <span>排名</span>
            <span>#{{ selectedAgent.rank || '—' }}</span>
            <span>交易次数</span>
            <span>{{ selectedAgent.tradeCount }}</span>
            <span>状态</span>
            <span>{{ selectedAgent.isAlive ? '存活' : '已出局' }}</span>
            <span>可重击</span>
            <span>{{ selectedAgent.smashable ? '是' : '否' }}</span>
          </div>
        </div>
      </template>
      <p v-else class="empty-tip">悬停粒子即可在右侧看到详情，点击可锁定其个体档案。</p>
    </div>

    <div class="section stats-section">
      <div class="section-title">系统状态</div>
      <div class="stats-grid">
        <div class="stat">
          <span class="stat-label">物理帧</span>
          <span class="stat-value">{{ stats.physicsFrame }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">渲染帧</span>
          <span class="stat-value">{{ stats.renderFrame }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">存活</span>
          <span class="stat-value">{{ stats.aliveCount }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">总财富</span>
          <span class="stat-value">${{ stats.totalWealth.toFixed(0) }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">平均</span>
          <span class="stat-value">${{ stats.avgWealth.toFixed(1) }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">中位数</span>
          <span class="stat-value">${{ stats.medianWealth.toFixed(1) }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">Top 10% 占比</span>
          <span class="stat-value highlight">{{ (stats.topTenShare * 100).toFixed(1) }}%</span>
        </div>
        <div class="stat">
          <span class="stat-label">最富个体</span>
          <span class="stat-value">${{ stats.richestWealth.toFixed(1) }}</span>
        </div>
        <div class="stat">
          <span class="stat-label">重击阈值</span>
          <span class="stat-value warning">${{ stats.smashThreshold.toFixed(1) }}</span>
        </div>
        <div class="stat" v-if="params.allowDebt">
          <span class="stat-label">负债人数</span>
          <span class="stat-value danger">{{ stats.debtCount }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.control-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  font-size: 13px;
}

.section {
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 8px;
  padding: 12px 14px;
}

.section-title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #666680;
  margin-bottom: 10px;
  font-weight: 600;
}

.preset-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.preset-btn {
  flex: 1 1 calc(50% - 3px);
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  background: rgba(192, 132, 252, 0.08);
  border: 1px solid rgba(192, 132, 252, 0.2);
  border-radius: 6px;
  color: #c8c0d8;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
}

.preset-btn:hover {
  background: rgba(192, 132, 252, 0.18);
  border-color: rgba(192, 132, 252, 0.4);
}

.preset-icon {
  font-size: 15px;
}

.playback-section {
  display: flex;
  gap: 8px;
}

.action-btn {
  flex: 1;
  padding: 10px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  color: #c8c0d8;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.2s;
  font-family: inherit;
}

.action-btn:hover {
  background: rgba(255, 255, 255, 0.08);
}

.action-btn.active {
  background: rgba(74, 222, 128, 0.12);
  border-color: rgba(74, 222, 128, 0.3);
}

.reset-btn:hover {
  background: rgba(248, 113, 113, 0.12);
  border-color: rgba(248, 113, 113, 0.3);
}

.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.mode-btn {
  padding: 10px 8px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.04);
  color: #c8c0d8;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.mode-btn.active {
  background: rgba(96, 165, 250, 0.14);
  border-color: rgba(96, 165, 250, 0.28);
}

.mode-btn.danger.active {
  background: rgba(248, 113, 113, 0.12);
  border-color: rgba(248, 113, 113, 0.32);
}

.interaction-hint,
.empty-tip {
  margin-top: 8px;
  font-size: 11px;
  color: #6f6f8b;
}

.param-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.param-label {
  min-width: 76px;
  color: #9898b0;
  font-size: 12px;
}

.param-label .hint {
  color: #666680;
  font-size: 10px;
}

.param-row input[type='range'] {
  flex: 1;
  height: 4px;
  -webkit-appearance: none;
  appearance: none;
  background: #2a2b38;
  border-radius: 2px;
  outline: none;
}

.param-row input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #c084fc;
  cursor: pointer;
  border: 2px solid #0a0b10;
}

.param-value {
  min-width: 60px;
  text-align: right;
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
  color: #c8c0d8;
}

.params-hint {
  margin-top: 4px;
  font-size: 11px;
  color: #555570;
}

.toggle-row {
  margin-bottom: 8px;
}

.toggle-btn {
  padding: 4px 14px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.04);
  color: #888;
  font-size: 11px;
  font-family: ui-monospace, Consolas, monospace;
  cursor: pointer;
  transition: all 0.2s;
}

.toggle-btn.on {
  background: rgba(74, 222, 128, 0.15);
  border-color: rgba(74, 222, 128, 0.3);
  color: #4ade80;
}

.focus-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.focus-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.focus-id,
.focus-wealth {
  font-family: ui-monospace, Consolas, monospace;
  color: #f3edf8;
}

.focus-grid {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 4px 10px;
  font-size: 12px;
  color: #9898b0;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
}

.stat {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
}

.stat-label {
  color: #666680;
  font-size: 11px;
}

.stat-value {
  font-family: ui-monospace, Consolas, monospace;
  font-size: 12px;
  color: #c8c0d8;
}

.stat-value.highlight {
  color: #fbbf24;
}

.stat-value.warning {
  color: #f97316;
}

.stat-value.danger {
  color: #f87171;
}
</style>