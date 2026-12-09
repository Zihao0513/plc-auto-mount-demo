/**
 * Mini-benchmark —— 汽车 PLC 自动挂载 MVP 的离线评测脚本
 *
 * 设计原则（借鉴 benchmark 方法论，但不引入外部数据集）：
 * 1. 固定评测集：只取 contents.json / behaviors.json 中 eval_only=true 的样本，
 *    这些样本不进演示下拉框，避免"看着数据调规则"的数据泄漏。
 * 2. 评测的是线上同一份代码：直接 import src/engine/ruleEngine.js，
 *    不重写一套逻辑，保证"测的就是页面跑的"。
 * 3. 指标口径全部写明分母，结果可复现：npm run benchmark。
 * 4. 内置一个对照实验（proposed）：模拟"标准名直呼补丁"带来的提升，
 *    演示 benchmark 的核心价值——基线 → 改动 → 同一套题重跑 → 看提升。
 *
 * 用法：node scripts/benchmark.mjs
 *      npm run benchmark
 */
import contents from '../src/data/contents.json' with { type: 'json' }
import behaviors from '../src/data/behaviors.json' with { type: 'json' }
import standards from '../src/data/standards.json' with { type: 'json' }
import { extractContent, scoreIntent } from '../src/engine/ruleEngine.js'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPORT_PATH = resolve(__dirname, 'benchmark-report.json')

// ---------- 通用工具 ----------
const pct = (hit, total) => total === 0 ? 0 : +(hit / total * 100).toFixed(1)
const pad = (s, n) => {
  // 中文按 2 个宽度算，保证控制台对齐
  const w = [...String(s)].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0)
  return String(s) + ' '.repeat(Math.max(0, n - w))
}
const line = (n = 78) => '─'.repeat(n)

// 只取评测样本
const evalContents = contents.filter(c => c.eval_only === true)
const evalBehaviors = behaviors.filter(b => b.eval_only === true)

// ---------- 对照实验用：标准名直呼补丁 ----------
// 提案：把"标准品牌+车系"本身也当作别名入别名库。
// 这里在评测层模拟该补丁效果，不改动线上数据，用于展示对照实验怎么做。
function standardNameLookup(text) {
  for (const b of standards) {
    for (const s of b.series) {
      if (text.includes(s.series)) return { brand: b.brand, series: s.series }
      const compact = s.series.replace(/\s+/g, '')
      if (compact && text.includes(compact)) return { brand: b.brand, series: s.series }
    }
  }
  return null
}

// ---------- 内容识别评测 ----------
function evaluateContents(usePatch = false) {
  const rows = evalContents.map(c => {
    const r = extractContent(c)
    let brand = r.brand
    let series = r.series
    // 对照实验：基线命中 UNKNOWN 时，用标准名直呼补丁再找一次
    if (usePatch && brand === 'UNKNOWN') {
      const text = [c.title, c.asr, c.ocr].join(' ')
      const hit = standardNameLookup(text)
      if (hit) { brand = hit.brand; series = hit.series }
    }
    const brandOk = brand === c.true_brand
    const seriesOk = series === c.true_series
    const condOk = r.condition === c.true_condition
    return {
      id: c.id,
      pred: `${brand}/${series}/${r.condition}`,
      truth: `${c.true_brand}/${c.true_series}/${c.true_condition}`,
      brandOk, seriesOk, condOk,
      allOk: brandOk && seriesOk && condOk,
      conflict: r.conflict ? '是' : '否'
    }
  })
  const n = rows.length
  return {
    rows,
    total: n,
    brandAcc: pct(rows.filter(r => r.brandOk).length, n),
    seriesAcc: pct(rows.filter(r => r.seriesOk).length, n),
    conditionAcc: pct(rows.filter(r => r.condOk).length, n),
    exactAcc: pct(rows.filter(r => r.allOk).length, n)
  }
}

