<script setup>
import { ref, computed } from 'vue'
import allBehaviors from '../data/behaviors.json'
import { scoreIntent } from '../engine/ruleEngine'

// 评测集（eval_only）只用于离线评测，不进演示下拉框
const behaviors = allBehaviors.filter(b => !b.eval_only)
const selectedId = ref(behaviors[0].id)
const result = ref(null)
const selected = computed(() => behaviors.find(b => b.id === selectedId.value))

function runScore() {
  result.value = scoreIntent(selected.value.signals)
}

function judge() { return result.value?.level === '高' ? '挂载 PLC' : '不挂载' }
</script>

<template>
  <div>
    <div class="page-head">
      <h2>意向挂载 · 行为打分 → 挂载决策</h2>
      <p>按用户行为信号加权打分，只有高意向 + 相关内容才触发挂载，避免骚扰用户</p>
    </div>

    <div class="grid-2">
      <div class="card">
        <p class="card-title">① 选择用户</p>
        <label class="field">
          <span>用户行为样本（{{ behaviors.length }} 条）：</span>
          <select v-model="selectedId" @change="result = null">
            <option v-for="b in behaviors" :key="b.id" :value="b.id">{{ b.id }} · 真值意向 {{ b.true_intent }}</option>
          </select>
        </label>
        <div class="signals">
          <div class="sig"><span>观看完成度</span><b>{{ (selected.signals.watch_ratio * 100).toFixed(0) }}%</b></div>
          <div class="sig"><span>评论意向</span><b>{{ selected.signals.comment_intent ? '有' : '无' }}</b></div>
          <div class="sig"><span>搜索词</span><b>{{ selected.signals.search_words.join('、') || '无' }}</b></div>
          <div class="sig"><span>重复观看</span><b>{{ selected.signals.repeat_view }} 次</b></div>
          <div class="sig"><span>用户画像</span><b>{{ selected.signals.profile_tag }}</b></div>
        </div>
        <button class="btn" style="margin-top:14px" @click="runScore">判断意向</button>
      </div>

      <div class="card">
        <p class="card-title">② 打分明细与决策</p>
        <template v-if="result">
          <div class="score-head">
            <div>
              <div class="score-num">{{ result.score }}</div>
              <div class="muted" style="font-size:12px">意向总分</div>
            </div>
            <div class="level" :class="'lv-' + result.level">{{ result.level }}意向</div>
            <div class="decision" :class="result.shouldMount ? 'd-yes' : 'd-no'">{{ judge() }}</div>
          </div>
          <table class="score-table">
            <thead><tr><th>信号</th><th>取值</th><th>得分</th></tr></thead>
            <tbody>
              <tr v-for="d in result.detail" :key="d.item">
                <td>{{ d.item }}</td><td class="val">{{ d.value }}</td><td class="pt">+{{ d.point }}</td>
              </tr>
            </tbody>
          </table>
          <p class="hint" style="margin-top:14px">
            规则：≥60 高意向（挂载），35–59 中意向，&lt;35 低意向。真实项目里换成模型打分，但"打分明细 + 挂载阈值 + 不骚扰护栏"的产品设计不变。
          </p>
          <p class="truth" :class="result.level === selected.true_intent ? 'ok' : 'bad'">
            真值对照：{{ selected.true_intent }}意向 → {{ result.level === selected.true_intent ? '✓ 一致' : '✕ 不一致' }}
          </p>
        </template>
        <div v-else class="empty-box muted">选择用户后点击"判断意向"</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.signals { margin-top: 12px; background: var(--bg); border-radius: 8px; padding: 6px 14px; }
.sig { display: flex; justify-content: space-between; padding: 7px 0; border-bottom: 1px solid var(--line); font-size: 13px; }
.sig:last-child { border-bottom: none; }
.sig span { color: var(--muted); }
.sig b { font-weight: 500; }
.score-head { display: flex; align-items: center; gap: 16px; margin-bottom: 14px; }
.score-num { font-size: 34px; font-weight: 500; line-height: 1; color: var(--blue); }
.level { font-size: 13px; padding: 4px 12px; border-radius: 6px; }
.lv-高 { background: #FCEBE8; color: #993C28; }
.lv-中 { background: var(--amber-light); color: #633806; }
.lv-低 { background: var(--bg); color: var(--muted); }
.decision { margin-left: auto; font-size: 13px; font-weight: 500; padding: 6px 14px; border-radius: 8px; }
.d-yes { background: var(--blue); color: #fff; }
.d-no { background: #fff; border: 1px solid var(--line); color: var(--muted); }
.score-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.score-table th, .score-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); }
.score-table th { color: var(--muted); font-weight: 400; font-size: 12px; }
.score-table .val { color: var(--muted); }
.score-table .pt { text-align: right; color: var(--blue); font-weight: 500; }
.truth { font-size: 12px; margin: 12px 0 0; }
.ok { color: var(--green); }
.bad { color: #A32D2D; }
.empty-box { border: 1px dashed var(--line); border-radius: 10px; padding: 24px; text-align: center; }
</style>
