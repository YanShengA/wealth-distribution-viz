<script setup>
defineProps({
  events: { type: Array, default: () => [] },
})

function severityClass(severity) {
  if (severity === 'danger') return 'danger'
  if (severity === 'highlight') return 'highlight'
  if (severity === 'neutral') return 'neutral'
  return 'info'
}
</script>

<template>
  <div class="event-feed">
    <div class="panel-head">
      <div class="panel-title">事件流 / 战报</div>
      <div class="panel-subtitle">课堂时间轴</div>
    </div>
    <div v-if="events.length" class="feed-list">
      <article v-for="event in events" :key="event.id" class="event-item">
        <span class="event-badge" :class="severityClass(event.severity)">
          {{ event.type }}
        </span>
        <div class="event-copy">
          <div class="event-frame">P{{ event.frame }}</div>
          <p>{{ event.text }}</p>
        </div>
      </article>
    </div>
    <p v-else class="empty-tip">系统尚未触发足够戏剧化的事件。</p>
  </div>
</template>

<style scoped>
.event-feed {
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

.feed-list {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding-left: 14px;
}

.feed-list::before {
  content: '';
  position: absolute;
  left: 3px;
  top: 4px;
  bottom: 4px;
  width: 1px;
  background: linear-gradient(180deg, rgba(251, 191, 36, 0.35), rgba(255, 255, 255, 0.04));
}

.event-item {
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 10px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 12px;
  padding: 10px 12px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.035), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
}

.event-item::before {
  content: '';
  position: absolute;
  left: -15px;
  top: 14px;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #fbbf24;
  box-shadow: 0 0 12px rgba(251, 191, 36, 0.6);
}

.event-badge {
  align-self: start;
  text-transform: uppercase;
  font-size: 10px;
  letter-spacing: 1.2px;
  padding: 5px 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.07);
  color: #d5d1df;
}

.event-badge.info {
  background: rgba(148, 163, 184, 0.16);
}

.event-badge.neutral {
  background: rgba(96, 165, 250, 0.16);
}

.event-badge.highlight {
  background: rgba(251, 191, 36, 0.18);
}

.event-badge.danger {
  background: rgba(248, 113, 113, 0.18);
}

.event-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.event-frame {
  font-size: 11px;
  color: #8888a0;
  font-family: ui-monospace, Consolas, monospace;
}

.event-copy p,
.empty-tip {
  font-size: 12px;
  color: #c8c0d8;
  line-height: 1.55;
}
</style>