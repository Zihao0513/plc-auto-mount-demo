<script setup>
import { ref } from 'vue'
import ContentRecognize from './components/ContentRecognize.vue'
import IntentMount from './components/IntentMount.vue'
import FieldFill from './components/FieldFill.vue'
import NormalizeBase from './components/NormalizeBase.vue'
import LabelWorkbench from './components/LabelWorkbench.vue'

const tabs = [
  { key: 'normalize', label: '归一底座', sub: '标准库 / 别名库', comp: NormalizeBase },
  { key: 'content', label: '内容识别', sub: '新车二手 + 品牌车系', comp: ContentRecognize },
  { key: 'fill', label: '字段补齐', sub: '生成可售卖线索', comp: FieldFill },
  { key: 'intent', label: '意向挂载', sub: '行为打分 → 挂载决策', comp: IntentMount },
  { key: 'label', label: '标注台', sub: '标注与提报（加分项）', comp: LabelWorkbench }
]

const active = ref('normalize')
</script>

<template>
  <div class="app">
    <header class="header">
      <div class="header-inner">
        <div class="brand">
          <div class="brand-mark">PLC</div>
          <div>
            <h1>汽车 PLC 自动挂载</h1>
            <p>识别汽车内容与购车意向 · 自动挂载 · AI 补齐线索字段</p>
          </div>
        </div>
        <div class="header-badge">AI PM 演示 Demo · v0.1</div>
      </div>
    </header>

    <nav class="tabs">
      <button
        v-for="t in tabs"
        :key="t.key"
        class="tab"
        :class="{ active: active === t.key }"
        @click="active = t.key"
      >
        <span class="tab-label">{{ t.label }}</span>
        <span class="tab-sub">{{ t.sub }}</span>
      </button>
    </nav>

    <main class="main">
      <component :is="tabs.find(t => t.key === active).comp" />
    </main>

    <footer class="footer">
      本演示数据均为虚构，仅用于展示产品方案，不涉及真实业务数据。
    </footer>
  </div>
</template>
