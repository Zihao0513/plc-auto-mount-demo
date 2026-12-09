<script setup>
import { ref, computed } from 'vue'
import { normalizeText, searchStandards } from '../engine/ruleEngine'

const input = ref('星星S7')
const results = ref([])
const searched = ref(false)

function runNormalize() {
  results.value = normalizeText(input.value)
  searched.value = true
}

function pickExample(ex) {
  input.value = ex
  searched.value = false
}

const examples = ['星星S7', '小曜', '云L6', '毛豆S7', '曜石Q三', '星驰M玖', '不存在的新词']
const stdResults = computed(() => searched.value && results.value.length === 0 ? searchStandards(input.value) : [])
</script>

<template>
  <div>
    <div class="page-head">
      <h2>归一底座 · 标准库 / 别名库</h2>
      <p>把用户的"人话"（别称、缩写、谐音）归一到标准品牌车系 —— 本项目最核心的 AI PM 能力</p>
    </div>

    <div class="grid-2">
      <div class="card">
        <p class="card-title">① 输入用户说法</p>
        <label class="field">
          <span>试试这些别称，或自己输入：</span>
          <input v-model="input" @keyup.enter="runNormalize" placeholder="例如：星星S7" />
        </label>
        <div class="chips">
          <button v-for="ex in examples" :key="ex" class="chip" @click="pickExample(ex)">{{ ex }}</button>
        </div>
        <button class="btn" style="margin-top:14px" @click="runNormalize">归一</button>
        <p class="hint" style="margin-top:14px">
          映射来自别名库（20 条）。真实项目里这一层由模型 + 标准库共同完成，这里用规则模拟，输入输出契约一致。
        </p>
      </div>

      <div class="card">
        <p class="card-title">② 归一结果</p>
        <template v-if="searched">
          <div v-if="results.length" class="result-stack">
            <div v-for="(r, i) in results" :key="i" class="result-box">
              <div class="path">
                <span class="tag tag-alias">{{ r.alias }}</span>
                <span class="arrow">→</span>
                <span class="tag tag-std">{{ r.series }}</span>
              </div>
              <div class="meta">
                <span>标准品牌：<b>{{ r.brand }}</b></span>
                <span>别称类型：<b>{{ r.type }}</b></span>
                <span>来源：<b>{{ r.source }}</b></span>
              </div>
              <div class="conf">
                <span class="muted">置信度</span>
                <div class="bar"><div class="bar-fill" :style="{ width: (r.confidence * 100) + '%' }"></div></div>
                <b>{{ (r.confidence * 100).toFixed(0) }}%</b>
              </div>
            </div>
          </div>
          <div v-else-if="stdResults.length" class="result-box">
            <p class="muted">未命中别名库，但在标准库找到相似项：</p>
            <div v-for="(s, i) in stdResults" :key="i" class="meta" style="margin-top:6px">
              <span class="tag tag-std">{{ s.brand }} / {{ s.series.series }}</span>
            </div>
          </div>
          <div v-else class="empty-box">
            <b>UNKNOWN · 未找到标准项</b>
            <p class="muted">降级处理：标记为无法判断，并进入标注台提报新别名，让标准库持续"长大"。</p>
          </div>
        </template>
        <div v-else class="empty-box muted">点击"归一"查看结果</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { appearance: none; border: 1px solid var(--line); background: #fff; color: var(--muted); border-radius: 999px; padding: 4px 10px; font-size: 12px; cursor: pointer; font-family: inherit; }
.chip:hover { border-color: var(--blue); color: var(--blue); }
.result-stack { display: flex; flex-direction: column; gap: 10px; }
.result-box { border: 1px solid var(--line); border-radius: 10px; padding: 14px; }
.path { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.tag { padding: 3px 10px; border-radius: 6px; font-size: 13px; font-weight: 500; }
.tag-alias { background: var(--amber-light); color: #633806; }
.tag-std { background: var(--green-light); color: #085041; }
.arrow { color: var(--muted); }
.meta { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 10px; font-size: 12px; color: var(--muted); }
.meta b { color: var(--ink); font-weight: 500; }
.conf { display: flex; align-items: center; gap: 10px; margin-top: 10px; font-size: 12px; }
.bar { flex: 1; height: 6px; background: var(--bg); border-radius: 99px; overflow: hidden; }
.bar-fill { height: 100%; background: var(--green); border-radius: 99px; }
.empty-box { border: 1px dashed var(--line); border-radius: 10px; padding: 24px; text-align: center; }
.empty-box p { margin: 6px 0 0; font-size: 12px; }
</style>
