<script setup>
import { ref, computed } from 'vue'
import allContents from '../data/contents.json'
import { extractContent } from '../engine/ruleEngine'

// 评测集不进标注队列；待标样本取演示内容样本
const demoContents = allContents.filter(c => !c.eval_only)
const queue = ref(demoContents.map(c => ({ ...c, status: '待标' })))
const currentId = ref(queue.value[0].id)
const current = computed(() => queue.value.find(q => q.id === currentId.value))

// 标注字段（标注员填写）
const form = ref({ condition: '', brand: '', series: '', note: '' })
// 提报别名
const aliasInput = ref('')
const aliasTarget = ref('星驰 S7')
// 别名库：本地副本，提报后实时"长大"
const aliasPool = ref([])
const reportMsg = ref('')

function resetForm() {
  form.value = { condition: '', brand: '', series: '', note: '' }
  reportMsg.value = ''
}

function submitLabel() {
  if (!form.value.condition || !form.value.brand) {
    reportMsg.value = '请先填写车况与品牌'
    return
  }
  const item = queue.value.find(q => q.id === currentId.value)
  item.status = '已标'
  // 跳到下一条待标
  const next = queue.value.find(q => q.status === '待标')
  if (next) { currentId.value = next.id; resetForm() }
  else reportMsg.value = '全部样本已标注完成 ✓'
}

function reportAlias() {
  if (!aliasInput.value.trim()) { reportMsg.value = '请输入要提报的别名'; return }
  aliasPool.value.push({ alias: aliasInput.value.trim(), target: aliasTarget.value, status: '待审核' })
  reportMsg.value = `已提报「${aliasInput.value.trim()}」→ ${aliasTarget.value}，待管理员审核后进入别名库`
  aliasInput.value = ''
}

const stats = computed(() => ({
  done: queue.value.filter(q => q.status === '已标').length,
  total: queue.value.length,
  aliases: aliasPool.value.length
}))
</script>

<template>
  <div>
    <div class="page-head">
      <h2>标注台 · 标注与提报（加分项）</h2>
      <p>演示标注员如何标注样本、提报新别名，让标准库持续"长大"</p>
    </div>

    <div class="stats">
      <div class="stat"><b>{{ stats.done }}/{{ stats.total }}</b><span>已标注样本</span></div>
      <div class="stat"><b>{{ stats.aliases }}</b><span>本次提报别名</span></div>
      <div class="stat"><b>{{ queue.length - stats.done }}</b><span>待标注</span></div>
    </div>

    <div class="grid-2">
      <div class="card">
        <p class="card-title">① 标注样本 · {{ current.id }}</p>
        <div class="sample">
          <p class="label">标题</p><p>{{ current.title }}</p>
          <p class="label">口播 / 画面</p><p class="muted">{{ current.asr }}</p>
        </div>
        <label class="field" style="margin-top:12px">
          <span>车况</span>
          <select v-model="form.condition">
            <option value="">请选择</option><option value="新车">新车</option><option value="二手车">二手车</option>
          </select>
        </label>
        <label class="field">
          <span>标准品牌</span>
          <input v-model="form.brand" placeholder="例如：星驰汽车" />
        </label>
        <label class="field">
          <span>标准车系</span>
          <input v-model="form.series" placeholder="例如：星驰 S7" />
        </label>
        <label class="field">
          <span>备注（冲突时说明）</span>
          <input v-model="form.note" placeholder="选填" />
        </label>
        <button class="btn" @click="submitLabel">提交标注</button>
        <p class="hint" style="margin-top:12px">标注结果即"标准答案"，用于训练与评测识别模型；标注与质检须不同人（见标注平台 PRD）。</p>
      </div>

      <div class="card">
        <p class="card-title">② 提报新别名（让标准库长大）</p>
        <label class="field">
          <span>发现的标准库里没有的说法</span>
          <input v-model="aliasInput" @keyup.enter="reportAlias" placeholder="例如：星辰S7" />
        </label>
        <label class="field">
          <span>归一到哪个标准车系</span>
          <input v-model="aliasTarget" />
        </label>
        <button class="btn ghost" @click="reportAlias">提报别名</button>

        <div v-if="aliasPool.length" class="pool">
          <p class="label">本次提报（待管理员审核）</p>
          <div v-for="(a, i) in aliasPool" :key="i" class="pool-row">
            <span>{{ a.alias }} → {{ a.target }}</span><em>待审核</em>
          </div>
        </div>

        <div v-if="reportMsg" class="hint green" style="margin-top:14px">{{ reportMsg }}</div>

        <div class="flow">
          <p class="label">标准库如何"长大"</p>
          <p>标注员发现新说法 → <b>提报别名</b> → 管理员审核 → 进入别名库 → 下次识别即可归一。这就是标准化闭环，也是标注平台存在的原因。</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.stats { display: flex; gap: 12px; margin-bottom: 16px; }
.stat { flex: 1; background: #fff; border: 1px solid var(--line); border-radius: 10px; padding: 12px 16px; display: flex; flex-direction: column; }
.stat b { font-size: 20px; font-weight: 500; color: var(--blue); }
.stat span { font-size: 12px; color: var(--muted); }
.sample { background: var(--bg); border-radius: 8px; padding: 12px 14px; }
.sample p { margin: 0 0 6px; }
.label { font-size: 11px; color: var(--muted); margin-top: 10px !important; }
.pool { margin-top: 16px; border: 1px solid var(--line); border-radius: 10px; padding: 10px 14px; }
.pool-row { display: flex; justify-content: space-between; font-size: 12px; padding: 6px 0; border-bottom: 1px solid var(--line); }
.pool-row:last-child { border-bottom: none; }
.pool-row em { font-style: normal; color: var(--amber); }
.flow { margin-top: 16px; background: var(--blue-light); border-radius: 8px; padding: 12px 14px; font-size: 12px; color: var(--blue); }
.flow p { margin: 0; }
.flow .label { color: var(--blue); }
</style>
