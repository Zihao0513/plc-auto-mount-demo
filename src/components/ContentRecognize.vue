<script setup>
import { ref, computed } from 'vue'
import allContents from '../data/contents.json'
import { extractContent } from '../engine/ruleEngine'

// 评测集（eval_only）只用于离线评测，不进演示下拉框
const contents = allContents.filter(c => !c.eval_only)
const selectedId = ref(contents[0].id)
const result = ref(null)

const selected = computed(() => contents.find(c => c.id === selectedId.value))

function runRecognize() {
  result.value = extractContent(selected.value)
}

// 把正文里的证据词高亮：返回按顺序切好的片段
const asrParts = computed(() => {
  if (!result.value) return []
  const text = selected.value.asr
  const words = result.value.evidence.map(e => e.word).filter(w => w && text.includes(w))
  return splitHighlight(text, words)
})

function splitHighlight(text, words) {
  if (!words.length) return [{ text, hit: false }]
  const re = new RegExp('(' + words.map(escapeRe).join('|') + ')', 'g')
  return text.split(re).filter(Boolean).map(part => ({ text: part, hit: words.includes(part) }))
}
function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') }
</script>

<template>
  <div>
    <div class="page-head">
      <h2>内容识别 · 新车二手 + 品牌车系</h2>
      <p>输入一段汽车内容，输出结构化的品牌、车系、车况，并回显证据词与置信度</p>
    </div>

    <div class="grid-2">
      <div class="card">
        <p class="card-title">① 选择一条内容</p>
        <label class="field">
          <span>内容样本（{{ contents.length }} 条，末尾两条是冲突样本）：</span>
          <select v-model="selectedId" @change="result = null">
            <option v-for="c in contents" :key="c.id" :value="c.id">
              {{ c.id }} · {{ c.title }}
            </option>
          </select>
        </label>
        <div class="content-preview">
          <p class="label">标题</p>
          <p>{{ selected.title }}</p>
          <p class="label">口播字幕（ASR）</p>
          <p class="asr-text"><template v-if="result"><span v-for="(p, i) in asrParts" :key="i" :class="{ hit: p.hit }">{{ p.text }}</span></template><template v-else>{{ selected.asr }}</template></p>
          <p class="label">画面文字（OCR）</p>
          <p class="muted">{{ selected.ocr }}</p>
        </div>
        <button class="btn" style="margin-top:14px" @click="runRecognize">识别</button>
      </div>

      <div class="card">
        <p class="card-title">② 结构化输出</p>
        <template v-if="result">
          <div class="kv">
            <div class="kv-row"><span>品牌</span><b>{{ result.brand }}</b><em>AI</em></div>
            <div class="kv-row"><span>车系</span><b>{{ result.series }}</b><em>AI</em></div>
            <div class="kv-row"><span>车况</span><b>{{ result.condition }}</b><em>AI</em></div>
            <div class="kv-row"><span>命中的别名</span><b>{{ result.aliases.map(a => a.alias).join('、') || '无' }}</b></div>
          </div>
          <div class="conf">
            <span class="muted">车况判定置信度</span>
            <div class="bar"><div class="bar-fill" :style="{ width: (result.conditionConfidence * 100) + '%' }"></div></div>
            <b>{{ (result.conditionConfidence * 100).toFixed(0) }}%</b>
          </div>
          <div class="evidence">
            <p class="label">证据词（高亮回显）</p>
            <span v-for="(e, i) in result.evidence" :key="i" class="ev" :class="e.side === '新车' ? 'ev-new' : 'ev-used'">{{ e.word }} · {{ e.side }}</span>
            <span v-if="!result.evidence.length" class="muted">无明确证据词</span>
          </div>
          <div v-if="result.conflict" class="conflict">
            ⚠ 冲突提示：{{ result.conflict }}。处理策略：标记冲突，交人工标注台裁决（见标注台模块）。
          </div>
          <div class="truth">
            真值对照：{{ result.truth.brand }} / {{ result.truth.series }} / {{ result.truth.condition }}
            <span :class="result.brand === result.truth.brand && result.series === result.truth.series && result.condition === result.truth.condition ? 'ok' : 'bad'">
              {{ result.brand === result.truth.brand && result.series === result.truth.series && result.condition === result.truth.condition ? '✓ 一致' : '✕ 不一致' }}
            </span>
          </div>
        </template>
        <div v-else class="empty-box muted">选择内容后点击"识别"查看结果</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.content-preview { background: var(--bg); border-radius: 8px; padding: 12px 14px; margin-top: 4px; }
.content-preview p { margin: 0 0 6px; }
.label { font-size: 11px; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; margin-top: 10px !important; }
.asr-text { line-height: 1.8; }
.asr-text .hit { background: #FAC775; color: #633806; border-radius: 3px; padding: 0 2px; }
.kv { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.kv-row { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-bottom: 1px solid var(--line); font-size: 13px; }
.kv-row:last-child { border-bottom: none; }
.kv-row > span { width: 90px; color: var(--muted); flex-shrink: 0; }
.kv-row b { font-weight: 500; }
.kv-row em { font-style: normal; font-size: 10px; background: var(--blue-light); color: var(--blue); padding: 1px 6px; border-radius: 4px; }
.conf { display: flex; align-items: center; gap: 10px; margin-top: 14px; font-size: 12px; }
.bar { flex: 1; height: 6px; background: var(--bg); border-radius: 99px; overflow: hidden; }
.bar-fill { height: 100%; background: var(--green); border-radius: 99px; }
.evidence { margin-top: 14px; }
.ev { display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 5px; margin: 4px 4px 0 0; }
.ev-new { background: var(--green-light); color: #085041; }
.ev-used { background: var(--amber-light); color: #633806; }
.conflict { margin-top: 14px; background: #FCEBE8; border: 1px solid #F5C6BC; color: #993C28; border-radius: 8px; padding: 10px 12px; font-size: 12px; }
.truth { margin-top: 14px; font-size: 12px; color: var(--muted); }
.ok { color: var(--green); margin-left: 8px; }
.bad { color: #A32D2D; margin-left: 8px; }
.empty-box { border: 1px dashed var(--line); border-radius: 10px; padding: 24px; text-align: center; }
</style>
