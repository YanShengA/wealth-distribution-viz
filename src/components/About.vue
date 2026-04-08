<script setup>
import { computed } from 'vue'

const props = defineProps({
  canClose: { type: Boolean, default: false },
  hasStarted: { type: Boolean, default: false },
})

const emit = defineEmits(['close', 'enter-demo'])

const primaryActionLabel = computed(() =>
  props.hasStarted ? '返回交互式演示' : '进入交互式演示',
)

const quickFacts = [
  {
    label: '研究问题',
    value: '随机交易是否会自然导向均富，还是会自发产生不平等？',
  },
  {
    label: '交互方式',
    value: '滑块动态查询、预设切换、悬停详情、点击锁定、罗宾汉重击',
  },
  {
    label: '数据机制',
    value: '生成式可视化 + 基于代理的模型，而非静态 CSV 数据集',
  },
  {
    label: '部署形态',
    value: 'Vue 3 + Canvas + D3.js，静态构建后发布到 GitHub Pages',
  },
]

const toc = [
  { id: 'question', label: '1. 研究问题' },
  { id: 'decisions', label: '2. 设计决策' },
  { id: 'resources', label: '3. 资源与数据源' },
  { id: 'process', label: '4. 开发流程' },
  { id: 'deceptive-design', label: '5. 欺骗性设计' },
  { id: 'references', label: '参考资料' },
]

const references = [
  'Drăgulescu, A., & Yakovenko, V. M. (2000). Statistical mechanics of money. The European Physical Journal B, 17, 723-729.',
  'Yakovenko, V. M., & Rosser, J. B. (2009). Colloquium: Statistical mechanics of money, wealth, and income. Reviews of Modern Physics, 81(4), 1703-1725.',
  'Bostock, M. D3.js Documentation. https://d3js.org/',
  'Vue.js Official Documentation. https://vuejs.org/',
  'Shneiderman, B. Dynamic Queries for Visual Information Seeking. IEEE Software, 11(6), 70-77.',
]
</script>

