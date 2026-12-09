<script setup>
import { ref, computed } from 'vue'
import allContents from '../data/contents.json'
import { buildLead } from '../engine/ruleEngine'

// 评测集不进演示下拉框
const contents = allContents.filter(c => !c.eval_only)

const phone = ref('138****5678')
const city = ref('杭州')
const selectedId = ref(contents[0].id)
const lead = ref(null)

function generate() {
  const content = contents.find(c => c.id === selectedId.value)
  lead.value = buildLead({ phone: phone.value, city: city.value, content })
}

const helpText = computed(() => lead.value?.saleable
  ? '✓ 已达可售卖标准，字段完整度 5/5'
  : `✕ 尚有 ${lead.value?.missing.join('、')} 未补齐，暂不可售卖`)
</script>

<template>
  <div>
    <div class="page-head">
      <h2>字段补齐 · 生成可售卖线索</h2>
      <p>用户只填手机号 + 城市，AI 从内容侧补齐新车二手、品牌、车系，达到可售卖标准</p>
    </div>

    <div class="grid-2">
      <div class="card">
        <p class="card-title">① 用户极简留资</p>
        <label class="field">
          <span>手机号（脱敏示例）</span>
          <input v-model="phone" placeholder="138****5678" />
        </label>
        <label class="field">
          <span>城市</span>
          <input v-model="city" placeholder="例如：杭州" />
        </label>
        <label class="field">
          <span>关联的内容（AI 从这里补齐字段）</span>
          <select v-model="selectedId" @change="lead = null">
            <option v-for="c in contents" :key="c.id" :value="c.id">{{ c.id }} · {{ c.title }}</option>
          </select>
        </label>
        <button class="btn" style="margin-top:6px" @click="generate">生成线索</button>
        <p class="hint" style="margin-top:14px">
          关键取舍（对应 PRD 方案 A/B）：不在表单里强填字段——懂车帝验证过强填伤转化。改为内容侧补齐，保住转化率的同时把线索补成下游可交付标准。
        </p>
      </div>

      <div class="card">
        <p class="card-title">② 输出线索卡</p>
        <template v-if="lead">
          <div class="lead-card">
            <div class="lead-head">
              <span>线索 · {{ lead.sourceContent }}</span>
              <span class="status" :class="lead.saleable ? 'st-ok' : 'st-no'">{{ lead.saleable ? '可售卖' : '待补齐' }}</span>
            </div>
            <div v-for="f in lead.fields" :key="f.key" class="lead-row">
              <span class="k">{{ f.label }}</span>
              <b :class="{ unknown: f.value === 'UNKNOWN' }">{{ f.value || '—' }}</b>
              <em :class="f.source === 'AI 补齐' ? 'src-ai' : 'src-user'">{{ f.source }}</em>
            </div>
          </div>
          <p class="help" :class="lead.saleable ? 'help-ok' : 'help-no'">{{ helpText }}</p>
          <div v-if="lead.conflict" class="conflict">
            ⚠ 来源内容存在冲突：{{ lead.conflict }}。线索已标记，需人工复核后再售卖。
          </div>
          <div v-if="lead.evidence.length" class="evidence">
            <p class="label">补齐依据（证据词）</p>
            <span v-for="(e, i) in lead.evidence" :key="i" class="ev">{{ e.word }}</span>
          </div>
        </template>
        <div v-else class="empty-box muted">填写留资信息后点击"生成线索"</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.lead-card { border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.lead-head { display: flex; justify-content: space-between; align-items: center; background: var(--bg); padding: 10px 14px; font-size: 12px; color: var(--muted); }
.status { font-size: 11px; padding: 2px 10px; border-radius: 999px; }
.st-ok { background: var(--green-light); color: #085041; }
.st-no { background: var(--amber-light); color: #633806; }
.lead-row { display: flex; align-items: center; gap: 10px; padding: 10px 14px; border-top: 1px solid var(--line); font-size: 13px; }
.lead-row .k { width: 84px; color: var(--muted); flex-shrink: 0; }
.lead-row b { font-weight: 500; flex: 1; }
.lead-row b.unknown { color: #A32D2D; }
.lead-row em { font-style: normal; font-size: 10px; padding: 2px 7px; border-radius: 4px; }
.src-ai { background: var(--blue-light); color: var(--blue); }
.src-user { background: var(--bg); color: var(--muted); }
.help { font-size: 12px; margin: 12px 0 0; }
.help-ok { color: var(--green); }
.help-no { color: #A32D2D; }
.conflict { margin-top: 12px; background: #FCEBE8; border: 1px solid #F5C6BC; color: #993C28; border-radius: 8px; padding: 10px 12px; font-size: 12px; }
.evidence { margin-top: 12px; }
.label { font-size: 11px; color: var(--muted); }
.ev { display: inline-block; font-size: 11px; background: var(--amber-light); color: #633806; padding: 2px 8px; border-radius: 5px; margin: 6px 4px 0 0; }
.empty-box { border: 1px dashed var(--line); border-radius: 10px; padding: 24px; text-align: center; }
</style>
