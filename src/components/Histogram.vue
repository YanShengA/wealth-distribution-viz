<script setup>
import { ref, onMounted, watch } from 'vue'
import * as d3 from 'd3'

const props = defineProps({
  wealths: { type: Array, default: () => [] },
})

const containerRef = ref(null)
const svgRef = ref(null)

const margin = { top: 16, right: 24, bottom: 40, left: 50 }
let width = 0
let height = 0
let svg, g, xScale, yScale, xAxisG, yAxisG, barsG

onMounted(() => {
  initChart()
  if (props.wealths.length) updateChart(props.wealths)
})

watch(
  () => props.wealths,
  (val) => {
    if (g && val && val.length) updateChart(val)
  },
  { deep: false },
)

function initChart() {
  const rect = containerRef.value.getBoundingClientRect()
  const totalW = Math.floor(rect.width) || 600
  const totalH = 240

  width = totalW - margin.left - margin.right
  height = totalH - margin.top - margin.bottom

  svg = d3
    .select(svgRef.value)
    .attr('width', totalW)
    .attr('height', totalH)

  g = svg
    .append('g')
    .attr('transform', `translate(${margin.left},${margin.top})`)

  xScale = d3.scaleLinear().range([0, width])
  yScale = d3.scaleLinear().range([height, 0])

  xAxisG = g
    .append('g')
    .attr('class', 'axis x-axis')
    .attr('transform', `translate(0,${height})`)

  yAxisG = g.append('g').attr('class', 'axis y-axis')

  // X 轴标签
  g.append('text')
    .attr('class', 'axis-label')
    .attr('x', width / 2)
    .attr('y', height + margin.bottom - 4)
    .attr('text-anchor', 'middle')
    .text('财富 ($)')

  // Y 轴标签
  g.append('text')
    .attr('class', 'axis-label')
    .attr('transform', 'rotate(-90)')
    .attr('x', -height / 2)
    .attr('y', -margin.left + 14)
    .attr('text-anchor', 'middle')
    .text('人数')

  barsG = g.append('g').attr('class', 'bars')
}

function updateChart(wealths) {
  if (!wealths || wealths.length === 0) return

  const minW = d3.min(wealths)
  const maxW = d3.max(wealths)
  const pad = Math.max(1, (maxW - minW) * 0.05)

  xScale.domain([minW - pad, maxW + pad])

  const numBins = Math.min(40, Math.max(10, Math.ceil(Math.sqrt(wealths.length))))

  const bins = d3
    .bin()
    .domain(xScale.domain())
    .thresholds(numBins)(wealths)

  const maxCount = d3.max(bins, (d) => d.length) || 1
  yScale.domain([0, maxCount])

  xAxisG
    .transition()
    .duration(280)
    .call(d3.axisBottom(xScale).ticks(8).tickFormat(d3.format('.0f')))

  yAxisG.transition().duration(280).call(d3.axisLeft(yScale).ticks(5))

  barsG
    .selectAll('rect')
    .data(bins)
    .join(
      (enter) =>
        enter
          .append('rect')
          .attr('x', (d) => xScale(d.x0) + 1)
          .attr('y', height)
          .attr('width', (d) =>
            Math.max(0, xScale(d.x1) - xScale(d.x0) - 2),
          )
          .attr('height', 0)
          .attr('fill', '#c084fc')
          .attr('rx', 2)
          .call((el) =>
            el
              .transition()
              .duration(280)
              .attr('y', (d) => yScale(d.length))
              .attr('height', (d) => height - yScale(d.length)),
          ),
      (update) =>
        update.call((el) =>
          el
            .transition()
            .duration(280)
            .attr('x', (d) => xScale(d.x0) + 1)
            .attr('width', (d) =>
              Math.max(0, xScale(d.x1) - xScale(d.x0) - 2),
            )
            .attr('y', (d) => yScale(d.length))
            .attr('height', (d) => height - yScale(d.length)),
        ),
      (exit) =>
        exit.call((el) =>
          el
            .transition()
            .duration(200)
            .attr('height', 0)
            .attr('y', height)
            .remove(),
        ),
    )
}
</script>

<template>
  <div ref="containerRef" class="histogram-container">
    <svg ref="svgRef"></svg>
  </div>
</template>

<style scoped>
.histogram-container {
  width: 100%;
}

svg {
  display: block;
}

:deep(.axis text) {
  fill: #8888a0;
  font-size: 11px;
  font-family: ui-monospace, Consolas, monospace;
}

:deep(.axis line),
:deep(.axis path) {
  stroke: #2a2b38;
}

:deep(.axis-label) {
  fill: #666680;
  font-size: 12px;
  font-family: system-ui, sans-serif;
}
</style>