<template>
  <div class="about-overlay" @click.self="canClose ? emit('close') : undefined">
    <div class="about-shell" role="dialog" aria-modal="true" aria-labelledby="about-title">
      <header class="hero-panel">
        <div class="hero-topbar">
          <span class="hero-eyebrow">课程作业 2 · 交互式可视化说明文档</span>
          <button v-if="canClose" type="button" class="ghost-btn" @click="emit('close')">
            关闭文档
          </button>
        </div>

        <div class="hero-grid">
          <div class="hero-copy">
            <p class="hero-kicker">Research Report</p>
            <h2 id="about-title">财富分配的隐形剪刀：从随机碰撞到制度剪刀</h2>
            <p class="hero-lead">
              本项目并不把财富分布看作静态表格，而是把社会结构建模为一个持续演化的碰撞系统：
              个体在空间中移动、相遇、交易、缴税、负债、出局。用户由此能够直接观察“看似公平的局部随机”如何在时间中累积为“高度不公平的宏观结果”。
            </p>
            <div class="hero-actions">
              <a href="#simulation-screen" class="primary-link" @click.prevent="emit('enter-demo')">
                {{ primaryActionLabel }}
              </a>
            </div>
          </div>

          <div class="fact-grid">
            <article v-for="fact in quickFacts" :key="fact.label" class="fact-card">
              <span>{{ fact.label }}</span>
              <strong>{{ fact.value }}</strong>
            </article>
          </div>
        </div>
      </header>

      <div class="about-layout">
        <aside class="toc-panel">
          <div class="toc-title">目录</div>
          <a v-for="item in toc" :key="item.id" :href="`#${item.id}`" class="toc-link">
            {{ item.label }}
          </a>
        </aside>

        <article class="report-body">
          <section id="question" class="report-section">
            <div class="section-index">01</div>
            <div class="section-content">
              <h3>我们的可视化方案旨在解答什么问题？</h3>
              <p>
                本可视化首先试图回答一个朴素但关键的问题：如果所有人都以完全相同的初始财富进入系统，并在局部、随机、看似公平的规则下持续交易，财富分配是否会自动趋向均富？
                还是说，即便不存在先验差异，系统也会在随机碰撞中自发分化出少数富豪与大量底层个体？
              </p>
              <p>
                在此基础上，项目进一步讨论制度干预对分布形态的影响。我们把财富税与等额返还视作一种 UBI-like 的宏观再分配机制，同时允许用户开启负债规则、设置财富淘汰斩杀线，并观察底层破产、富豪膨胀与人口消失如何共同改写分配结构。
                研究重点不只是“谁更有钱”，而是分布的动态演化：财富底层是否持续塌陷，头部是否形成帕累托式长尾，制度能否改变这一趋势。
              </p>
              <div class="callout-card">
                <strong>指标说明</strong>
                <p>
                  说明文档将基尼系数作为理论讨论中的核心不平等概念；而当前里程碑界面则主要展示 Top 10% 财富占比、均值与中位数差、负债人数等实时代理指标。
                  这样做的原因是：在允许负债与代理被系统删除的情况下，原始基尼系数在课堂演示中解释成本较高，而这些代理指标更适合高频交互中的即时比较。
                </p>
              </div>
            </div>
          </section>

          <section id="decisions" class="report-section">
            <div class="section-index">02</div>
            <div class="section-content">
              <h3>设计决策的依据：编码方式与交互技术</h3>
              <div class="decision-grid">
                <article class="decision-card">
                  <h4>视觉编码：为什么用面积映射财富？</h4>
                  <p>
                    本系统故意不让“财富”只停留在装饰性半径上，而是让它进入真实的物理碰撞模型。我们以圆的面积而非半径映射财富，是为了让高财富个体不仅看起来更大，而且确实更容易碰撞、交易与扩张。
                    这相当于把现实中的资源垄断、信息优势与交易机会转译为一个更大的空间占据体，从而在微观层面模拟“越富者越容易进入网络中心”的马太效应。
                  </p>
                </article>

                <article class="decision-card">
                  <h4>颜色语义：为什么采用绿-红-金色带？</h4>
                  <p>
                    颜色使用绝对财富而非相对排名编码。红色表示负债与风险暴露，绿色表示仍在正资产区但财富较薄，金橙色表示已经进入资本集中区的富豪个体。
                    采用绝对映射的原因是，排名会随着系统整体状态不断漂移，而绝对财富颜色更适合做纵向比较，也更便于课堂讲解“同一个人是怎样跨过阈值并膨胀成巨无霸的”。
                  </p>
                </article>

                <article class="decision-card">
                  <h4>双渲染引擎：为什么不是纯 D3？</h4>
                  <p>
                    设计早期曾考虑用 D3.js 统一渲染全部视图，包括微观粒子与宏观统计。但在高频物理迭代下，纯 SVG / D3 节点更新会引入明显的帧率压力，尤其在高速演化与粒子数量增大时更为明显。
                    因此最终采用双引擎方案：HTML5 Canvas 负责高频、连续、密集的微观粒子碰撞；D3.js 负责低频但更强调坐标、分箱与过渡动画的宏观直方图。Vue 3 则负责参数面板、状态编排与多视图协调。这样实现了性能、表达力与开发可维护性的平衡。
                  </p>
                </article>

                <article class="decision-card">
                  <h4>交互设计：为什么强调动态查询与按需细节？</h4>
                  <p>
                    本作业强调“交互式探索”而非静态展示，因此界面设计围绕动态查询展开：滑块实时控制制度速度、税率、负债与斩杀线，预设场景支持快速切换制度结构，悬停与点击则提供 detail-on-demand 的个体档案。
                    此外，“罗宾汉重击”作为反事实交互，允许用户人为打断资本集中过程，观察一次强干预如何在微观层面引起碎裂、再分配与二次碰撞。
                  </p>
                </article>
              </div>
            </div>
          </section>

          <section id="resources" class="report-section">
            <div class="section-index">03</div>
            <div class="section-content">
              <h3>外部资源引用与数据源说明</h3>
              <div class="resource-note">
                <strong>特别声明</strong>
                <p>
                  本项目摒弃了传统意义上的静态 CSV 数据集，转而采用生成式可视化与基于代理的模型。换言之，屏幕上显示的“数据”不是预先采样好的表格，而是由 JavaScript 引擎在每一个物理 tick 中实时生成的系统状态。
                </p>
              </div>
              <p>
                其理论内核建立在动力学财富交换模型之上：个体在局部相遇后，以固定金额进行随机转移，长期演化后会出现高度偏斜的财富分布。这样的模型天然适合做课堂演示，因为它能把统计物理中的分布规律，转译成肉眼可见的个体轨迹、碰撞频率与群体分层。
              </p>
              <p>
                在技术资源方面，D3.js 用于宏观财富直方图的分箱与平滑过渡，Vue 3 用于组件化状态管理，Canvas 用于高频粒子渲染。交互理念上，本项目也借鉴了课堂案例中的动态查询思路，例如 NameVoyager、Zipdecode 与 HomeFinder 一类“通过连续过滤揭示模式”的设计传统，但本项目的代码与视觉方案为原创实现，而非对现成案例的复刻。
              </p>
            </div>
          </section>

          <section id="process" class="report-section">
            <div class="section-index">04</div>
            <div class="section-content">
              <h3>开发流程概述</h3>
              <p>
                整个项目从底层架构搭建到多视图协调，大约耗时 35 个工时。开发过程并非单一的界面拼装，而是围绕“高频模拟如何与交互式可视化稳定耦合”展开的工程迭代。
              </p>
              <div class="process-grid">
                <article class="process-card">
                  <span>约 10 小时</span>
                  <strong>经济学规则与物理引擎</strong>
                  <p>完成代理对象、碰撞更新、交易、税收、负债与斩杀线规则。</p>
                </article>
                <article class="process-card">
                  <span>约 9 小时</span>
                  <strong>多视图协调与交互联动</strong>
                  <p>搭建控制面板、粒子池、事件流、趋势图与个体档案卡之间的状态协作。</p>
                </article>
                <article class="process-card">
                  <span>约 8 小时</span>
                  <strong>性能调优与 Time Warp</strong>
                  <p>将物理 tick 与 UI 渲染解耦，并加入时间加速机制，解决演化过慢与高速不可读的矛盾。</p>
                </article>
                <article class="process-card">
                  <span>约 8 小时</span>
                  <strong>叙事化界面与部署收尾</strong>
                  <p>统一课堂展示风格、补齐说明文档入口，并为 GitHub Pages 审查部署配置。</p>
                </article>
              </div>
              <div class="callout-card">
                <strong>最大难点</strong>
                <p>
                  真正耗时最多的不是某一个图表，而是 Vue 响应式状态与底层 Canvas / D3 渲染循环之间的同步问题。用户会高频拖动滑块，而模拟器又在持续推进；若每次参数变动都强制 Vue 全量参与渲染，会造成卡顿与状态抖动。
                  最终的解决办法是：把物理计算维持在独立引擎中，把快照以节流方式推给 Vue，再通过渲染帧和物理帧分离、引入 Time Warp 制度速度，实现“快演化”和“可读性”兼得。
                </p>
              </div>
            </div>
          </section>

          <section id="deceptive-design" class="report-section deceptive-section">
            <div class="section-index warning">05</div>
            <div class="section-content">
              <h3>特别栏目：数据可视化的“欺骗性设计”</h3>
              <p class="deceptive-lead">
                本项目在数据看板中故意保留了一个具有强烈欺骗性的宏观指标：系统平均财富。
              </p>
              <p>
                当用户开启“允许负债”，并将“斩杀线”设为负数时，会观察到一个看似繁荣的结果：系统总财富和平均财富不断攀升，仿佛经济进入高速增长阶段。若只盯着平均值，这个系统似乎越来越好。
              </p>
              <p>
                但这其实是一个被设计出来的统计陷阱。底层个体一旦跌破斩杀线，就会被系统彻底删除；与之同时消失的，不只是“穷人”，还有他们所背负的负债。数学上，删去负数相当于抬高总体均值，甚至等同于在剩余群体中凭空注入财富。
                换言之，富豪并不是创造了更健康的社会，而是在吸干底层之后，让底层连被统计的资格都失去了。
              </p>
              <div class="deceptive-quote">
                <strong>这正是本项目想揭示的统计学谎言：</strong>
                <p>
                  如果脱离中位数、底层分布与人口淘汰机制，只谈平均财富，那么一个正在加速排除失败者的社会，也完全可以被描述成“经济欣欣向荣”。
                </p>
              </div>
              <p>
                因此，本系统刻意保留平均财富这一指标，不是为了让它成为可信的单一结论，而是为了让用户在交互中亲眼看到：同一个数据看板里，平均数可以向上，底层却同时在坍塌；这正是现实世界中最常见、也最危险的可视化误导之一。
              </p>
            </div>
          </section>

          <section id="references" class="report-section references-section">
            <div class="section-index">R</div>
            <div class="section-content">
              <h3>外部资源与参考资料</h3>
              <ol class="reference-list">
                <li v-for="reference in references" :key="reference">{{ reference }}</li>
              </ol>
              <p class="reference-note">
                以上资源既包括经济学理论来源，也包括实现本系统所依赖的前端可视化与交互技术参考。
              </p>
            </div>
          </section>
        </article>
      </div>

      <footer class="about-footer">
        <p>
          阅读完成后，请进入交互式演示，并使用预设、动态查询、悬停、锁定追踪和罗宾汉重击，验证文档中的研究假设与设计论证。
        </p>
        <a href="#simulation-screen" class="primary-link footer-link" @click.prevent="emit('enter-demo')">
          {{ primaryActionLabel }}
        </a>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.about-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  overflow-y: auto;
  padding: 24px 20px 28px;
  background:
    radial-gradient(circle at 15% 12%, rgba(96, 165, 250, 0.18), transparent 24%),
    radial-gradient(circle at 86% 8%, rgba(251, 146, 60, 0.12), transparent 20%),
    rgba(4, 6, 10, 0.88);
  backdrop-filter: blur(18px);
}