// ---------- 意向挂载评测 ----------
function evaluateBehaviors() {
  const rows = evalBehaviors.map(b => {
    const r = scoreIntent(b.signals)
    return {
      id: b.id,
      score: r.score,
      pred: r.level,
      truth: b.true_intent,
      levelOk: r.level === b.true_intent,
      mountOk: r.shouldMount === (b.true_intent === '高')
    }
  })
  const n = rows.length
  return {
    rows,
    total: n,
    levelAcc: pct(rows.filter(r => r.levelOk).length, n),
    mountAcc: pct(rows.filter(r => r.mountOk).length, n)
  }
}

// ---------- 输出 ----------
function printContentResult(title, res) {
  console.log(`\n${title}`)
  for (const r of res.rows) {
    const flag = r.allOk ? '✓' : '✗'
    console.log(`  ${flag} ${pad(r.id, 6)} 预测 ${pad(r.pred, 34)} 真值 ${r.truth}`)
  }
  console.log(`  品牌准确率 ${res.brandAcc}% (${res.rows.filter(r => r.brandOk).length}/${res.total})`)
  console.log(`  车系准确率 ${res.seriesAcc}% (${res.rows.filter(r => r.seriesOk).length}/${res.total})`)
  console.log(`  车况准确率 ${res.conditionAcc}% (${res.rows.filter(r => r.condOk).length}/${res.total})`)
  console.log(`  整条完全一致 ${res.exactAcc}% (${res.rows.filter(r => r.allOk).length}/${res.total})`)
}

console.log(line())
console.log('汽车 PLC 自动挂载 MVP · 离线评测报告')
console.log(`评测集：内容 ${evalContents.length} 条 / 行为 ${evalBehaviors.length} 条（均标记 eval_only）`)
console.log('被测代码：src/engine/ruleEngine.js（与页面运行同一份）')
console.log(line())

const baseContent = evaluateContents(false)
const proposedContent = evaluateContents(true)
const baseBehavior = evaluateBehaviors()

printContentResult('【基线 baseline】内容识别', baseContent)

console.log('\n【基线 baseline】意向挂载')
for (const r of baseBehavior.rows) {
  const flag = r.levelOk ? '✓' : '✗'
  console.log(`  ${flag} ${pad(r.id, 6)} 得分 ${pad(r.score, 4)} 预测 ${pad(r.pred, 4)} 真值 ${r.truth}`)
}
console.log(`  意向档位准确率 ${baseBehavior.levelAcc}% (${baseBehavior.rows.filter(r => r.levelOk).length}/${baseBehavior.total})`)
console.log(`  挂载决策准确率 ${baseBehavior.mountAcc}% (${baseBehavior.rows.filter(r => r.mountOk).length}/${baseBehavior.total})`)

console.log('\n' + line())
console.log('【对照实验】提案：把"标准名直呼"也纳入别名库')
printContentResult('【提案 proposed】内容识别', proposedContent)
console.log(`\n  整条完全一致率：${baseContent.exactAcc}% → ${proposedContent.exactAcc}%（提升 ${(proposedContent.exactAcc - baseContent.exactAcc).toFixed(1)} 个百分点）`)
console.log(line())

// ---------- 落盘报告，方便 git 追踪与面试展示 ----------
const report = {
  generatedAt: new Date().toISOString(),
  note: '虚构演示数据，仅用于展示评测方法论；指标口径见 scripts/benchmark.mjs 注释',
  evalSet: {
    contents: evalContents.map(c => c.id),
    behaviors: evalBehaviors.map(b => b.id)
  },
  baseline: {
    content: baseContent,
    behavior: baseBehavior
  },
  proposed: {
    change: '把标准品牌+车系本身纳入别名库（解决标准名直呼 UNKNOWN）',
    content: proposedContent
  }
}
mkdirSync(dirname(REPORT_PATH), { recursive: true })
writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf-8')
console.log(`\n报告已写入：${REPORT_PATH}`)