.about-shell {
  width: min(1220px, 100%);
  margin: 0 auto;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 28px;
  background:
    linear-gradient(180deg, rgba(11, 14, 22, 0.98), rgba(7, 9, 14, 0.98)),
    rgba(255, 255, 255, 0.02);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.04),
    0 30px 70px rgba(0, 0, 0, 0.45);
}

.hero-panel {
  padding: 28px 30px 26px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  background:
    linear-gradient(135deg, rgba(96, 165, 250, 0.08), transparent 34%),
    linear-gradient(315deg, rgba(251, 146, 60, 0.07), transparent 30%);
}

.hero-topbar {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  margin-bottom: 18px;
}

.hero-eyebrow {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.7px;
  color: #8fa4c4;
  font-weight: 600;
}

.ghost-btn,
.primary-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  padding: 11px 18px;
  text-decoration: none;
  font-size: 13px;
  font-weight: 600;
  transition:
    transform 0.18s ease,
    border-color 0.18s ease,
    background 0.18s ease,
    color 0.18s ease;
}

.ghost-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(255, 255, 255, 0.035);
  color: #e8e4f1;
  cursor: pointer;
}

.primary-link {
  border: 1px solid rgba(96, 165, 250, 0.22);
  background: linear-gradient(135deg, rgba(96, 165, 250, 0.22), rgba(59, 130, 246, 0.14));
  color: #f7fbff;
}

.ghost-btn:hover,
.ghost-btn:focus-visible,
.primary-link:hover,
.primary-link:focus-visible {
  transform: translateY(-1px);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(280px, 0.8fr);
  gap: 24px;
  align-items: start;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.hero-kicker {
  font-size: 12px;
  letter-spacing: 1.4px;
  text-transform: uppercase;
  color: #f5b35b;
}

.hero-copy h2 {
  margin: 0;
  font-size: 40px;
  line-height: 1.08;
  letter-spacing: -1px;
  color: #f6f1fb;
}

.hero-lead {
  font-size: 16px;
  line-height: 1.82;
  color: #d1cbde;
  max-width: 760px;
}

.hero-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: flex-start;
}

.integration-note {
  font-size: 13px;
  line-height: 1.7;
  color: #9da4b6;
}

.fact-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.fact-card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 16px;
  padding: 14px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.04), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.fact-card span {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.4px;
  color: #6d7a94;
}

.fact-card strong {
  font-size: 13px;
  line-height: 1.7;
  color: #f2eef7;
  font-weight: 500;
}

.about-layout {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 24px;
  padding: 28px 30px 20px;
}

.toc-panel {
  position: sticky;
  top: 24px;
  align-self: start;
  border: 1px solid rgba(255, 255, 255, 0.06);
  border-radius: 18px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.02);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.toc-title {
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: #f3b25f;
}

.toc-link {
  color: #cfd6e6;
  text-decoration: none;
  font-size: 13px;
  line-height: 1.5;
}

.toc-link:hover,
.toc-link:focus-visible {
  color: #ffffff;
}

.report-body {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.report-section {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  gap: 18px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 20px;
  padding: 20px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.035), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
}

.section-index {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  border-radius: 14px;
  padding-top: 10px;
  background: rgba(96, 165, 250, 0.08);
  color: #9fc0eb;
  font-size: 16px;
  font-family: ui-monospace, Consolas, monospace;
}

.section-index.warning {
  background: rgba(248, 113, 113, 0.12);
  color: #fda4af;
}

.section-content {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.section-content h3 {
  margin: 0;
  font-size: 24px;
  color: #f4f0f8;
  letter-spacing: -0.5px;
}

.section-content h4 {
  margin: 0;
  font-size: 16px;
  color: #f3edf8;
}

.section-content p {
  margin: 0;
  font-size: 15px;
  line-height: 1.88;
  color: #cfc8d9;
}

.callout-card,
.resource-note,
.deceptive-quote {
  border-radius: 16px;
  padding: 16px 18px;
}

.callout-card {
  border: 1px solid rgba(96, 165, 250, 0.14);
  background: rgba(96, 165, 250, 0.06);
}

.resource-note {
  border: 1px solid rgba(74, 222, 128, 0.16);
  background: rgba(74, 222, 128, 0.05);
}

.decision-grid,
.process-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.decision-card,
.process-card {
  border: 1px solid rgba(255, 255, 255, 0.07);
  border-radius: 16px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.02);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.process-card span {
  font-size: 12px;
  letter-spacing: 1.2px;
  text-transform: uppercase;
  color: #7f91ae;
}

.process-card strong {
  color: #f2eef7;
  font-size: 15px;
}

.deceptive-section {
  border-color: rgba(248, 113, 113, 0.22);
  background:
    linear-gradient(180deg, rgba(127, 29, 29, 0.18), rgba(255, 255, 255, 0.015)),
    rgba(255, 255, 255, 0.02);
}

.deceptive-lead {
  font-size: 18px;
  color: #fff0f1;
}

.deceptive-quote {
  border: 1px solid rgba(251, 191, 36, 0.22);
  background: rgba(251, 191, 36, 0.08);
}

.references-section .section-index {
  background: rgba(251, 191, 36, 0.1);
  color: #facc77;
}

.reference-list {
  margin: 0;
  padding-left: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.reference-list li {
  color: #d2cad8;
  line-height: 1.7;
}

.reference-note {
  font-size: 13px;
  color: #8f96a7;
}

.about-footer {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: center;
  padding: 0 30px 28px;
}

.about-footer p {
  max-width: 760px;
  font-size: 14px;
  line-height: 1.8;
  color: #b8bfd1;
}

.footer-link {
  flex: none;
}

@media (max-width: 1080px) {
  .hero-grid,
  .about-layout {
    grid-template-columns: 1fr;
  }

  .toc-panel {
    position: static;
  }
}

@media (max-width: 760px) {
  .about-overlay {
    padding: 12px;
  }

  .hero-panel,
  .about-layout,
  .about-footer {
    padding-left: 18px;
    padding-right: 18px;
  }

  .hero-topbar,
  .about-footer,
  .hero-actions {
    flex-direction: column;
    align-items: stretch;
  }

  .hero-copy h2 {
    font-size: 30px;
  }

  .fact-grid,
  .decision-grid,
  .process-grid,
  .report-section {
    grid-template-columns: 1fr;
  }

  .section-index {
    justify-content: flex-start;
    padding: 10px 12px;
  }
}
</style>